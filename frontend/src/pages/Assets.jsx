import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Box, ChevronRight, X } from 'lucide-react';
import api from '../lib/api';
import { useTranslation } from 'react-i18next';

export default function Assets() {
    const [assets, setAssets] = useState([]);
    const [types, setTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [critFilter, setCritFilter] = useState('');
    const [showCreate, setShowCreate] = useState(false);
    const [form, setForm] = useState({ name: '', assetTypeId: '', latitude: '', longitude: '', ward: '', installDate: '', criticalityLevel: 'Medium' });
    const { t } = useTranslation();

    useEffect(() => { loadAssets(); loadTypes(); }, [search, typeFilter, critFilter]);

    async function loadAssets() {
        setLoading(true);
        try {
            const params = {};
            if (search) params.search = search;
            if (typeFilter) params.type = typeFilter;
            if (critFilter) params.criticality = critFilter;
            const { data } = await api.get('/assets', { params });
            setAssets(data.data);
        } catch (e) { console.error(e); }
        setLoading(false);
    }

    async function loadTypes() {
        try { const { data } = await api.get('/assets/types'); setTypes(data); } catch (e) { }
    }

    async function handleCreate(e) {
        e.preventDefault();
        try {
            await api.post('/assets', {
                ...form,
                assetTypeId: parseInt(form.assetTypeId),
                latitude: parseFloat(form.latitude),
                longitude: parseFloat(form.longitude),
            });
            setShowCreate(false);
            setForm({ name: '', assetTypeId: '', latitude: '', longitude: '', ward: '', installDate: '', criticalityLevel: 'Medium' });
            loadAssets();
        } catch (e) { alert(e.response?.data?.error || t('assets.failedToCreate')); }
    }

    return (
        <div className="space-y-5 animate-in">
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="page-header" style={{ marginBottom: 0 }}>
                    <h1>{t('assets.title')}</h1>
                    <p>{t('assets.assetsRegistered', { count: assets.length })}</p>
                </div>
                <button onClick={() => setShowCreate(true)} className="btn btn-primary">
                    <Plus style={{ width: 15, height: 15 }} /> {t('assets.addAsset')}
                </button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2" style={{ width: 15, height: 15, color: 'var(--text-tertiary)' }} />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t('assets.searchPlaceholder')}
                        className="input pl-9" />
                </div>
                <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="input" style={{ width: 'auto', minWidth: 150 }}>
                    <option value="">{t('assets.allTypes')}</option>
                    {types.map(t2 => <option key={t2.id} value={t2.id}>{t2.name}</option>)}
                </select>
                <select value={critFilter} onChange={e => setCritFilter(e.target.value)} className="input" style={{ width: 'auto', minWidth: 150 }}>
                    <option value="">{t('assets.allCriticality')}</option>
                    <option value="Low">{t('assets.low')}</option>
                    <option value="Medium">{t('assets.medium')}</option>
                    <option value="High">{t('assets.high')}</option>
                </select>
            </div>

            {/* Table */}
            <div className="card overflow-hidden">
                {loading ? (
                    <div className="p-5 space-y-3">{[1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton h-10" />)}</div>
                ) : assets.length === 0 ? (
                    <div className="empty-state">
                        <Box style={{ width: 40, height: 40 }} />
                        <p>{t('assets.noAssetsFound')}</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead><tr>
                                <th>{t('assets.name')}</th><th>{t('assets.type')}</th><th>{t('assets.ward')}</th><th>{t('assets.criticality')}</th><th>{t('assets.healthScore')}</th><th>{t('assets.state')}</th><th>{t('assets.alerts')}</th><th></th>
                            </tr></thead>
                            <tbody>
                                {assets.map(a => {
                                    const snap = a.healthSnapshots?.[0];
                                    return (
                                        <tr key={a.id}>
                                            <td>
                                                <Link to={`/assets/${a.id}`} className="font-medium" style={{ color: 'var(--text-link)' }}>{a.name}</Link>
                                            </td>
                                            <td>{a.assetType?.name}</td>
                                            <td>{a.ward}</td>
                                            <td>
                                                <span className={`badge ${a.criticalityLevel === 'High' ? 'badge-danger' : a.criticalityLevel === 'Medium' ? 'badge-warning' : 'badge-success'}`}>
                                                    {a.criticalityLevel}
                                                </span>
                                            </td>
                                            <td className="font-semibold" style={{ color: snap ? { Good: 'var(--success)', Warning: 'var(--warning)', Critical: 'var(--danger)' }[snap.state] : 'var(--text-tertiary)' }}>
                                                {snap ? snap.score : '—'}
                                            </td>
                                            <td>{snap && <span className={`badge ${snap.state === 'Good' ? 'badge-success' : snap.state === 'Warning' ? 'badge-warning' : 'badge-danger'}`}>{snap.state}</span>}</td>
                                            <td>{a._count?.alerts || 0}</td>
                                            <td>
                                                <Link to={`/assets/${a.id}`} className="btn btn-ghost btn-sm btn-icon" style={{ opacity: 0.5 }}>
                                                    <ChevronRight style={{ width: 14, height: 14 }} />
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {showCreate && (
                <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <div className="modal-header flex items-center justify-between">
                            <h2>{t('assets.createNewAsset')}</h2>
                            <button onClick={() => setShowCreate(false)} className="btn btn-ghost btn-icon"><X style={{ width: 16, height: 16 }} /></button>
                        </div>
                        <form onSubmit={handleCreate}>
                            <div className="modal-body space-y-3">
                                <div>
                                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{t('assets.assetName')}</label>
                                    <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input" required />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{t('assets.type')}</label>
                                    <select value={form.assetTypeId} onChange={e => setForm({ ...form, assetTypeId: e.target.value })} className="input" required>
                                        <option value="">{t('assets.selectType')}</option>
                                        {types.map(t2 => <option key={t2.id} value={t2.id}>{t2.name}</option>)}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{t('assets.latitude')}</label>
                                        <input value={form.latitude} onChange={e => setForm({ ...form, latitude: e.target.value })} className="input" required type="number" step="any" /></div>
                                    <div><label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{t('assets.longitude')}</label>
                                        <input value={form.longitude} onChange={e => setForm({ ...form, longitude: e.target.value })} className="input" required type="number" step="any" /></div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{t('assets.ward')}</label>
                                        <input value={form.ward} onChange={e => setForm({ ...form, ward: e.target.value })} className="input" required /></div>
                                    <div><label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{t('assets.installDate')}</label>
                                        <input value={form.installDate} onChange={e => setForm({ ...form, installDate: e.target.value })} type="date" className="input" required /></div>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>{t('assets.criticality')}</label>
                                    <select value={form.criticalityLevel} onChange={e => setForm({ ...form, criticalityLevel: e.target.value })} className="input">
                                        <option value="Low">{t('assets.low')}</option><option value="Medium">{t('assets.medium')}</option><option value="High">{t('assets.high')}</option>
                                    </select>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" onClick={() => setShowCreate(false)} className="btn btn-secondary">{t('assets.cancel')}</button>
                                <button type="submit" className="btn btn-primary">{t('assets.createAsset')}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
