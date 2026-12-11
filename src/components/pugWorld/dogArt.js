// Pug World's dogs as cute 2D "sticker" drawings (SVG made in code): a big
// head, a small sitting body, a dark outline and a white sticker border.
// One drawing per breed shape, coloured per dog (catalog DOGS), special
// skins as gradients, outfits drawn on top. Parts that move are grouped:
// .pw-tail (wag), .pw-eyes (blink) — see Dog2D.jsx.
import { DOG_BY_ID } from '../../lib/pugWorld/catalog.js';

const BREED = {
  pug: { ears: 'folded', tail: 'curl', mask: true },
  beagle: { ears: 'floppy', tail: 'up', blaze: true, darkEars: true },
  dachshund: { ears: 'floppy', tail: 'thin', brows: true, longMuzzle: true },
  corgi: { ears: 'big', tail: 'none', blaze: true, cheeks: true, socks: true },
  shiba: { ears: 'pointy', tail: 'fluffcurl', cheeks: true, brows: true, socks: true },
  husky: { ears: 'pointy', tail: 'fluff', huskyFace: true, socks: true },
  chihuahua: { tail: 'sickle', chi: true },
  samoyed: { ears: 'pointy', tail: 'fluff', fluffy: true, cheeks: true, socks: true },
  frenchie: { ears: 'bat', tail: 'none', frenchMask: true },
  golden: { ears: 'floppy', tail: 'fluff', longMuzzle: true },
};
const SKIN = {
  gold: { main: 'url(#g-gold)', second: '#fff1c2', dark: '#c48a1e' },
  crystal: { main: 'url(#g-crystal)', second: '#f2fbff', dark: '#7cc2ff' },
  galaxy: { main: 'url(#g-galaxy)', second: '#d9c8ff', dark: '#24175e', stars: true },
  rainbow: { main: 'url(#g-rainbow)', second: '#fff', dark: '#7a5ad8' },
  neon: { main: 'url(#g-neon)', second: '#d7fff0', dark: '#ff3fd2' },
  cosmic: { main: 'url(#g-cosmic)', second: '#bfe8ff', dark: '#081236', stars: true },
  ginger: { main: '#c47a3c', second: '#f0cfa2', dark: '#7a4318', icing: true },
  frost: { main: 'url(#g-frost)', second: '#ffffff', dark: '#8cc8ff', flakes: true },
  firework: { main: 'url(#g-firework)', second: '#c9c4ff', dark: '#0e0a2e', bursts: true },
  sparkle: { main: 'url(#g-sparkle)', second: '#fff4cf', dark: '#c48a1e', stars: true },
};
const OL = '#3a2a24';
const o = ` stroke="${OL}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"`;
const mir = (s) => `<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
const both = (s) => s + mir(s);

// Outfits, drawn in the dog's coordinates (head centre ≈ 100,88).
const HEAD_WEAR = {
  gradcap: `<path d="M64 48 C64 34 136 34 136 48 L136 58 C120 52 80 52 64 58 Z" fill="#1d1b24"${o}/><path d="M100 14 L156 34 L100 52 L44 34 Z" fill="#26232f"${o}/><circle cx="100" cy="33" r="4" fill="#8b6dff"/><path d="M100 33 L146 40 L146 66" fill="none" stroke="#8b6dff" stroke-width="3.5" stroke-linecap="round"/><circle cx="146" cy="70" r="6" fill="#8b6dff"${o}/>`,
  cap: `<path d="M56 56 C56 22 144 22 144 56 Z" fill="#6d4dff"${o}/><path d="M100 30 L100 54" stroke="#4a30c4" stroke-width="2.5"/><path d="M60 56 C76 50 124 50 140 56 C150 58 160 62 164 68 C140 66 112 62 60 60 Z" fill="#8b6dff"${o}/><circle cx="100" cy="27" r="5" fill="#c9baff"${o}/>`,
  beanie: `<path d="M50 60 C48 18 152 18 150 60 Z" fill="#f5a524"${o}/><path d="M70 30 L70 56 M86 24 L86 56 M100 22 L100 56 M114 24 L114 56 M130 30 L130 56" stroke="#e08a10" stroke-width="2.5"/><rect x="44" y="52" width="112" height="16" rx="8" fill="#e08a10"${o}/><circle cx="100" cy="18" r="11" fill="#fff6e8"${o}/>`,
  partyhat: `<path d="M82 46 L104 -6 L124 46 Z" fill="#ff5fa2"${o}/><path d="M90 30 L116 30 M96 16 L112 16" stroke="#ffe066" stroke-width="4" stroke-linecap="round"/><circle cx="104" cy="-8" r="7" fill="#ffe066"${o}/>`,
  flowers: [[54, 52, '#ff7bac'], [70, 40, '#ffd166'], [88, 34, '#c9baff'], [106, 33, '#7de8ff'], [124, 37, '#ff9f6b'], [140, 46, '#ff7bac']]
    .map(([x, y, c]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-6" rx="4.5" ry="6" fill="${c}" stroke="${OL}" stroke-width="1.6" transform="rotate(${a})"/>`).join('')}<circle r="3.4" fill="#fff3b0" stroke="${OL}" stroke-width="1.4"/></g>`).join(''),
  headphones: `<path d="M44 90 C40 30 160 30 156 90" fill="none" stroke="${OL}" stroke-width="13" stroke-linecap="round"/><path d="M44 90 C40 30 160 30 156 90" fill="none" stroke="#2c2a36" stroke-width="7" stroke-linecap="round"/>${both('<rect x="30" y="78" width="22" height="34" rx="10" fill="#8b6dff" stroke="#3a2a24" stroke-width="3.6"/>')}`,
};
Object.assign(HEAD_WEAR, {
  wizardhat: `<path d="M64 52 C80 30 98 4 116 -10 C120 -13 124 -10 122 -5 C118 14 124 34 136 52 Z" fill="#6d4dff"${o}/><path d="M70 44 C88 42 116 42 130 44 L134 52 C114 50 86 50 66 52 Z" fill="#f5c451"${o}/><ellipse cx="100" cy="54" rx="60" ry="9" fill="#4b2fb0"${o}/><path d="M98 20 l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z M114 8 l1.4 3 3 .6-2.4 2 .6 3-2.6-1.6-2.6 1.6.6-3-2.4-2 3-.6z" fill="#ffe066"/>`,
  heroband: `<path d="M41 74 C60 54 140 54 159 74 L157 86 C138 68 62 68 43 86 Z" fill="#e0475b"${o}/><path d="M156 76 C168 78 176 86 178 98 C170 94 162 90 154 86 Z M158 80 C170 74 180 76 186 84 C176 86 166 86 156 84 Z" fill="#e0475b"${o}/><path d="M100 60 l2.6 6 6.4.8-4.8 4.4 1.3 6.4L100 74.4l-5.5 3.2 1.3-6.4L91 66.8l6.4-.8z" fill="#ffe066" stroke="${OL}" stroke-width="1.6"/>`,
  piratehat: `<path d="M68 52 C70 20 130 20 132 52 Z" fill="#26232f"${o}/><path d="M34 60 C60 40 82 46 100 48 C118 46 140 40 166 60 C140 56 120 58 100 60 C80 58 60 56 34 60 Z" fill="#1d1b24"${o}/><path d="M70 50 C90 46 110 46 130 50" fill="none" stroke="#f5c451" stroke-width="3"/><circle cx="100" cy="34" r="6" fill="#fff"${o}/><path d="M92 44 L108 38 M92 38 L108 44" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`,
  santahat: `<path d="M58 54 C60 22 90 6 118 8 C142 10 158 26 166 48 C168 56 167 62 164 66 C156 54 148 48 138 48 L140 54 Z" fill="#e0475b"${o}/><path d="M118 12 C132 16 146 26 154 40" fill="none" stroke="#b8323f" stroke-width="3" stroke-linecap="round"/><rect x="48" y="46" width="104" height="19" rx="9.5" fill="#fff"${o}/><circle cx="164" cy="68" r="11" fill="#fff"${o}/>`,
  antlers: `${both(`<path d="M76 46 C72 32 66 22 58 8 M68 30 C60 28 52 22 48 12 M71 38 C62 39 54 36 48 31" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M76 46 C72 32 66 22 58 8 M68 30 C60 28 52 22 48 12 M71 38 C62 39 54 36 48 31" fill="none" stroke="#a8743f" stroke-width="5.5" stroke-linecap="round"/>`)}`,
  tophat: `<ellipse cx="100" cy="52" rx="46" ry="8.5" fill="#26232f"${o}/><path d="M72 50 L74 4 C90 0 110 0 126 4 L128 50 C110 54 90 54 72 50 Z" fill="#1d1b24"${o}/><path d="M73 36 C90 40 110 40 127 36 L127.6 46 C110 50 90 50 72.4 46 Z" fill="#f5c451"/><path d="M84 10 L86 30" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>`,
  chefhat: `<rect x="66" y="38" width="68" height="18" rx="5" fill="#fff"${o}/><circle cx="76" cy="28" r="14" fill="#fff"${o}/><circle cx="124" cy="28" r="14" fill="#fff"${o}/><circle cx="100" cy="18" r="18" fill="#fff"${o}/><rect x="68" y="34" width="64" height="8" fill="#fff"/><path d="M84 42 L84 52 M100 42 L100 52 M116 42 L116 52" stroke="#d9d9e6" stroke-width="2"/>`,
});
const FACE_WEAR = {
  sunglasses: `${both(`<path d="M56 78 L92 78 C92 96 84 102 74 102 C62 102 56 94 56 78 Z" fill="#17151d"${o}/><path d="M62 82 L72 82" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>`)}<path d="M92 82 Q100 78 108 82" fill="none" stroke="${OL}" stroke-width="3.6"/>`,
  roundglasses: `${both('<circle cx="74" cy="88" r="17" fill="rgba(255,255,255,.12)" stroke="#d9a73a" stroke-width="4"/>')}<path d="M91 86 Q100 81 109 86" fill="none" stroke="#d9a73a" stroke-width="4"/>`,
};
Object.assign(FACE_WEAR, {
  starglasses: `${both(`<path d="M74 70 L79 81 L91 82 L82 90 L85 102 L74 96 L63 102 L66 90 L57 82 L69 81 Z" fill="rgba(255,224,102,.35)" stroke="#f5c451" stroke-width="3.4" stroke-linejoin="round"/>`)}<path d="M90 86 Q100 81 110 86" fill="none" stroke="#f5c451" stroke-width="3.4"/>`,
  heromask: `<path fill-rule="evenodd" d="M46 82 C56 70 76 70 90 78 C96 81 104 81 110 78 C124 70 144 70 154 82 C152 100 134 106 120 102 C110 99 104 94 100 92 C96 94 90 99 80 102 C66 106 48 100 46 82 Z M61 88 a13 14 0 1 0 26 0 a13 14 0 1 0 -26 0 Z M113 88 a13 14 0 1 0 26 0 a13 14 0 1 0 -26 0 Z" fill="#e0475b"${o}/>`,
  partyglasses: `${both(`<path d="M54 78 C54 70 62 68 74 70 C86 72 92 74 92 84 C92 98 84 104 74 104 C62 104 54 94 54 78 Z" fill="rgba(255,95,162,.35)" stroke="#f5c451" stroke-width="4" stroke-linejoin="round"/>`)}<path d="M92 82 Q100 77 108 82" fill="none" stroke="#f5c451" stroke-width="4"/><path d="M48 66 l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z M152 66 l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#ffe066" stroke="${OL}" stroke-width="1.4"/>`,
  eyepatch: `<path d="M44 68 L112 86 M140 93 L158 98" stroke="#1d1b24" stroke-width="4" stroke-linecap="round"/><ellipse cx="126" cy="89" rx="16" ry="15" fill="#1d1b24"${o}/>`,
});
const NECK_WEAR = {
  bowtie: `<path d="M100 140 L74 128 L76 154 Z" fill="#8b6dff"${o}/><path d="M100 140 L126 128 L124 154 Z" fill="#8b6dff"${o}/><circle cx="100" cy="141" r="7" fill="#a58cff"${o}/>`,
  scarf: `<path d="M58 132 C80 146 120 146 142 132 L144 146 C120 160 80 160 56 146 Z" fill="#e0475b"${o}/><path d="M118 148 L132 182 L116 186 L106 152 Z" fill="#e0475b"${o}/><path d="M64 140 L72 150 M84 146 L88 154" stroke="#b8323f" stroke-width="2.5"/>`,
  bandana: `<path d="M62 134 C84 144 116 144 138 134 L100 176 Z" fill="#2ee6c5"${o}/><circle cx="92" cy="148" r="2.6" fill="#fff"/><circle cx="108" cy="148" r="2.6" fill="#fff"/><circle cx="100" cy="160" r="2.6" fill="#fff"/>`,
};

Object.assign(NECK_WEAR, {
  jinglebell: `<path d="M64 132 C84 144 116 144 136 132 L136 143 C116 155 84 155 64 143 Z" fill="#2fa05a"${o}/><circle cx="100" cy="155" r="10" fill="#f5c451"${o}/><path d="M92 157 L108 157" stroke="${OL}" stroke-width="2.2" stroke-linecap="round"/><circle cx="100" cy="161" r="2" fill="${OL}"/><circle cx="96" cy="151" r="2.4" fill="#fff" opacity=".7"/>`,
  goldbow: `<path d="M100 140 L72 126 L74 156 Z" fill="#f5c451"${o}/><path d="M100 140 L128 126 L126 156 Z" fill="#f5c451"${o}/><circle cx="100" cy="141" r="7.5" fill="#ffe98f"${o}/><path d="M80 134 L84 146 M120 134 L116 146" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`,
  chefscarf: `<path d="M62 134 C84 144 116 144 138 134 L136 146 C114 154 86 154 64 146 Z" fill="#e0475b"${o}/><circle cx="100" cy="150" r="8" fill="#e0475b"${o}/><path d="M96 156 L88 176 L100 170 L112 176 L104 156 Z" fill="#e0475b"${o}/>`,
});
// Body wear: `back` goes behind the dog (capes), `front` over its chest.
const cape = (c, dark, extra = '') => ({
  back: `<path d="M60 128 C42 152 36 178 40 196 C60 190 80 194 100 190 C120 194 140 190 160 196 C164 178 158 152 140 128 Z" fill="${c}"${o}/><path d="M60 128 C50 150 46 172 48 190" fill="none" stroke="${dark}" stroke-width="3"/><path d="M140 128 C150 150 154 172 152 190" fill="none" stroke="${dark}" stroke-width="3"/>${extra}`,
  front: `<path d="M64 130 C80 142 120 142 136 130 L132 140 C116 150 84 150 68 140 Z" fill="${c}"${o}/><circle cx="100" cy="142" r="6.5" fill="#f5c451"${o}/>`,
});
const BODY_WEAR = {
  wizardcape: cape('#6d4dff', '#4b2fb0', '<path d="M50 160 l1.6 3.6 3.8.5-2.8 2.6.8 3.8-3.4-2-3.4 2 .8-3.8-2.8-2.6 3.8-.5z M150 172 l1.6 3.6 3.8.5-2.8 2.6.8 3.8-3.4-2-3.4 2 .8-3.8-2.8-2.6 3.8-.5z" fill="#ffe066"/>'),
  herocape: cape('#e0475b', '#b8323f'),
  pirateshirt: { front: `<clipPath id="g-shirt"><path d="M60 186 C54 154 68 132 100 132 C132 132 146 154 140 186 Z"/></clipPath><g clip-path="url(#g-shirt)"><rect x="40" y="126" width="120" height="70" fill="#fff"/>${[136, 150, 164, 178].map((y) => `<rect x="40" y="${y}" width="120" height="7" fill="#e0475b"/>`).join('')}</g><path d="M60 186 C54 154 68 132 100 132 C132 132 146 154 140 186" fill="none"${o}/>` },
  xsweater: { front: `<clipPath id="g-sweat"><path d="M60 186 C54 154 68 130 100 130 C132 130 146 154 140 186 Z"/></clipPath><g clip-path="url(#g-sweat)"><rect x="40" y="124" width="120" height="72" fill="#d23c4f"/><rect x="40" y="152" width="120" height="16" fill="#fff"/><path d="M40 160 l8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6 8 6 8 -6" fill="none" stroke="#2fa05a" stroke-width="3.4" stroke-linejoin="round"/>${[[72, 142], [100, 140], [128, 142], [80, 178], [120, 178]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}</g><path d="M60 186 C54 154 68 130 100 130 C132 130 146 154 140 186" fill="none"${o}/><path d="M70 134 C84 142 116 142 130 134" fill="none" stroke="#2fa05a" stroke-width="5" stroke-linecap="round"/>` },
  apron: { front: `<path d="M80 136 L72 128 M120 136 L128 128" stroke="#e8e8f0" stroke-width="4" stroke-linecap="round"/><path d="M78 136 L122 136 L128 186 L72 186 Z" fill="#fff"${o}/><rect x="88" y="152" width="24" height="14" rx="3" fill="none" stroke="#c9c9d6" stroke-width="2.4"/>` },
};
const OUTFIT_ART = { ...HEAD_WEAR, ...FACE_WEAR, ...NECK_WEAR, ...Object.fromEntries(Object.entries(BODY_WEAR).map(([k, v]) => [k, (v.back || '') + (v.front || '')])) };
// Tight view boxes for drawing an outfit on its own (shop, wardrobe).
const OUTFIT_BOX = {
  gradcap: '39 -16 122 122', cap: '51 -14 118 118', beanie: '39 -23.5 122 122', partyhat: '67.5 -20 71 71',
  flowers: '45 -9 104 104', headphones: '25 10.5 150 150', sunglasses: '51 41 98 98', roundglasses: '51 39 98 98',
  bowtie: '69 110 62 62', scarf: '51 110 98 98', bandana: '57 112 86 86',
  wizardhat: '35 -40 130 130', starglasses: '50 37 100 100', wizardcape: '31 93 138 138',
  heroband: '36 -1 155 155', heromask: '41 29 118 118', herocape: '31 93 138 138',
  piratehat: '29 -28 142 142', eyepatch: '39 24 124 124', pirateshirt: '49 108 102 102',
  chefhat: '57 -15 86 86', chefscarf: '57 112 86 86', apron: '65 121 70 70',
  santahat: '43 -2 136 136', antlers: '38 -2 124 124', tophat: '50 -6 100 100', partyglasses: '42 56 116 116',
  jinglebell: '60 112 80 80', goldbow: '66 108 68 68', xsweater: '50 120 100 100',
};
// One outfit drawn by itself, centred in a square.
export function outfitSVG(id, size = 64) {
  const art = OUTFIT_ART[id];
  if (!art) return '';
  const vb = OUTFIT_BOX[id] || '30 -16 140 210';
  return `<svg width="${size}" height="${size}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
}
export const OUTFIT_IDS = Object.keys(OUTFIT_ART);

