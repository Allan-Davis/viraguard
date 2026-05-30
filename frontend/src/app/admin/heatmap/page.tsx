'use client';
import { useQuery } from '@tanstack/react-query';
import { adminAPI } from '@/lib/api';
import AppShell from '@/components/AppShell';
import { useEffect, useRef } from 'react';

export default function AdminHeatmapPage() {
  const mapRef = useRef<any>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  const { data: heatmapData = [] } = useQuery({
    queryKey: ['heatmap'],
    queryFn: () => adminAPI.getHeatmap().then(r => r.data),
  });

  // Demo fallback data
  const points = heatmapData.length > 0 ? heatmapData : [
    { id: '1', user: { name: 'Amara Osei' }, latitude: -1.3167, longitude: 36.7892, location: 'Kibera', riskLevel: 'HIGH' },
    { id: '2', user: { name: 'Faith Wanjiku' }, latitude: -1.2677, longitude: 36.8052, location: 'Westlands', riskLevel: 'MEDIUM' },
    { id: '3', user: { name: 'David Mwangi' }, latitude: -1.2208, longitude: 36.8985, location: 'Kasarani', riskLevel: 'LOW' },
    { id: '4', user: { name: 'Grace Achieng' }, latitude: -1.2630, longitude: 36.8494, location: 'Mathare', riskLevel: 'HIGH' },
    { id: '5', user: { name: 'James Kimani' }, latitude: -1.1456, longitude: 36.9642, location: 'Ruiru', riskLevel: 'MEDIUM' },
  ];

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Dynamically load Leaflet
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const loadMap = async () => {
      const L = (await import('leaflet')).default;

      if (!mapRef.current || mapInstanceRef.current) return;

      const map = L.map(mapRef.current, {
        center: [-1.2921, 36.8219],
        zoom: 11,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        className: 'map-tiles',
      }).addTo(map);

      mapInstanceRef.current = map;

      // Add markers
      points.forEach(p => {
        const color = p.riskLevel === 'HIGH' ? '#ff4757' : p.riskLevel === 'MEDIUM' ? '#ffa502' : '#2ed573';
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:20px;height:20px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 0 8px ${color}66;position:relative">
            <div style="position:absolute;inset:-6px;border-radius:50%;background:${color}33;animation:pulse 1.5s ease-out infinite"></div>
          </div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        const marker = L.marker([p.latitude, p.longitude], { icon })
          .addTo(map)
          .bindPopup(`
            <div style="background:#1e2d42;color:#e8f0fe;padding:8px 12px;border-radius:8px;font-family:sans-serif;min-width:160px">
              <strong style="font-size:0.9rem">${p.user?.name || 'Patient'}</strong><br>
              <span style="color:#8fafc7;font-size:0.78rem">${p.location}</span><br>
              <span style="color:${color};font-size:0.78rem;font-weight:600">● ${p.riskLevel} RISK</span>
            </div>
          `, { className: 'dark-popup' });

        markersRef.current.push(marker);
      });
    };

    loadMap();

    return () => {
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  const riskCounts = {
    HIGH: points.filter(p => p.riskLevel === 'HIGH').length,
    MEDIUM: points.filter(p => p.riskLevel === 'MEDIUM').length,
    LOW: points.filter(p => p.riskLevel === 'LOW').length,
  };

  return (
    <AppShell>
      <div className="section-title">Outbreak heatmap — Nairobi</div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="stat-card"><div className="text-xl font-bold" style={{ color: 'var(--danger)' }}>{riskCounts.HIGH}</div><div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>High risk</div></div>
        <div className="stat-card"><div className="text-xl font-bold" style={{ color: 'var(--warn)' }}>{riskCounts.MEDIUM}</div><div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Moderate</div></div>
        <div className="stat-card"><div className="text-xl font-bold" style={{ color: 'var(--success)' }}>{riskCounts.LOW}</div><div className="text-xs mt-1" style={{ color: 'var(--text3)' }}>Stable</div></div>
      </div>

      {/* Map */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <style>{`
          .map-tiles { filter: invert(0.9) hue-rotate(180deg) brightness(0.9); }
          .dark-popup .leaflet-popup-content-wrapper { background: #1e2d42; border: 1px solid #2a3f5a; color: #e8f0fe; border-radius: 10px; }
          .dark-popup .leaflet-popup-tip { background: #1e2d42; }
          @keyframes pulse { 0% { transform:scale(1);opacity:1 } 100% { transform:scale(2.5);opacity:0 } }
        `}</style>
        <div ref={mapRef} style={{ height: '300px', width: '100%', borderRadius: '14px' }} />
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-3 mb-3 flex-wrap">
        {[['var(--danger)', 'High risk'], ['var(--warn)', 'Moderate'], ['var(--success)', 'Stable']].map(([c, l]) => (
          <div key={l} className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--text2)' }}>
            <div className="w-3 h-3 rounded-full" style={{ background: c }} />
            {l}
          </div>
        ))}
      </div>

      {/* Active zones */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>📍 Active quarantine zones</div>
        {[
          ['Kibera', 'HIGH', '128 people'],
          ['Mathare', 'HIGH', '94 people'],
          ['Westlands', 'MEDIUM', '67 people'],
          ['Kasarani', 'LOW', '45 people'],
          ['Ruiru', 'MEDIUM', '38 people'],
        ].map(([zone, risk, pop]) => (
          <div key={zone} className="flex justify-between items-center py-2 text-sm"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <div>{zone}</div>
            <div className="flex items-center gap-2">
              <span style={{ fontSize: '0.72rem', color: 'var(--text3)' }}>{pop}</span>
              <span className={`badge ${risk === 'HIGH' ? 'badge-red' : risk === 'MEDIUM' ? 'badge-yellow' : 'badge-green'}`}>
                {risk}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Patient list */}
      <div className="card">
        <div className="text-sm font-semibold mb-3" style={{ color: 'var(--text2)' }}>👥 Mapped patients</div>
        {points.map(p => (
          <div key={p.id} className="flex items-center gap-3 py-2 text-sm"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
              style={{ background: 'var(--card2)', color: p.riskLevel === 'HIGH' ? 'var(--danger)' : p.riskLevel === 'MEDIUM' ? 'var(--warn)' : 'var(--success)' }}>
              {p.user?.name?.split(' ').map((n: string) => n[0]).join('').slice(0,2)}
            </div>
            <div className="flex-1">
              <div className="font-medium">{p.user?.name}</div>
              <div className="text-xs" style={{ color: 'var(--text3)' }}>{p.location}</div>
            </div>
            <span className={`badge ${p.riskLevel === 'HIGH' ? 'badge-red' : p.riskLevel === 'MEDIUM' ? 'badge-yellow' : 'badge-green'}`}>
              {p.riskLevel}
            </span>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
