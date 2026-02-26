import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import api from '../lib/api';
import { useTranslation } from 'react-i18next';

export default function Priority() {
    const [ranked, setRanked] = useState([]);
    const [loading, setLoading] = useState(true);
    const { t } = useTranslation();

    useEffect(() => {
        api.get('/priority/ranked', { params: { limit: 20 } })
            .then(r => { setRanked(r.data); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    const chartData = ranked.slice(0, 10).map(a => ({
        name: a.name.length > 22 ? a.name.slice(0, 20) + '…' : a.name,
        priority: a.priorityScore,
        state: a.state,
    }));

    const barColor = (state) => state === 'Critical' ? 'var(--danger)' : state === 'Warning' ? 'var(--warning)' : 'var(--success)';

    return (
        <div className="space-y-5 animate-in">
            <div className="page-header">
                <h1>{t('priority.title')}</h1>
                <p>{t('priority.subtitle')}</p>
            </div>

            {/* Chart */}
            <div className="card">
                <div className="card-header"><h3>{t('priority.topScores')}</h3></div>
                <div className="card-body" style={{ paddingTop: 8 }}>
                    <div style={{ height: 300 }}>
                        {loading ? <div className="skeleton h-full" /> : (
                            <ResponsiveContainer>
                                <BarChart data={chartData} layout="vertical" margin={{ left: 130 }}>
                                    <CartesianGrid stroke="var(--border-secondary)" strokeDasharray="3 3" />
                                    <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} />
                                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} width={120} />
                                    <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', fontSize: '12px' }} />
                                    <Bar dataKey="priority" radius={[0, 4, 4, 0]} barSize={18}>
                                        {chartData.map((e, i) => <Cell key={i} fill={barColor(e.state)} fillOpacity={0.75} />)}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="card overflow-hidden">
                <div className="card-header"><h3>{t('priority.rankedList')}</h3></div>
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead><tr>
                            <th>{t('priority.rank')}</th><th>{t('priority.asset')}</th><th>{t('priority.type')}</th><th>{t('priority.ward')}</th><th>{t('priority.health')}</th><th>{t('priority.criticality')}</th><th>{t('priority.complaints')}</th><th>{t('priority.priorityScore')}</th>
                        </tr></thead>
                        <tbody>
                            {loading ? (
                                [1, 2, 3, 4, 5].map(i => <tr key={i}><td colSpan={8}><div className="skeleton h-8" /></td></tr>)
                            ) : (
                                ranked.map((a, i) => (
                                    <tr key={a.assetId}>
                                        <td className="font-medium" style={{ color: 'var(--text-tertiary)' }}>{i + 1}</td>
                                        <td><Link to={`/assets/${a.assetId}`} className="font-medium" style={{ color: 'var(--text-link)' }}>{a.name}</Link></td>
                                        <td>{a.assetType}</td>
                                        <td>{a.ward}</td>
                                        <td className="font-semibold" style={{ color: barColor(a.state) }}>{a.healthScore}</td>
                                        <td><span className={`badge ${a.criticalityLevel === 'High' ? 'badge-danger' : a.criticalityLevel === 'Medium' ? 'badge-warning' : 'badge-success'}`}>{a.criticalityLevel}</span></td>
                                        <td>{a.complaints}</td>
                                        <td><span className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{a.priorityScore}</span></td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
