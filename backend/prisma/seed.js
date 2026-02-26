import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ─── Helpers ────────────────────────────────────────────────────────────
function rand(min, max) { return Math.random() * (max - min) + min; }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function daysAgo(d) { return new Date(Date.now() - d * 86400000); }
function gaussRand(mean, std) {
    const u1 = Math.random();
    const u2 = Math.random();
    return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// ─── City coordinates (Delhi NCR area) ───────────────────────────────
const WARDS = ['Ward A1', 'Ward A2', 'Ward B1', 'Ward B2', 'Ward C1', 'Ward C2', 'Ward D1', 'Ward D2'];
const CENTER = { lat: 28.6139, lng: 77.2090 };

function randomCoord() {
    return {
        lat: CENTER.lat + rand(-0.08, 0.08),
        lng: CENTER.lng + rand(-0.08, 0.08),
    };
}

async function main() {
    console.log('🌱 Seeding UrbanShield AI database...\n');

    // Clean up existing data
    await prisma.anomaly.deleteMany();
    await prisma.alert.deleteMany();
    await prisma.healthSnapshot.deleteMany();
    await prisma.telemetry.deleteMany();
    await prisma.event.deleteMany();
    await prisma.asset.deleteMany();
    await prisma.assetType.deleteMany();
    await prisma.rule.deleteMany();
    await prisma.user.deleteMany();

    // ─── 1. Create Admin User ──────────────────────────────────────────
    console.log('👤 Creating admin user...');
    const hashedPw = await bcrypt.hash('admin123', 10);
    await prisma.user.create({
        data: { email: 'admin@urbanshield.ai', password: hashedPw, name: 'Admin', role: 'admin' }
    });

    // ─── 2. Create Asset Types ─────────────────────────────────────────
    console.log('🏗️ Creating asset types...');
    const roadType = await prisma.assetType.create({ data: { name: 'Roads', description: 'Road segments and highways' } });
    const waterType = await prisma.assetType.create({ data: { name: 'Water Pipelines', description: 'Water supply and drainage pipelines' } });
    const lightType = await prisma.assetType.create({ data: { name: 'Streetlights', description: 'Street lighting fixtures' } });

    // ─── 3. Create Assets ──────────────────────────────────────────────
    console.log('📦 Creating 50 assets...');
    const roadNames = [
        'MG Road Segment A', 'MG Road Segment B', 'NH-48 Overpass', 'Ring Road Section 12',
        'Outer Ring Junction', 'Connaught Place Road', 'ITO Flyover', 'Rajpath Boulevard',
        'Mathura Road Exit', 'Janpath Connector', 'Vikas Marg Section 3', 'GT Road Crossing',
        'Lajpat Nagar Link Road', 'Dwarka Expressway Seg-7', 'Noida Link Road Section 4',
        'Minto Road Bridge', 'Ashram Chowk Connector'
    ];
    const pipeNames = [
        'Pipeline Zone-1 Main', 'Pipeline Zone-2 Branch', 'Pipeline Zone-3 Trunk',
        'Old City Water Main', 'Industrial Zone Supply', 'Residential Block-A Pipe',
        'Treatment Plant Outflow', 'Reservoir Feed Line', 'Pipeline Zone-4 Extension',
        'South Delhi Trunk Main', 'East Grid Distribution', 'Yamuna Canal Junction',
        'Sewage Trunk Line North', 'Rainwater Parallel Line', 'Pipeline Zone-5 Branch',
        'West District Main'
    ];
    const lightNames = [
        'LED Cluster CP-01', 'Solar Light Array Park-7', 'Highway Lamp Post NH48-22',
        'Smart Light Grid ITO', 'Heritage Light Series Chandni', 'LED Array Dwarka-15',
        'Solar Light Row Saket', 'Smart Pole Nehru Place-3', 'LED Cluster Lajpat-8',
        'Highway Lamp Post OR-45', 'Smart Light Grid Vasant-2', 'LED Array Janakpuri-6',
        'Solar Light Row Rohini-12', 'Heritage Light Khan Market', 'Smart Pole Connaught-9',
        'LED Cluster Pitampura-4', 'Highway Lamp Sector-22'
    ];

    const assetData = [];
    const critLevels = ['Low', 'Medium', 'High'];

    for (const name of roadNames) {
        const c = randomCoord();
        assetData.push({
            name, assetTypeId: roadType.id,
            latitude: c.lat, longitude: c.lng,
            ward: pick(WARDS),
            installDate: daysAgo(randInt(90, 1800)),
            criticalityLevel: pick(critLevels),
            metadata: { lanes: randInt(2, 6), surfaceType: pick(['asphalt', 'concrete', 'gravel']), lengthKm: rand(0.5, 5).toFixed(1) }
        });
    }
    for (const name of pipeNames) {
        const c = randomCoord();
        assetData.push({
            name, assetTypeId: waterType.id,
            latitude: c.lat, longitude: c.lng,
            ward: pick(WARDS),
            installDate: daysAgo(randInt(180, 2500)),
            criticalityLevel: pick(critLevels),
            metadata: { diameterMm: pick([150, 200, 300, 500, 800]), material: pick(['PVC', 'steel', 'concrete', 'HDPE']), pressureBar: rand(2, 8).toFixed(1) }
        });
    }
    for (const name of lightNames) {
        const c = randomCoord();
        assetData.push({
            name, assetTypeId: lightType.id,
            latitude: c.lat, longitude: c.lng,
            ward: pick(WARDS),
            installDate: daysAgo(randInt(60, 1200)),
            criticalityLevel: pick(critLevels),
            metadata: { wattage: pick([50, 100, 150, 200]), type: pick(['LED', 'Solar', 'Smart']), poleMaterial: pick(['steel', 'aluminum', 'fiberglass']) }
        });
    }

    const assets = [];
    for (const d of assetData) {
        assets.push(await prisma.asset.create({ data: d }));
    }
    console.log(`  Created ${assets.length} assets`);

    // ─── 4. Generate Telemetry ──────────────────────────────────────────
    console.log('📊 Generating telemetry data...');
    const signalTypes = {
        Roads: ['surface_roughness', 'traffic_load', 'crack_index'],
        'Water Pipelines': ['pressure', 'flow_rate', 'leak_index'],
        Streetlights: ['power_consumption', 'luminosity', 'uptime_pct'],
    };
    const signalNormals = {
        surface_roughness: { mean: 3.5, std: 0.8 },
        traffic_load: { mean: 70, std: 15 },
        crack_index: { mean: 2.0, std: 0.5 },
        pressure: { mean: 5.0, std: 1.0 },
        flow_rate: { mean: 120, std: 20 },
        leak_index: { mean: 0.5, std: 0.3 },
        power_consumption: { mean: 100, std: 15 },
        luminosity: { mean: 800, std: 100 },
        uptime_pct: { mean: 95, std: 3 },
    };

    let telemetryCount = 0;
    for (const asset of assets) {
        const typeName = assetData.find(a => a.name === asset.name)?.assetTypeId === roadType.id ? 'Roads'
            : assetData.find(a => a.name === asset.name)?.assetTypeId === waterType.id ? 'Water Pipelines'
                : 'Streetlights';
        const signals = signalTypes[typeName];

        const batch = [];
        for (const sig of signals) {
            const normal = signalNormals[sig];
            // Generate 60 days of readings (4 readings per day)
            for (let d = 60; d >= 0; d--) {
                for (let h = 0; h < 4; h++) {
                    let value = gaussRand(normal.mean, normal.std);

                    // Inject anomalies for some assets (every 5th asset gets spikes)
                    if (asset.id % 5 === 0 && d < 10 && h === 2) {
                        value = normal.mean + normal.std * rand(3, 6); // Spike
                    }
                    // Every 7th asset gets drops
                    if (asset.id % 7 === 0 && d < 7 && h === 0) {
                        value = normal.mean - normal.std * rand(2, 4); // Drop
                    }

                    value = Math.max(0, Math.round(value * 100) / 100);

                    batch.push({
                        assetId: asset.id,
                        signalType: sig,
                        value,
                        timestamp: new Date(Date.now() - d * 86400000 + h * 6 * 3600000),
                    });
                }
            }
        }

        // Insert in chunks of 500
        for (let i = 0; i < batch.length; i += 500) {
            await prisma.telemetry.createMany({ data: batch.slice(i, i + 500) });
        }
        telemetryCount += batch.length;
    }
    console.log(`  Generated ${telemetryCount} telemetry records`);

    // ─── 5. Generate Events ─────────────────────────────────────────────
    console.log('📋 Generating events...');
    let eventCount = 0;
    for (const asset of assets) {
        const numEvents = randInt(3, 15);
        // Ensure most assets have recent maintenance (70% chance)
        const hasRecentMaint = Math.random() < 0.7;
        if (hasRecentMaint) {
            await prisma.event.create({
                data: {
                    assetId: asset.id,
                    eventType: 'maintenance',
                    severity: 'medium',
                    description: pick(['Patch repair done', 'Pipe section replaced', 'Bulb replacement', 'Full resurfacing', 'Valve replacement', 'Electrical fix']),
                    timestamp: daysAgo(randInt(1, 25)),
                }
            });
            eventCount++;
        }
        for (let i = 0; i < numEvents; i++) {
            // Weight toward inspections and maintenance, fewer complaints
            const type = pick(['complaint', 'inspection', 'inspection', 'maintenance', 'maintenance', 'maintenance']);
            await prisma.event.create({
                data: {
                    assetId: asset.id,
                    eventType: type,
                    severity: pick(['low', 'medium', 'high', 'critical']),
                    description: type === 'complaint'
                        ? pick(['Pothole reported', 'Water leakage observed', 'Light not working', 'Road surface cracking', 'Low water pressure', 'Flickering light'])
                        : type === 'inspection'
                            ? pick(['Routine inspection completed', 'Quarterly check', 'Emergency inspection', 'Post-storm inspection'])
                            : pick(['Patch repair done', 'Pipe section replaced', 'Bulb replacement', 'Full resurfacing', 'Valve replacement', 'Electrical fix']),
                    timestamp: daysAgo(randInt(1, 90)),
                }
            });
            eventCount++;
        }
    }
    console.log(`  Generated ${eventCount} events`);

    // ─── 6. Create Rules ────────────────────────────────────────────────
    console.log('⚙️ Creating rules...');
    const defaultRules = [
        { key: 'age_weight', value: 1.0, description: 'Health penalty per year of age', category: 'Health Scoring' },
        { key: 'maintenance_weight', value: 1.5, description: 'Health penalty per 30 days without maintenance', category: 'Health Scoring' },
        { key: 'complaint_weight', value: 3.0, description: 'Health penalty per complaint in last 30 days', category: 'Health Scoring' },
        { key: 'telemetry_weight', value: 0.3, description: 'Health penalty multiplier for telemetry CV', category: 'Health Scoring' },
        { key: 'criticality_low', value: 1.0, description: 'Criticality multiplier for Low assets', category: 'Health Scoring' },
        { key: 'criticality_medium', value: 1.0, description: 'Criticality multiplier for Medium assets', category: 'Health Scoring' },
        { key: 'criticality_high', value: 1.2, description: 'Criticality multiplier for High assets', category: 'Health Scoring' },
        { key: 'good_threshold', value: 80, description: 'Min score for Good status', category: 'Health Scoring' },
        { key: 'warning_threshold', value: 50, description: 'Min score for Warning status', category: 'Health Scoring' },
        { key: 'zscore_threshold', value: 2.5, description: 'Z-score threshold for anomaly detection', category: 'Anomaly Detection' },
        { key: 'spike_threshold', value: 30, description: 'Percent change threshold for spike/drop detection', category: 'Anomaly Detection' },
        { key: 'rolling_threshold', value: 25, description: 'Percent deviation from rolling mean', category: 'Anomaly Detection' },
        { key: 'priority_criticality_low', value: 1.0, description: 'Priority weight for Low criticality', category: 'Priority Engine' },
        { key: 'priority_criticality_medium', value: 1.5, description: 'Priority weight for Medium criticality', category: 'Priority Engine' },
        { key: 'priority_criticality_high', value: 2.5, description: 'Priority weight for High criticality', category: 'Priority Engine' },
        { key: 'population_factor', value: 1.2, description: 'Population density factor for priority', category: 'Priority Engine' },
    ];

    for (const rule of defaultRules) {
        await prisma.rule.create({ data: rule });
    }

    // ─── 7. Compute Health Scores ───────────────────────────────────────
    console.log('🧠 Computing health scores...');
    const rules = {};
    defaultRules.forEach(r => { rules[r.key] = r.value; });

    // Generate multiple snapshots over time for trend charts
    for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
        for (const asset of assets) {
            const telemetry = await prisma.telemetry.findMany({
                where: { assetId: asset.id, timestamp: { lte: daysAgo(dayOffset) } },
                orderBy: { timestamp: 'desc' },
                take: 100,
            });
            const events = await prisma.event.findMany({
                where: { assetId: asset.id, timestamp: { lte: daysAgo(dayOffset) } },
            });

            // Inline health computation
            let score = 100;
            const reasons = [];

            const ageYears = (daysAgo(dayOffset).getTime() - new Date(asset.installDate).getTime()) / (365.25 * 86400000);
            const agePenalty = ageYears * (rules.age_weight || 2);
            score -= agePenalty;
            if (agePenalty > 5) reasons.push({ factor: 'Age', detail: `${ageYears.toFixed(1)} years`, impact: -agePenalty.toFixed(1) });

            const maintEvents = events.filter(e => e.eventType === 'maintenance');
            let daysSinceMaint = 365;
            if (maintEvents.length > 0) {
                const lastMaint = new Date(Math.max(...maintEvents.map(e => new Date(e.timestamp).getTime())));
                daysSinceMaint = (daysAgo(dayOffset).getTime() - lastMaint.getTime()) / 86400000;
            }
            const maintPenalty = (daysSinceMaint / 30) * (rules.maintenance_weight || 3);
            score -= maintPenalty;
            if (maintPenalty > 5) reasons.push({ factor: 'Maintenance', detail: `${Math.round(daysSinceMaint)} days`, impact: -maintPenalty.toFixed(1) });

            const thirtyDaysAgo = new Date(daysAgo(dayOffset).getTime() - 30 * 86400000);
            const complaints = events.filter(e => e.eventType === 'complaint' && new Date(e.timestamp) > thirtyDaysAgo);
            const complaintPenalty = complaints.length * (rules.complaint_weight || 5);
            score -= complaintPenalty;
            if (complaints.length > 0) reasons.push({ factor: 'Complaints', detail: `${complaints.length}`, impact: -complaintPenalty.toFixed(1) });

            if (telemetry.length > 5) {
                const vals = telemetry.map(t => t.value);
                const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
                const std = Math.sqrt(vals.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / vals.length);
                const cv = mean !== 0 ? (std / Math.abs(mean)) * 100 : 0;
                const telPenalty = cv * (rules.telemetry_weight || 0.5);
                score -= telPenalty;
                if (telPenalty > 3) reasons.push({ factor: 'Telemetry', detail: `CV ${cv.toFixed(1)}%`, impact: -telPenalty.toFixed(1) });
            }

            const cMult = { Low: 1.0, Medium: 1.0, High: 1.2 };
            const m = cMult[asset.criticalityLevel] || 1.0;
            if (m !== 1.0) score *= (2 - m);

            score = Math.max(0, Math.min(100, Math.round(score * 10) / 10));
            let state = score >= 80 ? 'Good' : score >= 50 ? 'Warning' : 'Critical';

            await prisma.healthSnapshot.create({
                data: {
                    assetId: asset.id,
                    score,
                    state,
                    reasons,
                    computedAt: daysAgo(dayOffset),
                }
            });
        }
    }

    // ─── 8. Generate some alerts ────────────────────────────────────────
    console.log('🚨 Creating alerts...');
    const criticalAssets = assets.filter((_, i) => i % 3 === 0);
    let alertCount = 0;
    for (const asset of criticalAssets) {
        const numAlerts = randInt(1, 3);
        for (let i = 0; i < numAlerts; i++) {
            await prisma.alert.create({
                data: {
                    assetId: asset.id,
                    title: pick([
                        'Critical health score detected',
                        'Anomalous telemetry reading',
                        'Multiple complaints received',
                        'Maintenance overdue',
                        'Sensor malfunction suspected',
                        'Sudden performance degradation',
                    ]),
                    severity: pick(['warning', 'critical']),
                    status: pick(['Open', 'Open', 'Open', 'Acknowledged']),
                    createdAt: daysAgo(randInt(0, 14)),
                }
            });
            alertCount++;
        }
    }
    console.log(`  Created ${alertCount} alerts`);

    console.log('\n✅ Seed complete!');
    console.log('  📧 Login: admin@urbanshield.ai');
    console.log('  🔑 Password: admin123\n');

    await prisma.$disconnect();
}

main().catch(e => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
});
