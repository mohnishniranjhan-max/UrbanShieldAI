import { useEffect, useState } from 'react';
import { Settings, Save, Check } from 'lucide-react';
import api from '../lib/api';
import { useTranslation } from 'react-i18next';

export default function Rules() {
    const [rules, setRules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [edited, setEdited] = useState({});
    const [saving, setSaving] = useState(null);
    const [saved, setSaved] = useState(null);
    const { t } = useTranslation();

    useEffect(() => {
        api.get('/rules').then(r => { setRules(r.data); setLoading(false); }).catch(() => setLoading(false));
    }, []);

    function handleChange(id, value) {
        setEdited(prev => ({ ...prev, [id]: parseFloat(value) }));
    }

    async function handleSave(rule) {
        const value = edited[rule.id] ?? rule.value;
        setSaving(rule.id);
        try {
            await api.put(`/rules/${rule.id}`, { value });
            setRules(prev => prev.map(r => r.id === rule.id ? { ...r, value } : r));
            setEdited(prev => { const n = { ...prev }; delete n[rule.id]; return n; });
            setSaved(rule.id);
            setTimeout(() => setSaved(null), 1500);
        } catch (e) { alert(t('rules.failedToSave')); }
        setSaving(null);
    }

    const categories = {};
    rules.forEach(r => { if (!categories[r.category]) categories[r.category] = []; categories[r.category].push(r); });

    return (
        <div className="space-y-5 animate-in">
            <div className="page-header">
                <h1>{t('rules.title')}</h1>
                <p>{t('rules.subtitle')}</p>
            </div>

            {loading ? (
                <div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="card skeleton" style={{ height: 180 }} />)}</div>
            ) : (
                Object.entries(categories).map(([category, categoryRules]) => (
                    <div key={category} className="card overflow-hidden">
                        <div className="card-header">
                            <div className="flex items-center gap-2">
                                <Settings style={{ width: 14, height: 14, color: 'var(--accent-primary)' }} />
                                <h3 style={{ margin: 0 }}>{category}</h3>
                            </div>
                            <span className="badge badge-neutral">{t('rules.rules', { count: categoryRules.length })}</span>
                        </div>
                        <div className="divide-y" style={{ borderColor: 'var(--border-secondary)' }}>
                            {categoryRules.map(rule => (
                                <div key={rule.id} className="flex items-center gap-4 px-5 py-3.5 transition-colors"
                                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                                            {rule.key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                        </p>
                                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{rule.description}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <input type="number" step="any"
                                            value={edited[rule.id] ?? rule.value}
                                            onChange={e => handleChange(rule.id, e.target.value)}
                                            className="input text-right font-mono text-xs"
                                            style={{ width: 100 }} />
                                        {edited[rule.id] !== undefined && (
                                            <button onClick={() => handleSave(rule)} disabled={saving === rule.id}
                                                className="btn btn-primary btn-sm btn-icon">
                                                <Save style={{ width: 13, height: 13 }} />
                                            </button>
                                        )}
                                        {saved === rule.id && (
                                            <span className="badge badge-success"><Check style={{ width: 10, height: 10 }} /> {t('rules.saved')}</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}
