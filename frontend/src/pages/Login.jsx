import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import api from '../lib/api';
import useAuthStore from '../store/authStore';
import useThemeStore from '../store/themeStore';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function Login() {
    const [email, setEmail] = useState('admin@urbanshield.ai');
    const [password, setPassword] = useState('admin123');
    const [showPw, setShowPw] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const nav = useNavigate();
    const { login: authLogin } = useAuthStore();
    const { initialize } = useThemeStore();
    const { t } = useTranslation();

    useEffect(() => { initialize(); }, []);

    async function handleSubmit(e) {
        e.preventDefault();
        setError(''); setLoading(true);
        try {
            const { data } = await api.post('/auth/login', { email, password });
            authLogin(data.token, data.user);
            nav('/');
        } catch (err) {
            setError(err.response?.data?.error || t('login.authFailed'));
        }
        setLoading(false);
    }

    return (
        <div className="min-h-screen flex" style={{ background: 'var(--bg-primary)' }}>
            {/* Left side – branding */}
            <div className="hidden lg:flex lg:w-[480px] xl:w-[560px] flex-col justify-between p-10 text-white relative overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #134e4a 0%, #0f766e 30%, #0891b2 70%, #22d3ee 100%)' }}>
                {/* Pattern overlay */}
                <div className="absolute inset-0 opacity-[0.07]"
                    style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }} />

                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
                            <Shield className="w-5 h-5" />
                        </div>
                        <span className="text-lg font-bold tracking-tight">{t('login.brandName')}</span>
                    </div>
                </div>

                <div className="relative z-10 space-y-6">
                    <h2 className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight">
                        {t('login.heroTitle1')}<br />{t('login.heroTitle2')}
                    </h2>
                    <p className="text-teal-200 text-sm leading-relaxed max-w-sm">
                        {t('login.heroDesc')}
                    </p>
                    <div className="grid grid-cols-2 gap-3 max-w-xs">
                        {[
                            { val: '50+', label: t('login.assetsMonitored') },
                            { val: '36K+', label: t('login.telemetryPoints') },
                            { val: '99.9%', label: t('login.uptimeSla') },
                            { val: '<200ms', label: t('login.avgResponse') },
                        ].map(s => (
                            <div key={s.label} className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                                <div className="text-lg font-bold">{s.val}</div>
                                <div className="text-[10px] text-teal-200 uppercase tracking-wider">{s.label}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="relative z-10 text-xs text-teal-300">
                    {t('login.copyright')}
                </div>
            </div>

            {/* Right side – login form */}
            <div className="flex-1 flex items-center justify-center p-6">
                <div className="w-full max-w-[380px]">
                    {/* Mobile branding */}
                    <div className="lg:hidden flex items-center gap-2.5 mb-8">
                        <div className="w-9 h-9 rounded-lg bg-teal-600 flex items-center justify-center">
                            <Shield className="w-4.5 h-4.5 text-white" style={{ width: 18, height: 18 }} />
                        </div>
                        <span className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{t('login.brandName')}</span>
                    </div>

                    <div className="space-y-1 mb-8">
                        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{t('login.welcomeBack')}</h1>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{t('login.signInSubtitle')}</p>
                    </div>

                    {error && (
                        <div className="mb-5 flex items-start gap-2.5 text-sm p-3 rounded-lg"
                            style={{ background: 'var(--danger-soft)', color: 'var(--danger)', border: '1px solid rgba(220,38,38,0.15)' }}>
                            <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0" style={{ background: 'var(--danger)' }} />
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('login.emailLabel')}</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                                className="input" placeholder={t('login.emailPlaceholder')} required autoFocus />
                        </div>

                        <div>
                            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>{t('login.passwordLabel')}</label>
                            <div className="relative">
                                <input type={showPw ? 'text' : 'password'} value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    className="input pr-10" placeholder={t('login.passwordPlaceholder')} required />
                                <button type="button" onClick={() => setShowPw(!showPw)}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded"
                                    style={{ color: 'var(--text-tertiary)' }}>
                                    {showPw ? <EyeOff style={{ width: 15, height: 15 }} /> : <Eye style={{ width: 15, height: 15 }} />}
                                </button>
                            </div>
                        </div>

                        <button type="submit" disabled={loading}
                            className="btn btn-primary w-full btn-lg mt-2"
                            style={{ fontSize: '13px' }}>
                            {loading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <>{t('login.signIn')} <ArrowRight style={{ width: 15, height: 15 }} /></>
                            )}
                        </button>
                    </form>

                    <div className="mt-6 pt-5 text-center" style={{ borderTop: '1px solid var(--border-secondary)' }}>
                        <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                            Demo: <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>admin@urbanshield.ai</span> / <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>admin123</span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
