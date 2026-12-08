// Calm line icons for adding things (the dog's bubble and the + screen), and
// the round "send" arrow. Colours follow the app: task purple, exam orange,
// weekly teal.
const PATHS = {
  task: (c) => <><rect x="4" y="4" width="16" height="16" rx="4" stroke={c} /><path d="M8.4 12.2l2.4 2.4 4.8-5" stroke={c} strokeLinecap="round" strokeLinejoin="round" /></>,
  exam: (c) => <><rect x="3.8" y="5" width="16.4" height="15" rx="3" stroke={c} /><path d="M3.8 9.4h16.4M8.4 3v3.4M15.6 3v3.4" stroke={c} strokeLinecap="round" /><circle cx="12" cy="14.6" r="2" fill={c} stroke="none" /></>,
  week: (c) => <><path d="M5 10a7 7 0 0112.4-3.6M19 14a7 7 0 01-12.4 3.6" stroke={c} strokeLinecap="round" /><path d="M17.8 3.4v3.4h-3.4M6.2 20.6v-3.4h3.4" stroke={c} strokeLinecap="round" strokeLinejoin="round" /></>,
  chat: (c) => <path d="M5 5.5h14a2 2 0 012 2v8a2 2 0 01-2 2h-7l-4.5 3.5V17.5H5a2 2 0 01-2-2v-8a2 2 0 012-2z" stroke={c} strokeLinejoin="round" />,
};
const ADD_COLOR = { task: '#a58cff', exam: '#f5a524', week: '#2ee6c5', chat: '#c9baff' };

export function AddIcon({ kind, size = 22, color }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth="1.7">{PATHS[kind](color || ADD_COLOR[kind])}</svg>;
}

// The icon on a dark round plate.
export function AddIconPlate({ kind, size = 38 }) {
  return (
    <span style={{ width: size, height: size, borderRadius: '50%', background: '#201f2a', display: 'grid', placeItems: 'center', flex: 'none' }}>
      <AddIcon kind={kind} />
    </span>
  );
}

export function SendArrow({ size = 16 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" /></svg>;
}
