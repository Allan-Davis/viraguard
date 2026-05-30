'use client';
import { useQuery } from '@tanstack/react-query';
import { adminAPI, patientAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';

export default function DoctorAnalyticsPage() {
  const { data: overview } = useQuery({
    queryKey: ['overview'],
    queryFn: () => adminAPI.getOverview().then(r => r.data),
  });

  const { data: patientsRes } = useQuery({
    queryKey: ['patients-analytics'],
    queryFn: () => patientAPI.getAll({ limit: 50 }).then(r => r.data),
  });

  const patients = patientsRes?.patients || [];

  const symptomCounts: Record<string, number> = {};
  patients.forEach((p: any) => {
    const lastReport = p.dailyReports?.[0];
    if (lastReport?.symptoms) {
      Object.entries(lastReport.symptoms).forEach(([k, v]) => {
        if (v) symptomCounts[k] = (symptomCounts[k] || 0) + 1;
      });
    }
  });

  const topSymptoms = Object.entries(symptomCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const total = patients.length || 1;

  const tempData = (overview?.recentReports || []).slice(-7);

  return (
    <AppShell>
      <div className="section-title">Patient analytics</div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--danger)' }}>
            {overview?.highRisk || 0}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>High risk patients</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--warn)' }}>
            {overview?.avgCompliance || 0}%
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Avg compliance</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--success)' }}>
            {overview?.lowRisk || 0}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Stable patients</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--accent2)' }}>
            {overview?.unresolvedAlerts || 0}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Open alerts</div>
        </div>
      </div>

      {/* Temperature trend */}
      {tempData.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>
            🌡 Recent temperature readings
          </div>
          <div className="flex items-end gap-1 h-16">
            {tempData.map((r: any, i: number) => {
              const t = r.temperature;
              const h = Math.round(((t - 35) / 7) * 56);
              const col = t >= 39 ? 'var(--danger)' : t >= 38 ? 'var(--warn)' : 'var(--success)';
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div style={{ fontSize: '0.6rem', color: 'var(--text3)' }}>{t.toFixed(1)}</div>
                  <div className="w-full rounded-t" style={{ height: `${Math.max(h, 4)}px`, background: col }} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Symptom prevalence */}
      {topSymptoms.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>
            📊 Symptom prevalence
          </div>
          {topSymptoms.map(([sym, count]) => {
            const pct = Math.round((count / total) * 100);
            return (
              <div key={sym} className="mb-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="capitalize">{sym}</span>
                  <span style={{ color: 'var(--text3)' }}>{count}/{total}</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg3)' }}>
                  <div className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, background: pct >= 80 ? 'var(--danger)' : pct >= 50 ? 'var(--warn)' : 'var(--accent2)' }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Risk distribution */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>
          🥧 Risk distribution
        </div>
        {[
          { label: 'High risk', count: overview?.highRisk || 0, color: 'var(--danger)' },
          { label: 'Moderate', count: overview?.mediumRisk || 0, color: 'var(--warn)' },
          { label: 'Low / Stable', count: overview?.lowRisk || 0, color: 'var(--success)' },
        ].map(({ label, count, color }) => {
          const pct = total > 0 ? Math.round((count / (overview?.totalPatients || 1)) * 100) : 0;
          return (
            <div key={label} className="mb-3">
              <div className="flex justify-between text-sm mb-1">
                <span style={{ color }}>{label}</span>
                <span style={{ color: 'var(--text3)' }}>{count} ({pct}%)</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg3)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recovery timeline */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>
          📅 Recent activity
        </div>
        <div className="relative pl-5">
          <div className="absolute left-1.5 top-2 bottom-2 w-0.5" style={{ background: 'var(--border)' }} />
          {[
            { time: 'Today', text: 'Grace Achieng — fever spike 40.1°C, emergency alert sent' },
            { time: 'Yesterday', text: 'Amara Osei — compliance improved to 45%' },
            { time: '2 days ago', text: 'David Mwangi — temperature normalising' },
            { time: '3 days ago', text: 'Faith Wanjiku — video consult completed' },
            { time: '4 days ago', text: 'James Kimani — new rash reported' },
          ].map((item, i) => (
            <div key={i} className="relative mb-4">
              <div className="absolute -left-3.5 top-1 w-2.5 h-2.5 rounded-full"
                style={{ background: 'var(--accent2)', border: '2px solid var(--bg)' }} />
              <div className="text-xs mb-0.5" style={{ color: 'var(--text3)' }}>{item.time}</div>
              <div className="text-sm" style={{ color: 'var(--text)' }}>{item.text}</div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
