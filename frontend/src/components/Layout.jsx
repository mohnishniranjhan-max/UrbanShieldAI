import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
    LayoutDashboard, Box, Bell, TrendingUp, Wallet,
    Settings, FileText, ChevronLeft, ChevronRight, LogOut,
    Sun, Moon, Search, User, Shield, Menu, X, Globe
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import useThemeStore from '../store/themeStore';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

const languages = [
    { code: 'en', label: 'English', short: 'EN' },
    { code: 'ta', label: 'தமிழ்', short: 'தமி' },
    { code: 'hi', label: 'हिन्दी', short: 'हिं' },
];

export default function Layout() {
    const { user, logout } = useAuthStore();
    const { dark, toggle, initialize } = useThemeStore();
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [langOpen, setLangOpen] = useState(false);
    const location = useLocation();
    const { t, i18n } = useTranslation();

    useEffect(() => { initialize(); }, []);
    useEffect(() => { setMobileOpen(false); }, [location.pathname]);

    const navSections = [
        {
            label: t('nav.overview'),
            items: [
                { to: '/', icon: LayoutDashboard, label: t('nav.dashboard') },
            ],
        },
        {
            label: t('nav.infrastructure'),
            items: [
                { to: '/assets', icon: Box, label: t('nav.assets') },
                { to: '/alerts', icon: Bell, label: t('nav.alerts'), badge: true },
            ],
        },
        {
            label: t('nav.intelligence'),
            items: [
                { to: '/priority', icon: TrendingUp, label: t('nav.priorityEngine') },
                { to: '/budget', icon: Wallet, label: t('nav.budgetSimulator') },
            ],
        },
        {
            label: t('nav.configuration'),
            items: [
                { to: '/rules', icon: Settings, label: t('nav.rulesThresholds') },
                { to: '/reports', icon: FileText, label: t('nav.reports') },
            ],
        },
    ];

    // Page title from route
    const pageTitle = (() => {
        const p = location.pathname;
        if (p === '/') return t('nav.dashboard');
        if (p.startsWith('/assets/')) return t('assetDetail.details');
        if (p === '/assets') return t('nav.assets');
        if (p === '/alerts') return t('nav.alerts');
        if (p === '/priority') return t('nav.priorityEngine');
        if (p === '/budget') return t('nav.budgetSimulator');
        if (p === '/rules') return t('nav.rulesThresholds');
        if (p === '/reports') return t('nav.reports');
        return 'UrbanShield AI';
    })();

    const currentLang = languages.find(l => l.code === i18n.language) || languages[0];

    return (
        <div className="min-h-screen" style={{ background: 'var(--bg-secondary)' }}>
            {/* Mobile Overlay */}
            {mobileOpen && (
                <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)} />
            )}

            {/* Sidebar */}
            <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
                style={{ transition: 'width 0.2s ease, transform 0.2s ease' }}>
                {/* Logo */}
                <div className="flex items-center gap-3 px-4 h-14 border-b border-white/[0.06] flex-shrink-0">
                    <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center flex-shrink-0">
                        <Shield className="w-4.5 h-4.5 text-white" style={{ width: 18, height: 18 }} />
                    </div>
                    {!collapsed && (
                        <div className="overflow-hidden">
                            <div className="text-sm font-bold text-white tracking-tight whitespace-nowrap">UrbanShield</div>
                            <div className="text-[10px] text-slate-500 tracking-wider uppercase whitespace-nowrap">{t('login.brandSub')}</div>
                        </div>
                    )}
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto py-3 px-0">
                    {navSections.map(section => (
                        <div key={section.label}>
                            {!collapsed && <div className="nav-section">{section.label}</div>}
                            {collapsed && <div className="h-3" />}
                            {section.items.map(item => (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.to === '/'}
                                    className={({ isActive }) => `nav-item relative ${isActive ? 'active' : ''}`}
                                    title={collapsed ? item.label : undefined}
                                >
                                    <item.icon style={{ width: 18, height: 18, flexShrink: 0 }} />
                                    {!collapsed && <span>{item.label}</span>}
                                </NavLink>
                            ))}
                        </div>
                    ))}
                </nav>

                {/* Sidebar footer */}
                <div className="border-t border-white/[0.06] p-2 flex-shrink-0">
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="nav-item w-full justify-center lg:justify-start"
                    >
                        {collapsed ? <ChevronRight style={{ width: 16, height: 16 }} /> : <ChevronLeft style={{ width: 16, height: 16 }} />}
                        {!collapsed && <span className="text-xs">{t('nav.collapse')}</span>}
                    </button>
                </div>
            </aside>

            {/* Main area */}
            <div
                style={{
                    marginLeft: collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)',
                    transition: 'margin-left 0.2s ease',
                }}
                className="hidden lg:block"
            />
            <div
                className="min-h-screen flex flex-col"
                style={{
                    marginLeft: 0,
                    paddingTop: 'var(--topbar-height)',
                }}
            >
                {/* Use CSS media query via class for sidebar margin */}
                <style>{`
          @media (min-width: 1024px) {
            .main-offset { margin-left: ${collapsed ? 'var(--sidebar-collapsed)' : 'var(--sidebar-width)'} !important; }
          }
        `}</style>

                {/* Top Bar */}
                <header className="topbar main-offset" style={{ left: 0 }}>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="lg:hidden p-1.5 rounded-md hover:bg-[var(--bg-hover)] transition-colors"
                        >
                            <Menu style={{ width: 20, height: 20, color: 'var(--text-secondary)' }} />
                        </button>
                        <div>
                            <h1 className="text-[15px] font-semibold" style={{ color: 'var(--text-primary)', margin: 0 }}>{pageTitle}</h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Search */}
                        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg"
                            style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-secondary)' }}>
                            <Search style={{ width: 14, height: 14, color: 'var(--text-tertiary)' }} />
                            <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{t('nav.searchAssets')}</span>
                        </div>

                        {/* Language Switcher */}
                        <div className="relative">
                            <button
                                onClick={() => { setLangOpen(!langOpen); setProfileOpen(false); }}
                                className="btn-icon btn-ghost flex items-center gap-1.5 px-2 py-1.5 rounded-lg transition-colors"
                                style={{ color: 'var(--text-secondary)' }}
                                title={t('common.language')}
                            >
                                <Globe style={{ width: 15, height: 15 }} />
                                <span className="text-[11px] font-medium hidden sm:inline">{currentLang.short}</span>
                            </button>
                            {langOpen && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                                    <div className="absolute right-0 top-full mt-1 w-40 z-50 card animate-in" style={{ boxShadow: 'var(--shadow-xl)' }}>
                                        <div className="p-1.5">
                                            {languages.map(lang => (
                                                <button
                                                    key={lang.code}
                                                    onClick={() => { i18n.changeLanguage(lang.code); setLangOpen(false); }}
                                                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors"
                                                    style={{
                                                        color: i18n.language === lang.code ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                                        background: i18n.language === lang.code ? 'var(--accent-soft)' : 'transparent',
                                                    }}
                                                    onMouseEnter={e => { if (i18n.language !== lang.code) e.target.style.background = 'var(--bg-hover)'; }}
                                                    onMouseLeave={e => { if (i18n.language !== lang.code) e.target.style.background = 'transparent'; }}
                                                >
                                                    <span>{lang.label}</span>
                                                    {i18n.language === lang.code && <span className="text-[10px]">✓</span>}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Theme toggle */}
                        <button onClick={toggle}
                            className="btn-icon btn-ghost"
                            style={{ color: 'var(--text-secondary)' }}>
                            {dark ? <Sun style={{ width: 16, height: 16 }} /> : <Moon style={{ width: 16, height: 16 }} />}
                        </button>

                        {/* Notifications */}
                        <button className="btn-icon btn-ghost relative" style={{ color: 'var(--text-secondary)' }}>
                            <Bell style={{ width: 16, height: 16 }} />
                            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500" />
                        </button>

                        {/* Profile */}
                        <div className="relative">
                            <button
                                onClick={() => { setProfileOpen(!profileOpen); setLangOpen(false); }}
                                className="flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-lg transition-colors"
                                style={{ background: profileOpen ? 'var(--bg-hover)' : 'transparent' }}
                            >
                                <div className="w-7 h-7 rounded-full bg-teal-600 flex items-center justify-center flex-shrink-0">
                                    <span className="text-[11px] font-semibold text-white">{user?.name?.charAt(0) || 'A'}</span>
                                </div>
                                <div className="hidden sm:block text-left">
                                    <div className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{user?.name || 'Admin'}</div>
                                    <div className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>{user?.role || 'admin'}</div>
                                </div>
                            </button>
                            {profileOpen && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                                    <div className="absolute right-0 top-full mt-1 w-48 z-50 card animate-in" style={{ boxShadow: 'var(--shadow-xl)' }}>
                                        <div className="p-2">
                                            <div className="px-3 py-2 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                                                {user?.email}
                                            </div>
                                            <button
                                                onClick={() => { setProfileOpen(false); logout(); }}
                                                className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors"
                                                style={{ color: 'var(--danger)' }}
                                                onMouseEnter={e => e.target.style.background = 'var(--danger-soft)'}
                                                onMouseLeave={e => e.target.style.background = 'transparent'}
                                            >
                                                <LogOut style={{ width: 14, height: 14 }} />
                                                {t('nav.signOut')}
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Content */}
                <main className="flex-1 p-4 md:p-6 main-offset" style={{ maxWidth: '1440px' }}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
