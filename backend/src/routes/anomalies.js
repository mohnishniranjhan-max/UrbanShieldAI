import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

/**
 * Anomaly Detection Engine
 * 
 * Implements three detection methods:
 * 1. Z-score: flags values with |z| > threshold (default 2.5)
 * 2. Spike/Drop: consecutive readings with delta > threshold
 * 3. Rolling Average: deviation from 24h rolling mean > threshold
 */

function detectAnomalies(telemetryBySignal, rules) {
    const anomalies = [];
    const zThreshold = rules.zscore_threshold || 2.5;
    const spikeThreshold = rules.spike_threshold || 30; // % change
    const rollingThreshold = rules.rolling_threshold || 25; // % deviation

    for (const [signalType, readings] of Object.entries(telemetryBySignal)) {
        if (readings.length < 5) continue;

        const values = readings.map(r => r.value);
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const stddev = Math.sqrt(values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length);

        // 1. Z-score anomalies
        readings.forEach(r => {
            if (stddev === 0) return;
            const z = Math.abs((r.value - mean) / stddev);
            if (z > zThreshold) {
                anomalies.push({
                    assetId: r.assetId,
                    anomalyScore: Math.round(z * 100) / 100,
                    signalType,
                    description: `Z-score anomaly: value ${r.value.toFixed(2)} (z=${z.toFixed(2)}, mean=${mean.toFixed(2)})`,
                    detectedAt: r.timestamp,
                });
            }
        });

        // 2. Spike/Drop detection
        for (let i = 1; i < readings.length; i++) {
            const prev = readings[i - 1].value;
            const curr = readings[i].value;
            if (prev === 0) continue;
            const pctChange = Math.abs((curr - prev) / prev) * 100;
            if (pctChange > spikeThreshold) {
                const direction = curr > prev ? 'spike' : 'drop';
                anomalies.push({
                    assetId: readings[i].assetId,
                    anomalyScore: Math.round(pctChange) / 100,
                    signalType,
                    description: `Sudden ${direction}: ${prev.toFixed(2)} → ${curr.toFixed(2)} (${pctChange.toFixed(1)}% change)`,
                    detectedAt: readings[i].timestamp,
                });
            }
        }

        // 3. Rolling average deviation
        const windowSize = Math.min(24, Math.floor(readings.length / 3));
        if (windowSize >= 3) {
            for (let i = windowSize; i < readings.length; i++) {
                const window = values.slice(i - windowSize, i);
                const windowMean = window.reduce((a, b) => a + b, 0) / window.length;
                if (windowMean === 0) continue;
                const deviation = Math.abs((readings[i].value - windowMean) / windowMean) * 100;
                if (deviation > rollingThreshold) {
                    anomalies.push({
                        assetId: readings[i].assetId,
                        anomalyScore: Math.round(deviation) / 100,
                        signalType,
                        description: `Rolling avg deviation: ${deviation.toFixed(1)}% from ${windowSize}-point mean (${windowMean.toFixed(2)})`,
                        detectedAt: readings[i].timestamp,
                    });
                }
            }
        }
    }

    // Deduplicate by keeping highest score per asset per signal per hour
    const seen = new Map();
    const unique = [];
    for (const a of anomalies) {
        const hourKey = `${a.assetId}-${a.signalType}-${new Date(a.detectedAt).toISOString().slice(0, 13)}`;
        const existing = seen.get(hourKey);
        if (!existing || a.anomalyScore > existing.anomalyScore) {
            seen.set(hourKey, a);
        }
    }
    return Array.from(seen.values());
}

// POST /api/anomalies/detect — Run anomaly detection on recent telemetry
router.post('/detect', async (req, res) => {
    try {
        const rules = {};
        const ruleRecords = await req.prisma.rule.findMany();
        ruleRecords.forEach(r => { rules[r.key] = r.value; });

        const assets = await req.prisma.asset.findMany();
        let totalDetected = 0;

        for (const asset of assets) {
            const telemetry = await req.prisma.telemetry.findMany({
                where: { assetId: asset.id },
                orderBy: { timestamp: 'asc' },
            });

            // Group by signal type
            const bySignal = {};
            telemetry.forEach(t => {
                if (!bySignal[t.signalType]) bySignal[t.signalType] = [];
                bySignal[t.signalType].push(t);
            });

            const anomalies = detectAnomalies(bySignal, rules);

            // Save to DB
            if (anomalies.length > 0) {
                await req.prisma.anomaly.createMany({ data: anomalies });
                totalDetected += anomalies.length;

                // Generate alerts for severe anomalies (score > 3)
                const severe = anomalies.filter(a => a.anomalyScore > 3);
                for (const s of severe) {
                    await req.prisma.alert.create({
                        data: {
                            assetId: s.assetId,
                            title: `Anomaly detected: ${s.description.slice(0, 80)}`,
                            severity: s.anomalyScore > 5 ? 'critical' : 'warning',
                            status: 'Open',
                        }
                    });
                }
            }
        }

        res.json({ detected: totalDetected });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/anomalies — List anomalies
router.get('/', async (req, res) => {
    try {
        const { assetId, limit = 50 } = req.query;
        const where = {};
        if (assetId) where.assetId = parseInt(assetId);

        const anomalies = await req.prisma.anomaly.findMany({
            where,
            include: { asset: { select: { name: true, assetType: { select: { name: true } } } } },
            orderBy: { detectedAt: 'desc' },
            take: parseInt(limit),
        });
        res.json(anomalies);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
