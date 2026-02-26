import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// GET /api/reports/health-summary — CSV
router.get('/health-summary', async (req, res) => {
    try {
        const snapshots = await req.prisma.$queryRaw`
      SELECT DISTINCT ON (hs.asset_id)
        a.name as asset_name, at.name as asset_type, a.ward,
        a.criticality_level, hs.score, hs.state, hs.computed_at
      FROM health_snapshots hs
      JOIN assets a ON a.id = hs.asset_id
      JOIN asset_types at ON at.id = a.asset_type_id
      ORDER BY hs.asset_id, hs.computed_at DESC
    `;

        const header = 'Asset Name,Asset Type,Ward,Criticality,Health Score,State,Computed At\n';
        const rows = snapshots.map(s =>
            `"${s.asset_name}","${s.asset_type}","${s.ward}","${s.criticality_level}",${s.score},"${s.state}","${s.computed_at}"`
        ).join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=health-summary.csv');
        res.send(header + rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/reports/critical-assets — CSV
router.get('/critical-assets', async (req, res) => {
    try {
        const snapshots = await req.prisma.$queryRaw`
      SELECT DISTINCT ON (hs.asset_id)
        a.name as asset_name, at.name as asset_type, a.ward,
        a.criticality_level, a.latitude, a.longitude,
        hs.score, hs.state, hs.reasons
      FROM health_snapshots hs
      JOIN assets a ON a.id = hs.asset_id
      JOIN asset_types at ON at.id = a.asset_type_id
      WHERE hs.state = 'Critical'
      ORDER BY hs.asset_id, hs.computed_at DESC
    `;

        const header = 'Asset Name,Asset Type,Ward,Criticality,Lat,Lng,Health Score,Reasons\n';
        const rows = snapshots.map(s =>
            `"${s.asset_name}","${s.asset_type}","${s.ward}","${s.criticality_level}",${s.latitude},${s.longitude},${s.score},"${JSON.stringify(s.reasons).replace(/"/g, '""')}"`
        ).join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=critical-assets.csv');
        res.send(header + rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/reports/alerts — CSV
router.get('/alerts', async (req, res) => {
    try {
        const alerts = await req.prisma.alert.findMany({
            include: { asset: { select: { name: true } } },
            orderBy: { createdAt: 'desc' },
        });

        const header = 'Alert ID,Asset,Title,Severity,Status,Created At\n';
        const rows = alerts.map(a =>
            `${a.id},"${a.asset.name}","${a.title}","${a.severity}","${a.status}","${a.createdAt}"`
        ).join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=alerts-report.csv');
        res.send(header + rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
