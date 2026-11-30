// A thick, rounded progress bar (with an optional label inside).
export function ThickBar({ pct, done, height = 18, label }) {
  return (
    <div style={{ position: 'relative', height, borderRadius: 99, background: 'rgba(255,255,255,.08)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: Math.max(0, Math.min(100, pct)) + '%', borderRadius: 99, background: done ? 'linear-gradient(90deg,#2fbf73,#35d07f)' : 'linear-gradient(90deg,#8b6dff,#a58cff)' }}>
        <div style={{ position: 'absolute', left: 8, right: 8, top: Math.round(height * 0.22), height: 3, borderRadius: 9, background: 'rgba(255,255,255,.3)' }} />
      </div>
      {label != null && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: height >= 18 ? 11.5 : 10.5, fontWeight: 800, color: '#fff', textShadow: '0 1px 2px rgba(0,0,0,.35)' }}>{label}</div>}
    </div>
  );
}
