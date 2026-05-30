'use client';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { useEffect } from 'react';

const NAV = {
  PATIENT: [
    { path: '/patient/home', icon: '🏠', label: 'Home' },
    { path: '/patient/assess', icon: '🩺', label: 'Assess' },
    { path: '/patient/book', icon: '📅', label: 'Book' },
    { path: '/patient/track', icon: '📊', label: 'Track' },
    { path: '/patient/location', icon: '📍', label: 'Location' },
  ],
  DOCTOR: [
    { path: '/doctor/dashboard', icon: '📋', label: 'Dashboard' },
    { path: '/doctor/patients', icon: '👥', label: 'Patients' },
    { path: '/doctor/analytics', icon: '📈', label: 'Analytics' },
    { path: '/doctor/messages', icon: '💬', label: 'Messages' },
  ],
  ADMIN: [
    { path: '/admin/overview', icon: '🏛️', label: 'Overview' },
    { path: '/admin/heatmap', icon: '🗺️', label: 'Heatmap' },
    { path: '/admin/reports', icon: '📄', label: 'Reports' },
    { path: '/admin/settings', icon: '⚙️', label: 'Settings' },
  ],
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout, isLoading, loadFromStorage } = useAuthStore();

  useEffect(() => { loadFromStorage(); }, []);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login');
  }, [user, isLoading]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div className="w-8 h-8 border-2 border-border border-t-accent rounded-full spinner" />
      </div>
    );
  }

  const tabs = NAV[user.role] || [];
  const initials = user.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="flex flex-col min-h-screen" style={{ background: 'var(--bg)' }}>
      {/* Top bar */}
      <header className="flex items-center gap-3 px-4 py-3 sticky top-0 z-50"
        style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)' }}>
        <div className="text-base font-bold flex-1" style={{ color: 'var(--accent)' }}>
          ViraGuard <span className="text-xs font-normal" style={{ color: 'var(--text3)' }}>
            · {user.role === 'PATIENT' ? 'Patient' : user.role === 'DOCTOR' ? 'Clinician' : 'Authority'}
          </span>
        </div>
        <div className="text-sm" style={{ color: 'var(--text2)' }}>{user.name}</div>
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold cursor-pointer"
          style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}
          onClick={logout} title="Sign out">
          {initials}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto px-4 py-4 pb-24">
        {children}
      </main>

      {/* Bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 flex z-50"
        style={{ background: 'var(--bg2)', borderTop: '1px solid var(--border)' }}>
        {tabs.map((t) => {
          const active = pathname === t.path || pathname.startsWith(t.path + '/');
          return (
            <button key={t.path} onClick={() => router.push(t.path)}
              className="flex-1 flex flex-col items-center gap-1 py-2.5 text-xs transition-colors border-0 outline-none cursor-pointer"
              style={{ background: 'transparent', color: active ? 'var(--accent)' : 'var(--text3)' }}>
              <span className="text-lg">{t.icon}</span>
              {t.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
