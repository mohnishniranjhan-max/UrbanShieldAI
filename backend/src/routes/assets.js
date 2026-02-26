import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

const assetSchema = z.object({
    name: z.string().min(1),
    assetTypeId: z.number().int().positive(),
    latitude: z.number(),
    longitude: z.number(),
    ward: z.string().min(1),
    installDate: z.string().transform(s => new Date(s)),
    criticalityLevel: z.enum(['Low', 'Medium', 'High']).default('Medium'),
    metadata: z.any().optional(),
});

// GET /api/assets
router.get('/', async (req, res) => {
    try {
        const { search, type, criticality, state, page = 1, limit = 50 } = req.query;
        const where = {};

        if (search) where.name = { contains: search, mode: 'insensitive' };
        if (type) where.assetTypeId = parseInt(type);
        if (criticality) where.criticalityLevel = criticality;

        const assets = await req.prisma.asset.findMany({
            where,
            include: {
                assetType: true,
                healthSnapshots: { orderBy: { computedAt: 'desc' }, take: 1 },
                _count: { select: { alerts: { where: { status: 'Open' } }, events: true } }
            },
            orderBy: { createdAt: 'desc' },
            skip: (parseInt(page) - 1) * parseInt(limit),
            take: parseInt(limit),
        });

        const total = await req.prisma.asset.count({ where });

        // If state filter is provided, filter post-query
        let filtered = assets;
        if (state) {
            filtered = assets.filter(a => {
                const snap = a.healthSnapshots[0];
                return snap && snap.state === state;
            });
        }

        res.json({ data: filtered, total, page: parseInt(page), limit: parseInt(limit) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/assets/types
router.get('/types', async (req, res) => {
    try {
        const types = await req.prisma.assetType.findMany({
            include: { _count: { select: { assets: true } } }
        });
        res.json(types);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/assets/:id
router.get('/:id', async (req, res) => {
    try {
        const asset = await req.prisma.asset.findUnique({
            where: { id: parseInt(req.params.id) },
            include: {
                assetType: true,
                healthSnapshots: { orderBy: { computedAt: 'desc' }, take: 30 },
                anomalies: { orderBy: { detectedAt: 'desc' }, take: 20 },
                alerts: { orderBy: { createdAt: 'desc' }, take: 20 },
                events: { orderBy: { timestamp: 'desc' }, take: 30 },
                telemetry: { orderBy: { timestamp: 'desc' }, take: 200 },
            }
        });
        if (!asset) return res.status(404).json({ error: 'Asset not found' });
        res.json(asset);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/assets
router.post('/', async (req, res) => {
    try {
        const data = assetSchema.parse(req.body);
        const asset = await req.prisma.asset.create({
            data,
            include: { assetType: true }
        });
        res.status(201).json(asset);
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: 'Invalid input', details: err.errors });
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/assets/:id
router.put('/:id', async (req, res) => {
    try {
        const data = assetSchema.partial().parse(req.body);
        const asset = await req.prisma.asset.update({
            where: { id: parseInt(req.params.id) },
            data,
            include: { assetType: true }
        });
        res.json(asset);
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: 'Invalid input', details: err.errors });
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/assets/:id
router.delete('/:id', async (req, res) => {
    try {
        await req.prisma.asset.delete({ where: { id: parseInt(req.params.id) } });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
