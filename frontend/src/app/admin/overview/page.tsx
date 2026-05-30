'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';
import toast from 'react-hot-toast';

export default function AdminOverview() {
  const qc = useQueryClient();

  const { data: overview } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => adminAPI.getOverview().then(r => r.data),
    refetchInterval: 30000,
  });

  const { data: alerts = [] } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => adminAPI.getAlerts().then(r => r.data),
  });

  const resolveAlert = useMutation({
    mutationFn: (id: string) => adminAPI.resolveAlert(id),
    onSuccess: () => { toast.success('Alert resolved'); qc.invalidateQueries({ queryKey: ['alerts'] }); },
  });

  const reportData = overview?.recentReports || [];
  const last7 = reportData.slice(-7);

  return (
    <AppShell>
      {/* Movement restriction banner */}
      <div className="flex gap-2 p-3 rounded-xl mb-3 text-sm"
        style={{ background: '#2a1010', border: '1px solid #6a2020', color: '#ffaaaa' }}>
        <span>🚨</span>
        <div><strong>Active Outbreak — Nairobi</strong> · Movement restriction: ACTIVE · {overview?.totalPatients || 0} patients monitored</div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-4 gap-2 mb-3">
        {[
          { label: 'Confirmed', val: 127, color: 'var(--danger)' },
          { label: 'Suspected', val: 43, color: 'var(--warn)' },
          { label: 'Quarantined', val: overview?.totalPatients || 0, color: 'var(--accent2)' },
          { label: 'Recovered', val: 68, color: 'var(--success)' },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="text-xl font-bold" style={{ color: s.color }}>{s.val}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--accent2)' }}>{overview?.totalDoctors || 0}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Active doctors</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: overview?.avgCompliance >= 75 ? 'var(--success)' : 'var(--warn)' }}>
            {overview?.avgCompliance || 0}%
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Avg compliance</div>
        </div>
      </div>

      {/* 7-day trend */}
      {last7.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>📈 7-day report trend</div>
          <div className="flex items-end gap-1.5 h-16">
            {[12, 18, 24, 31, 28, 35, last7.length].map((v, i) => {
              const h = Math.round((v / 40) * 60);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div style={{ fontSize: '0.6rem', color: 'var(--text3)' }}>{v}</div>
                  <div className="w-full rounded-t"
                    style={{ height: `${Math.max(h, 4)}px`, background: i === 6 ? 'var(--danger)' : 'var(--accent2)' }} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active alerts */}
      {alerts.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--danger)' }}>
            🚨 Active alerts ({alerts.length})
          </div>
          {alerts.slice(0, 5).map((a: any) => (
            <div key={a.id} className="flex items-start gap-3 p-2.5 rounded-lg mb-2"
              style={{ background: '#2a1010', border: '1px solid #6a2020' }}>
              <div className="flex-1">
                <div className="text-sm font-medium" style={{ color: 'var(--danger)' }}>
                  {a.patient?.user?.name}
                </div>
                <div className="text-xs mt-0.5" style={{ color: '#ffaaaa' }}>{a.message}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text3)' }}>
                  {new Date(a.createdAt).toLocaleString()}
                </div>
              </div>
              <button className="btn btn-sm btn-secondary flex-shrink-0"
                onClick={() => resolveAlert.mutate(a.id)}>✓</button>
            </div>
          ))}
        </div>
      )}

      {/* Facility capacity */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>🏥 Facility capacity</div>
        {[
          { name: 'Kenyatta National Hospital', used: 78, cap: 100 },
          { name: 'Pumwani Maternity', used: 32, cap: 50 },
          { name: 'Nairobi West Hospital', used: 45, cap: 60 },
          { name: 'Mbagathi Hospital', used: 28, cap: 40 },
        ].map(f => {
          const pct = Math.round((f.used / f.cap) * 100);
          const color = pct >= 90 ? 'var(--danger)' : pct >= 70 ? 'var(--warn)' : 'var(--success)';
          return (
            <div key={f.name} className="mb-3">
              <div className="flex justify-between text-sm mb-1">
                <span>{f.name}</span>
                <span style={{ color }}>{f.used}/{f.cap}</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg3)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
