'use client';
import { useQuery } from '@tanstack/react-query';
import { patientAPI, reportAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import AppShell from '@/components/AppShell';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';

export default function PatientHome() {
  const { user } = useAuthStore();

  const { data: profile } = useQuery({
    queryKey: ['patient-profile'],
    queryFn: () => patientAPI.getMyProfile().then(r => r.data),
  });

  const { data: compliance } = useQuery({
    queryKey: ['compliance', profile?.id],
    queryFn: () => profile ? patientAPI.getCompliance(profile.id).then(r => r.data) : null,
    enabled: !!profile?.id,
  });

  const { data: reports = [] } = useQuery({
    queryKey: ['reports'],
    queryFn: () => reportAPI.getAll({ days: 7 }).then(r => r.data),
  });

  const lastReport = reports[reports.length - 1];
  const quarantineDay = compliance?.daysSinceStart || 0;
  const quarantineDays = profile?.quarantineDays || 21;
  const progress = Math.min(100, Math.round((quarantineDay / quarantineDays) * 100));
  const riskLevel = profile?.riskLevel || 'UNKNOWN';

  const riskColor = { HIGH: 'var(--danger)', MEDIUM: 'var(--warn)', LOW: 'var(--success)', UNKNOWN: 'var(--text3)' }[riskLevel];
  const riskBadge = { HIGH: 'badge-red', MEDIUM: 'badge-yellow', LOW: 'badge-green', UNKNOWN: 'badge-gray' }[riskLevel];

  return (
    <AppShell>
      {/* Movement restriction alert */}
      <div className="flex gap-2 p-3 rounded-xl mb-4 text-sm"
        style={{ background: '#2a1010', border: '1px solid #6a2020', color: '#ffaaaa' }}>
        <span>🚨</span>
        <div><strong>Movement Restriction Active</strong> — Quarantine order in effect. Stay home and report symptoms daily.</div>
      </div>

      {/* Patient card */}
      <div className="card">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}>
            {user?.name.split(' ').map(n => n[0]).join('').slice(0,2)}
          </div>
          <div className="flex-1">
            <div className="font-semibold">{user?.name}</div>
            <div className="text-xs" style={{ color: 'var(--text2)' }}>
              Quarantine Day {quarantineDay} of {quarantineDays}
            </div>
          </div>
          <span className={`badge ${riskBadge}`}>{riskLevel}</span>
        </div>
        {/* Progress bar */}
        <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg3)' }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, background: riskColor }} />
        </div>
        <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>{progress}% complete · {quarantineDays - quarantineDay} days remaining</div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: lastReport?.temperature > 38 ? 'var(--warn)' : 'var(--success)' }}>
            {lastReport?.temperature ? `${lastReport.temperature}°C` : '—'}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Last temp</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--accent2)' }}>Day {quarantineDay}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Quarantine</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: compliance?.compliance >= 80 ? 'var(--success)' : 'var(--warn)' }}>
            {compliance?.compliance || 0}%
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Compliance</div>
        </div>
        <div className="stat-card">
          <div className="text-2xl font-bold" style={{ color: 'var(--text2)' }}>{compliance?.actualReports || 0}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Reports filed</div>
        </div>
      </div>

      {/* Today's tasks */}
      <div className="card">
        <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text2)' }}>
          ⏰ Today&apos;s tasks
        </div>
        {[
          { icon: '🌡', label: 'Log morning temperature', done: !!lastReport, link: '/patient/track' },
          { icon: '💊', label: 'Take morning medication', done: true, link: '/patient/track' },
          { icon: '📋', label: 'Daily symptom report', done: !!lastReport, link: '/patient/track' },
          { icon: '📍', label: 'Location check-in', done: true, link: '/patient/location' },
        ].map((t, i) => (
          <Link key={i} href={t.link} className="flex items-center justify-between p-2.5 rounded-lg mb-1.5 no-underline transition-colors"
            style={{ background: 'var(--bg3)', border: `1px solid ${t.done ? 'var(--success)' : 'transparent'}` }}>
            <span className="text-sm">{t.icon} {t.label}</span>
            <span className={`badge ${t.done ? 'badge-green' : 'badge-yellow'}`}>{t.done ? '✓ Done' : 'Pending'}</span>
          </Link>
        ))}
      </div>

      {/* Assigned doctor */}
      {profile?.assignedDoctorId && (
        <div className="card">
          <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>👨‍⚕️ Your doctor</div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: 'linear-gradient(135deg, var(--accent2), var(--purple, #a78bfa))' }}>FA</div>
            <div className="flex-1">
              <div className="font-medium text-sm">Dr. Fatuma Ali</div>
              <div className="text-xs" style={{ color: 'var(--text3)' }}>Infectious Disease · KNH</div>
            </div>
            <Link href="/patient/book" className="btn btn-sm btn-secondary">📅 Book</Link>
          </div>
        </div>
      )}

      <Link href="/patient/assess" className="btn btn-primary btn-full py-3">
        🩺 Start today&apos;s assessment
      </Link>
    </AppShell>
  );
}
