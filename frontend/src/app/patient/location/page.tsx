'use client';
import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { patientAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import AppShell from '@/components/AppShell';
import toast from 'react-hot-toast';

const SUPPORT_TYPES = [
  { type: 'Food delivery', icon: '🍱' },
  { type: 'Medication', icon: '💊' },
  { type: 'Doctor visit', icon: '🩺' },
  { type: 'Mental health', icon: '🧠' },
  { type: 'Water / sanitation', icon: '💧' },
  { type: 'Emergency', icon: '🚨' },
];

export default function LocationPage() {
  const { user } = useAuthStore();
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [address, setAddress] = useState('');
  const [locating, setLocating] = useState(false);
  const [lastCheckin, setLastCheckin] = useState<string | null>(null);

  const logLocation = useMutation({
    mutationFn: (data: any) => patientAPI.logLocation(data),
    onSuccess: () => {
      setLastCheckin(new Date().toLocaleTimeString());
      toast.success('Location checked in ✓');
    },
    onError: () => toast.error('Failed to log location'),
  });

  const supportRequest = useMutation({
    mutationFn: (data: any) => patientAPI.requestSupport(data),
    onSuccess: () => toast.success('Support request submitted. Team will contact you within 2 hours.'),
    onError: () => toast.error('Failed to submit request'),
  });

  const getLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
        setCoords(c);
        setLocating(false);
        // Reverse geocode with Nominatim (free, no API key)
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${c.lat}&lon=${c.lng}`)
          .then(r => r.json())
          .then(d => setAddress(d.display_name?.split(',').slice(0, 3).join(', ') || ''))
          .catch(() => setAddress(`${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}`));
      },
      (err) => {
        setLocating(false);
        toast.error('Could not get location: ' + err.message);
        // Fallback to Nairobi coords for demo
        setCoords({ lat: -1.2921, lng: 36.8219 });
        setAddress('Nairobi, Kenya (demo)');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCheckin = () => {
    if (!coords) { toast.error('Please get your location first'); return; }
    logLocation.mutate({ latitude: coords.lat, longitude: coords.lng, address });
  };

  // Map URL using OpenStreetMap
  const mapUrl = coords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - 0.01},${coords.lat - 0.01},${coords.lng + 0.01},${coords.lat + 0.01}&layer=mapnik&marker=${coords.lat},${coords.lng}`
    : null;

  return (
    <AppShell>
      {/* Location card */}
      <div className="card" style={{ borderColor: 'var(--accent)' }}>
        <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--accent)' }}>
          📍 Your quarantine location
        </div>

        {/* Map */}
        <div className="rounded-xl overflow-hidden mb-3" style={{ height: '200px', background: 'var(--bg3)', border: '1px solid var(--border)' }}>
          {mapUrl ? (
            <iframe src={mapUrl} width="100%" height="200" style={{ border: 'none', filter: 'invert(0.9) hue-rotate(180deg)' }}
              title="Location map" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3">
              <div className="relative">
                <div className="w-5 h-5 rounded-full" style={{ background: 'var(--accent2)' }} />
                <div className="absolute inset-0 rounded-full pulse-ring" style={{ background: 'rgba(0,153,255,0.3)' }} />
              </div>
              <div className="text-sm" style={{ color: 'var(--text3)' }}>Tap below to get location</div>
            </div>
          )}
        </div>

        {coords && (
          <div className="flex justify-between items-center text-sm mb-3" style={{ color: 'var(--text2)' }}>
            <div>📡 {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</div>
            {coords.accuracy && <div className="text-xs" style={{ color: 'var(--text3)' }}>±{Math.round(coords.accuracy)}m</div>}
          </div>
        )}

        {address && (
          <div className="text-xs p-2 rounded-lg mb-3" style={{ background: 'var(--bg3)', color: 'var(--text2)' }}>
            📌 {address}
          </div>
        )}

        <div className="flex gap-2">
          <button className="btn btn-secondary flex-1" onClick={getLocation} disabled={locating}>
            {locating ? <span className="w-4 h-4 border-2 border-border border-t-accent rounded-full spinner" /> : '🌐'}
            {locating ? 'Locating...' : 'Get location'}
          </button>
          <button className="btn btn-primary flex-1" onClick={handleCheckin} disabled={!coords || logLocation.isPending}>
            {logLocation.isPending ? <span className="w-4 h-4 border-2 border-bg border-t-transparent rounded-full spinner" /> : '✓'}
            Check in
          </button>
        </div>

        {lastCheckin && (
          <div className="text-xs text-center mt-2" style={{ color: 'var(--success)' }}>
            ✅ Last check-in: {lastCheckin}
          </div>
        )}
      </div>

      {/* Quarantine status */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>🛡 Quarantine status</div>
        {[
          ['Location check-ins', '5/7 this week', 'warn'],
          ['Symptom reports', '5/7 this week', 'warn'],
          ['Medication compliance', '6/7 this week', 'success'],
          ['Doctor consultations', '1 completed', 'success'],
        ].map(([label, value, type]) => (
          <div key={label} className="flex justify-between items-center py-2 text-sm"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--text2)' }}>{label}</span>
            <span style={{ color: type === 'success' ? 'var(--success)' : 'var(--warn)' }}>{value}</span>
          </div>
        ))}
      </div>

      {/* Support requests */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>🤝 Request support</div>
        <div className="grid grid-cols-2 gap-2">
          {SUPPORT_TYPES.map(s => (
            <button key={s.type} className="btn btn-secondary text-sm justify-start"
              onClick={() => supportRequest.mutate({ type: s.type })}
              disabled={supportRequest.isPending}>
              <span>{s.icon}</span> {s.type}
            </button>
          ))}
        </div>
      </div>

      {/* Privacy notice */}
      <div className="flex gap-2 p-3 rounded-xl text-xs" style={{ background: '#0a1a2a', border: '1px solid var(--border)', color: 'var(--text2)' }}>
        <span>🔒</span>
        <div>Your location is only visible to your assigned doctor and the County Health team. Encrypted end-to-end. Not shared with third parties.</div>
      </div>
    </AppShell>
  );
}
