'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { authAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    phone: '', password: '', name: '', email: '',
    role: 'PATIENT', age: '', location: '', specialty: '', facility: '',
  });

  const set = (k: string) => (e: any) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: any) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = mode === 'login'
        ? await authAPI.login({ phone: form.phone, password: form.password })
        : await authAPI.register(form);
      setAuth(res.data.user, res.data.token);
      const role = res.data.user.role;
      toast.success(`Welcome${mode === 'register' ? ' to ViraGuard' : ' back'}!`);
      if (role === 'PATIENT') router.push('/patient/home');
      else if (role === 'DOCTOR') router.push('/doctor/dashboard');
      else router.push('/admin/overview');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8"
      style={{ background: 'radial-gradient(ellipse at 20% 50%,#0a2a4a,transparent 60%),radial-gradient(ellipse at 80% 20%,#0d3a2a,transparent 60%),var(--bg)' }}>

      {/* Logo */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl"
          style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))' }}>🧬</div>
        <div>
          <div className="text-2xl font-bold">Vira<span style={{ color: 'var(--accent)' }}>Guard</span></div>
          <div className="text-xs" style={{ color: 'var(--text3)' }}>Outbreak Care Platform</div>
        </div>
      </div>

      <div className="w-full max-w-sm">
        {/* Demo credentials callout */}
        <div className="card mb-4 text-xs" style={{ borderColor: 'var(--accent2)', background: '#0a1a2a' }}>
          <div className="font-semibold mb-1" style={{ color: 'var(--accent2)' }}>Demo credentials</div>
          <div style={{ color: 'var(--text2)' }}>Admin: <code>+254700000000</code> / <code>Admin1234!</code></div>
          <div style={{ color: 'var(--text2)' }}>Doctor: <code>+254711000001</code> / <code>Doctor1234!</code></div>
          <div style={{ color: 'var(--text2)' }}>Patient: <code>+254722000001</code> / <code>Patient1234!</code></div>
        </div>

        {/* Mode toggle */}
        <div className="flex rounded-xl overflow-hidden border mb-5" style={{ borderColor: 'var(--border)' }}>
          {(['login', 'register'] as const).map(m => (
            <button key={m} onClick={() => setMode(m)}
              className="flex-1 py-2.5 text-sm font-medium transition-all capitalize"
              style={{ background: mode === m ? 'var(--accent)' : 'var(--card)', color: mode === m ? 'var(--bg)' : 'var(--text2)' }}>
              {m === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {mode === 'register' && (
            <>
              <div>
                <label className="label">Full name</label>
                <input className="input" placeholder="e.g. Amara Osei" value={form.name} onChange={set('name')} required />
              </div>
              <div>
                <label className="label">Role</label>
                <select className="input" value={form.role} onChange={set('role')}>
                  <option value="PATIENT">Patient</option>
                  <option value="DOCTOR">Doctor / Health Worker</option>
                  <option value="ADMIN">Admin / Health Authority</option>
                </select>
              </div>
              {form.role === 'PATIENT' && (
                <>
                  <div>
                    <label className="label">Age</label>
                    <input className="input" type="number" placeholder="Age" value={form.age} onChange={set('age')} />
                  </div>
                  <div>
                    <label className="label">Location / neighbourhood</label>
                    <input className="input" placeholder="e.g. Kibera, Nairobi" value={form.location} onChange={set('location')} />
                  </div>
                </>
              )}
              {form.role === 'DOCTOR' && (
                <>
                  <div>
                    <label className="label">Specialty</label>
                    <input className="input" placeholder="e.g. Infectious Disease" value={form.specialty} onChange={set('specialty')} />
                  </div>
                  <div>
                    <label className="label">Facility</label>
                    <input className="input" placeholder="e.g. Kenyatta National Hospital" value={form.facility} onChange={set('facility')} />
                  </div>
                </>
              )}
            </>
          )}

          <div>
            <label className="label">Phone number</label>
            <input className="input" type="tel" placeholder="+254700000000" value={form.phone} onChange={set('phone')} required />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={set('password')} required />
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-full mt-2 py-3">
            {loading ? <span className="w-4 h-4 border-2 border-bg border-t-transparent rounded-full spinner" /> : null}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="text-center text-xs mt-4" style={{ color: 'var(--text3)' }}>
          By continuing you agree to ViraGuard&apos;s Terms &amp; Privacy Policy.<br />
          Data protected under Kenya Data Protection Act 2019.
        </div>
      </div>
    </div>
  );
}
