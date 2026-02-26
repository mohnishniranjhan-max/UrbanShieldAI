import { useState } from 'react';
import { Wallet, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import api from '../lib/api';
import { useTranslation } from 'react-i18next';

export default function BudgetSimulator() {
    const [budget, setBudget] = useState(500000);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const { t } = useTranslation();

    async function simulate() {
        setLoading(true);
        try { const { data } = await api.post('/budget/simulate', { budget }); setResult(data); } catch (e) { alert(e.response?.data?.error || 'Failed'); }
        setLoading(false);
    }

    const comparison = result?.selected?.slice(0, 8).map(a => ({
        name: a.name.length > 18 ? a.name.slice(0, 16) + '…' : a.name,
        before: a.currentScore,
        after: a.projectedScore,
    })) || [];

    const presets = [
        { label: '₹2L', value: 200000 },
        { label: '₹5L', value: 500000 },
        { label: '₹10L', value: 1000000 },
        { label: '₹20L', value: 2000000 },
    ];

    return (
        <div className="space-y-5 animate-in">
            <div className="page-header">
                <h1>{t('budget.title')}</h1>
                <p>{t('budget.subtitle')}</p>
            </div>

            {/* Input */}
            <div className="card card-body">
                <div className="flex flex-wrap items-end gap-4">
                    <div className="flex-1 min-w-[220px]">
                        <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('budget.availableBudget')}</label>
                        <input type="number" value={budget} onChange={e => setBudget(parseFloat(e.target.value) || 0)}
                            className="input text-base font-semibold" />
                    </div>
                    <div className="flex gap-1.5">
                        {presets.map(p => (
                            <button key={p.value} onClick={() => setBudget(p.value)}
                                className={`filter-pill ${budget === p.value ? 'active' : ''}`}>
                                {p.label}
                            </button>
                        ))}
                    </div>
                    <button onClick={simulate} disabled={loading} className="btn btn-primary btn-lg">
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Wallet style={{ width: 15, height: 15 }} /> {t('budget.runSimulation')}</>}
                    </button>
                </div>
            </div>

            {result && (
                <>
                    {/* Summary */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            { label: t('budget.assetsRepaired'), value: `${result.summary.assetsRepaired}/${result.summary.totalCandidates}`, color: 'var(--accent-primary)' },
                            { label: t('budget.riskReduction'), value: `${result.summary.riskReductionPct}%`, color: 'var(--success)' },
                            { label: t('budget.budgetUsed'), value: `₹${(result.totalCost / 1000).toFixed(0)}K`, sub: t('budget.utilized', { pct: result.summary.budgetUtilization }), color: 'var(--text-primary)' },
                            { label: t('budget.avgHealthImpact'), value: null, color: null },
                        ].map((s, i) => (
                            <div key={i} className="card card-body">
                                <div className="text-[10px] font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-tertiary)' }}>{s.label}</div>
                                {s.value ? (
                                    <div className="text-xl font-bold" style={{ color: s.color }}>{s.value}</div>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <span className="text-lg font-bold" style={{ color: 'var(--warning)' }}>{result.summary.avgHealthBefore}</span>
                                        <ArrowRight style={{ width: 14, height: 14, color: 'var(--text-tertiary)' }} />
                                        <span className="text-lg font-bold" style={{ color: 'var(--success)' }}>{result.summary.avgHealthAfter}</span>
                                    </div>
                                )}
                                {s.sub && <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{s.sub}</div>}
                            </div>
                        ))}
                    </div>

                    {/* Comparison Chart */}
                    {comparison.length > 0 && (
                        <div className="card">
                            <div className="card-header"><h3>{t('budget.beforeVsAfter')}</h3></div>
                            <div className="card-body" style={{ paddingTop: 8 }}>
                                <div style={{ height: 280 }}>
                                    <ResponsiveContainer>
                                        <BarChart data={comparison} barGap={3}>
                                            <CartesianGrid stroke="var(--border-secondary)" strokeDasharray="3 3" />
                                            <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} />
                                            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} />
                                            <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-primary)', borderRadius: 'var(--radius-md)', fontSize: '12px' }} />
                                            <Legend wrapperStyle={{ fontSize: '11px' }} />
                                            <Bar dataKey="before" name="Before" fill="var(--danger)" fillOpacity={0.5} radius={[3, 3, 0, 0]} barSize={16} />
                                            <Bar dataKey="after" name="After" fill="var(--success)" fillOpacity={0.7} radius={[3, 3, 0, 0]} barSize={16} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Selected table */}
                    <div className="card overflow-hidden">
                        <div className="card-header">
                            <h3>{t('budget.selectedForRepair', { count: result.selected.length })}</h3>
                            <span className="badge badge-success"><CheckCircle style={{ width: 10, height: 10 }} /> {t('budget.optimized')}</span>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="data-table">
                                <thead><tr>
                                    <th>{t('budget.asset')}</th><th>{t('budget.type')}</th><th>{t('budget.current')}</th><th>{t('budget.projected')}</th><th>{t('budget.cost')}</th><th>{t('budget.riskReductionCol')}</th>
                                </tr></thead>
                                <tbody>
                                    {result.selected.map(a => (
                                        <tr key={a.assetId}>
                                            <td className="font-medium" style={{ color: 'var(--text-primary)' }}>{a.name}</td>
                                            <td>{a.assetType}</td>
                                            <td className="font-semibold" style={{ color: 'var(--danger)' }}>{a.currentScore}</td>
                                            <td className="font-semibold" style={{ color: 'var(--success)' }}>{a.projectedScore}</td>
                                            <td>₹{(a.repairCost / 1000).toFixed(0)}K</td>
                                            <td><span className="font-medium" style={{ color: 'var(--success)' }}>+{a.riskReduction} pts</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
