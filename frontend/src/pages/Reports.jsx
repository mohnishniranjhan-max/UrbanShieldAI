import { Activity, AlertCircle, Bell, Download, FileText } from 'lucide-react';
import api from '../lib/api';
import { useTranslation } from 'react-i18next';

export default function Reports() {
    const { t } = useTranslation();

    const reports = [
        {
            id: 'health-summary',
            title: t('reports.healthSummaryTitle'),
            description: t('reports.healthSummaryDesc'),
            icon: Activity,
            color: 'var(--accent-primary)',
            bg: 'var(--accent-soft)',
            endpoint: '/reports/health-summary',
            filename: 'health-summary.csv',
        },
        {
            id: 'critical-assets',
            title: t('reports.criticalAssetsTitle'),
            description: t('reports.criticalAssetsDesc'),
            icon: AlertCircle,
            color: 'var(--danger)',
            bg: 'var(--danger-soft)',
            endpoint: '/reports/critical-assets',
            filename: 'critical-assets.csv',
        },
        {
            id: 'alerts',
            title: t('reports.alertHistoryTitle'),
            description: t('reports.alertHistoryDesc'),
            icon: Bell,
            color: 'var(--warning)',
            bg: 'var(--warning-soft)',
            endpoint: '/reports/alerts',
            filename: 'alerts-report.csv',
        },
    ];

    async function download(report) {
        try {
            const res = await api.get(report.endpoint, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const a = document.createElement('a');
            a.href = url; a.download = report.filename;
            document.body.appendChild(a); a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } catch { alert(t('reports.downloadFailed')); }
    }

    return (
        <div className="space-y-5 animate-in">
            <div className="page-header">
                <h1>{t('reports.title')}</h1>
                <p>{t('reports.subtitle')}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {reports.map(r => (
                    <div key={r.id} className="card flex flex-col transition-all"
                        onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent-primary)'}
                        onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-primary)'}>
                        <div className="card-body flex flex-col flex-1">
                            <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-4" style={{ background: r.bg }}>
                                <r.icon style={{ width: 18, height: 18, color: r.color }} />
                            </div>
                            <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{r.title}</h3>
                            <p className="text-xs mb-5 flex-1" style={{ color: 'var(--text-secondary)', lineHeight: '1.5' }}>{r.description}</p>
                            <button onClick={() => download(r)} className="btn btn-secondary w-full">
                                <Download style={{ width: 14, height: 14 }} /> {t('reports.downloadCsv')}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
