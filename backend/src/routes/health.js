import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

/**
 * Health Scoring Engine
 * 
 * Computes a health score (0-100) for each asset based on:
 * - Age factor: how old the asset is
 * - Maintenance factor: days since last maintenance
 * - Complaint frequency: number of complaints in last 30 days
 * - Telemetry deviation: standard deviation from normal readings
 * - Criticality weight: multiplier based on criticality level
 */

async function getRules(prisma) {
    const rules = await prisma.rule.findMany();
    const ruleMap = {};
    rules.forEach(r => { ruleMap[r.key] = r.value; });
    return ruleMap;
}

function computeHealthScore(asset, telemetry, events, rules) {
    let score = 100;
    const reasons = [];

    // 1. Age factor
    const ageYears = (Date.now() - new Date(asset.installDate).getTime()) / (365.25 * 86400000);
    const agePenalty = ageYears * (rules.age_weight || 2.0);
    score -= agePenalty;
    if (agePenalty > 5) reasons.push({ factor: 'Age', detail: `${ageYears.toFixed(1)} years old`, impact: -agePenalty.toFixed(1) });

    // 2. Days since last maintenance
    const maintenanceEvents = events.filter(e => e.eventType === 'maintenance');
    let daysSinceMaint = 365;
    if (maintenanceEvents.length > 0) {
        const lastMaint = new Date(Math.max(...maintenanceEvents.map(e => new Date(e.timestamp).getTime())));
        daysSinceMaint = (Date.now() - lastMaint.getTime()) / 86400000;
    }
    const maintPenalty = (daysSinceMaint / 30) * (rules.maintenance_weight || 3.0);
    score -= maintPenalty;
    if (maintPenalty > 5) reasons.push({ factor: 'Maintenance', detail: `${Math.round(daysSinceMaint)} days since last`, impact: -maintPenalty.toFixed(1) });

    // 3. Complaint frequency (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
    const complaints = events.filter(e => e.eventType === 'complaint' && new Date(e.timestamp) > thirtyDaysAgo);
    const complaintPenalty = complaints.length * (rules.complaint_weight || 5.0);
    score -= complaintPenalty;
    if (complaints.length > 0) reasons.push({ factor: 'Complaints', detail: `${complaints.length} in last 30 days`, impact: -complaintPenalty.toFixed(1) });

    // 4. Telemetry deviation
    if (telemetry.length > 5) {
        const values = telemetry.map(t => t.value);
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const stddev = Math.sqrt(values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length);
        const cv = mean !== 0 ? (stddev / Math.abs(mean)) * 100 : 0; // coefficient of variation
        const telemetryPenalty = cv * (rules.telemetry_weight || 0.5);
        score -= telemetryPenalty;
        if (telemetryPenalty > 3) reasons.push({ factor: 'Telemetry', detail: `CV: ${cv.toFixed(1)}%`, impact: -telemetryPenalty.toFixed(1) });
    }

    // 5. Criticality weight
    const critMultiplier = {
        'Low': rules.criticality_low || 1.0,
        'Medium': rules.criticality_medium || 1.0,
        'High': rules.criticality_high || 1.2,
    };
    const mult = critMultiplier[asset.criticalityLevel] || 1.0;
    if (mult !== 1.0) {
        const diff = score * (1 - mult);
        score *= (2 - mult); // Higher criticality = lower score for the same conditions
        reasons.push({ factor: 'Criticality', detail: `${asset.criticalityLevel} priority`, impact: diff.toFixed(1) });
    }

    score = Math.max(0, Math.min(100, Math.round(score * 10) / 10));

    // State classification
    let state;
    const goodThreshold = rules.good_threshold || 80;
    const warningThreshold = rules.warning_threshold || 50;
    if (score >= goodThreshold) state = 'Good';
    else if (score >= warningThreshold) state = 'Warning';
    else state = 'Critical';

    return { score, state, reasons };
}

// POST /api/health/compute — Run health scoring for all assets
router.post('/compute', async (req, res) => {
    try {
        const rules = await getRules(req.prisma);
        const assets = await req.prisma.asset.findMany();
        const results = [];

        for (const asset of assets) {
            const telemetry = await req.prisma.telemetry.findMany({
                where: { assetId: asset.id },
                orderBy: { timestamp: 'desc' },
                take: 100,
            });
            const events = await req.prisma.event.findMany({
                where: { assetId: asset.id },
            });

            const { score, state, reasons } = computeHealthScore(asset, telemetry, events, rules);

            const snapshot = await req.prisma.healthSnapshot.create({
                data: {
                    assetId: asset.id,
                    score,
                    state,
                    reasons,
                }
            });

            results.push({ assetId: asset.id, name: asset.name, score, state, reasons });
        }

        res.json({ computed: results.length, results });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/health/snapshots — Get latest snapshots for all assets
router.get('/snapshots', async (req, res) => {
    try {
        // Get the latest snapshot for each asset using raw query
        const snapshots = await req.prisma.$queryRaw`
      SELECT DISTINCT ON (asset_id) hs.*, a.name as asset_name, at.name as asset_type_name
      FROM health_snapshots hs
      JOIN assets a ON a.id = hs.asset_id
      JOIN asset_types at ON at.id = a.asset_type_id
      ORDER BY asset_id, computed_at DESC
    `;
        res.json(snapshots);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/health/history/:assetId — Get health score history
router.get('/history/:assetId', async (req, res) => {
    try {
        const snapshots = await req.prisma.healthSnapshot.findMany({
            where: { assetId: parseInt(req.params.assetId) },
            orderBy: { computedAt: 'asc' },
            take: 50,
        });
        res.json(snapshots);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export { computeHealthScore, getRules };
export default router;
