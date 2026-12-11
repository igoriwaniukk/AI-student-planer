import { useEffect } from 'react';
import { AppState } from 'react-native';

// The seasonal app icon: the Christmas pug (lights, snow, red bow tie —
// assets/icon-christmas.png, set up as the alternate icon "Christmas" in
// app.json) from Dec 1 to Dec 26 every year, the normal icon the rest of
// the year. Checked when the app starts and each time it comes back to the
// front (iPhone only changes the icon while the app is open, and shows a
// short "You have changed the icon" note when it does). A phone or build
// without alternate icons just keeps the normal one.
let Icons = null;
try { Icons = require('expo-alternate-app-icons'); } catch { Icons = null; }

export const CHRISTMAS_ICON = 'Christmas';
export function seasonIconFor(date = new Date()) {
  return date.getMonth() === 11 && date.getDate() <= 26 ? CHRISTMAS_ICON : null;
}

export function syncSeasonIcon(date = new Date()) {
  try {
    if (!Icons?.supportsAlternateIcons) return;
    const want = seasonIconFor(date);
    if ((Icons.getAppIconName() || null) === want) return;
    Icons.setAlternateAppIcon(want).catch(() => {});
  } catch { /* not supported here: keep the current icon */ }
}

export function useSeasonIcon() {
  useEffect(() => {
    // A moment after start, so the note doesn't cover the splash screen.
    const t = setTimeout(syncSeasonIcon, 2500);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') syncSeasonIcon(); });
    return () => { clearTimeout(t); sub.remove(); };
  }, []);
}
