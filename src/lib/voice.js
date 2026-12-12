import { isNativeApp, postToApp, onAppMessage } from './nativeBridge';
import { getCurrentLang } from './i18n';

// Speaking instead of typing (the dog's "what should I add?" box). In the
// iPhone app (version 1.1.1+, window.PulgoNative.voice) Apple's speech
// recognition runs in the app (mobile/src/voice.js); in a browser that has
// the Web Speech API (Chrome, Safari on a Mac) the browser does it. Older app
// versions never touch the microphone: iOS closes an app that uses it
// without asking in its settings, so only the app's own module is used there.

const WEB_LOCALE = { pl: 'pl-PL', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', it: 'it-IT', zh: 'zh-CN', ja: 'ja-JP' };

function webRecognition() {
  if (typeof window === 'undefined' || isNativeApp() || window.ReactNativeWebView) return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function voiceSupported() {
  if (typeof window === 'undefined') return false;
  if (isNativeApp()) return !!window.PulgoNative?.voice;
  return !!webRecognition();
}

// Starts listening. onText(text, final) gets the words so far; onEnd() when
// it stops (after a short silence, or stop()); onError(code) with 'denied'
// when the microphone isn't allowed. Returns stop().
export function listen({ onText, onEnd, onError }) {
  const lang = getCurrentLang();
  let done = false;
  const finish = () => { if (!done) { done = true; onEnd?.(); } };

  if (isNativeApp()) {
    const off = onAppMessage((msg) => {
      if (msg.type !== 'voice' || done) return;
      if (msg.event === 'result') onText?.(msg.text || '', !!msg.final);
      else if (msg.event === 'error') {
        onError?.(msg.error === 'denied' || msg.error === 'not-allowed' ? 'denied' : 'error');
        // (refused before it started: no 'end' follows)
        if (msg.error === 'denied' || msg.error === 'unavailable') { off(); finish(); }
      }
      else if (msg.event === 'end') { off(); finish(); }
    });
    postToApp('voice-start', { lang });
    return () => postToApp('voice-stop');
  }

  const Rec = webRecognition();
  if (!Rec) { onError?.('unavailable'); finish(); return () => {}; }
  const rec = new Rec();
  rec.lang = WEB_LOCALE[lang] || 'en-US';
  rec.interimResults = true;
  rec.continuous = false;
  rec.onresult = (e) => {
    const text = Array.from(e.results).map((r) => r[0]?.transcript || '').join('');
    const final = e.results[e.results.length - 1]?.isFinal;
    onText?.(text, !!final);
  };
  rec.onerror = (e) => onError?.(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : 'error');
  rec.onend = finish;
  try { rec.start(); } catch { onError?.('error'); finish(); }
  return () => { try { rec.stop(); } catch { /* already stopped */ } };
}
