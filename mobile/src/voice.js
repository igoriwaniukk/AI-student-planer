// Talking to the dog: Apple's speech recognition turns what the student says
// into text, live, for the website's "what should I add?" box (see
// src/lib/voice.js in the web app). Messages from the page: 'voice-start'
// { lang } and 'voice-stop'; back to the page: { type: 'voice', event:
// 'result' | 'end' | 'error', text, final, error }. Stops by itself after a
// short silence. Without the module (an older build) it answers
// 'unavailable'.
let Speech = null;
try { Speech = require('expo-speech-recognition').ExpoSpeechRecognitionModule; } catch { Speech = null; }

const LOCALE = { pl: 'pl-PL', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', it: 'it-IT', zh: 'zh-CN', ja: 'ja-JP' };
let subs = [];
const clear = () => { subs.forEach((s) => s.remove()); subs = []; };

export async function startVoice(lang, send) {
  if (!Speech) { send({ type: 'voice', event: 'error', error: 'unavailable' }); return; }
  try {
    const perm = await Speech.requestPermissionsAsync();
    if (!perm?.granted) { send({ type: 'voice', event: 'error', error: 'denied' }); return; }
    clear();
    subs.push(Speech.addListener('result', (e) => send({ type: 'voice', event: 'result', text: e.results?.[0]?.transcript || '', final: !!e.isFinal })));
    subs.push(Speech.addListener('error', (e) => send({ type: 'voice', event: 'error', error: e.error || 'error' })));
    subs.push(Speech.addListener('end', () => { clear(); send({ type: 'voice', event: 'end' }); }));
    Speech.start({ lang: LOCALE[lang] || 'en-US', interimResults: true, continuous: false, addsPunctuation: true, iosTaskHint: 'dictation' });
  } catch {
    clear();
    send({ type: 'voice', event: 'error', error: 'error' });
  }
}

export function stopVoice() {
  try { Speech?.stop(); } catch { /* already stopped */ }
}
