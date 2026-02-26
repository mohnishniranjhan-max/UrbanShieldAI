import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const eventSchema = z.object({
    assetId: z.number().int(),
    eventType: z.enum(['complaint', 'inspection', 'maintenance']),
    severity: z.string(),
    description: z.string().optional(),
    timestamp: z.string().transform(s => new Date(s)).optional(),
});

// POST /api/events
router.post('/', async (req, res) => {
    try {
        const data = eventSchema.parse(req.body);
        const event = await req.prisma.event.create({ data });
        res.status(201).json(event);
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: 'Invalid input', details: err.errors });
        res.status(500).json({ error: err.message });
    }
});

// GET /api/events/:assetId
router.get('/:assetId', async (req, res) => {
    try {
        const events = await req.prisma.event.findMany({
            where: { assetId: parseInt(req.params.assetId) },
            orderBy: { timestamp: 'desc' },
            take: 50,
        });
        res.json(events);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
