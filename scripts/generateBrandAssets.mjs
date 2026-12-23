import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

// ─── SVG Logo (Canonical 512x512 composition) ───────────────────────────────
const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" role="img" aria-label="Stickman Battle">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="46%" r="60%">
      <stop offset="0%" stop-color="#450a14"/>
      <stop offset="45%" stop-color="#170815"/>
      <stop offset="100%" stop-color="#070812"/>
    </radialGradient>
    <radialGradient id="coronaGlow" cx="54%" cy="42%" r="46%">
      <stop offset="0%" stop-color="#fef08a" stop-opacity="0.62"/>
      <stop offset="30%" stop-color="#f97316" stop-opacity="0.46"/>
      <stop offset="56%" stop-color="#dc2626" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#dc2626" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="eclipseRing" x1="16%" y1="86%" x2="84%" y2="14%">
      <stop offset="0%" stop-color="#7f1d1d"/>
      <stop offset="28%" stop-color="#dc2626"/>
      <stop offset="64%" stop-color="#f97316"/>
      <stop offset="100%" stop-color="#fef08a"/>
    </linearGradient>
    <linearGradient id="arcGrad" x1="10%" y1="80%" x2="92%" y2="18%">
      <stop offset="0%" stop-color="#991b1b" stop-opacity="0"/>
      <stop offset="26%" stop-color="#dc2626" stop-opacity="0.88"/>
      <stop offset="62%" stop-color="#f97316"/>
      <stop offset="88%" stop-color="#fef08a"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
    <linearGradient id="bladeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#e2e8f0"/>
      <stop offset="55%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#fef08a"/>
    </linearGradient>
    <linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.7"/>
      <stop offset="48%" stop-color="#dc2626" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#7f1d1d" stop-opacity="0.5"/>
    </linearGradient>
    <clipPath id="rounded">
      <rect width="512" height="512" rx="112"/>
    </clipPath>
  </defs>

  <g clip-path="url(#rounded)">
    <!-- Obsidian background -->
    <rect width="512" height="512" fill="url(#bgGlow)"/>
    <circle cx="268" cy="218" r="235" fill="url(#coronaGlow)"/>

    <!-- Bold crimson-gold eclipse ring -->
    <circle cx="256" cy="240" r="168" fill="url(#eclipseRing)"/>
    <!-- Upper-right solar flare -->
    <circle cx="364" cy="128" r="52" fill="#fef08a" fill-opacity="0.44"/>
    <circle cx="372" cy="122" r="22" fill="#ffffff" fill-opacity="0.82"/>

    <!-- Eclipsed dark sun core -->
    <circle cx="240" cy="256" r="144" fill="#08070f"/>
    <circle cx="240" cy="256" r="144" fill="none" stroke="#ef4444" stroke-width="3" stroke-opacity="0.38"/>

    <!-- Sweeping curved energy arc (outer slash trail) -->
    <path d="M 96 364 Q 282 406 420 118 Q 312 316 96 364 Z" fill="url(#arcGrad)"/>

    <!-- Stickman warrior (heroic forward lunge) -->
    <g stroke-linecap="round" stroke-linejoin="round" fill="none">
      <!-- Dynamic crimson headband scarf -->
      <path d="M 244 176 Q 178 148 112 166 Q 158 178 214 190 Z" fill="#ef4444"/>
      <path d="M 234 186 Q 176 190 128 226 Q 168 208 222 198 Z" fill="#b91c1c"/>

      <!-- Dark silhouette separation halo -->
      <g stroke="#08070f" stroke-width="32">
        <line x1="256" y1="202" x2="228" y2="300"/>
        <line x1="228" y1="300" x2="182" y2="346"/>
        <line x1="182" y1="346" x2="144" y2="404"/>
        <line x1="228" y1="300" x2="294" y2="338"/>
        <line x1="294" y1="338" x2="314" y2="404"/>
        <line x1="248" y1="224" x2="188" y2="262"/>
        <line x1="248" y1="224" x2="314" y2="218"/>
      </g>

      <!-- Katana blade (tapered razor curved silhouette) -->
      <path d="M 304 222 L 436 86 Q 406 142 318 232 Z" fill="#08070f" stroke="#08070f" stroke-width="10" stroke-linejoin="round"/>
      <path d="M 306 220 L 434 88 Q 404 140 318 230 Z" fill="url(#bladeGrad)"/>
      <!-- Golden hilt & crossguard -->
      <line x1="286" y1="242" x2="310" y2="218" stroke="#f59e0b" stroke-width="12"/>
      <line x1="298" y1="208" x2="326" y2="236" stroke="#f59e0b" stroke-width="9"/>

      <!-- Luminous stickman body (slightly tilted, powerful stance) -->
      <g stroke="#f8fafc" stroke-width="19">
        <!-- Neck + Spine -->
        <line x1="256" y1="202" x2="228" y2="300"/>
        <!-- Rear leg braced -->
        <line x1="228" y1="300" x2="182" y2="346"/>
        <line x1="182" y1="346" x2="144" y2="404"/>
        <!-- Front lunging leg -->
        <line x1="228" y1="300" x2="294" y2="338"/>
        <line x1="294" y1="338" x2="314" y2="404"/>
        <!-- Rear arm -->
        <line x1="248" y1="224" x2="188" y2="262"/>
        <!-- Sword arm -->
        <line x1="248" y1="224" x2="314" y2="218"/>
      </g>

      <!-- Head (connected firmly onto neck) -->
      <circle cx="262" cy="176" r="32" fill="#f8fafc" stroke="#08070f" stroke-width="7"/>
      <!-- Fierce crimson eye glint -->
      <polygon points="264,170 288,175 268,181" fill="#dc2626"/>
    </g>

    <!-- Subtle ember sparks -->
    <circle cx="408" cy="162" r="4.5" fill="#fef08a" opacity="0.9"/>
    <circle cx="144" cy="118" r="4" fill="#fef08a" opacity="0.8"/>
    <circle cx="386" cy="348" r="5" fill="#f97316" opacity="0.85"/>
    <circle cx="118" cy="306" r="3.5" fill="#ef4444" opacity="0.85"/>

    <!-- Refined inset border -->
    <rect x="4" y="4" width="504" height="504" rx="108" fill="none" stroke="url(#borderGrad)" stroke-width="6"/>
  </g>
