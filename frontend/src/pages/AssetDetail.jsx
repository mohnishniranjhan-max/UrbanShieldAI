import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, AlertTriangle, Activity, Clock, Wrench } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import api from '../lib/api';
import { useTranslation } from 'react-i18next';
import AssetAnalytics from '../components/AssetAnalytics';

const stateMap = { Good: 'var(--success)', Warning: 'var(--warning)', Critical: 'var(--danger)' };

export default function AssetDetail() {
    const { id } = useParams();
    const [asset, setAsset] = useState(null);
    const [loading, setLoading] = useState(true);
    const { t } = useTranslation();

    useEffect(() => {
        api.get(`/assets/${id}`).then(r => { setAsset(r.data); setLoading(false); }).catch(() => setLoading(false));
    }, [id]);

    if (loading) return (
        <div className="space-y-5">
            <div className="skeleton h-8 w-64" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="card skeleton" style={{ height: 360 }} />
                <div className="lg:col-span-2 card skeleton" style={{ height: 360 }} />
            </div>
        </div>
    );
    if (!asset) return <div className="empty-state" style={{ paddingTop: 80 }}><p>{t('assetDetail.assetNotFound')}</p></div>;

    const snap = asset.healthSnapshots?.[0];
    const healthHistory = [...(asset.healthSnapshots || [])].reverse();
    const telemetryBySignal = {};
    asset.telemetry?.forEach(t2 => {
        if (!telemetryBySignal[t2.signalType]) telemetryBySignal[t2.signalType] = [];
        telemetryBySignal[t2.signalType].push(t2);
    });

    return (
        <div className="space-y-5 animate-in">
            {/* Breadcrumb + Header */}
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                <Link to="/assets" style={{ color: 'var(--text-link)' }}>{t('nav.assets')}</Link>
                <span>/</span>
                <span style={{ color: 'var(--text-secondary)' }}>{asset.name}</span>
            </div>

            <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{asset.name}</h1>
                        {snap && <span className={`badge ${snap.state === 'Good' ? 'badge-success' : snap.state === 'Warning' ? 'badge-warning' : 'badge-danger'}`}>{snap.state}</span>}
                    </div>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {asset.assetType?.name} · {asset.ward} · {asset.criticalityLevel} {t('assetDetail.criticality')}
                    </p>
                </div>
                <Link to="/assets" className="btn btn-secondary btn-sm">
                    <ArrowLeft style={{ width: 14, height: 14 }} /> {t('assetDetail.back')}
                </Link>
            </div>

            {/* Asset-Type Analytics */}
            <AssetAnalytics asset={asset} />

            {/* Score + Info + Map */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Score */}
                <div className="card card-body text-center">
                    <p className="text-xs font-medium uppercase tracking-wider mb-4" style={{ color: 'var(--text-tertiary)' }}>{t('assetDetail.healthScore')}</p>
                    <div className="relative w-28 h-28 mx-auto mb-4">
                        <svg className="-rotate-90 w-full h-full" viewBox="0 0 120 120">
                            <circle cx="60" cy="60" r="50" fill="none" stroke="var(--border-primary)" strokeWidth="8" />
                            <circle cx="60" cy="60" r="50" fill="none"
                                stroke={snap ? stateMap[snap.state] : 'var(--text-tertiary)'}
                                strokeWidth="8" strokeLinecap="round"
                                strokeDasharray={`${(snap?.score || 0) / 100 * 314} 314`} />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{snap?.score ?? '—'}</span>
                            <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>/ 100</span>
                        </div>
                    </div>
                    {snap?.reasons && Array.isArray(snap.reasons) && (
                        <div className="space-y-1.5 text-left">
                            {snap.reasons.map((r, i) => (
                                <div key={i} className="flex justify-between text-xs px-2 py-1.5 rounded-md" style={{ background: 'var(--bg-tertiary)' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>{r.factor}</span>
                                    <span className="font-medium" style={{ color: 'var(--danger)' }}>{r.impact}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Details */}
                <div className="card card-body space-y-4">
                    <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>{t('assetDetail.details')}</p>
                    {[
                        { icon: Calendar, label: t('assetDetail.installed'), value: new Date(asset.installDate).toLocaleDateString() },
                        { icon: MapPin, label: t('assetDetail.location'), value: `${asset.latitude.toFixed(4)}, ${asset.longitude.toFixed(4)}` },
                        { icon: Activity, label: t('assetDetail.telemetryPoints'), value: asset.telemetry?.length || 0 },
                        { icon: AlertTriangle, label: t('assetDetail.anomalies'), value: asset.anomalies?.length || 0 },
                        { icon: Clock, label: t('assetDetail.events'), value: asset.events?.length || 0 },
                    ].map(d => (
                        <div key={d.label} className="flex items-center gap-3">
                            <div className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: 'var(--accent-soft)' }}>
                                <d.icon style={{ width: 13, height: 13, color: 'var(--accent-primary)' }} />
                            </div>
                            <div>
                                <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>{d.label}</div>
                                <div className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{d.value}</div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Map */}
                <div className="card overflow-hidden">
                    <div className="card-header"><h3>{t('assetDetail.location')}</h3></div>
                    <div style={{ height: 260 }}>
                        <MapContainer center={[asset.latitude, asset.longitude]} zoom={14} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
                            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution='CartoDB' />
                            <CircleMarker center={[asset.latitude, asset.longitude]} radius={8}
                                pathOptions={{ fillColor: snap ? { Good: '#059669', Warning: '#d97706', Critical: '#dc2626' }[snap.state] : '#06b6d4', fillOpacity: 0.9, color: '#0f172a', weight: 2 }}>
                                <Popup>{asset.name}</Popup>
                            </CircleMarker>
                        </MapContainer>
                    </div>
                </div>
            </div>

            {/* Telemetry Charts */}
            {Object.entries(telemetryBySignal).map(([signal, readings]) => (
                <div key={signal} className="card">
                    <div className="card-header">
                        <h3>{signal.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</h3>
                        <span className="badge badge-neutral">{t('assetDetail.readings', { count: readings.length })}</span>
                    </div>
                    <div className="card-body" style={{ paddingTop: 8 }}>
                        <div style={{ height: 180 }}>
                            <ResponsiveContainer>
                                <LineChart data={readings.slice(-60)}>
                                    <CartesianGrid stroke="var(--border-secondary)" strokeDasharray="3 3" />
                                    <XAxis dataKey="timestamp" tick={{ fontSize: 9, fill: 'var(--text-tertiary)' }}
                                        tickFormatter={v => new Date(v).toLocaleDateString('en', { month: 'short', day: 'numeric' })} />
                                    <YAxis tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} />
                                    <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', fontSize: '12px' }} />
                                    <Line type="monotone" dataKey="value" stroke="#06b6d4" strokeWidth={1.5} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            ))}

            {/* Health History */}
            {healthHistory.length > 0 && (
                <div className="card">
                    <div className="card-header"><h3>{t('assetDetail.healthScoreHistory')}</h3></div>
                    <div className="card-body" style={{ paddingTop: 8 }}>
                        <div style={{ height: 200 }}>
                            <ResponsiveContainer>
                                <LineChart data={healthHistory}>
                                    <CartesianGrid stroke="var(--border-secondary)" strokeDasharray="3 3" />
                                    <XAxis dataKey="computedAt" tick={{ fontSize: 9, fill: 'var(--text-tertiary)' }}
                                        tickFormatter={v => new Date(v).toLocaleDateString('en', { month: 'short', day: 'numeric' })} />
                                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} />
                                    <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', fontSize: '12px' }} />
                                    <Line type="monotone" dataKey="score" stroke="var(--success)" strokeWidth={2} dot={{ fill: 'var(--success)', r: 3, strokeWidth: 0 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            )}

            {/* Anomalies + Events */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="card">
                    <div className="card-header"><h3>{t('assetDetail.anomalies')} ({asset.anomalies?.length || 0})</h3></div>
                    <div className="divide-y max-h-[300px] overflow-auto" style={{ borderColor: 'var(--border-secondary)' }}>
                        {(!asset.anomalies || asset.anomalies.length === 0) && <div className="empty-state py-8"><p>{t('assetDetail.noAnomalies')}</p></div>}
                        {asset.anomalies?.map(a => (
                            <div key={a.id} className="px-5 py-3">
                                <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{a.description}</p>
                                <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{t('dashboard.score')}: {a.anomalyScore} · {a.signalType} · {new Date(a.detectedAt).toLocaleString()}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="card">
                    <div className="card-header"><h3>{t('assetDetail.events')} ({asset.events?.length || 0})</h3></div>
                    <div className="divide-y max-h-[300px] overflow-auto" style={{ borderColor: 'var(--border-secondary)' }}>
                        {(!asset.events || asset.events.length === 0) && <div className="empty-state py-8"><p>{t('assetDetail.noEvents')}</p></div>}
                        {asset.events?.map(e => (
                            <div key={e.id} className="flex items-start gap-3 px-5 py-3">
                                <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5"
                                    style={{ background: e.eventType === 'complaint' ? 'var(--danger-soft)' : e.eventType === 'maintenance' ? 'var(--success-soft)' : 'var(--info-soft)' }}>
                                    {e.eventType === 'complaint' ? <AlertTriangle style={{ width: 13, height: 13, color: 'var(--danger)' }} /> :
                                        e.eventType === 'maintenance' ? <Wrench style={{ width: 13, height: 13, color: 'var(--success)' }} /> :
                                            <Activity style={{ width: 13, height: 13, color: 'var(--info)' }} />}
                                </div>
                                <div>
                                    <p className="text-xs font-medium capitalize" style={{ color: 'var(--text-primary)' }}>{e.eventType}</p>
                                    {e.description && <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{e.description}</p>}
                                    <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{e.severity} · {new Date(e.timestamp).toLocaleDateString()}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
