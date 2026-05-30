'use client';
import { useQuery } from '@tanstack/react-query';
import { adminAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';
import toast from 'react-hot-toast';

export default function AdminReportsPage() {
  const { data: overview } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => adminAPI.getOverview().then(r => r.data),
  });

  const handleExport = (name: string) => {
    toast.success(`${name} — downloading...`);
    // In production: trigger actual CSV/PDF export via API
  };

  return (
    <AppShell>
      <div className="section-title">Outbreak reports</div>

      {/* Case outcomes */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>📊 Case outcomes</div>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {[
            { label: 'Confirmed active', val: overview?.highRisk || 0, color: 'var(--danger)' },
            { label: 'Recovered', val: 68, color: 'var(--success)' },
            { label: 'Deaths', val: 14, color: 'var(--text3)' },
            { label: 'CFR', val: '11%', color: 'var(--warn)' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="text-2xl font-bold" style={{ color: s.color }}>{s.val}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Vaccination coverage */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>💉 Vaccination coverage</div>
        {[
          { label: 'rVSV-ZEBOV (Ervebo)', pct: 68 },
          { label: 'Healthcare workers', pct: 91 },
          { label: 'Contact tracing targets', pct: 45 },
          { label: 'Community ring vaccination', pct: 32 },
        ].map(v => (
          <div key={v.label} className="mb-3">
            <div className="flex justify-between text-sm mb-1">
              <span>{v.label}</span>
              <span style={{ color: v.pct >= 75 ? 'var(--success)' : v.pct >= 50 ? 'var(--warn)' : 'var(--danger)' }}>
                {v.pct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg3)' }}>
              <div className="h-full rounded-full"
                style={{ width: `${v.pct}%`, background: v.pct >= 75 ? 'var(--success)' : v.pct >= 50 ? 'var(--warn)' : 'var(--danger)' }} />
            </div>
          </div>
        ))}
      </div>

      {/* Compliance breakdown */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>📋 Quarantine compliance</div>
        {[
          { label: 'Fully compliant (≥90%)', pct: 35, color: 'var(--success)' },
          { label: 'Partially compliant (50-89%)', pct: 42, color: 'var(--warn)' },
          { label: 'Non-compliant (<50%)', pct: 23, color: 'var(--danger)' },
        ].map(v => (
          <div key={v.label} className="mb-3">
            <div className="flex justify-between text-sm mb-1">
              <span style={{ color: 'var(--text2)' }}>{v.label}</span>
              <span style={{ color: v.color }}>{v.pct}%</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg3)' }}>
              <div className="h-full rounded-full" style={{ width: `${v.pct}%`, background: v.color }} />
            </div>
          </div>
        ))}
      </div>

      {/* Export buttons */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>📥 Export reports</div>
        <div className="flex flex-col gap-2">
          {[
            '📄 Daily situation report (PDF)',
            '📊 Case linelist (CSV)',
            '🔍 Contact tracing report',
            '💉 Vaccination coverage report',
            '🏥 Facility capacity report',
            '📍 Quarantine compliance report',
          ].map(r => (
            <button key={r} className="btn btn-secondary btn-full justify-start"
              onClick={() => handleExport(r)}>
              {r}
            </button>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
