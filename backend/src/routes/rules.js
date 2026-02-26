import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// GET /api/rules
router.get('/', async (req, res) => {
    try {
        const rules = await req.prisma.rule.findMany({
            orderBy: [{ category: 'asc' }, { key: 'asc' }],
        });
        res.json(rules);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/rules/:id
router.put('/:id', async (req, res) => {
    try {
        const schema = z.object({
            value: z.number(),
        });
        const { value } = schema.parse(req.body);
        const rule = await req.prisma.rule.update({
            where: { id: parseInt(req.params.id) },
            data: { value },
        });
        res.json(rule);
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: 'Invalid input', details: err.errors });
        res.status(500).json({ error: err.message });
    }
});

export default router;
