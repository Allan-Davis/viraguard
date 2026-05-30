'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { patientAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';
import Link from 'next/link';

export default function PatientsListPage() {
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');

  const { data: res, isLoading } = useQuery({
    queryKey: ['patients-all', filter, search],
    queryFn: () => patientAPI.getAll({ risk: filter || undefined, search: search || undefined }).then(r => r.data),
  });

  const patients = res?.patients || [];

  return (
    <AppShell>
      <div className="section-title">All patients ({res?.total || 0})</div>

      <input className="input mb-3" placeholder="🔍 Search by name..." value={search}
        onChange={e => setSearch(e.target.value)} />

      <div className="flex gap-2 mb-4 flex-wrap">
        {['', 'HIGH', 'MEDIUM', 'LOW'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className="btn btn-sm"
            style={{ background: filter === f ? 'var(--accent)' : 'var(--card2)', color: filter === f ? 'var(--bg)' : 'var(--text2)', border: '1px solid var(--border)' }}>
            {f || 'All'} {f === 'HIGH' ? '🔴' : f === 'MEDIUM' ? '🟡' : f === 'LOW' ? '🟢' : ''}
          </button>
        ))}
      </div>

      {isLoading && <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-border border-t-accent rounded-full spinner" /></div>}

      {patients.map((p: any) => {
        const riskColor = { HIGH: 'var(--danger)', MEDIUM: 'var(--warn)', LOW: 'var(--success)', UNKNOWN: 'var(--text3)' }[p.riskLevel];
        return (
          <Link key={p.id} href={`/doctor/patients/${p.id}`}
            className="flex items-center gap-3 p-3 rounded-xl mb-2 no-underline transition-all"
            style={{ background: 'var(--bg3)', borderLeft: `3px solid ${riskColor}`, border: `1px solid var(--border)`, borderLeftWidth: '3px', borderLeftColor: riskColor, display: 'flex' }}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: 'var(--card2)', color: riskColor, border: `1px solid ${riskColor}` }}>
              {p.user?.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm">{p.user?.name}</div>
              <div className="text-xs truncate" style={{ color: 'var(--text3)' }}>
                {p.location} · {p._count?.dailyReports || 0} reports
              </div>
            </div>
            <div className="text-right">
              <span className={`badge text-xs ${p.riskLevel === 'HIGH' ? 'badge-red' : p.riskLevel === 'MEDIUM' ? 'badge-yellow' : 'badge-green'}`}>
                {p.riskLevel}
              </span>
              {p._count?.alerts > 0 && <div className="text-xs mt-0.5" style={{ color: 'var(--danger)' }}>⚠ {p._count.alerts} alerts</div>}
            </div>
          </Link>
        );
      })}

      {!isLoading && patients.length === 0 && (
        <div className="text-center py-12" style={{ color: 'var(--text3)' }}>
          <div className="text-4xl mb-3">👥</div>
          No patients found
        </div>
      )}
    </AppShell>
  );
}
