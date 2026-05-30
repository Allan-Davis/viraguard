'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportAPI, messageAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import AppShell from '@/components/AppShell';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function TrackPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'vitals' | 'chat'>('vitals');
  const [chatMsg, setChatMsg] = useState('');

  const [form, setForm] = useState({
    temperature: 37.5, oxygenSat: 97, heartRate: 80,
    bloodPressure: '120/80', hydration: 'normal', weakness: 'mild', notes: '',
    symptoms: {} as Record<string, boolean>,
    medications: [
      { name: 'Ribavirin 200mg', taken: false },
      { name: 'ORS Sachets', taken: false },
    ],
  });

  const { data: reports = [] } = useQuery({
    queryKey: ['reports'],
    queryFn: () => reportAPI.getAll({ days: 14 }).then(r => r.data),
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['messages'],
    queryFn: () => messageAPI.getConversations().then(r => r.data),
    enabled: tab === 'chat',
  });

  const submitReport = useMutation({
    mutationFn: (data: any) => reportAPI.submit(data),
    onSuccess: () => {
      toast.success('Daily report submitted!');
      qc.invalidateQueries({ queryKey: ['reports'] });
    },
    onError: () => toast.error('Failed to submit report'),
  });

  const sendMessage = useMutation({
    mutationFn: (content: string) => messageAPI.send({ receiverId: 'doctor-id', content }),
    onSuccess: () => {
      setChatMsg('');
      qc.invalidateQueries({ queryKey: ['messages'] });
    },
  });

  // Temperature chart data
  const tempHistory = reports.slice(-7).map((r: any) => r.temperature);
  const maxTemp = 42, minTemp = 35;

  const tempColor = (t: number) => t >= 39 ? 'var(--danger)' : t >= 38 ? 'var(--warn)' : 'var(--success)';

  return (
    <AppShell>
      {/* Tabs */}
      <div className="flex rounded-xl overflow-hidden border mb-4" style={{ borderColor: 'var(--border)' }}>
        {(['vitals', 'chat'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="flex-1 py-2.5 text-sm font-medium capitalize transition-all border-0 cursor-pointer"
            style={{ background: tab === t ? 'var(--accent)' : 'var(--card)', color: tab === t ? 'var(--bg)' : 'var(--text2)' }}>
            {t === 'vitals' ? '📊 Vitals' : '💬 Chat'}
          </button>
        ))}
      </div>

      {tab === 'vitals' && (
        <>
          {/* Temperature trend chart */}
          {tempHistory.length > 0 && (
            <div className="card">
              <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>🌡 Temperature trend</div>
              <div className="flex items-end gap-1.5 h-20">
                {tempHistory.map((t: number, i: number) => {
                  const h = Math.round(((t - minTemp) / (maxTemp - minTemp)) * 72);
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div className="text-xs" style={{ color: 'var(--text3)', fontSize: '0.6rem' }}>{t?.toFixed(1)}</div>
                      <div className="w-full rounded-t" style={{ height: `${Math.max(h, 4)}px`, background: tempColor(t) }} />
                      <div className="text-xs" style={{ color: 'var(--text3)', fontSize: '0.6rem' }}>D{i + 1}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Today's report form */}
          <div className="card">
            <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>📋 Today&apos;s report</div>

            {/* Temperature slider */}
            <div className="mb-3">
              <label className="label">Temperature (°C)</label>
              <input type="range" min={35} max={42} step={0.1} value={form.temperature}
                onChange={e => setForm(f => ({ ...f, temperature: parseFloat(e.target.value) }))}
                className="w-full mb-1" />
              <div className="text-2xl font-bold text-center" style={{ color: tempColor(form.temperature) }}>
                {form.temperature.toFixed(1)}°C
              </div>
            </div>

            {/* Vitals grid */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              {[
                { label: 'O₂ Saturation (%)', key: 'oxygenSat', type: 'number', min: 70, max: 100 },
                { label: 'Heart rate (bpm)', key: 'heartRate', type: 'number', min: 40, max: 200 },
                { label: 'Blood pressure', key: 'bloodPressure', type: 'text' },
              ].map(f => (
                <div key={f.key}>
                  <label className="label">{f.label}</label>
                  <input className="input" type={f.type} value={(form as any)[f.key]}
                    onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))} />
                </div>
              ))}
            </div>

            {/* Hydration & weakness */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div>
                <label className="label">Hydration</label>
                <select className="input" value={form.hydration} onChange={e => setForm(f => ({ ...f, hydration: e.target.value }))}>
                  <option value="normal">Normal</option>
                  <option value="reduced">Reduced</option>
                  <option value="low">Very Low</option>
                </select>
              </div>
              <div>
                <label className="label">Weakness</label>
                <select className="input" value={form.weakness} onChange={e => setForm(f => ({ ...f, weakness: e.target.value }))}>
                  <option value="none">None</option>
                  <option value="mild">Mild</option>
                  <option value="moderate">Moderate</option>
                  <option value="severe">Severe</option>
                </select>
              </div>
            </div>

            {/* Medications */}
            <div className="mb-3">
              <label className="label">Medications taken today</label>
              {form.medications.map((med, i) => (
                <div key={i} className="flex items-center justify-between p-2 rounded-lg mb-1 cursor-pointer"
                  style={{ background: 'var(--bg3)', border: `1px solid ${med.taken ? 'var(--success)' : 'transparent'}` }}
                  onClick={() => setForm(f => ({ ...f, medications: f.medications.map((m, j) => j === i ? { ...m, taken: !m.taken } : m) }))}>
                  <span className="text-sm">{med.name}</span>
                  <span className={`badge ${med.taken ? 'badge-green' : 'badge-yellow'}`}>{med.taken ? '✓ Taken' : 'Pending'}</span>
                </div>
              ))}
            </div>

            <div className="mb-3">
              <label className="label">Notes</label>
              <textarea className="input" rows={2} placeholder="How are you feeling overall?"
                value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>

            <button className="btn btn-primary btn-full" disabled={submitReport.isPending}
              onClick={() => submitReport.mutate(form)}>
              {submitReport.isPending ? <span className="w-4 h-4 border-2 border-bg border-t-transparent rounded-full spinner" /> : null}
              📤 Submit daily report
            </button>
          </div>

          {/* Past reports */}
          {reports.length > 0 && (
            <div className="card">
              <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>📜 Recent reports</div>
              {reports.slice(-5).reverse().map((r: any, i: number) => (
                <div key={i} className="flex justify-between items-center py-2 text-sm"
                  style={{ borderBottom: i < 4 ? '1px solid var(--border)' : 'none' }}>
                  <span style={{ color: 'var(--text2)' }}>{format(new Date(r.createdAt), 'MMM d')}</span>
                  <span className="font-medium" style={{ color: tempColor(r.temperature) }}>{r.temperature}°C</span>
                  <span style={{ color: 'var(--text3)', fontSize: '0.75rem' }}>
                    O₂: {r.oxygenSat ? r.oxygenSat.toFixed(0) + '%' : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Chat tab */}
      {tab === 'chat' && (
        <div className="card flex flex-col" style={{ minHeight: '400px' }}>
          <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text2)' }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: 'linear-gradient(135deg, var(--accent2), #a78bfa)' }}>FA</div>
            Dr. Fatuma Ali
          </div>
          <div className="flex-1 flex flex-col gap-2 mb-3 overflow-y-auto" style={{ maxHeight: '350px' }}>
            <div className="self-start max-w-xs p-2.5 rounded-xl rounded-bl-sm text-sm"
              style={{ background: 'var(--card2)' }}>
              Hello, how are you feeling today?
            </div>
            <div className="self-start max-w-xs p-2.5 rounded-xl rounded-bl-sm text-sm"
              style={{ background: 'var(--card2)' }}>
              Please submit your daily temperature reading when you get a chance.
            </div>
          </div>
          <div className="flex gap-2">
            <input className="input flex-1" placeholder="Type a message..." value={chatMsg}
              onChange={e => setChatMsg(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && chatMsg.trim() && sendMessage.mutate(chatMsg)} />
            <button className="btn btn-primary" onClick={() => chatMsg.trim() && sendMessage.mutate(chatMsg)}>📤</button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