</svg>
`;

// ─── Minimal RGBA Software Rasterizer (512 logical coords, rendered at 1024) ─
function clamp01(v) {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixStops(t, stops) {
  const u = clamp01(t);
  if (u <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [p1, c1] = stops[i];
    if (u <= p1) {
      const [p0, c0] = stops[i - 1];
      const f = (u - p0) / (p1 - p0);
      return [lerp(c0[0], c1[0], f), lerp(c0[1], c1[1], f), lerp(c0[2], c1[2], f)];
    }
  }
  return stops[stops.length - 1][1];
}

function sdRoundedRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp01((pax * bax + pay * bay) / (bax * bax + bay * bay));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function quadAt(a, b, c, t) {
  const inv = 1 - t;
  return inv * inv * a + 2 * inv * t * b + t * t * c;
}

function buildPolygonFromQuads(x0, y0, x1, y1, x2, y2, bx1, by1, steps = 28) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([quadAt(x0, x1, x2, t), quadAt(y0, y1, y2, t)]);
  }
  for (let i = steps - 1; i >= 1; i--) {
    const t = i / steps;
    pts.push([quadAt(x2, bx1, x0, t), quadAt(y2, by1, y0, t)]);
  }
  return pts;
}

function buildKatanaPoly(x0, y0, x1, y1, cx, cy, x2, y2, steps = 20) {
  const pts = [[x0, y0], [x1, y1]];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    pts.push([quadAt(x1, cx, x2, t), quadAt(y1, cy, y2, t)]);
  }
  return pts;
}

function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function sdPolygon(px, py, poly) {
  let minD = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const d = sdSegment(px, py, poly[j][0], poly[j][1], poly[i][0], poly[i][1]);
    if (d < minD) minD = d;
  }
  return pointInPolygon(px, py, poly) ? -minD : minD;
}

const C = {
  obsidian: hexToRgb('#070812'),
  coreDark: hexToRgb('#08070f'),
  deepViolet: hexToRgb('#170815'),
  deepCrimson: hexToRgb('#450a14'),
  darkRed: hexToRgb('#7f1d1d'),
  midRed: hexToRgb('#991b1b'),
  scarfDark: hexToRgb('#b91c1c'),
  crimson: hexToRgb('#dc2626'),
  brightRed: hexToRgb('#ef4444'),
  orange: hexToRgb('#f97316'),
  amber: hexToRgb('#f59e0b'),
  gold: hexToRgb('#fef08a'),
  slate: hexToRgb('#e2e8f0'),
  offWhite: hexToRgb('#f8fafc'),
  white: [255, 255, 255],
};

const BG_STOPS = [
  [0, C.deepCrimson],
  [0.45, C.deepViolet],
  [1, C.obsidian],
];

const RING_STOPS = [
  [0, C.darkRed],
  [0.28, C.crimson],
  [0.64, C.orange],
  [1, C.gold],
];

const ARC_STOPS = [
  [0, C.midRed],
  [0.26, C.crimson],
  [0.62, C.orange],
  [0.88, C.gold],
  [1, C.white],
];

const BLADE_STOPS = [
  [0, C.slate],
  [0.55, C.white],
  [1, C.gold],
];

const BORDER_STOPS = [
  [0, C.amber],
  [0.48, C.crimson],
  [1, C.darkRed],
];

const SLASH_ARC = buildPolygonFromQuads(96, 364, 282, 406, 420, 118, 312, 316, 30);
const SCARF_TOP = buildPolygonFromQuads(244, 176, 178, 148, 112, 166, 158, 178, 18);
const SCARF_BOT = buildPolygonFromQuads(234, 186, 176, 190, 128, 226, 168, 208, 18);
const KATANA_OUTER = buildKatanaPoly(304, 222, 436, 86, 406, 142, 318, 232, 20);
const KATANA_INNER = buildKatanaPoly(306, 220, 434, 88, 404, 140, 318, 230, 20);
const VISOR_POLY = [
  [264, 170],
  [288, 175],
  [268, 181],
];

function blendOver(dst, r, g, b, a) {
  if (a <= 0) return;
  const srcA = clamp01(a);
  const dstA = dst[3];
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  dst[0] = (r * srcA + dst[0] * dstA * (1 - srcA)) / outA;
  dst[1] = (g * srcA + dst[1] * dstA * (1 - srcA)) / outA;
  dst[2] = (b * srcA + dst[2] * dstA * (1 - srcA)) / outA;
  dst[3] = outA;
}

function renderMaster(size) {
  const buf = new Uint8Array(size * size * 4);
  const scale = 512 / size;
  const aa = Math.max(0.85, scale * 1.35);
  const pxState = [0, 0, 0, 0];

  for (let y = 0; y < size; y++) {
    const py = (y + 0.5) * scale;
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) * scale;

      const clipD = sdRoundedRect(px, py, 256, 256, 256, 256, 112);
      const clipA = clamp01(0.5 - clipD / aa);
      if (clipA <= 0) continue;

      pxState[0] = 0;
      pxState[1] = 0;
      pxState[2] = 0;
      pxState[3] = 0;

      // 1. Background radial gradient
      const bgT = Math.hypot(px - 256, py - 235.5) / 307;
      const bgC = mixStops(bgT, BG_STOPS);
      blendOver(pxState, bgC[0], bgC[1], bgC[2], 1);

      // 2. Corona radial glow
      const coronaT = clamp01(Math.hypot(px - 268, py - 218) / 235);
      if (coronaT < 1) {
        const gA =
          coronaT < 0.30
            ? lerp(0.62, 0.46, coronaT / 0.30)
            : coronaT < 0.56
              ? lerp(0.46, 0.28, (coronaT - 0.30) / 0.26)
              : lerp(0.28, 0, (coronaT - 0.56) / 0.44);
        const gC =
          coronaT < 0.30
            ? [lerp(254, 249, coronaT / 0.30), lerp(240, 115, coronaT / 0.30), lerp(138, 22, coronaT / 0.30)]
            : coronaT < 0.56
              ? [lerp(249, 220, (coronaT - 0.30) / 0.26), lerp(115, 38, (coronaT - 0.30) / 0.26), lerp(22, 38, (coronaT - 0.30) / 0.26)]
              : C.crimson;
        blendOver(pxState, gC[0], gC[1], gC[2], gA);
      }

      // 3. Bold crimson-gold eclipse ring
      const outerRingD = Math.hypot(px - 256, py - 240) - 168;
      const outerRingA = clamp01(0.5 - outerRingD / aa);
      if (outerRingA > 0) {
        const rt = clamp01(((px - 140) * 0.62 + (348 - py) * 0.72) / 238);
        const rc = mixStops(rt, RING_STOPS);
        blendOver(pxState, rc[0], rc[1], rc[2], outerRingA);
      }

      // 4. Upper-right solar flare
      const flare1 = 1 - clamp01(Math.hypot(px - 364, py - 128) / 54);
      if (flare1 > 0) blendOver(pxState, C.gold[0], C.gold[1], C.gold[2], 0.44 * flare1 * flare1);
      const flare2 = 1 - clamp01(Math.hypot(px - 372, py - 122) / 24);
      if (flare2 > 0) blendOver(pxState, 255, 255, 255, 0.82 * flare2 * flare2);

      // 5. Eclipsed dark sun core
      const coreD = Math.hypot(px - 240, py - 256) - 144;
      const coreA = clamp01(0.5 - coreD / aa);
      blendOver(pxState, C.coreDark[0], C.coreDark[1], C.coreDark[2], coreA);

      // Crisp inner rim line
      const rimStrokeA = clamp01(0.5 - (Math.abs(coreD) - 1.5) / aa);
      if (rimStrokeA > 0) blendOver(pxState, C.brightRed[0], C.brightRed[1], C.brightRed[2], rimStrokeA * 0.40);

      // 6. Sweeping curved energy arc (outer slash trail)
      if (px >= 90 && px <= 426 && py >= 112 && py <= 410) {
        const arcD = sdPolygon(px, py, SLASH_ARC);
        const arcA = clamp01(0.5 - arcD / aa);
        if (arcA > 0) {
          const at = clamp01(((px - 96) * 0.78 + (364 - py) * 0.62) / 402);
          const alphaFade = at < 0.26 ? at / 0.26 : 1;
          const ac = mixStops(at, ARC_STOPS);
          blendOver(pxState, ac[0], ac[1], ac[2], arcA * alphaFade);
        }
      }

      // 7. Trailing crimson headband scarf
      if (px >= 106 && px <= 250 && py >= 142 && py <= 232) {
        const s1A = clamp01(0.5 - sdPolygon(px, py, SCARF_TOP) / aa);
        if (s1A > 0) blendOver(pxState, C.brightRed[0], C.brightRed[1], C.brightRed[2], s1A);
        const s2A = clamp01(0.5 - sdPolygon(px, py, SCARF_BOT) / aa);
        if (s2A > 0) blendOver(pxState, C.scarfDark[0], C.scarfDark[1], C.scarfDark[2], s2A);
      }

      // 8. Dark silhouette separation halo around warrior body
      const bodyD = Math.min(
        sdSegment(px, py, 256, 202, 228, 300), // spine
        sdSegment(px, py, 228, 300, 182, 346), // rear thigh
        sdSegment(px, py, 182, 346, 144, 404), // rear calf
        sdSegment(px, py, 228, 300, 294, 338), // front thigh
        sdSegment(px, py, 294, 338, 314, 404), // front calf
        sdSegment(px, py, 248, 224, 188, 262), // rear arm
        sdSegment(px, py, 248, 224, 314, 218), // sword arm
      );
      const haloA = clamp01(0.5 - (bodyD - 16) / aa);
      if (haloA > 0) blendOver(pxState, C.coreDark[0], C.coreDark[1], C.coreDark[2], haloA);

      // 9. Katana blade (tapered razor curve) + golden hilt & guard
      if (px >= 276 && px <= 446 && py >= 76 && py <= 254) {
        const kOutA = clamp01(0.5 - (sdPolygon(px, py, KATANA_OUTER) - 5) / aa);
        if (kOutA > 0) blendOver(pxState, C.coreDark[0], C.coreDark[1], C.coreDark[2], kOutA);

        const kInA = clamp01(0.5 - sdPolygon(px, py, KATANA_INNER) / aa);
        if (kInA > 0) {
          const bt = clamp01(((px - 306) + (220 - py)) / 260);
          const bc = mixStops(bt, BLADE_STOPS);
          blendOver(pxState, bc[0], bc[1], bc[2], kInA);
        }

        const hiltA = clamp01(0.5 - (sdSegment(px, py, 286, 242, 310, 218) - 6) / aa);
        if (hiltA > 0) blendOver(pxState, C.amber[0], C.amber[1], C.amber[2], hiltA);

        const guardA = clamp01(0.5 - (sdSegment(px, py, 298, 208, 326, 236) - 4.5) / aa);
        if (guardA > 0) blendOver(pxState, C.amber[0], C.amber[1], C.amber[2], guardA);
      }

      // 10. Luminous stickman warrior core
      const coreBodyA = clamp01(0.5 - (bodyD - 9.5) / aa);
      if (coreBodyA > 0) blendOver(pxState, C.offWhite[0], C.offWhite[1], C.offWhite[2], coreBodyA);

      // Head firmly on neck
      const headD = Math.hypot(px - 262, py - 176) - 32;
      const headOutlineA = clamp01(0.5 - (headD - 3.5) / aa);
      if (headOutlineA > 0) blendOver(pxState, C.coreDark[0], C.coreDark[1], C.coreDark[2], headOutlineA);
      const headFillA = clamp01(0.5 - (headD + 3.5) / aa);
      if (headFillA > 0) blendOver(pxState, C.offWhite[0], C.offWhite[1], C.offWhite[2], headFillA);

      // Fierce crimson eye glint
      if (px >= 260 && px <= 292 && py >= 166 && py <= 185) {
        const visorA = clamp01(0.5 - sdPolygon(px, py, VISOR_POLY) / aa);
        if (visorA > 0) blendOver(pxState, C.crimson[0], C.crimson[1], C.crimson[2], visorA);
      }

      // 11. Subtle ember sparks
      const sp1 = clamp01(0.5 - (Math.hypot(px - 408, py - 162) - 4.5) / aa);
      if (sp1 > 0) blendOver(pxState, C.gold[0], C.gold[1], C.gold[2], sp1 * 0.9);
      const sp2 = clamp01(0.5 - (Math.hypot(px - 144, py - 118) - 4) / aa);
      if (sp2 > 0) blendOver(pxState, C.gold[0], C.gold[1], C.gold[2], sp2 * 0.8);
      const sp3 = clamp01(0.5 - (Math.hypot(px - 386, py - 348) - 5) / aa);
      if (sp3 > 0) blendOver(pxState, C.orange[0], C.orange[1], C.orange[2], sp3 * 0.85);
      const sp4 = clamp01(0.5 - (Math.hypot(px - 118, py - 306) - 3.5) / aa);
      if (sp4 > 0) blendOver(pxState, C.brightRed[0], C.brightRed[1], C.brightRed[2], sp4 * 0.85);

      // 12. Refined inset border
      const borderD = sdRoundedRect(px, py, 256, 256, 252, 252, 108);
      const borderA = clamp01(0.5 - (Math.abs(borderD) - 3) / aa);
      if (borderA > 0) {
        const bt = clamp01((px + py) / 1024);
        const bc = mixStops(bt, BORDER_STOPS);
        const ba = bt < 0.48 ? lerp(0.7, 0.6, bt / 0.48) : lerp(0.6, 0.5, (bt - 0.48) / 0.52);
        blendOver(pxState, bc[0], bc[1], bc[2], borderA * ba);
      }

      const idx = (y * size + x) * 4;
      buf[idx] = Math.round(clamp01(pxState[0] / 255) * 255);
      buf[idx + 1] = Math.round(clamp01(pxState[1] / 255) * 255);
      buf[idx + 2] = Math.round(clamp01(pxState[2] / 255) * 255);
      buf[idx + 3] = Math.round(clamp01(pxState[3] * clipA) * 255);
    }
  }
  return buf;
}

// Area-averaging downsample with premultiplied alpha so edges stay clean at 16/32/48px
function downsample(src, srcSize, dstSize) {
  const dst = new Uint8Array(dstSize * dstSize * 4);
  const ratio = srcSize / dstSize;
  for (let dy = 0; dy < dstSize; dy++) {
    const sy0 = dy * ratio;
    const sy1 = (dy + 1) * ratio;
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(srcSize, Math.ceil(sy1));
    for (let dx = 0; dx < dstSize; dx++) {
      const sx0 = dx * ratio;
      const sx1 = (dx + 1) * ratio;
      const ix0 = Math.floor(sx0);
      const ix1 = Math.min(srcSize, Math.ceil(sx1));
      let pr = 0;
      let pg = 0;
      let pb = 0;
      let pa = 0;
      let wSum = 0;
      for (let sy = iy0; sy < iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        for (let sx = ix0; sx < ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          const w = wx * wy;
          const sIdx = (sy * srcSize + sx) * 4;
          const a = src[sIdx + 3] / 255;
          pr += src[sIdx] * a * w;
          pg += src[sIdx + 1] * a * w;
          pb += src[sIdx + 2] * a * w;
          pa += a * w;
          wSum += w;
        }
      }
      const dIdx = (dy * dstSize + dx) * 4;
      const outA = wSum > 0 ? pa / wSum : 0;
      if (outA > 1e-4) {
        dst[dIdx] = Math.round(pr / pa);
        dst[dIdx + 1] = Math.round(pg / pa);
        dst[dIdx + 2] = Math.round(pb / pa);
        dst[dIdx + 3] = Math.round(clamp01(outA) * 255);
      }
    }
  }
  return dst;
}

// ─── PNG Encoder (pure Node.js) ──────────────────────────────────────────────
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

function encodePng(rgba, width, height) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, rowStart + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

// ─── ICO Encoder (16/32/48 as 32-bit BGRA BMP + AND mask, 256 as PNG-in-ICO) ──
function encodeBmpFrame(rgba, size) {
  const headerSize = 40;
  const xorSize = size * size * 4;
  const maskRowBytes = Math.ceil(size / 32) * 4;
  const andSize = maskRowBytes * size;
  const buf = Buffer.alloc(headerSize + xorSize + andSize);

  buf.writeUInt32LE(headerSize, 0);
  buf.writeInt32LE(size, 4);
  buf.writeInt32LE(size * 2, 8);
  buf.writeUInt16LE(1, 12);
  buf.writeUInt16LE(32, 14);
  buf.writeUInt32LE(0, 16);
  buf.writeUInt32LE(xorSize + andSize, 20);

  for (let y = 0; y < size; y++) {
    const srcY = size - 1 - y;
    const dstRow = headerSize + y * size * 4;
    const maskRow = headerSize + xorSize + y * maskRowBytes;
    for (let x = 0; x < size; x++) {
      const sIdx = (srcY * size + x) * 4;
      const dIdx = dstRow + x * 4;
      const a = rgba[sIdx + 3];
      buf[dIdx] = rgba[sIdx + 2];
      buf[dIdx + 1] = rgba[sIdx + 1];
      buf[dIdx + 2] = rgba[sIdx];
      buf[dIdx + 3] = a;
      if (a < 16) {
        buf[maskRow + (x >> 3)] |= 0x80 >> (x & 7);
      }
    }
  }
  return buf;
}

function encodeIco(frames) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);

  const dir = Buffer.alloc(frames.length * 16);
  let offset = 6 + dir.length;
  for (let i = 0; i < frames.length; i++) {
    const { size, data } = frames[i];
    const e = i * 16;
    dir[e] = size >= 256 ? 0 : size;
    dir[e + 1] = size >= 256 ? 0 : size;
    dir[e + 2] = 0;
    dir[e + 3] = 0;
    dir.writeUInt16LE(1, e + 4);
    dir.writeUInt16LE(32, e + 6);
    dir.writeUInt32LE(data.length, e + 8);
    dir.writeUInt32LE(offset, e + 12);
    offset += data.length;
  }
  return Buffer.concat([header, dir, ...frames.map((f) => f.data)]);
}

function main() {
  mkdirSync(publicDir, { recursive: true });
  writeFileSync(path.join(publicDir, 'favicon.svg'), LOGO_SVG, 'utf8');

  const master = renderMaster(1024);
  const img512 = downsample(master, 1024, 512);
  const img256 = downsample(master, 1024, 256);
  const img192 = downsample(master, 1024, 192);
  const img48 = downsample(master, 1024, 48);
  const img32 = downsample(master, 1024, 32);
  const img16 = downsample(master, 1024, 16);

  const png512 = encodePng(img512, 512, 512);
  const png256 = encodePng(img256, 256, 256);
  const png192 = encodePng(img192, 192, 192);

  writeFileSync(path.join(publicDir, 'logo-512.png'), png512);
  writeFileSync(path.join(publicDir, 'logo-192.png'), png192);

  const ico = encodeIco([
    { size: 16, data: encodeBmpFrame(img16, 16) },
    { size: 32, data: encodeBmpFrame(img32, 32) },
    { size: 48, data: encodeBmpFrame(img48, 48) },
    { size: 256, data: png256 },
  ]);
  writeFileSync(path.join(publicDir, 'favicon.ico'), ico);

  console.log(
    `Generated brand assets: favicon.svg (${Buffer.byteLength(LOGO_SVG)} B), ` +
      `logo-512.png (${png512.length} B), logo-192.png (${png192.length} B), favicon.ico (${ico.length} B)`
  );
}

main();
