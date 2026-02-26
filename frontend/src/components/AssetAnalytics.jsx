import { useTranslation } from 'react-i18next';
import { Droplets, Thermometer, Wind, Gauge, Zap, Sun, CloudRain, AlertTriangle, Shield, Activity } from 'lucide-react';

// ── Helpers ──────────────────────────────────────────────────────────
function seededRandom(seed) {
    let s = seed;
    return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };
}

function getSimulatedWeather(assetId) {
    const rng = seededRandom(assetId * 7 + 42);
    const temp = Math.round(22 + rng() * 20);
    const humidity = Math.round(40 + rng() * 50);
    const rainfall = Math.round(rng() * 30 * 10) / 10;
    const windSpeed = Math.round(5 + rng() * 25);
    const conditions = ['Sunny', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Heavy Rain', 'Stormy'];
    const condIndex = Math.min(Math.floor(rng() * conditions.length), conditions.length - 1);
    return { temp, humidity, rainfall, windSpeed, condition: conditions[condIndex] };
}

function getAvgTelemetry(telemetry, signal) {
    const readings = (telemetry || []).filter(t => t.signalType === signal);
    if (readings.length === 0) return 0;
    return readings.reduce((s, r) => s + r.value, 0) / readings.length;
}

function getLatestTelemetry(telemetry, signal) {
    const readings = (telemetry || []).filter(t => t.signalType === signal);
    return readings.length > 0 ? readings[0].value : 0;
}

function getTelemetryStd(telemetry, signal) {
    const readings = (telemetry || []).filter(t => t.signalType === signal).map(t => t.value);
    if (readings.length < 2) return 0;
    const mean = readings.reduce((s, v) => s + v, 0) / readings.length;
    return Math.sqrt(readings.reduce((s, v) => s + (v - mean) ** 2, 0) / readings.length);
}

// ── Gauge Component ──────────────────────────────────────────────────
function RiskGauge({ value, label, color, max = 100 }) {
    const pct = Math.min(value / max * 100, 100);
    const circumference = 2 * Math.PI * 45;
    const dashOffset = circumference - (pct / 100) * circumference * 0.75;

    return (
        <div className="flex flex-col items-center">
            <div className="relative w-28 h-20 overflow-hidden">
                <svg viewBox="0 0 120 80" className="w-full h-full">
                    <path d="M 15 70 A 45 45 0 0 1 105 70" fill="none"
                        stroke="var(--border-primary)" strokeWidth="10" strokeLinecap="round" />
                    <path d="M 15 70 A 45 45 0 0 1 105 70" fill="none"
                        stroke={color} strokeWidth="10" strokeLinecap="round"
                        strokeDasharray={`${pct * 1.42} ${142}`}
                        style={{ transition: 'stroke-dasharray 0.8s ease' }} />
                </svg>
                <div className="absolute inset-0 flex items-end justify-center pb-0.5">
                    <span className="text-lg font-bold" style={{ color }}>{value}%</span>
                </div>
            </div>
            <p className="text-[10px] font-medium mt-1 uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>{label}</p>
        </div>
    );
}

// ── Metric Card ──────────────────────────────────────────────────────
function MetricCard({ icon: Icon, label, value, unit, color, bg }) {
    return (
        <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: bg || 'var(--bg-tertiary)' }}>
            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: color ? `${color}22` : 'var(--accent-soft)' }}>
                <Icon style={{ width: 16, height: 16, color: color || 'var(--accent-primary)' }} />
            </div>
            <div>
                <div className="text-[10px] uppercase tracking-wider font-medium" style={{ color: 'var(--text-tertiary)' }}>{label}</div>
                <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    {value} {unit && <span className="text-[10px] font-normal" style={{ color: 'var(--text-tertiary)' }}>{unit}</span>}
                </div>
            </div>
        </div>
    );
}

