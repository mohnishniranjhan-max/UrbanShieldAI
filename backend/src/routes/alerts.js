import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// GET /api/alerts
router.get('/', async (req, res) => {
    try {
        const { status, severity, page = 1, limit = 50 } = req.query;
        const where = {};
        if (status) where.status = status;
        if (severity) where.severity = severity;

        const [alerts, total] = await Promise.all([
            req.prisma.alert.findMany({
                where,
                include: { asset: { select: { name: true, assetType: { select: { name: true } } } } },
                orderBy: { createdAt: 'desc' },
                skip: (parseInt(page) - 1) * parseInt(limit),
                take: parseInt(limit),
            }),
            req.prisma.alert.count({ where }),
        ]);

        res.json({ data: alerts, total });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/alerts/:id — Update alert status
router.put('/:id', async (req, res) => {
    try {
        const schema = z.object({
            status: z.enum(['Open', 'Acknowledged', 'Resolved']),
        });
        const { status } = schema.parse(req.body);
        const alert = await req.prisma.alert.update({
            where: { id: parseInt(req.params.id) },
            data: { status },
            include: { asset: { select: { name: true } } }
        });
        res.json(alert);
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: 'Invalid input', details: err.errors });
        res.status(500).json({ error: err.message });
    }
});

// GET /api/alerts/stats
router.get('/stats', async (req, res) => {
    try {
        const [open, acknowledged, resolved] = await Promise.all([
            req.prisma.alert.count({ where: { status: 'Open' } }),
            req.prisma.alert.count({ where: { status: 'Acknowledged' } }),
            req.prisma.alert.count({ where: { status: 'Resolved' } }),
        ]);
        res.json({ open, acknowledged, resolved, total: open + acknowledged + resolved });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
