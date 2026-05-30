'use client';
import { useQuery } from '@tanstack/react-query';
import { patientAPI, adminAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';

const riskColors: Record<string, string> = { HIGH: 'var(--danger)', MEDIUM: 'var(--warn)', LOW: 'var(--success)', UNKNOWN: 'var(--text3)' };
const riskBadge: Record<string, string> = { HIGH: 'badge-red', MEDIUM: 'badge-yellow', LOW: 'badge-green', UNKNOWN: 'badge-gray' };

export default function DoctorDashboard() {
  const { data: patientsRes } = useQuery({
    queryKey: ['patients-all'],
    queryFn: () => patientAPI.getAll({ limit: 20 }).then(r => r.data),
  });

  const { data: alerts = [] } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => adminAPI.getAlerts().then(r => r.data),
  });

  const patients = patientsRes?.patients || [];
  const high = patients.filter((p: any) => p.riskLevel === 'HIGH');
  const medium = patients.filter((p: any) => p.riskLevel === 'MEDIUM');
  const low = patients.filter((p: any) => p.riskLevel === 'LOW');

  return (
    <AppShell>
      {/* Alerts */}
      {alerts.slice(0, 2).map((a: any) => (
        <div key={a.id} className="flex gap-2 p-3 rounded-xl mb-2 text-sm"
          style={{ background: '#2a1010', border: '1px solid #6a2020', color: '#ffaaaa' }}>
          <span>🚨</span>
          <div><strong>{a.patient?.user?.name}</strong>: {a.message}</div>
        </div>
      ))}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2 mb-3">
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--danger)' }}>{high.length}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Critical</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--warn)' }}>{medium.length}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Moderate</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--success)' }}>{low.length}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Stable</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--accent2)' }}>{patients.length}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Total</div>
        </div>
      </div>

      {/* Urgent queue */}
      {high.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--danger)' }}>
            🚨 Urgent patients
          </div>
          {high.map((p: any) => <PatientRow key={p.id} p={p} />)}
        </div>
      )}

      {/* Moderate */}
      {medium.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--warn)' }}>
            ⚠️ Moderate risk
          </div>
          {medium.map((p: any) => <PatientRow key={p.id} p={p} />)}
        </div>
      )}

      {/* Stable */}
      {low.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--success)' }}>
            ✅ Stable
          </div>
          {low.map((p: any) => <PatientRow key={p.id} p={p} />)}
        </div>
      )}

      {patients.length === 0 && (
        <div className="text-center py-12" style={{ color: 'var(--text3)' }}>
          <div className="text-4xl mb-3">👥</div>
          <div>No patients assigned yet</div>
        </div>
      )}
    </AppShell>
  );
}

function PatientRow({ p }: { p: any }) {
  const lastReport = p.dailyReports?.[0];
  const temp = lastReport?.temperature;
  return (
    <Link href={`/doctor/patients/${p.id}`} className="flex items-center gap-3 p-2.5 rounded-xl mb-2 no-underline transition-all"
      style={{ background: 'var(--bg3)', border: `1px solid transparent`, display: 'flex' }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'transparent')}>
      <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold border"
        style={{ borderColor: riskColors[p.riskLevel] || 'var(--border)', color: riskColors[p.riskLevel] }}>
        {p.user?.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm">{p.user?.name}</div>
        <div className="text-xs truncate" style={{ color: 'var(--text3)' }}>
          {p.location} · {p._count?.alerts > 0 ? `${p._count.alerts} alerts` : 'No active alerts'}
        </div>
      </div>
      <div className="text-right">
        <div className="font-semibold text-sm" style={{ color: temp ? (temp > 39 ? 'var(--danger)' : temp > 38 ? 'var(--warn)' : 'var(--success)') : 'var(--text3)' }}>
          {temp ? `${temp}°C` : '—'}
        </div>
        <span className={`badge ${riskBadge[p.riskLevel] || 'badge-gray'} text-xs`}>{p.riskLevel}</span>
      </div>
    </Link>
  );
}