// ── Weather Panel ────────────────────────────────────────────────────
function WeatherPanel({ weather, t }) {
    const weatherIcon = weather.condition.includes('Rain') || weather.condition === 'Stormy' ? CloudRain : Sun;
    return (
        <div className="card">
            <div className="card-header">
                <div className="flex items-center gap-2">
                    <CloudRain style={{ width: 14, height: 14, color: 'var(--info)' }} />
                    <h3 style={{ margin: 0 }}>{t('analytics.weatherConditions')}</h3>
                </div>
                <span className="badge badge-neutral">{t('analytics.simulated')}</span>
            </div>
            <div className="card-body">
                <div className="flex items-center gap-4 mb-4 p-3 rounded-xl" style={{ background: 'var(--bg-tertiary)' }}>
                    <weatherIcon style={{ width: 32, height: 32, color: weather.condition.includes('Rain') ? 'var(--info)' : 'var(--warning)' }} />
                    <div>
                        <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{weather.condition}</div>
                        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{weather.temp}°C · {t('analytics.humidity')}: {weather.humidity}%</div>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <MetricCard icon={Thermometer} label={t('analytics.temperature')} value={weather.temp} unit="°C" color="#f59e0b" />
                    <MetricCard icon={Droplets} label={t('analytics.humidity')} value={weather.humidity} unit="%" color="#06b6d4" />
                    <MetricCard icon={CloudRain} label={t('analytics.rainfall')} value={weather.rainfall} unit="mm" color="#3b82f6" />
                    <MetricCard icon={Wind} label={t('analytics.windSpeed')} value={weather.windSpeed} unit="km/h" color="#8b5cf6" />
                </div>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════════════════
// PIPELINE ANALYTICS
// ═══════════════════════════════════════════════════════════════════════
function PipelineAnalytics({ asset, t }) {
    const meta = asset.metadata || {};
    const weather = getSimulatedWeather(asset.id);

    // Leak Risk Computation
    const leakIndex = getAvgTelemetry(asset.telemetry, 'leak_index');
    const pressure = getAvgTelemetry(asset.telemetry, 'pressure');
    const leakStd = getTelemetryStd(asset.telemetry, 'leak_index');
    const ageYears = (Date.now() - new Date(asset.installDate).getTime()) / (365.25 * 86400000);
    const materialRisk = { PVC: 0.6, HDPE: 0.4, steel: 0.7, concrete: 0.8 };
    const matFactor = materialRisk[meta.material] || 0.5;

    let leakRisk = Math.min(100, Math.round(
        (leakIndex * 20) + (ageYears * 2.5) + (matFactor * 15) + (leakStd * 10) + (pressure > 6 ? (pressure - 6) * 8 : 0)
        + (weather.rainfall > 15 ? 10 : 0)
    ));
    leakRisk = Math.max(0, Math.min(100, leakRisk));

    const leakColor = leakRisk > 70 ? 'var(--danger)' : leakRisk > 40 ? 'var(--warning)' : 'var(--success)';

    // Water Loss Estimation
    const flowRate = getAvgTelemetry(asset.telemetry, 'flow_rate');
    const flowStd = getTelemetryStd(asset.telemetry, 'flow_rate');
    const diameter = meta.diameterMm || 200;
    const lossFactor = (leakIndex * 0.8 + flowStd * 0.3) * (diameter / 300);
    const dailyLossLiters = Math.round(lossFactor * 120);
    const monthlyLossLiters = dailyLossLiters * 30;
    const costPerKL = 20;
    const monthlyCostLoss = Math.round(monthlyLossLiters / 1000 * costPerKL);

    // Corrosion risk from weather
    const corrosionRisk = Math.min(100, Math.round(
        (weather.humidity * 0.4) + (weather.temp > 35 ? 15 : 0) + (weather.rainfall > 10 ? 20 : 0) + (matFactor * 20)
    ));

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 mb-1">
                <Droplets style={{ width: 16, height: 16, color: 'var(--info)' }} />
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)', margin: 0 }}>{t('analytics.pipelineIntelligence')}</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Leak Risk */}
                <div className="card card-body text-center">
                    <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>{t('analytics.leakRisk')}</p>
                    <RiskGauge value={leakRisk} label={t('analytics.probability')} color={leakColor} />
                    <div className="mt-3 space-y-1.5">
                        {[
                            { label: t('analytics.pipeAge'), value: `${ageYears.toFixed(1)} yrs` },
                            { label: t('analytics.material'), value: meta.material || 'Unknown' },
                            { label: t('analytics.diameter'), value: `${diameter} mm` },
                            { label: t('analytics.avgPressure'), value: `${pressure.toFixed(1)} bar` },
                        ].map(r => (
                            <div key={r.label} className="flex justify-between text-[11px] px-2 py-1 rounded-md" style={{ background: 'var(--bg-tertiary)' }}>
                                <span style={{ color: 'var(--text-tertiary)' }}>{r.label}</span>
                                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{r.value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Water Loss */}
                <div className="card card-body">
                    <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>{t('analytics.waterLoss')}</p>
                    <div className="space-y-3">
                        <MetricCard icon={Droplets} label={t('analytics.dailyLoss')} value={dailyLossLiters.toLocaleString()} unit="L/day" color="#ef4444" />
                        <MetricCard icon={Activity} label={t('analytics.monthlyLoss')} value={(monthlyLossLiters / 1000).toFixed(1)} unit="KL/month" color="#f59e0b" />
                        <MetricCard icon={AlertTriangle} label={t('analytics.monthlyCost')} value={`₹${monthlyCostLoss}`} color="#dc2626" />
                        <div className="text-[10px] text-center mt-2 px-2 py-1.5 rounded-md" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>
                            {t('analytics.avgFlowRate')}: {flowRate.toFixed(1)} L/min · σ = {flowStd.toFixed(2)}
                        </div>
                    </div>
                </div>

                {/* Weather Impact */}
                <WeatherPanel weather={weather} t={t} />
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════════════════
// ROAD ANALYTICS
// ═══════════════════════════════════════════════════════════════════════
function RoadAnalytics({ asset, t }) {
    const meta = asset.metadata || {};
    const weather = getSimulatedWeather(asset.id);

    const roughness = getAvgTelemetry(asset.telemetry, 'surface_roughness');
    const crackIndex = getAvgTelemetry(asset.telemetry, 'crack_index');
    const trafficLoad = getAvgTelemetry(asset.telemetry, 'traffic_load');
    const ageYears = (Date.now() - new Date(asset.installDate).getTime()) / (365.25 * 86400000);

    const surfaceStrength = { asphalt: 0.7, concrete: 0.9, gravel: 0.4 };
    const surfFactor = surfaceStrength[meta.surfaceType] || 0.6;

    // Structural strength probability (100 = perfect)
    let strength = Math.round(
        100
        - (roughness * 6)
        - (crackIndex * 12)
        - (ageYears * 1.5)
        - (trafficLoad > 80 ? (trafficLoad - 80) * 0.8 : 0)
        + (surfFactor * 15)
        - (weather.rainfall > 15 ? 8 : 0)
        - (weather.temp > 40 ? 5 : 0)
    );
    strength = Math.max(0, Math.min(100, strength));

    const strengthColor = strength > 70 ? 'var(--success)' : strength > 40 ? 'var(--warning)' : 'var(--danger)';

    // Load capacity rating
    const lanes = meta.lanes || 2;
    const loadCapacity = Math.round(lanes * surfFactor * 30 * (strength / 100));

    // Degradation rate
    const degradationRate = Math.round((roughness * 2 + crackIndex * 5 + ageYears * 0.5) * 10) / 10;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 mb-1">
                <Shield style={{ width: 16, height: 16, color: 'var(--warning)' }} />
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)', margin: 0 }}>{t('analytics.roadIntelligence')}</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Strength */}
                <div className="card card-body text-center">
                    <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>{t('analytics.structuralStrength')}</p>
                    <RiskGauge value={strength} label={t('analytics.probability')} color={strengthColor} />
                    <div className="mt-3 space-y-1.5">
                        {[
                            { label: t('analytics.surfaceType'), value: meta.surfaceType || 'Unknown' },
                            { label: t('analytics.lanes'), value: lanes },
                            { label: t('analytics.roadLength'), value: `${meta.lengthKm || '?'} km` },
                            { label: t('analytics.avgRoughness'), value: roughness.toFixed(2) },
                            { label: t('analytics.crackIndex'), value: crackIndex.toFixed(2) },
                        ].map(r => (
                            <div key={r.label} className="flex justify-between text-[11px] px-2 py-1 rounded-md" style={{ background: 'var(--bg-tertiary)' }}>
                                <span style={{ color: 'var(--text-tertiary)' }}>{r.label}</span>
                                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{r.value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Traffic & Degradation */}
                <div className="card card-body">
                    <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>{t('analytics.loadAnalysis')}</p>
                    <div className="space-y-3">
                        <MetricCard icon={Activity} label={t('analytics.trafficLoad')} value={trafficLoad.toFixed(0)} unit="%" color="#f59e0b" />
                        <MetricCard icon={Gauge} label={t('analytics.loadCapacity')} value={loadCapacity} unit={t('analytics.tons')} color="#06b6d4" />
                        <MetricCard icon={AlertTriangle} label={t('analytics.degradationRate')} value={degradationRate} unit="/yr" color="#ef4444" />
                    </div>
                </div>

                {/* Weather */}
                <WeatherPanel weather={weather} t={t} />
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════════════════
// STREETLIGHT ANALYTICS
// ═══════════════════════════════════════════════════════════════════════
function StreetlightAnalytics({ asset, t }) {
    const meta = asset.metadata || {};

    const wattage = meta.wattage || 100;
    const voltage = 230;
    const current = Math.round((wattage / voltage) * 1000) / 1000;
    const powerFactor = 0.92;
    const apparentPower = Math.round(wattage / powerFactor);

    const powerConsumption = getLatestTelemetry(asset.telemetry, 'power_consumption');
    const luminosity = getLatestTelemetry(asset.telemetry, 'luminosity');
    const uptimePct = getAvgTelemetry(asset.telemetry, 'uptime_pct');

    // Daily energy (12h operation assumed)
    const dailyKwh = Math.round(wattage * 12 / 1000 * 100) / 100;
    const monthlyKwh = Math.round(dailyKwh * 30 * 100) / 100;
    const costPerKwh = 8;
    const monthlyCost = Math.round(monthlyKwh * costPerKwh);

    // Efficiency = luminosity per watt (lm/W)
    const efficiency = powerConsumption > 0 ? Math.round(luminosity / powerConsumption * 10) / 10 : 0;
    const efficiencyPct = Math.min(100, Math.round(efficiency / 12 * 100)); // LED max ~120 lm/W → 12 as reference
    const effColor = efficiencyPct > 70 ? 'var(--success)' : efficiencyPct > 40 ? 'var(--warning)' : 'var(--danger)';

    const lightType = meta.type || 'LED';

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 mb-1">
                <Zap style={{ width: 16, height: 16, color: '#eab308' }} />
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)', margin: 0 }}>{t('analytics.streetlightIntelligence')}</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Power Specs */}
                <div className="card card-body">
                    <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>{t('analytics.powerSpecs')}</p>
                    <div className="space-y-3">
                        <MetricCard icon={Zap} label={t('analytics.ratedPower')} value={wattage} unit="W" color="#eab308" />
                        <MetricCard icon={Activity} label={t('analytics.voltage')} value={voltage} unit="V" color="#06b6d4" />
                        <MetricCard icon={Gauge} label={t('analytics.current')} value={current.toFixed(2)} unit="A" color="#8b5cf6" />
                        <MetricCard icon={Zap} label={t('analytics.apparentPower')} value={apparentPower} unit="VA" color="#f59e0b" />
                    </div>
                </div>

                {/* Energy & Cost */}
                <div className="card card-body">
                    <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>{t('analytics.energyCost')}</p>
                    <div className="space-y-3">
                        <MetricCard icon={Sun} label={t('analytics.dailyEnergy')} value={dailyKwh} unit="kWh" color="#f59e0b" />
                        <MetricCard icon={Zap} label={t('analytics.monthlyEnergy')} value={monthlyKwh} unit="kWh" color="#06b6d4" />
                        <MetricCard icon={AlertTriangle} label={t('analytics.monthlyCost')} value={`₹${monthlyCost}`} color="#ef4444" />
                        <div className="text-[10px] text-center mt-2 px-2 py-1.5 rounded-md" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>
                            {t('analytics.lightType')}: {lightType} · {t('analytics.pole')}: {meta.poleMaterial || '—'}
                        </div>
                    </div>
                </div>

                {/* Efficiency & Uptime */}
                <div className="card card-body text-center">
                    <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>{t('analytics.efficiencyRating')}</p>
                    <RiskGauge value={efficiencyPct} label={t('analytics.efficiency')} color={effColor} />
                    <div className="mt-3 space-y-1.5">
                        {[
                            { label: t('analytics.lumensPerWatt'), value: `${efficiency} lm/W` },
                            { label: t('analytics.luminosity'), value: `${luminosity.toFixed(0)} lm` },
                            { label: t('analytics.actualPower'), value: `${powerConsumption.toFixed(1)} W` },
                            { label: t('analytics.uptime'), value: `${uptimePct.toFixed(1)}%` },
                        ].map(r => (
                            <div key={r.label} className="flex justify-between text-[11px] px-2 py-1 rounded-md" style={{ background: 'var(--bg-tertiary)' }}>
                                <span style={{ color: 'var(--text-tertiary)' }}>{r.label}</span>
                                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{r.value}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════════════════════════════
export default function AssetAnalytics({ asset }) {
    const { t } = useTranslation();
    const typeName = asset.assetType?.name;

    if (typeName === 'Water Pipelines') return <PipelineAnalytics asset={asset} t={t} />;
    if (typeName === 'Roads') return <RoadAnalytics asset={asset} t={t} />;
    if (typeName === 'Streetlights') return <StreetlightAnalytics asset={asset} t={t} />;

    return null;
}
