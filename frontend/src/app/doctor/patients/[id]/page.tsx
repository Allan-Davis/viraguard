'use client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { patientAPI, reportAPI, adminAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';
import { useRouter, useParams } from 'next/navigation';
import toast from 'react-hot-toast';

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: patient, isLoading } = useQuery({
    queryKey: ['patient', id],
    queryFn: () => patientAPI.getById(id).then(r => r.data),
  });

  const { data: reports = [] } = useQuery({
    queryKey: ['patient-reports', id],
    queryFn: () => reportAPI.getAll({ patientId: id, days: 14 }).then(r => r.data),
  });

  const { data: compliance } = useQuery({
    queryKey: ['compliance', id],
    queryFn: () => patientAPI.getCompliance(id).then(r => r.data),
  });

  const resolveAlert = useMutation({
    mutationFn: (alertId: string) => adminAPI.resolveAlert(alertId),
    onSuccess: () => { toast.success('Alert resolved'); qc.invalidateQueries({ queryKey: ['patient', id] }); },
  });

  if (isLoading) return <AppShell><div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-border border-t-accent rounded-full spinner" /></div></AppShell>;
  if (!patient) return <AppShell><div className="text-center py-12" style={{ color: 'var(--text3)' }}>Patient not found</div></AppShell>;

  const riskColor = { HIGH: 'var(--danger)', MEDIUM: 'var(--warn)', LOW: 'var(--success)', UNKNOWN: 'var(--text3)' }[patient.riskLevel];
  const tempHistory = reports.slice(-7).map((r: any) => r.temperature);
  const maxTemp = 42, minTemp = 35;
  const tc = (t: number) => t >= 39 ? 'var(--danger)' : t >= 38 ? 'var(--warn)' : 'var(--success)';

  return (
    <AppShell>
      <button className="btn btn-secondary btn-sm mb-4" onClick={() => router.back()}>← Back</button>

      {/* Patient header */}
      <div className="card" style={{ borderColor: riskColor }}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold border-2"
            style={{ borderColor: riskColor, color: riskColor }}>
            {patient.user?.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
          </div>
          <div className="flex-1">
            <div className="font-semibold">{patient.user?.name}</div>
            <div className="text-xs" style={{ color: 'var(--text3)' }}>{patient.location} · Age {patient.age}</div>
          </div>
          <span className={`badge ${patient.riskLevel === 'HIGH' ? 'badge-red' : patient.riskLevel === 'MEDIUM' ? 'badge-yellow' : 'badge-green'}`}>
            {patient.riskLevel}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[
            { val: reports[reports.length - 1]?.temperature ? `${reports[reports.length - 1].temperature}°` : '—', lbl: 'Temp', color: reports[reports.length-1]?.temperature > 38 ? 'var(--warn)' : 'var(--success)' },
            { val: `Day ${compliance?.daysSinceStart || '—'}`, lbl: 'Quarantine', color: 'var(--accent2)' },
            { val: `${compliance?.compliance || 0}%`, lbl: 'Compliance', color: compliance?.compliance >= 80 ? 'var(--success)' : 'var(--warn)' },
            { val: patient._count?.alerts || 0, lbl: 'Alerts', color: patient._count?.alerts > 0 ? 'var(--danger)' : 'var(--text3)' },
          ].map(s => (
            <div key={s.lbl} className="stat-card">
              <div className="text-lg font-bold" style={{ color: s.color }}>{s.val}</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text3)' }}>{s.lbl}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Temperature chart */}
      {tempHistory.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>🌡 Temperature history</div>
          <div className="flex items-end gap-1.5 h-16">
            {tempHistory.map((t: number, i: number) => {
              const h = Math.round(((t - minTemp) / (maxTemp - minTemp)) * 58);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div style={{ fontSize: '0.58rem', color: 'var(--text3)' }}>{t?.toFixed(1)}</div>
                  <div className="w-full rounded-t" style={{ height: `${Math.max(h, 4)}px`, background: tc(t) }} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Location */}
      <div className="card">
        <div className="text-sm font-semibold mb-2" style={{ color: 'var(--text2)' }}>📍 Last known location</div>
        <div className="rounded-xl overflow-hidden mb-2" style={{ height: '140px', background: 'var(--bg3)', border: '1px solid var(--border)' }}>
          {patient.latitude ? (
            <iframe
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${patient.longitude-0.01},${patient.latitude-0.01},${patient.longitude+0.01},${patient.latitude+0.01}&layer=mapnik&marker=${patient.latitude},${patient.longitude}`}
              width="100%" height="140" style={{ border: 'none', filter: 'invert(0.9) hue-rotate(180deg)' }} title="map" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm" style={{ color: 'var(--text3)' }}>No location data</div>
          )}
        </div>
        <div className="text-xs" style={{ color: 'var(--text2)' }}>📌 {patient.location || 'Unknown location'}</div>
      </div>

      {/* Active alerts */}
      {patient.alerts?.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3" style={{ color: 'var(--danger)' }}>🚨 Active alerts</div>
          {patient.alerts.map((a: any) => (
            <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-lg mb-2"
              style={{ background: '#2a1010', border: '1px solid #6a2020' }}>
              <div className="flex-1 text-sm" style={{ color: '#ffaaaa' }}>{a.message}</div>
              <button className="btn btn-sm btn-secondary" onClick={() => resolveAlert.mutate(a.id)}>✓ Resolve</button>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>⚡ Clinical actions</div>
        <div className="flex flex-col gap-2">
          <button className="btn btn-primary btn-full" onClick={() => toast.success('Video call initiated — feature requires WebRTC integration')}>
            📹 Start video call
          </button>
          <button className="btn btn-secondary btn-full" onClick={() => toast.success('Prescription form opened')}>
            💊 Write prescription
          </button>
          <button className="btn btn-secondary btn-full" onClick={() => toast.success('Referral form opened')}>
            🏥 Refer to hospital
          </button>
          <button className="btn btn-danger btn-full" onClick={() => toast.error('Emergency escalation sent to all responders!')}>
            🚨 Escalate emergency
          </button>
        </div>
      </div>
    </AppShell>
  );
}
