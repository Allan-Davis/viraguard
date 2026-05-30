'use client';
import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { appointmentAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';
import toast from 'react-hot-toast';

const TIME_SLOTS = ['9:00 AM', '10:30 AM', '12:00 PM', '2:00 PM', '3:30 PM', '5:00 PM'];

export default function BookPage() {
  const [selectedSlot, setSelectedSlot] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [consultType, setConsultType] = useState('VIDEO');
  const [notes, setNotes] = useState('');

  const { data: doctors = [] } = useQuery({
    queryKey: ['doctors'],
    queryFn: () => appointmentAPI.getDoctors().then(r => r.data),
  });

  const { data: vaccines = [] } = useQuery({
    queryKey: ['vaccines'],
    queryFn: () => appointmentAPI.getVaccines().then(r => r.data),
  });

  const { data: appointments = [] } = useQuery({
    queryKey: ['appointments'],
    queryFn: () => appointmentAPI.getAll().then(r => r.data),
  });

  const bookAppt = useMutation({
    mutationFn: (data: any) => appointmentAPI.create(data),
    onSuccess: () => toast.success('Consultation booked! You will receive an SMS confirmation.'),
    onError: () => toast.error('Failed to book consultation'),
  });

  const bookVaccine = useMutation({
    mutationFn: (data: any) => appointmentAPI.bookVaccine(data),
    onSuccess: () => toast.success('Vaccine appointment booked!'),
    onError: () => toast.error('Failed to book vaccine appointment'),
  });

  const handleBook = () => {
    if (!selectedSlot || !selectedDoctor) { toast.error('Please select a slot and doctor'); return; }
    const [doctorId] = selectedDoctor.split('|');
    const today = new Date();
    const [time, ampm] = selectedSlot.split(' ');
    const [h, m] = time.split(':');
    let hours = parseInt(h);
    if (ampm === 'PM' && hours !== 12) hours += 12;
    today.setHours(hours, parseInt(m), 0, 0);
    bookAppt.mutate({ doctorId, type: consultType, scheduledAt: today.toISOString(), notes });
  };

  return (
    <AppShell>
      {/* Video consultation */}
      <div className="card" style={{ borderColor: 'var(--accent2)' }}>
        <div className="text-sm font-semibold mb-1 flex items-center gap-2" style={{ color: 'var(--accent2)' }}>
          📹 Video consultation (safest — no travel)
        </div>
        <p className="text-xs mb-3" style={{ color: 'var(--text2)' }}>
          Consult from home — safe for quarantine patients
        </p>

        <div className="mb-3">
          <label className="label">Select doctor</label>
          <select className="input" value={selectedDoctor} onChange={e => setSelectedDoctor(e.target.value)}>
            <option value="">Choose a doctor...</option>
            {doctors.length > 0
              ? doctors.map((d: any) => (
                  <option key={d.id} value={`${d.id}|${d.user.name}`}>
                    {d.user.name} — {d.specialty} ({d.facility})
                  </option>
                ))
              : (
                <>
                  <option value="demo-doc-1|Dr. Fatuma Ali">Dr. Fatuma Ali — Infectious Disease (KNH)</option>
                  <option value="demo-doc-2|Dr. John Mwenda">Dr. John Mwenda — Emergency Medicine (NWH)</option>
                  <option value="demo-doc-3|Dr. Ruth Kamau">Dr. Ruth Kamau — Internal Medicine (KNH)</option>
                </>
              )
            }
          </select>
        </div>

        <div className="mb-3">
          <label className="label">Consultation type</label>
          <div className="flex gap-2">
            {['VIDEO', 'CALLBACK', 'IN_PERSON'].map(t => (
              <button key={t} onClick={() => setConsultType(t)}
                className="btn btn-sm flex-1"
                style={{ background: consultType === t ? 'var(--accent2)' : 'var(--card2)', color: consultType === t ? '#fff' : 'var(--text2)', border: `1px solid ${consultType === t ? 'var(--accent2)' : 'var(--border)'}` }}>
                {t === 'VIDEO' ? '📹' : t === 'CALLBACK' ? '📞' : '🏥'} {t.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3">
          <label className="label">Available time slots (today)</label>
          <div className="flex flex-wrap gap-2">
            {TIME_SLOTS.map(t => (
              <button key={t} onClick={() => setSelectedSlot(t)}
                className="btn btn-sm"
                style={{ background: selectedSlot === t ? 'var(--accent)' : 'var(--card2)', color: selectedSlot === t ? 'var(--bg)' : 'var(--text)', border: `1px solid ${selectedSlot === t ? 'var(--accent)' : 'var(--border)'}` }}>
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3">
          <label className="label">Reason / notes (optional)</label>
          <textarea className="input" rows={2} placeholder="Briefly describe your concern..."
            value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        <button className="btn btn-primary btn-full" onClick={handleBook} disabled={bookAppt.isPending}>
          {bookAppt.isPending ? <span className="w-4 h-4 border-2 border-bg border-t-transparent rounded-full spinner" /> : '📅'}
          Book consultation
        </button>
      </div>

      {/* Upcoming appointments */}
      {appointments.length > 0 && (
        <div className="card">
          <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>📋 Your appointments</div>
          {appointments.slice(0, 3).map((a: any) => (
            <div key={a.id} className="flex items-center gap-3 py-2" style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="text-2xl">{a.type === 'VIDEO' ? '📹' : a.type === 'VACCINATION' ? '💉' : '🏥'}</div>
              <div className="flex-1">
                <div className="text-sm font-medium">{a.doctor?.user?.name || 'Doctor'}</div>
                <div className="text-xs" style={{ color: 'var(--text3)' }}>
                  {new Date(a.scheduledAt).toLocaleDateString()} · {a.type}
                </div>
              </div>
              <span className={`badge ${a.status === 'CONFIRMED' ? 'badge-green' : a.status === 'PENDING' ? 'badge-yellow' : 'badge-gray'}`}>
                {a.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Vaccine slots */}
      <div className="text-sm font-semibold mb-3 mt-2">💉 Vaccination appointments</div>
      {(vaccines.length > 0 ? vaccines : [
        { id: 'v1', name: 'rVSV-ZEBOV (Ervebo)', date: '2025-06-03', time: '09:00', facility: 'Kenyatta National Hospital', slots: 8 },
        { id: 'v2', name: 'Ad26.ZEBOV / MVA-BN-Filo', date: '2025-06-05', time: '14:00', facility: 'Nairobi West Hospital', slots: 3 },
        { id: 'v3', name: 'rVSV-ZEBOV (Ervebo)', date: '2025-06-07', time: '10:30', facility: 'Pumwani Maternity', slots: 12 },
      ]).map((v: any) => (
        <div key={v.id} className="card">
          <div className="flex justify-between items-start mb-2">
            <div>
              <div className="font-medium text-sm">{v.name}</div>
              <div className="text-xs" style={{ color: 'var(--text3)' }}>{v.facility}</div>
            </div>
            <span className="badge badge-blue">{v.slots} slots</span>
          </div>
          <div className="flex gap-4 text-xs mb-3" style={{ color: 'var(--text2)' }}>
            <span>📅 {v.date}</span>
            <span>🕐 {v.time}</span>
          </div>
          <button className="btn btn-secondary btn-sm"
            onClick={() => bookVaccine.mutate({ vaccineName: v.name, facility: v.facility, scheduledAt: `${v.date}T${v.time}` })}>
            💉 Book slot
          </button>
        </div>
      ))}
    </AppShell>
  );
}
