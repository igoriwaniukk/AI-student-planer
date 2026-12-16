import { useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/useLang';
import { voiceSupported, listen } from '../lib/voice';
import { AddIconPlate, SendArrow } from './addIcons';

function MicIcon({ color = '#fff' }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" /></svg>;
}

// The text box where the student tells the dog what to add ("Math test on
// Friday"); the purple arrow (or Enter) sends it. The microphone (where
// speech recognition is available, see lib/voice.js): say it instead — the
// words appear in the box as you speak, and when you stop talking it's sent
// by itself. `busy`: the dog is adding it, so three dots show instead.
export function AskBox({ onSubmit, busy = false, autoFocus = false, height = 54, onFocus, onBlur }) {
  const { t } = useLang();
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [denied, setDenied] = useState(false);
  const stopRef = useRef(null);
  const heard = useRef('');
  const canTalk = voiceSupported();
  useEffect(() => () => stopRef.current?.(), []);
  const go = (value = text) => {
    if (!value.trim() || busy) return;
    onSubmit(value.trim());
    setText('');
  };
  const talk = () => {
    if (listening) { stopRef.current?.(); return; }
    setDenied(false);
    heard.current = '';
    setListening(true);
    stopRef.current = listen({
      onText: (said) => { heard.current = said; setText(said); },
      onError: (code) => { if (code === 'denied') setDenied(true); },
      onEnd: () => {
        setListening(false);
        stopRef.current = null;
        if (heard.current.trim()) go(heard.current);
      },
    });
  };
  if (busy) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, height, borderRadius: 16, background: '#1c1a26', border: '1.5px solid #2a2836', padding: '0 16px', fontSize: 14.5, fontWeight: 700, color: '#c9baff' }}>
        <span style={{ display: 'flex', gap: 4 }}>
          {[0, 1, 2].map((i) => <span key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#a58cff', animation: 'typingBounce 1.1s ease-in-out infinite', animationDelay: i * 0.15 + 's' }} />)}
        </span>
        {t('dog.adding')}
      </div>
    );
  }
  return (
    <>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, height, borderRadius: 16, background: '#1c1a26', border: '1.5px solid ' + (listening ? '#ff6b7d' : text ? '#8b6dff' : '#3a3550'), boxShadow: listening ? '0 0 0 4px rgba(255,107,125,.15)' : 'none', padding: '0 7px 0 14px' }}>
      <input
        value={text}
        autoFocus={autoFocus}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') go(); }}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={listening ? t('dog.listening') : t('dog.placeholder')}
        enterKeyHint="send"
        style={{ flex: 1, minWidth: 0, height: '100%', background: 'transparent', border: 'none', outline: 'none', color: '#f4f4f7', fontSize: 16, fontFamily: 'inherit' }}
      />
      {canTalk && (
        <div
          role="button"
          aria-label={listening ? t('dog.micStop') : t('dog.mic')}
          onClick={talk}
          style={{ width: 40, height: 40, flex: 'none', borderRadius: 12, display: 'grid', placeItems: 'center', cursor: 'pointer', background: listening ? '#ff6b7d' : 'transparent', border: listening ? 'none' : '1.5px solid #3a3550' }}
        >
          {listening ? <span style={{ width: 13, height: 13, borderRadius: 3, background: '#fff' }} /> : <MicIcon color="#c9baff" />}
        </div>
      )}
      <div
        role="button"
        aria-label={t('chat.send')}
        onClick={() => go()}
        style={{ width: 40, height: 40, flex: 'none', borderRadius: 12, display: 'grid', placeItems: 'center', cursor: text.trim() ? 'pointer' : 'default', background: text.trim() ? 'linear-gradient(155deg,#8b6dff,#6d4dff)' : '#2a2836' }}
      >
        <SendArrow />
      </div>
    </div>
    {denied && <div style={{ fontSize: 12, color: '#ffb3bd', marginTop: 7, textAlign: 'center', lineHeight: 1.35 }}>{t('dog.micDenied')}</div>}
    </>
  );
}

// Tapping the dog in the corner: a bubble above it. Tell it what to add
// (it puts it in the plan by itself), or tap Task / Exam / Weekly / Chat.
export function DogAskPanel({ busy, bottom, onSubmit, onClose, onTask, onExam, onWeekly, onChat, onFocus, onBlur, tail = 'right' }) {
  const { t } = useLang();
  const tiles = [['task', t('quickAdd.taskTitle'), onTask], ['exam', t('dog.exam'), onExam], ['week', t('dog.weekly'), onWeekly], ['chat', t('dog.chat'), onChat]];
  return (
    <>
      <div onClick={busy ? undefined : onClose} style={{ position: 'absolute', inset: 0, zIndex: 46, background: 'rgba(4,4,8,.62)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)' }} />
      <div style={{ position: 'absolute', left: 14, right: 14, bottom, zIndex: 47, borderRadius: 24, background: '#14121c', border: '1.5px solid #2a2836', padding: '18px 16px 14px', boxShadow: '0 18px 40px rgba(0,0,0,.5)', animation: 'fadeUp .22s ease both' }}>
        <span style={{ position: 'absolute', ...(tail === 'center' ? { left: '50%', marginLeft: -9 } : { right: 40 }), bottom: -10, width: 18, height: 18, background: '#14121c', borderRight: '1.5px solid #2a2836', borderBottom: '1.5px solid #2a2836', transform: 'rotate(45deg)' }} />
        <div style={{ fontSize: 19, fontWeight: 900, letterSpacing: '-.01em' }}>{t('dog.askTitle')}</div>
        <div style={{ fontSize: 13, color: '#a3a3b3', marginTop: 4, lineHeight: 1.4 }}>{t('dog.askSub')}</div>
        <div style={{ marginTop: 14 }}><AskBox onSubmit={onSubmit} busy={busy} onFocus={onFocus} onBlur={onBlur} height={52} /></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginTop: 12, opacity: busy ? 0.4 : 1, pointerEvents: busy ? 'none' : undefined }}>
          {tiles.map(([kind, label, fn]) => (
            <div key={kind} role="button" onClick={fn} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '11px 2px 10px', borderRadius: 16, background: '#17161f', border: '1.5px solid #26252f', cursor: 'pointer', fontSize: 12, fontWeight: 800, color: '#d9d9e6', textAlign: 'center', lineHeight: 1.15 }}>
              <AddIconPlate kind={kind} />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
