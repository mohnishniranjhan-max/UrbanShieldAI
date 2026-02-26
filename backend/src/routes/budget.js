import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

/**
 * Budget Simulator
 * 
 * Uses a greedy knapsack approach:
 * 1. For each critical/warning asset, estimate repair cost
 * 2. Calculate risk reduction per dollar
 * 3. Greedily select assets that maximize risk reduction within budget
 */

function estimateRepairCost(asset, healthScore, criticalityLevel) {
    // Base cost by asset type
    const baseCosts = {
        'Roads': 50000,
        'Water Pipelines': 75000,
        'Streetlights': 15000,
    };
    const base = baseCosts[asset.asset_type] || 40000;

    // Cost increases as health decreases
    const severityMultiplier = healthScore < 30 ? 2.0 : healthScore < 50 ? 1.5 : 1.0;

    // Cost increases with criticality
    const criticalityMultiplier = { 'Low': 0.8, 'Medium': 1.0, 'High': 1.3 };

    return Math.round(base * severityMultiplier * (criticalityMultiplier[criticalityLevel] || 1.0));
}

function estimateRiskReduction(healthScore) {
    // Potential score improvement from repair
    const targetScore = 85;
    return Math.max(0, targetScore - healthScore);
}

// POST /api/budget/simulate
router.post('/simulate', async (req, res) => {
    try {
        const schema = z.object({
            budget: z.number().positive(),
        });
        const { budget } = schema.parse(req.body);

        // Get all assets with latest health scores
        const snapshots = await req.prisma.$queryRaw`
      SELECT DISTINCT ON (hs.asset_id) 
        hs.asset_id, hs.score, hs.state,
        a.name, a.ward, a.criticality_level,
        at.name as asset_type
      FROM health_snapshots hs
      JOIN assets a ON a.id = hs.asset_id
      JOIN asset_types at ON at.id = a.asset_type_id
      WHERE hs.state IN ('Warning', 'Critical')
      ORDER BY hs.asset_id, hs.computed_at DESC
    `;

        // Calculate repair cost and risk reduction for each
        const candidates = snapshots.map(s => {
            const repairCost = estimateRepairCost(s, s.score, s.criticality_level);
            const riskReduction = estimateRiskReduction(s.score);
            const efficiency = riskReduction / repairCost; // Risk reduction per dollar

            return {
                assetId: s.asset_id,
                name: s.name,
                assetType: s.asset_type,
                ward: s.ward,
                currentScore: s.score,
                state: s.state,
                criticalityLevel: s.criticality_level,
                repairCost,
                riskReduction,
                projectedScore: Math.min(100, s.score + riskReduction),
                efficiency,
            };
        });

        // Sort by efficiency (greedy knapsack)
        candidates.sort((a, b) => b.efficiency - a.efficiency);

        // Select assets within budget
        let remaining = budget;
        const selected = [];
        const notSelected = [];
        let totalRiskReduction = 0;
        let totalCost = 0;

        for (const c of candidates) {
            if (c.repairCost <= remaining) {
                selected.push(c);
                remaining -= c.repairCost;
                totalRiskReduction += c.riskReduction;
                totalCost += c.repairCost;
            } else {
                notSelected.push(c);
            }
        }

        // Calculate overall risk stats
        const allScores = snapshots.map(s => s.score);
        const avgBefore = allScores.length > 0 ? allScores.reduce((a, b) => a + b, 0) / allScores.length : 0;
        const totalPossibleReduction = candidates.reduce((sum, c) => sum + c.riskReduction, 0);
        const riskReductionPct = totalPossibleReduction > 0
            ? Math.round((totalRiskReduction / totalPossibleReduction) * 100)
            : 0;

        res.json({
            budget,
            totalCost,
            remaining,
            selected,
            notSelected: notSelected.slice(0, 10),
            summary: {
                assetsRepaired: selected.length,
                totalCandidates: candidates.length,
                totalRiskReduction,
                riskReductionPct,
                avgHealthBefore: Math.round(avgBefore * 10) / 10,
                avgHealthAfter: Math.round((avgBefore + (totalRiskReduction / Math.max(1, allScores.length))) * 10) / 10,
                budgetUtilization: Math.round(((budget - remaining) / budget) * 100),
            }
        });
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: 'Invalid input', details: err.errors });
        res.status(500).json({ error: err.message });
    }
});

export default router;
