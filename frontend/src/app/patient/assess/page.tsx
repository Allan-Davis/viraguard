'use client';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { assessmentAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

const SYMPTOMS = [
  { key: 'fever', label: 'Fever / chills', icon: '🌡' },
  { key: 'vomiting', label: 'Vomiting / nausea', icon: '🤢' },
  { key: 'bleeding', label: 'Bleeding anywhere', icon: '🩸' },
  { key: 'headache', label: 'Severe headache', icon: '🤕' },
  { key: 'fatigue', label: 'Extreme fatigue', icon: '😴' },
  { key: 'rash', label: 'Skin rash', icon: '🔴' },
  { key: 'diarrhea', label: 'Diarrhea', icon: '💧' },
];

const EXPOSURES = [
  { key: 'confirmedContact', label: 'Contact with confirmed case', icon: '🤝' },
  { key: 'funeral', label: 'Attended burial in past 21 days', icon: '⚰️' },
  { key: 'travelOutbreakZone', label: 'Travel to outbreak zone', icon: '✈️' },
  { key: 'healthcareWorker', label: 'Healthcare worker', icon: '🏥' },
  { key: 'handledAnimalCorpse', label: 'Handled animal carcass', icon: '🦇' },
];

export default function AssessmentPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [symptoms, setSymptoms] = useState<Record<string, boolean>>({});
  const [exposure, setExposure] = useState<Record<string, boolean>>({});
  const [temperature, setTemperature] = useState(37.0);
  const [hydration, setHydration] = useState('normal');
  const [weakness, setWeakness] = useState('none');
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState<any>(null);

  const mutation = useMutation({
    mutationFn: (data: any) => assessmentAPI.submit(data),
    onSuccess: (res) => {
      setResult(res.data);
      setStep(3);
      toast.success('Assessment submitted');
    },
    onError: () => toast.error('Failed to submit assessment'),
  });

  const toggleSym = (key: string, map: any, setMap: any) =>
    setMap((s: any) => ({ ...s, [key]: !s[key] }));

  const handleSubmit = () => {
    mutation.mutate({ symptoms, temperature, hydration, weakness, exposureHistory: exposure, notes });
  };

  const steps = ['Symptoms', 'Vitals', 'Exposure', 'Result'];
  const tempColor = temperature >= 39 ? 'var(--danger)' : temperature >= 38 ? 'var(--warn)' : 'var(--success)';

  return (
    <AppShell>
      {/* Stepper */}
      <div className="flex gap-1.5 mb-2">
        {steps.map((s, i) => (
          <div key={i} className="flex-1 h-1 rounded-full transition-all"
            style={{ background: i < step ? 'var(--accent)' : i === step ? 'var(--accent2)' : 'var(--border)' }} />
        ))}
      </div>
      <div className="text-xs mb-4" style={{ color: 'var(--text3)' }}>Step {step + 1} of 4 — {steps[step]}</div>

      {/* ─── Step 0: Symptoms ─── */}
      {step === 0 && (
        <div>
          <div className="section-title">Current symptoms</div>
          <p className="text-sm mb-4" style={{ color: 'var(--text2)' }}>Select all that apply right now</p>
          {SYMPTOMS.map(s => (
            <div key={s.key} onClick={() => toggleSym(s.key, symptoms, setSymptoms)}
              className="flex items-center justify-between p-3 rounded-xl mb-2 cursor-pointer transition-all"
              style={{
                background: 'var(--bg3)',
                border: `1px solid ${symptoms[s.key] ? 'var(--accent2)' : 'transparent'}`,
              }}>
              <span className="text-sm">{s.icon} {s.label}</span>
              <div className="w-9 h-5 rounded-full relative transition-all flex-shrink-0"
                style={{ background: symptoms[s.key] ? 'var(--accent2)' : 'var(--border)' }}>
                <div className="absolute w-3.5 h-3.5 bg-white rounded-full top-0.5 transition-all"
                  style={{ left: symptoms[s.key] ? '18px' : '3px' }} />
              </div>
            </div>
          ))}
          <button className="btn btn-primary btn-full mt-4" onClick={() => setStep(1)}>Next →</button>
        </div>
      )}

      {/* ─── Step 1: Vitals ─── */}
      {step === 1 && (
        <div>
          <div className="section-title">Vitals</div>
          <div className="card">
            <label className="label">Body temperature (°C)</label>
            <input type="range" min={35} max={42} step={0.1} value={temperature}
              onChange={e => setTemperature(parseFloat(e.target.value))}
              className="w-full accent-accent mb-2" />
            <div className="text-4xl font-bold text-center mb-1" style={{ color: tempColor }}>
              {temperature.toFixed(1)}°C
            </div>
            <div className="text-xs text-center" style={{ color: 'var(--text3)' }}>
              Normal: 36.1–37.2°C · Fever: ≥38.0°C · High fever: ≥39.0°C
            </div>
          </div>

          <div className="card">
            <div className="mb-3">
              <label className="label">Hydration level</label>
              <select className="input" value={hydration} onChange={e => setHydration(e.target.value)}>
                <option value="normal">Normal — drinking fluids well</option>
                <option value="reduced">Slightly reduced</option>
                <option value="low">Very low — can barely keep fluids down</option>
              </select>
            </div>
            <div>
              <label className="label">Overall weakness</label>
              <select className="input" value={weakness} onChange={e => setWeakness(e.target.value)}>
                <option value="none">None — feeling okay</option>
                <option value="mild">Mild</option>
                <option value="moderate">Moderate — mostly in bed</option>
                <option value="severe">Severe — cannot get up</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2 mt-2">
            <button className="btn btn-secondary flex-1" onClick={() => setStep(0)}>← Back</button>
            <button className="btn btn-primary flex-1" onClick={() => setStep(2)}>Next →</button>
          </div>
        </div>
      )}

      {/* ─── Step 2: Exposure ─── */}
      {step === 2 && (
        <div>
          <div className="section-title">Exposure history</div>
          <p className="text-sm mb-4" style={{ color: 'var(--text2)' }}>In the past 21 days, have you:</p>
          {EXPOSURES.map(e => (
            <div key={e.key} onClick={() => toggleSym(e.key, exposure, setExposure)}
              className="flex items-center justify-between p-3 rounded-xl mb-2 cursor-pointer transition-all"
              style={{
                background: 'var(--bg3)',
                border: `1px solid ${exposure[e.key] ? 'var(--danger)' : 'transparent'}`,
              }}>
              <span className="text-sm">{e.icon} {e.label}</span>
              <div className="w-9 h-5 rounded-full relative flex-shrink-0"
                style={{ background: exposure[e.key] ? 'var(--danger)' : 'var(--border)' }}>
                <div className="absolute w-3.5 h-3.5 bg-white rounded-full top-0.5 transition-all"
                  style={{ left: exposure[e.key] ? '18px' : '3px' }} />
              </div>
            </div>
          ))}

          <div className="mt-3">
            <label className="label">Additional notes (optional)</label>
            <textarea className="input" rows={2} placeholder="Any other symptoms or concerns..."
              value={notes} onChange={e => setNotes(e.target.value)} />
          </div>

          <div className="flex gap-2 mt-4">
            <button className="btn btn-secondary flex-1" onClick={() => setStep(1)}>← Back</button>
            <button className="btn btn-primary flex-1" onClick={handleSubmit} disabled={mutation.isPending}>
              {mutation.isPending ? <span className="w-4 h-4 border-2 border-bg border-t-transparent rounded-full spinner" /> : '🔍 Calculate risk'}
            </button>
          </div>
        </div>
      )}

      {/* ─── Step 3: Result ─── */}
      {step === 3 && result && (
        <div>
          <div className={`rounded-2xl p-6 text-center mb-4`}
            style={{
              background: result.riskLevel === 'HIGH' ? '#2a0a0a' : result.riskLevel === 'MEDIUM' ? '#2a2000' : '#0a2a1a',
              border: `1px solid ${result.riskLevel === 'HIGH' ? 'var(--danger)' : result.riskLevel === 'MEDIUM' ? 'var(--warn)' : 'var(--success)'}`,
            }}>
            <div className="text-5xl mb-3">
              {result.riskLevel === 'HIGH' ? '🚨' : result.riskLevel === 'MEDIUM' ? '⚠️' : '✅'}
            </div>
            <div className="text-xl font-bold mb-2" style={{ color: result.riskLevel === 'HIGH' ? 'var(--danger)' : result.riskLevel === 'MEDIUM' ? 'var(--warn)' : 'var(--success)' }}>
              {result.riskLevel === 'HIGH' ? 'High Risk — Doctor Alerted' : result.riskLevel === 'MEDIUM' ? 'Moderate Risk — Consult Recommended' : 'Low Risk — Continue Monitoring'}
            </div>
            <div className="text-sm" style={{ color: 'var(--text2)' }}>
              {result.riskLevel === 'HIGH'
                ? 'Your symptoms indicate high risk. Do NOT leave home. Your doctor has been notified and will contact you within 30 minutes.'
                : result.riskLevel === 'MEDIUM'
                ? 'Some risk factors detected. Book a teleconsult within 24 hours and continue daily monitoring.'
                : 'Current profile suggests low risk. Continue daily monitoring and report any new symptoms immediately.'}
            </div>
            <div className="text-xs mt-3" style={{ color: 'var(--text3)' }}>
              Risk score: {result.riskScore}/20 · This is a risk assessment, not a diagnosis
            </div>
          </div>

          {result.riskLevel === 'HIGH' && (
            <div className="flex gap-2 p-3 rounded-xl mb-3 text-sm"
              style={{ background: '#2a1010', border: '1px solid #6a2020', color: '#ffaaaa' }}>
              <span>🚨</span>
              <div>Emergency alert sent to your assigned doctor and Nairobi County Health team.</div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 mb-2">
            <button className="btn btn-secondary" onClick={() => router.push('/patient/book')}>📅 Book doctor</button>
            <button className="btn btn-primary" onClick={() => router.push('/patient/track')}>📊 Log vitals</button>
          </div>
          <button className="btn btn-secondary btn-full" onClick={() => { setStep(0); setResult(null); setSymptoms({}); setExposure({}); }}>
            🔄 Start new assessment
          </button>
        </div>
      )}
    </AppShell>
  );
}
