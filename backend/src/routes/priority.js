import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

/**
 * Priority Engine
 * 
 * Computes priority score for each asset:
 * Priority = (100 - healthScore) × criticalityWeight × complaintImpact × populationFactor
 * 
 * Higher score = higher priority for maintenance
 */

// GET /api/priority/ranked
router.get('/ranked', async (req, res) => {
    try {
        const { limit = 20 } = req.query;

        // Get latest health snapshots
        const snapshots = await req.prisma.$queryRaw`
      SELECT DISTINCT ON (hs.asset_id) 
        hs.asset_id, hs.score, hs.state, hs.reasons,
        a.name, a.ward, a.criticality_level, a.latitude, a.longitude,
        at.name as asset_type
      FROM health_snapshots hs
      JOIN assets a ON a.id = hs.asset_id
      JOIN asset_types at ON at.id = a.asset_type_id
      ORDER BY hs.asset_id, hs.computed_at DESC
    `;

        // Get complaint counts for the last 30 days
        const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
        const complaints = await req.prisma.event.groupBy({
            by: ['assetId'],
            where: { eventType: 'complaint', timestamp: { gte: thirtyDaysAgo } },
            _count: { id: true },
        });
        const complaintMap = {};
        complaints.forEach(c => { complaintMap[c.assetId] = c._count.id; });

        // Get rules
        const rules = await req.prisma.rule.findMany();
        const ruleMap = {};
        rules.forEach(r => { ruleMap[r.key] = r.value; });

        const criticalityWeights = {
            'Low': ruleMap.priority_criticality_low || 1.0,
            'Medium': ruleMap.priority_criticality_medium || 1.5,
            'High': ruleMap.priority_criticality_high || 2.5,
        };

        const populationFactor = ruleMap.population_factor || 1.2;

        const ranked = snapshots.map(s => {
            const healthRisk = 100 - s.score;
            const critWeight = criticalityWeights[s.criticality_level] || 1.0;
            const complaintCount = complaintMap[s.asset_id] || 0;
            const complaintImpact = 1 + (complaintCount * 0.3);

            const priorityScore = Math.round(healthRisk * critWeight * complaintImpact * populationFactor * 10) / 10;

            return {
                assetId: s.asset_id,
                name: s.name,
                assetType: s.asset_type,
                ward: s.ward,
                healthScore: s.score,
                state: s.state,
                criticalityLevel: s.criticality_level,
                complaints: complaintCount,
                priorityScore,
                latitude: s.latitude,
                longitude: s.longitude,
            };
        });

        ranked.sort((a, b) => b.priorityScore - a.priorityScore);

        res.json(ranked.slice(0, parseInt(limit)));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
