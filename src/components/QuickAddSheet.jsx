import { useState } from 'react';
import { saveActivityLine } from '../lib/plansView';
import { useLang } from '../lib/useLang';
import { PugLive } from './PugMascot';
import Dog2D from './pugWorld/Dog2D';
import { AskBox } from './DogAsk';
import { AddIconPlate } from './addIcons';
import { DOG_ASK_EVENT, OPEN_CHAT_EVENT } from '../lib/chatContext';
import ActivityForm from './ActivityForm';
import { showAdded, weekItem } from '../lib/addedFx';

// The weekly-activity form's header colour (teal, like weekly activities).
const WEEK = { bg: '#1fc9aa', edge: '#13957e', text: '#04221d' };

// The center + button's add screen: your main dog (the pug before the dog
// game starts) asks what to add. Type it and the dog adds it by itself
// (ChatWidget, via DOG_ASK_EVENT), or pick a task, an exam date (routes into
// the Deadline flow), a weekly activity (added right here, it's just a few
// fields) or the chat. Full screen rather than a bottom sheet.
export default function QuickAddSheet({ open, onClose, onAddExam, onAddTask, recurringActivities, setRecurringActivities, initialMode = 'menu', pw = null, studentName = '' }) {
  const { t } = useLang();
  const [mode, setMode] = useState(initialMode);

  if (!open) return null;

  function close() {
    setMode('menu');
    onClose();
  }
  const dogId = pw?.enabled && pw.started ? pw.state.favorite : null;
  const firstName = (studentName || '').trim().split(/\s+/)[0];
  const rows = [
    ['task', t('quickAdd.taskTitle'), t('quickAdd.taskDesc'), () => { close(); onAddTask(); }],
    ['exam', t('quickAdd.examTile'), t('quickAdd.examShort'), () => { onAddExam(); close(); }],
    ['week', t('quickAdd.activityTitle'), t('quickAdd.activityShort'), () => setMode('activity')],
    ['chat', t('dog.chatTitle'), t('dog.chatDesc'), () => { close(); window.dispatchEvent(new Event(OPEN_CHAT_EVENT)); }],
  ];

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
            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 'max(0px, calc(var(--top-pad) - 18px))' }}>
              <div role="button" aria-label={t('notif.close')} onClick={close} style={roundBtn}>✕</div>
            </div>
            <div style={{ position: 'relative', height: 186, display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>
              <div style={{ position: 'absolute', left: '50%', top: '55%', width: 240, height: 240, transform: 'translate(-50%,-50%)', background: 'radial-gradient(circle,rgba(139,109,255,.32),transparent 65%)', pointerEvents: 'none' }} />
              <div style={{ position: 'relative', width: 160, height: 160, marginRight: 70 }}>
                {dogId ? <Dog2D dogId={dogId} worn={pw.state.outfits.worn[dogId]} /> : <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}><PugLive size={112} /></div>}
              </div>
              <div style={{ position: 'absolute', right: 0, top: 0, maxWidth: 150, padding: '9px 12px', borderRadius: '16px 16px 16px 4px', background: '#1c1830', border: '1px solid rgba(139,109,255,.45)', fontSize: 13, fontWeight: 750, lineHeight: 1.35, animation: 'pugBubbleIn .3s cubic-bezier(.34,1.56,.64,1) .1s both' }}>
                {firstName ? t('dog.hello', { name: firstName }) : t('dog.helloNoName')}
              </div>
            </div>
            <div style={{ marginTop: 14 }}>
              <AskBox height={56} onSubmit={(text) => { close(); window.dispatchEvent(new CustomEvent(DOG_ASK_EVENT, { detail: { text } })); }} />
            </div>
            <div style={{ fontSize: 12, color: '#8a8a99', marginTop: 8, textAlign: 'center' }}>✓ {t('dog.hint')}</div>
            <div style={{ marginTop: 16, borderRadius: 20, background: '#121118', border: '1.5px solid #24232f', padding: '2px 14px' }}>
              {rows.map(([kind, title, desc, fn], i) => (
                <div key={kind} role="button" onClick={fn} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: i ? '1px solid #1f1e28' : 'none', cursor: 'pointer' }}>
                  <AddIconPlate kind={kind} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 800 }}>{title}</div>
                    <div style={{ fontSize: 12, color: '#8a8a99', marginTop: 2, lineHeight: 1.35 }}>{desc}</div>
                  </div>
                  <span style={{ color: '#6f6f80', fontSize: 20 }}>›</span>
                </div>
              ))}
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