// The Chihuahua's own head: huge ears pointing out to the sides (pink
// inside, light fur), a round head, a white stripe up the forehead, light
// eyebrows, a white muzzle and chin, big dark eyes, a small black nose and
// a pink collar with a gold tag (hidden when a neck outfit is worn).
function chihuahuaHead(C, d, sk, collar) {
  const p = [];
  const thin = o.replace('3.6', '2.4');
  if (collar) p.push(`<path d="M70 134 C84 145 116 145 130 134 L132 147 C116 158 84 158 68 147 Z" fill="#f59ab4"${o}/><rect x="92" y="145" width="16" height="11" rx="2.5" fill="#f5c451"${thin}/><circle cx="100" cy="163" r="5.5" fill="#f5c451"${thin}/>`);
  p.push(both(`<path d="M54 72 C34 60 16 34 10 8 C40 12 70 30 90 48 Z" fill="${C.main}"${o}/><path d="M57 62 C42 50 30 34 25 20 C46 24 64 36 78 48 Z" fill="${sk ? C.second : '#f4b3aa'}"/><path d="M40 50 L50 46 M46 58 L56 52 M34 40 L43 38" stroke="${C.second}" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>`));
  p.push(`<path d="M100 34 C142 34 164 62 162 94 C160 122 136 140 100 142 C64 140 40 122 38 94 C36 62 58 34 100 34 Z" fill="${C.main}"${o}/>`);
  if (d.spots) p.push(`<circle cx="134" cy="62" r="8" fill="${C.dark}"/>`);
  p.push(`<path d="M100 42 C96 56 95 70 96 82 L104 82 C105 70 104 56 100 42 Z" fill="${C.second}"/>`);
  p.push(both(`<ellipse cx="76" cy="72" rx="11" ry="6" fill="${C.second}" transform="rotate(-12 76 72)"/>`));
  p.push(`<path d="M100 80 C110 80 118 92 124 102 C130 112 126 126 116 134 C110 138 104 140 100 140 C96 140 90 138 84 134 C74 126 70 112 76 102 C82 92 90 80 100 80 Z" fill="${C.second}"/>`);
  const eye = (cx) => `<circle cx="${cx}" cy="92" r="16" fill="#1d130f"/><circle cx="${cx + 5}" cy="86" r="5.4" fill="#fff"/><circle cx="${cx - 4}" cy="98.4" r="2.4" fill="#fff"/>`;
  p.push(`<g class="pw-eyes">${eye(72)}${eye(128)}</g>`);
  p.push(both(`<ellipse cx="62" cy="114" rx="8" ry="4.5" fill="#ff8fa6" opacity=".4"/>`));
  p.push(`<path d="M90 106 Q100 100 110 106 Q108 115 100 117 Q92 115 90 106 Z" fill="#231713"/><ellipse cx="96" cy="105" rx="3.6" ry="1.8" fill="#fff" opacity=".55"/>`);
  p.push(`<path d="M100 117 L100 122 M91 121 Q95.5 127 100 122 Q104.5 127 109 121" fill="none" stroke="#231713" stroke-width="2.6" stroke-linecap="round"/>`);
  if (sk?.stars) p.push(`<g fill="#fff">${[[70, 60, 1.8], [128, 70, 1.4], [110, 50, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`);
  return p.join('');
}

