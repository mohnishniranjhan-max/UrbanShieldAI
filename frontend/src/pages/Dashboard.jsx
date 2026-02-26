import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, AlertTriangle, Bell, Activity, ChevronRight } from 'lucide-react';
import {
    PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import api from '../lib/api';
import { useTranslation } from 'react-i18next';

export default function Dashboard() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const { t } = useTranslation();

    useEffect(() => {
        api.get('/dashboard').then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
    }, []);

    if (loading) return (
        <div className="space-y-6 animate-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(i => <div key={i} className="metric-card"><div className="skeleton w-full h-16" /></div>)}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 card" style={{ height: 420 }}><div className="skeleton w-full h-full rounded-xl" /></div>
                <div className="card" style={{ height: 420 }}><div className="skeleton w-full h-full rounded-xl" /></div>
            </div>
        </div>
    );

    if (!data) return null;

    // Destructure matching backend API response structure
    const { kpis, mapAssets, top10Risk, recentAnomalies, healthDistribution, healthTrend, recentAlerts } = data;

    const total = kpis?.totalAssets || 0;
    const critical = kpis?.criticalAssets || 0;
    const warning = kpis?.warningAssets || 0;
    const alerts = kpis?.activeAlerts || 0;
    const good = total - critical - warning;

    const pieData = (healthDistribution || [
        { name: 'Good', value: good, color: 'var(--success)' },
        { name: 'Warning', value: warning, color: 'var(--warning)' },
        { name: 'Critical', value: critical, color: 'var(--danger)' },
    ]).filter(d => d.value > 0).map(d => ({ ...d, color: d.name === 'Good' ? 'var(--success)' : d.name === 'Warning' ? 'var(--warning)' : 'var(--danger)' }));

    const kpiCards = [
        { label: t('dashboard.totalAssets'), value: total, icon: Box, color: 'var(--accent-primary)', bg: 'var(--accent-soft)' },
        { label: t('dashboard.critical'), value: critical, icon: AlertTriangle, color: 'var(--danger)', bg: 'var(--danger-soft)', change: critical > 0 ? t('dashboard.needsAttention') : null },
        { label: t('dashboard.warning'), value: warning, icon: Activity, color: 'var(--warning)', bg: 'var(--warning-soft)' },
        { label: t('dashboard.activeAlerts'), value: alerts, icon: Bell, color: 'var(--info)', bg: 'var(--info-soft)' },
    ];

    // Normalize healthTrend data — backend uses avg_score, frontend expects avgScore
    const trendData = (healthTrend || []).map(d => ({ date: d.date, avgScore: parseFloat(d.avg_score || d.avgScore || 0) }));

    const pieLabels = {
        'Good': t('dashboard.good'),
        'Warning': t('dashboard.warning'),
        'Critical': t('dashboard.critical'),
    };

    return (
        <div className="space-y-5 animate-in">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {kpiCards.map(k => (
                    <div key={k.label} className="metric-card">
                        <div className="metric-icon" style={{ background: k.bg }}>
                            <k.icon style={{ width: 18, height: 18, color: k.color }} />
                        </div>
                        <div>
                            <div className="metric-value">{k.value}</div>
                            <div className="metric-label">{k.label}</div>
                            {k.change && (
                                <div className="text-[10px] font-medium mt-1" style={{ color: k.color }}>{k.change}</div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Map + Health Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 card">
                    <div className="card-header">
                        <h3>{t('dashboard.infrastructureMap')}</h3>
                        <span className="text-[11px] font-medium" style={{ color: 'var(--text-tertiary)' }}>{t('dashboard.delhiRegion')}</span>
                    </div>
                    <div style={{ height: 370 }}>
                        <MapContainer center={[28.6139, 77.2090]} zoom={11} style={{ height: '100%', width: '100%', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)' }} scrollWheelZoom={false}>
                            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution='&copy; OSM &amp; CartoDB' />
                            {(mapAssets || []).map(a => (
                                <CircleMarker key={a.id} center={[parseFloat(a.latitude), parseFloat(a.longitude)]} radius={6}
                                    pathOptions={{ fillColor: { Good: '#059669', Warning: '#d97706', Critical: '#dc2626' }[a.state] || '#06b6d4', fillOpacity: 0.85, color: '#0f172a', weight: 1.5 }}>
                                    <Popup><strong>{a.name}</strong><br />{a.state} — {t('dashboard.score')}: {a.score}</Popup>
                                </CircleMarker>
                            ))}
                        </MapContainer>
                    </div>
                </div>

                <div className="card flex flex-col">
                    <div className="card-header">
                        <h3>{t('dashboard.healthDistribution')}</h3>
                    </div>
                    <div className="flex-1 flex flex-col items-center justify-center p-6">
                        <div style={{ width: 180, height: 180 }}>
                            <ResponsiveContainer>
                                <PieChart>
                                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80}
                                        paddingAngle={3} dataKey="value" strokeWidth={0}>
                                        {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex flex-col gap-2.5 w-full mt-4 px-2">
                            {[
                                { label: t('dashboard.good'), value: good, color: 'var(--success)' },
                                { label: t('dashboard.warning'), value: warning, color: 'var(--warning)' },
                                { label: t('dashboard.critical'), value: critical, color: 'var(--danger)' },
                            ].map(s => (
                                <div key={s.label} className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-2.5 h-2.5 rounded-sm" style={{ background: s.color }} />
                                        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{s.label}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{s.value}</span>
                                        <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                                            ({total > 0 ? Math.round(s.value / total * 100) : 0}%)
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Health Trend + Top Risk Assets */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="card">
                    <div className="card-header">
                        <h3>{t('dashboard.healthTrend')}</h3>
                    </div>
                    <div className="card-body" style={{ paddingTop: 8 }}>
                        <div style={{ height: 240 }}>
                            <ResponsiveContainer>
                                <AreaChart data={trendData}>
                                    <defs>
                                        <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.15} />
                                            <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid stroke="var(--border-secondary)" strokeDasharray="3 3" />
                                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }}
                                        tickFormatter={v => new Date(v).toLocaleDateString('en', { month: 'short', day: 'numeric' })} />
                                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} />
                                    <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontSize: '12px' }} />
                                    <Area type="monotone" dataKey="avgScore" stroke="#06b6d4" strokeWidth={2} fill="url(#healthGrad)" dot={false} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3>{t('dashboard.highRiskAssets')}</h3>
                        <Link to="/priority" className="text-[11px] font-medium flex items-center gap-0.5" style={{ color: 'var(--accent-primary)' }}>
                            {t('dashboard.viewAll')} <ChevronRight style={{ width: 12, height: 12 }} />
                        </Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead><tr>
                                <th>{t('dashboard.asset')}</th><th>{t('dashboard.type')}</th><th>{t('dashboard.score')}</th><th>{t('dashboard.state')}</th>
                            </tr></thead>
                            <tbody>
                                {(top10Risk || []).slice(0, 8).map(a => (
                                    <tr key={a.id}>
                                        <td>
                                            <Link to={`/assets/${a.id}`} className="font-medium" style={{ color: 'var(--text-link)' }}>{a.name}</Link>
                                        </td>
                                        <td>{a.asset_type}</td>
                                        <td className="font-semibold" style={{ color: a.state === 'Critical' ? 'var(--danger)' : a.state === 'Warning' ? 'var(--warning)' : 'var(--success)' }}>{a.score}</td>
                                        <td><span className={`badge ${a.state === 'Critical' ? 'badge-danger' : a.state === 'Warning' ? 'badge-warning' : 'badge-success'}`}>{a.state}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Recent Anomalies + Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="card">
                    <div className="card-header">
                        <h3>{t('dashboard.recentAnomalies')}</h3>
                    </div>
                    <div className="divide-y" style={{ borderColor: 'var(--border-secondary)' }}>
                        {(recentAnomalies || []).slice(0, 5).map(a => (
                            <div key={a.id} className="flex items-start gap-3 px-5 py-3.5" style={{ borderColor: 'var(--border-secondary)' }}>
                                <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: 'var(--warning-soft)' }}>
                                    <AlertTriangle style={{ width: 13, height: 13, color: 'var(--warning)' }} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{a.description}</p>
                                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                                        {t('dashboard.score')}: {a.anomalyScore} · {a.signalType} · {new Date(a.detectedAt).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                        ))}
                        {(!recentAnomalies || recentAnomalies.length === 0) && (
                            <div className="empty-state py-8"><p>{t('dashboard.noAnomalies')}</p></div>
                        )}
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3>{t('dashboard.recentAlerts')}</h3>
                        <Link to="/alerts" className="text-[11px] font-medium flex items-center gap-0.5" style={{ color: 'var(--accent-primary)' }}>
                            {t('dashboard.viewAll')} <ChevronRight style={{ width: 12, height: 12 }} />
                        </Link>
                    </div>
                    <div className="divide-y" style={{ borderColor: 'var(--border-secondary)' }}>
                        {(recentAlerts || []).slice(0, 5).map(a => (
                            <div key={a.id} className="flex items-center gap-3 px-5 py-3.5" style={{ borderColor: 'var(--border-secondary)' }}>
                                <div className={`dot flex-shrink-0 ${a.severity === 'critical' ? 'dot-danger dot-pulse' : 'dot-warning'}`} />
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{a.title}</p>
                                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                                        {a.asset?.name} · {new Date(a.createdAt).toLocaleDateString()}
                                    </p>
                                </div>
                                <span className={`badge ${a.status === 'Open' ? 'badge-danger' : a.status === 'Acknowledged' ? 'badge-warning' : 'badge-success'}`}>
                                    {a.status}
                                </span>
                            </div>
                        ))}
                        {(!recentAlerts || recentAlerts.length === 0) && (
                            <div className="empty-state py-8"><p>{t('dashboard.noAlerts')}</p></div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
