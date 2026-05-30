'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';

export default function Home() {
  const router = useRouter();
  const { user, isLoading, loadFromStorage } = useAuthStore();

  useEffect(() => {
    loadFromStorage();
  }, []);

  useEffect(() => {
    if (isLoading) return;
    if (!user) { router.replace('/login'); return; }
    if (user.role === 'PATIENT') router.replace('/patient/home');
    else if (user.role === 'DOCTOR') router.replace('/doctor/dashboard');
    else if (user.role === 'ADMIN') router.replace('/admin/overview');
  }, [user, isLoading]);

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
          style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}>
          🧬
        </div>
        <div className="text-xl font-bold">ViraGuard</div>
        <div className="w-6 h-6 border-2 border-border border-t-accent rounded-full spinner" />
      </div>
    </div>
  );
}