// The Samoyed's fluffy ruff: a scalloped edge around the cheeks and chin.
function ruff() {
  const n = 12;
  const at = (a, r) => (100 + 68 * r * Math.cos(a)).toFixed(1) + ' ' + (94 + 56 * r * Math.sin(a)).toFixed(1);
  const a0 = -0.06 * Math.PI;
  const step = (1.12 * Math.PI) / n;
  let d = 'M' + at(a0, 1);
  for (let i = 0; i < n; i++) d += ' Q' + at(a0 + step * (i + 0.5), 1.2) + ' ' + at(a0 + step * (i + 1), 1);
  return d + ' Z';
}

let uid = 0;
// Returns an SVG string. opts: { worn: { head, face, neck, body }, size, book }
export function dogSVG(dogId, opts = {}) {
  const d = DOG_BY_ID[dogId] || DOG_BY_ID['pug-fawn'];
  const B = BREED[d.breed];
  const sk = d.skin ? SKIN[d.skin] : null;
  const C = { ...d.colors, ...(sk ? { main: sk.main, second: sk.second, dark: sk.dark } : {}) };
  const worn = opts.worn || {};
  const p = [];
  const tails = {
    curl: `<path d="M138 150 C164 150 172 128 160 118 C150 110 140 120 148 128 C154 134 146 140 138 138 Z" fill="${C.main}"${o}/>`,
    fluffcurl: `<path d="M134 152 C170 156 184 122 166 106 C150 94 134 108 144 120 C152 128 150 138 134 138 Z" fill="${C.main}"${o}/><path d="M160 112 C168 118 166 128 158 132" fill="none" stroke="${C.second}" stroke-width="6" stroke-linecap="round"/>`,
    up: `<path d="M136 150 C150 140 160 118 158 100 C157 94 150 94 149 100 C148 116 140 134 132 140 Z" fill="${C.main}"${o}/><ellipse cx="154" cy="98" rx="7" ry="8" fill="${C.second}"${o}/>`,
    thin: `<path d="M136 160 C156 158 170 150 176 136 C178 131 172 129 169 134 C164 144 152 150 136 150 Z" fill="${C.main}"${o}/>`,
    fluff: `<path d="M132 160 C168 162 182 132 172 108 C168 100 158 102 158 110 C160 128 150 142 132 142 Z" fill="${C.main}"${o}/><path d="M170 112 C174 124 170 136 160 144" fill="none" stroke="${C.second}" stroke-width="7" stroke-linecap="round"/>`,
    sickle: `<path d="M134 158 C160 152 170 128 161 106 C158 100 151 102 152 108 C157 126 149 142 132 146 Z" fill="${C.main}"${o}/>`,
    none: '',
  };
  const body = worn.body && BODY_WEAR[worn.body];
  if (body?.back) p.push(body.back);
  if (B.tail !== 'none') p.push(`<g class="pw-tail">${tails[B.tail]}</g>`);
  if (B.chi) {
    p.push(`<path d="M64 186 C58 152 72 120 100 120 C128 120 142 152 136 186 Z" fill="${C.main}"${o}/>`);
    p.push(`<path d="M80 186 C76 156 86 128 100 128 C114 128 124 156 120 186 Z" fill="${C.second}"/>`);
  } else {
    p.push(`<path d="M56 186 C50 150 66 118 100 118 C134 118 150 150 144 186 Z" fill="${C.main}"${o}/>`);
    p.push(`<path d="M78 186 C74 158 86 136 100 136 C114 136 126 158 122 186 Z" fill="${C.second}"/>`);
  }
  if (d.spots) p.push(`<circle cx="70" cy="160" r="7" fill="${C.dark}"/><circle cx="132" cy="150" r="5" fill="${C.dark}"/><circle cx="128" cy="172" r="6" fill="${C.dark}"/>`);
  const paw = B.socks || sk ? C.second : C.main;
  if (body?.front) p.push(body.front);
  p.push(both(`<ellipse cx="80" cy="186" rx="15" ry="10" fill="${paw}"${o}/><path d="M76 182 L76 189 M84 182 L84 189" stroke="${OL}" stroke-width="2" stroke-linecap="round"/>`));
  // An open book held in the front paws (studying with you).
  if (opts.book) p.push(`<path d="M100 160 C88 152 70 152 58 156 L58 192 C70 188 88 188 100 196 C112 188 130 188 142 192 L142 156 C130 152 112 152 100 160 Z" fill="#fff"${o}/><path d="M100 160 L100 196" stroke="${OL}" stroke-width="3"/><path d="M66 166 L92 164 M66 174 L92 172 M66 182 L88 180 M108 164 L134 166 M108 172 L134 174 M108 180 L130 182" stroke="#a58cff" stroke-width="3" stroke-linecap="round"/>`);
  if (B.chi) p.push(chihuahuaHead(C, d, sk, !(worn.neck && NECK_WEAR[worn.neck])));
  else {
    if (B.ears === 'bat') p.push(both(`<path d="M50 72 C34 50 34 18 52 10 C70 6 84 28 90 50 Z" fill="${C.main}"${o}/><path d="M56 62 C46 46 46 26 56 20 C66 18 76 34 80 50 Z" fill="${sk ? C.second : '#f6b8ae'}"/>`));
    if (B.ears === 'pointy' || B.ears === 'big') {
      const big = B.ears === 'big';
      const outer = big ? 'M42 74 C40 46 44 20 50 10 C66 18 84 32 96 48 Z' : 'M50 68 C48 48 52 28 58 18 C70 26 84 36 92 48 Z';
      const inner = big ? 'M54 64 C54 46 56 30 58 24 C68 32 78 40 86 50 Z' : 'M60 60 C60 46 62 36 64 30 C72 36 80 42 84 50 Z';
      p.push(both(`<path d="${outer}" fill="${C.main}"${o}/><path d="${inner}" fill="${sk ? C.second : '#f6b8ae'}"/>`));
    }
    if (B.fluffy) p.push(`<path d="${ruff()}" fill="${C.main}"${o}/>`);
    p.push(`<ellipse cx="100" cy="88" rx="62" ry="53" fill="${C.main}"${o}/>`);
    if (d.spots) p.push(`<circle cx="134" cy="62" r="8" fill="${C.dark}"/><circle cx="62" cy="70" r="5" fill="${C.dark}"/>`);
    if (B.huskyFace) p.push(`<path d="M44 92 C50 128 72 141 100 141 C128 141 150 128 156 92 C144 98 128 96 120 82 C112 90 106 98 100 104 C94 98 88 90 80 82 C72 96 56 98 44 92 Z" fill="${C.second}"/><path d="M100 40 C94 56 94 74 100 88 C106 74 106 56 100 40 Z" fill="${C.second}" opacity=".9"/>`);
    if (B.cheeks) p.push(both(`<ellipse cx="70" cy="114" rx="27" ry="20" fill="${C.second}"/>`));
    if (B.blaze) p.push(`<path d="M100 44 C93 60 92 82 96 100 L104 100 C108 82 107 60 100 44 Z" fill="${C.second}"/>`);
    if (B.brows) p.push(both(`<ellipse cx="78" cy="68" rx="7" ry="4.5" fill="${C.second}"/>`));
    if (B.mask) p.push(both(`<ellipse cx="76" cy="88" rx="17" ry="16" fill="${C.dark}" opacity=".55"/>`) + `<path d="M88 58 Q100 53 112 58 M91 66 Q100 62 109 66" fill="none" stroke="${C.dark}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`);
    p.push(`<ellipse cx="100" cy="${B.longMuzzle ? 114 : 112}" rx="${B.longMuzzle ? 21 : 25}" ry="${B.longMuzzle ? 20 : 17}" fill="${B.mask || B.frenchMask ? C.dark : C.second}"${o}/>`);
    p.push(`<path d="M89 102 Q100 96 111 102 Q109 111 100 113 Q91 111 89 102 Z" fill="#231713"/><ellipse cx="96" cy="101" rx="4" ry="2" fill="#fff" opacity=".55"/>`);
    p.push(`<path d="M93 120 Q100 136 107 120 Z" fill="#ff8fa3"${o}/>`);
    p.push(`<path d="M100 113 L100 119 M89 117 Q94.5 124 100 119 Q105.5 124 111 117" fill="none" stroke="#231713" stroke-width="2.6" stroke-linecap="round"/>`);
    const blue = /3fa8ff|9bd8ff/.test(d.colors.eye || '');
    const eye = blue
      ? `<ellipse cx="74" cy="88" rx="12" ry="13" fill="${d.colors.eye}"/><ellipse cx="74" cy="89" rx="7" ry="8" fill="#14100e"/><circle cx="78" cy="83" r="4.4" fill="#fff"/><circle cx="70.5" cy="93.5" r="2" fill="#fff"/>`
      : `<ellipse cx="74" cy="88" rx="12" ry="13" fill="#1d130f"/><circle cx="78" cy="83" r="4.4" fill="#fff"/><circle cx="70.5" cy="93.5" r="2" fill="#fff"/>`;
    p.push(`<g class="pw-eyes">${both(eye)}</g>`);
    p.push(both(`<ellipse cx="56" cy="110" rx="9" ry="5" fill="#ff8fa6" opacity=".45"/>`));
    if (B.ears === 'floppy') p.push(both(`<path d="M50 52 C30 58 24 92 30 120 C34 134 50 132 54 118 C58 100 60 76 62 58 Z" fill="${B.darkEars ? C.dark : C.main}"${o}/>`));
    if (B.ears === 'folded') p.push(both(`<path d="M50 44 C34 46 26 62 34 80 C42 70 54 64 70 54 C64 46 58 43 50 44 Z" fill="${C.dark}"${o}/>`));
    if (sk?.stars) p.push(`<g fill="#fff">${[[70, 60, 1.8], [128, 70, 1.4], [110, 50, 1.2], [60, 150, 1.6], [134, 160, 1.3], [88, 172, 1.1], [146, 96, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`);
    if (d.skin === 'crystal') p.push(`<path d="M62 60 C70 48 84 42 96 42" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`);
  }
  if (sk?.icing) p.push(`<g fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><path d="M66 158 q5 -5 10 0 q5 5 10 0 M114 158 q5 -5 10 0 q5 5 10 0 M48 76 q4 -6 8 0 M144 76 q4 -6 8 0"/></g><circle cx="100" cy="160" r="4.5" fill="#e0475b"/><circle cx="100" cy="176" r="4.5" fill="#2fa05a"/>`);
  if (sk?.flakes) p.push(`<g stroke="#fff" stroke-width="2.4" stroke-linecap="round">${[[66, 160, 6], [134, 168, 5], [62, 64, 5], [140, 60, 4], [100, 178, 4]].map(([x, y, r]) => `<path d="M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}M${x - r * 0.7} ${y - r * 0.7}l${1.4 * r} ${1.4 * r}M${x - r * 0.7} ${y + r * 0.7}l${1.4 * r} ${-1.4 * r}"/>`).join('')}</g>`);
  if (sk?.bursts) p.push(`<g stroke-width="2.6" stroke-linecap="round">${[[66, 158, '#ffd166'], [134, 166, '#ff7bac'], [62, 64, '#7de8ff'], [140, 62, '#9df0a8']].map(([x, y, c]) => `<g stroke="${c}">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M${x} ${y}m${(5 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(5 * Math.sin(a * Math.PI / 180)).toFixed(1)}l${(4 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(4 * Math.sin(a * Math.PI / 180)).toFixed(1)}"/>`).join('')}</g>`).join('')}</g>`);
  if (d.costume === 'reindeer') p.push(`<circle cx="100" cy="104" r="11" fill="#e0475b"${o}/><circle cx="96" cy="100" r="3.4" fill="#fff" opacity=".7"/>`);
  if (worn.neck && NECK_WEAR[worn.neck]) p.push(NECK_WEAR[worn.neck]);
  if (worn.face && FACE_WEAR[worn.face]) p.push(FACE_WEAR[worn.face]);
  const COSTUME_HAT = { santa: 'santahat', reindeer: 'antlers', tophat: 'tophat' };
  if (worn.head && HEAD_WEAR[worn.head]) p.push(HEAD_WEAR[worn.head]);
  else if (COSTUME_HAT[d.costume]) p.push(HEAD_WEAR[COSTUME_HAT[d.costume]]);
  else if (d.crown) p.push(`<path d="M78 40 L80 18 L90 30 L100 12 L110 30 L120 18 L122 40 Z" fill="url(#g-gold)"${o}/><circle cx="100" cy="30" r="3.5" fill="#ff5f8a"/>`);

  const id = 'pw' + (uid++).toString(36);
  const defs = `<defs>
<linearGradient id="g-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe98f"/><stop offset=".55" stop-color="#f5c64d"/><stop offset="1" stop-color="#d99a26"/></linearGradient>
<linearGradient id="g-crystal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0fbff"/><stop offset=".5" stop-color="#bde6ff"/><stop offset="1" stop-color="#8ccdff"/></linearGradient>
<linearGradient id="g-galaxy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b2fb0"/><stop offset=".5" stop-color="#8a3fd6"/><stop offset="1" stop-color="#d04fb4"/></linearGradient>
<linearGradient id="g-rainbow" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff8fa8"/><stop offset=".25" stop-color="#ffd27a"/><stop offset=".5" stop-color="#9df0a8"/><stop offset=".75" stop-color="#8fd3ff"/><stop offset="1" stop-color="#c3a2ff"/></linearGradient>
<linearGradient id="g-neon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dffd6"/><stop offset="1" stop-color="#1fd99a"/></linearGradient>
<radialGradient id="g-cosmic" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#2a6fe0"/><stop offset=".6" stop-color="#132f7a"/><stop offset="1" stop-color="#0a1440"/></radialGradient>
<linearGradient id="g-frost" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e3f3ff"/><stop offset="1" stop-color="#bfe2ff"/></linearGradient>
<radialGradient id="g-firework" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#3b2b8f"/><stop offset=".7" stop-color="#1c1450"/><stop offset="1" stop-color="#0e0a2e"/></radialGradient>
<linearGradient id="g-sparkle" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#f6c95a"/><stop offset="1" stop-color="#e8a23a"/></linearGradient>
<filter id="sticker" x="-12%" y="-12%" width="124%" height="124%"><feMorphology in="SourceAlpha" operator="dilate" radius="6" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="w"/><feDropShadow in="w" dx="0" dy="3" stdDeviation="2" flood-color="#000" flood-opacity=".25" result="ws"/><feMerge><feMergeNode in="ws"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`;
  const size = opts.size ? ` width="${opts.size}" height="${opts.size}"` : ' width="100%" height="100%"';
  const svg = `<svg${size} viewBox="-10 -16 220 222" xmlns="http://www.w3.org/2000/svg">${defs}<g filter="url(#sticker)">${p.join('')}</g></svg>`;
  // Give the gradient / filter ids this drawing's own suffix, so several dogs
  // on one screen never borrow each other's.
  return svg.replace(/(id="|url\(#)(g-[a-z]+|sticker)/g, `$1$2-${id}`);
}
