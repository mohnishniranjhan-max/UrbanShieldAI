import { useEffect, useState } from 'react';
import { Bell, CheckCircle, Eye, AlertTriangle } from 'lucide-react';
import api from '../lib/api';
import { useTranslation } from 'react-i18next';

export default function Alerts() {
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('');
    const [stats, setStats] = useState({});
    const { t } = useTranslation();

    useEffect(() => { loadAlerts(); loadStats(); }, [statusFilter]);

    async function loadAlerts() {
        setLoading(true);
        try {
            const params = {};
            if (statusFilter) params.status = statusFilter;
            const { data } = await api.get('/alerts', { params });
            setAlerts(data.data);
        } catch (e) { console.error(e); }
        setLoading(false);
    }

    async function loadStats() {
        try { const { data } = await api.get('/alerts/stats'); setStats(data); } catch (e) { }
    }

    async function updateStatus(id, status) {
        try { await api.put(`/alerts/${id}`, { status }); loadAlerts(); loadStats(); } catch (e) { }
    }

    const statCards = [
        { label: t('alerts.open'), value: stats.open || 0, icon: AlertTriangle, color: 'var(--danger)', bg: 'var(--danger-soft)' },
        { label: t('alerts.acknowledged'), value: stats.acknowledged || 0, icon: Eye, color: 'var(--warning)', bg: 'var(--warning-soft)' },
        { label: t('alerts.resolved'), value: stats.resolved || 0, icon: CheckCircle, color: 'var(--success)', bg: 'var(--success-soft)' },
    ];

    return (
        <div className="space-y-5 animate-in">
            <div className="page-header">
                <h1>{t('alerts.title')}</h1>
                <p>{t('alerts.subtitle')}</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {statCards.map(s => (
                    <div key={s.label} className="metric-card">
                        <div className="metric-icon" style={{ background: s.bg }}>
                            <s.icon style={{ width: 18, height: 18, color: s.color }} />
                        </div>
                        <div>
                            <div className="metric-value">{s.value}</div>
                            <div className="metric-label">{s.label}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filter pills */}
            <div className="flex gap-2 flex-wrap">
                {[
                    { key: '', label: t('alerts.all') },
                    { key: 'Open', label: t('alerts.open') },
                    { key: 'Acknowledged', label: t('alerts.acknowledged') },
                    { key: 'Resolved', label: t('alerts.resolved') },
                ].map(s => (
                    <button key={s.key} onClick={() => setStatusFilter(s.key)}
                        className={`filter-pill ${statusFilter === s.key ? 'active' : ''}`}>
                        {s.label}
                    </button>
                ))}
            </div>

            {/* Alert list */}
            <div className="card overflow-hidden">
                {loading ? (
                    <div className="p-5 space-y-3">{[1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton h-14" />)}</div>
                ) : alerts.length === 0 ? (
                    <div className="empty-state"><Bell style={{ width: 40, height: 40 }} /><p>{t('alerts.noAlerts')}</p></div>
                ) : (
                    <div className="divide-y" style={{ borderColor: 'var(--border-secondary)' }}>
                        {alerts.map(a => (
                            <div key={a.id} className="flex items-center gap-4 px-5 py-3.5 transition-colors" style={{ cursor: 'default' }}
                                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                <div className={`dot flex-shrink-0 ${a.severity === 'critical' ? 'dot-danger dot-pulse' : 'dot-warning'}`} />
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{a.title}</p>
                                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                                        {a.asset?.name} · {a.severity} · {new Date(a.createdAt).toLocaleString()}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                    <span className={`badge ${a.status === 'Open' ? 'badge-danger' : a.status === 'Acknowledged' ? 'badge-warning' : 'badge-success'}`}>
                                        {a.status}
                                    </span>
                                    {a.status === 'Open' && (
                                        <button onClick={() => updateStatus(a.id, 'Acknowledged')} className="btn btn-secondary btn-sm">{t('alerts.acknowledge')}</button>
                                    )}
                                    {a.status === 'Acknowledged' && (
                                        <button onClick={() => updateStatus(a.id, 'Resolved')} className="btn btn-primary btn-sm">{t('alerts.resolve')}</button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
