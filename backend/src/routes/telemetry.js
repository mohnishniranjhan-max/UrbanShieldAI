import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// POST /api/telemetry/bulk — Bulk insert telemetry records
router.post('/bulk', async (req, res) => {
    try {
        const schema = z.object({
            records: z.array(z.object({
                assetId: z.number().int(),
                signalType: z.string(),
                value: z.number(),
                timestamp: z.string().transform(s => new Date(s)),
            }))
        });
        const { records } = schema.parse(req.body);
        const result = await req.prisma.telemetry.createMany({ data: records });
        res.json({ inserted: result.count });
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: 'Invalid input', details: err.errors });
        res.status(500).json({ error: err.message });
    }
});

// GET /api/telemetry/:assetId
router.get('/:assetId', async (req, res) => {
    try {
        const { signalType, days = 30 } = req.query;
        const where = {
            assetId: parseInt(req.params.assetId),
            timestamp: { gte: new Date(Date.now() - parseInt(days) * 86400000) }
        };
        if (signalType) where.signalType = signalType;

        const data = await req.prisma.telemetry.findMany({
            where,
            orderBy: { timestamp: 'asc' },
            take: 500,
        });
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
