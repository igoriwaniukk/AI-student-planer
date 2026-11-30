import { useState } from 'react';
import { saveActivityLine } from '../lib/plansView';
import { useLang } from '../lib/useLang';
import { PugLive } from './PugMascot';
import ActivityForm from './ActivityForm';
import { showAdded, weekItem } from '../lib/addedFx';

// Chunky colour tiles (like the first questions and the dog game): a solid
// colour with a darker 3D bottom edge.
const TASK = { bg: '#7c5cff', edge: '#5b3ee0', text: '#fff' };
const EXAM = { bg: '#f5a524', edge: '#c27d0e', text: '#2a1a00' };
const WEEK = { bg: '#1fc9aa', edge: '#13957e', text: '#04221d' };

function Tile({ c, emoji, title, desc, wide, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        gridColumn: wide ? 'span 2' : undefined, borderRadius: 24, padding: 16, marginBottom: 5, cursor: 'pointer', userSelect: 'none',
        background: c.bg, color: c.text, boxShadow: `0 5px 0 ${c.edge}`,
        ...(wide ? { display: 'flex', alignItems: 'center', gap: 14 } : null),
      }}
    >
      <div style={{ fontSize: 40, lineHeight: 1.1, flex: 'none' }}>{emoji}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1.2, marginTop: wide ? 0 : 8 }}>{title}</div>
        <div style={{ fontSize: 12.5, fontWeight: 700, opacity: 0.88, marginTop: 3, lineHeight: 1.35 }}>{desc}</div>
      </div>
      {wide && <div style={{ fontSize: 26, fontWeight: 900, flex: 'none' }}>›</div>}
    </div>
  );
}

// The center FAB's quick-add screen — the one place a student can add a
// task, an exam date (routes into the Deadline flow) or a recurring weekly
// activity (added right here, since it's just a few fields). Pulgo asks on
// a purple stage; full screen rather than a bottom sheet.
export default function QuickAddSheet({ open, onClose, onAddExam, onAddTask, recurringActivities, setRecurringActivities, initialMode = 'menu' }) {
  const { t } = useLang();
  const [mode, setMode] = useState(initialMode);

  if (!open) return null;

  function close() {
    setMode('menu');
    onClose();
  }

  // One entry per ticked day (see saveActivityLine).
  function addActivity(fields) {
    setRecurringActivities(saveActivityLine(recurringActivities, fields));
    close();
    showAdded([weekItem(fields)]);
  }

  const roundBtn = { width: 40, height: 40, borderRadius: '50%', background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c9c9d6', cursor: 'pointer', flex: 'none' };

  return (
    <div className="sc" style={{ position: 'absolute', inset: 0, zIndex: 85, background: '#08080c', overflowY: 'auto', animation: 'quickAddIn .26s ease both' }}>
      <div style={{ position: 'relative', padding: '18px 20px 40px' }}>
        {mode === 'menu' ? (
          <>
            <div style={{ position: 'relative', height: 200, borderRadius: 28, overflow: 'hidden', marginBottom: 5, background: 'radial-gradient(circle at 50% 46%, #a58cff 0, #7c5cff 48%, #5b3ee0 100%)', boxShadow: '0 5px 0 #4a30c4', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              {[[8, 14], [86, 22], [12, 76], [85, 72]].map(([x, y], i) => (
                <span key={i} style={{ position: 'absolute', left: x + '%', top: y + '%', color: '#fff', fontSize: 14, opacity: 0.75 }}>✦</span>
              ))}
              <div onClick={close} style={{ ...roundBtn, position: 'absolute', right: 12, top: 12, background: 'rgba(0,0,0,.22)', border: 'none', color: '#fff' }}>✕</div>
              <div style={{ position: 'relative', background: '#fff', color: '#2a2440', fontSize: 16, fontWeight: 900, padding: '9px 14px', borderRadius: 16, marginBottom: 14, maxWidth: '78%', textAlign: 'center', animation: 'pugBubbleIn .3s cubic-bezier(.34,1.56,.64,1) .1s both' }}>
                {t('quickAdd.pugAsk')}
                <span style={{ position: 'absolute', left: '50%', bottom: -7, marginLeft: -7, borderLeft: '7px solid transparent', borderRight: '7px solid transparent', borderTop: '7px solid #fff' }} />
              </div>
              <PugLive size={100} style={{ boxShadow: '0 0 0 4px #fff, 0 10px 24px rgba(40,20,120,.45)' }} />
            </div>

            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-.02em', marginTop: 20, textAlign: 'center' }}>{t('quickAdd.heroTitle')}</div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 18 }}>
              <Tile wide c={TASK} emoji="📝" title={t('quickAdd.taskTitle')} desc={t('quickAdd.taskDesc')} onClick={() => { close(); onAddTask(); }} />
              <Tile c={EXAM} emoji="🎯" title={t('quickAdd.examTile')} desc={t('quickAdd.examShort')} onClick={() => { onAddExam(); close(); }} />
              <Tile c={WEEK} emoji="🗓️" title={t('quickAdd.activityTitle')} desc={t('quickAdd.activityShort')} onClick={() => setMode('activity')} />
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div onClick={() => setMode('menu')} style={{ ...roundBtn, fontSize: 20, color: '#a58cff' }}>‹</div>
              <div onClick={close} style={roundBtn}>✕</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
              <div style={{ width: 48, height: 48, borderRadius: 15, background: WEEK.bg, boxShadow: `0 4px 0 ${WEEK.edge}`, display: 'grid', placeItems: 'center', fontSize: 26, flex: 'none' }}>🗓️</div>
              <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: '-.02em' }}>{t('quickAdd.activityTitle')}</div>
            </div>

            <ActivityForm submitLabel={t('profile.addActivity')} onSubmit={addActivity} />
          </>
        )}
      </div>
    </div>
  );
}
