import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Compass,
  FileText,
  Home,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquareWarning,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, strings, languages, languageCode, setLanguageCode } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            data-no-translate="true"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            BenefitBridge AI
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link
              to="/schemes"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {strings.schemes}
            </Link>
            <Link
              to="/services"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {strings.services}
            </Link>
            <Link
              to="/languages"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </Link>
            <Link
              to="/architecture"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              {strings.architecture}
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <select
              data-no-translate="true"
              aria-label="Select preferred language"
              value={languageCode}
              onChange={(e) => void setLanguageCode(e.target.value)}
              className="px-2.5 py-2 text-xs sm:text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg min-h-[38px] max-w-[140px]"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
            <Link
              to={user ? '/dashboard' : '/login'}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {user ? strings.dashboard : strings.signIn}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-white border-t border-slate-200 py-10 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between gap-6 text-sm text-slate-600">
          <div className="max-w-xl space-y-2">
            <p className="font-semibold text-slate-900" data-no-translate="true">
              BenefitBridge AI
            </p>
            <p>{strings.officialDisclaimer}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/schemes" className="hover:text-slate-900 whitespace-nowrap">
              {strings.schemes}
            </Link>
            <Link to="/services" className="hover:text-slate-900 whitespace-nowrap">
              {strings.services}
            </Link>
            <Link to="/consent" className="hover:text-slate-900 whitespace-nowrap">
              Privacy &amp; Consent
            </Link>
            <Link to="/architecture" className="hover:text-slate-900 whitespace-nowrap">
              {strings.architecture}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

interface AppShellProps {
  title: string;
  breadcrumb?: string;
  backTo?: string;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ title, breadcrumb, backTo, children }) => {
  const { user, strings, languages, languageCode, setLanguageCode, logout } = useApp();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: strings.dashboard, icon: Home },
    { to: '/profile', label: strings.profile, icon: Users },
    { to: '/assistant', label: strings.assistant, icon: MessageSquare },
    { to: '/schemes', label: strings.schemes, icon: FileText },
    { to: '/services', label: strings.services, icon: Compass },
    { to: '/feedback', label: strings.feedback, icon: MessageSquareWarning },
    { to: '/architecture', label: strings.architecture, icon: Layers },
    { to: '/settings', label: strings.settings, icon: Settings },
  ];

  if (user?.role === 'admin') {
    navItems.splice(7, 0, { to: '/admin', label: strings.admin, icon: ShieldCheck });
  }

  const handleSignOut = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <Link
            to="/dashboard"
            data-no-translate="true"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            BenefitBridge AI
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                    isActive
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs text-slate-600 space-y-0.5">
            <p className="font-medium text-slate-900 truncate" data-no-translate={user ? 'true' : undefined}>
              {user?.displayName ?? 'Guest Visitor'}
            </p>
            <p className="truncate">
              <span data-no-translate="true">
                {languages.find((l) => l.code === languageCode)?.nativeName ?? 'English'}
              </span>
              {user?.role === 'admin' ? ' · Admin' : ''}
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors min-h-[40px]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              {strings.signOut}
            </button>
          ) : (
            <Link
              to="/login"
              className="w-full flex items-center justify-center px-3 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors min-h-[40px]"
            >
              {strings.signIn}
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold text-slate-900" data-no-translate="true">
                BenefitBridge AI
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium min-h-[44px] ${
                        isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg min-h-[44px]"
                >
                  <LogOut className="w-4 h-4" />
                  {strings.signOut}
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg min-h-[44px]"
                >
                  {strings.signIn}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            {backTo && (
              <Link
                to={backTo}
                className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Link>
            )}
            <div className="min-w-0">
              {breadcrumb && <p className="text-xs text-slate-500 truncate">{breadcrumb}</p>}
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              data-no-translate="true"
              aria-label="Select preferred language"
              value={languageCode}
              onChange={(e) => void setLanguageCode(e.target.value)}
              className="px-2.5 py-2 text-xs sm:text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg min-h-[38px] max-w-[140px]"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
            <Link
              to="/assistant"
              className="hidden sm:inline-flex px-3.5 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {strings.askAssistant}
            </Link>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};
