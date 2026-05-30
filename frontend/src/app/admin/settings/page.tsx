'use client';
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';
import toast from 'react-hot-toast';

export default function AdminSettingsPage() {
  const qc = useQueryClient();
  const [config, setConfig] = useState({
    disease: 'Ebola Virus Disease',
    quarantineDays: 21,
    highRiskTempC: 38.5,
    movementRestriction: 'ACTIVE',
  });

  const { data: remoteConfig } = useQuery({
    queryKey: ['admin-config'],
    queryFn: () => adminAPI.getConfig().then(r => r.data),
  });

  useEffect(() => {
    if (remoteConfig) setConfig(c => ({ ...c, ...remoteConfig }));
  }, [remoteConfig]);

  const saveConfig = useMutation({
    mutationFn: () => adminAPI.updateConfig(config),
    onSuccess: () => { toast.success('Configuration saved'); qc.invalidateQueries({ queryKey: ['admin-config'] }); },
    onError: () => toast.error('Failed to save configuration'),
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminAPI.getUsers({ limit: 10 }).then(r => r.data),
  });

  const toggleUser = useMutation({
    mutationFn: (id: string) => adminAPI.toggleUser(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const set = (k: string) => (e: any) =>
    setConfig(c => ({ ...c, [k]: e.target.type === 'number' ? parseFloat(e.target.value) : e.target.value }));

  return (
    <AppShell>
      <div className="section-title">System settings</div>

      {/* Outbreak config */}
      <div className="card">
        <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text2)' }}>
          🛡 Outbreak configuration
        </div>
        <div className="mb-3">
          <label className="label">Active disease</label>
          <select className="input" value={config.disease} onChange={set('disease')}>
            <option>Ebola Virus Disease</option>
            <option>Mpox</option>
            <option>COVID-19</option>
            <option>Cholera</option>
            <option>Marburg Virus</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="label">Quarantine period (days)</label>
            <input className="input" type="number" value={config.quarantineDays} onChange={set('quarantineDays')} />
          </div>
          <div>
            <label className="label">High-risk temp (°C)</label>
            <input className="input" type="number" step={0.1} value={config.highRiskTempC} onChange={set('highRiskTempC')} />
          </div>
        </div>
        <div className="mb-4">
          <label className="label">Movement restriction status</label>
          <select className="input" value={config.movementRestriction} onChange={set('movementRestriction')}>
            <option value="ACTIVE">Active — full lockdown</option>
            <option value="PARTIAL">Partial — essential movement only</option>
            <option value="LIFTED">Lifted</option>
          </select>
        </div>
        <button className="btn btn-primary btn-full" onClick={() => saveConfig.mutate()}
          disabled={saveConfig.isPending}>
          {saveConfig.isPending
            ? <span className="w-4 h-4 border-2 border-bg border-t-transparent rounded-full spinner" />
            : '✓'}
          Save configuration
        </button>
      </div>

      {/* Alert settings */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>🔔 Notification settings</div>
        {[
          { label: 'SMS alerts on new high-risk case', key: 'sms' },
          { label: 'WhatsApp notifications', key: 'whatsapp' },
          { label: 'Email daily summary', key: 'email' },
          { label: 'Emergency push alerts', key: 'push' },
        ].map(item => (
          <div key={item.key} className="flex items-center justify-between py-2.5"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <span className="text-sm">{item.label}</span>
            <div className="w-9 h-5 rounded-full cursor-pointer flex-shrink-0"
              style={{ background: 'var(--accent2)' }}
              onClick={() => toast('Notification settings require Africa\'s Talking API key in production')}>
              <div className="w-3.5 h-3.5 bg-white rounded-full mt-0.5 ml-0.5 transition-all" style={{ marginLeft: '18px' }} />
            </div>
          </div>
        ))}
      </div>

      {/* User management */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>👥 User management</div>
        {(Array.isArray(users) ? users : []).slice(0, 6).map((u: any) => (
          <div key={u.id} className="flex items-center gap-3 py-2.5"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: 'var(--card2)' }}>
              {u.name?.split(' ').map((n: string) => n[0]).join('').slice(0,2)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{u.name}</div>
              <div className="text-xs" style={{ color: 'var(--text3)' }}>{u.phone} · {u.role}</div>
            </div>
            <button className="btn btn-sm"
              style={{ background: u.isActive ? '#1a3a1a' : '#2a1010', color: u.isActive ? 'var(--success)' : 'var(--danger)', border: `1px solid ${u.isActive ? 'var(--success)' : 'var(--danger)'}` }}
              onClick={() => toggleUser.mutate(u.id)}>
              {u.isActive ? 'Active' : 'Suspended'}
            </button>
          </div>
        ))}
      </div>

      {/* System info */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>ℹ️ System info</div>
        {[
          ['Platform', 'ViraGuard v1.0.0'],
          ['Environment', process.env.NODE_ENV || 'development'],
          ['API', process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'],
          ['Data protection', 'Kenya DPA 2019'],
          ['Encryption', 'TLS 1.3 / AES-256'],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between py-2 text-sm"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--text2)' }}>{k}</span>
            <span style={{ color: 'var(--text3)', fontFamily: 'monospace', fontSize: '0.78rem' }}>{v}</span>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
