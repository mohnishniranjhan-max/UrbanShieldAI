import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// GET /api/dashboard — Aggregated dashboard data
router.get('/', async (req, res) => {
    try {
        // Total assets count
        const totalAssets = await req.prisma.asset.count();

        // Health state counts from latest snapshots
        const healthStates = await req.prisma.$queryRaw`
      SELECT state, COUNT(*)::int as count
      FROM (
        SELECT DISTINCT ON (asset_id) state
        FROM health_snapshots
        ORDER BY asset_id, computed_at DESC
      ) latest
      GROUP BY state
    `;
        const stateMap = { Good: 0, Warning: 0, Critical: 0 };
        healthStates.forEach(h => { stateMap[h.state] = h.count; });

        // Active alerts count
        const activeAlerts = await req.prisma.alert.count({ where: { status: 'Open' } });

        // Assets with location + health for map
        const mapAssets = await req.prisma.$queryRaw`
      SELECT DISTINCT ON (hs.asset_id)
        a.id, a.name, a.latitude, a.longitude, a.ward,
        at.name as asset_type,
        hs.score, hs.state
      FROM health_snapshots hs
      JOIN assets a ON a.id = hs.asset_id
      JOIN asset_types at ON at.id = a.asset_type_id
      ORDER BY hs.asset_id, hs.computed_at DESC
    `;

        // Top 10 high-risk assets
        const highRisk = await req.prisma.$queryRaw`
      SELECT DISTINCT ON (hs.asset_id)
        a.id, a.name, a.ward, a.criticality_level,
        at.name as asset_type,
        hs.score, hs.state
      FROM health_snapshots hs
      JOIN assets a ON a.id = hs.asset_id
      JOIN asset_types at ON at.id = a.asset_type_id
      ORDER BY hs.asset_id, hs.computed_at DESC
    `;
        // Sort by score ascending (worst first) and take top 10
        highRisk.sort((a, b) => a.score - b.score);
        const top10Risk = highRisk.slice(0, 10);

        // Recent anomalies
        const recentAnomalies = await req.prisma.anomaly.findMany({
            include: { asset: { select: { name: true } } },
            orderBy: { detectedAt: 'desc' },
            take: 10,
        });

        // Health distribution for pie chart
        const healthDistribution = [
            { name: 'Good', value: stateMap.Good, color: '#10b981' },
            { name: 'Warning', value: stateMap.Warning, color: '#f59e0b' },
            { name: 'Critical', value: stateMap.Critical, color: '#ef4444' },
        ];

        // Health trend (avg score over time from snapshots, grouped by day)
        const healthTrend = await req.prisma.$queryRaw`
      SELECT 
        DATE(computed_at) as date,
        ROUND(AVG(score)::numeric, 1) as avg_score,
        COUNT(*)::int as count
      FROM health_snapshots
      WHERE computed_at > NOW() - INTERVAL '30 days'
      GROUP BY DATE(computed_at)
      ORDER BY date ASC
    `;

        // Recent alerts
        const recentAlerts = await req.prisma.alert.findMany({
            include: { asset: { select: { name: true } } },
            orderBy: { createdAt: 'desc' },
            take: 8,
        });

        res.json({
            kpis: {
                totalAssets,
                criticalAssets: stateMap.Critical,
                warningAssets: stateMap.Warning,
                activeAlerts,
            },
            mapAssets,
            top10Risk,
            recentAnomalies,
            healthDistribution,
            healthTrend,
            recentAlerts,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
