import { findItem } from './catalog.js';

let uidCounter = 0;

/**
 * Generates an expressive, richly illustrated, living SVG of the user's dressed-up Candy Cane.
 * @param {object} cane - { flavor, hat, face, outfit, prop, shoes, name }
 * @param {object} opts - { mood: 'happy'|'smug'|'shocked'|'dizzy'|'angry'|'celebrate'|'thinking', animate: true }
 */
export function renderCaneSVG(cane, opts = {}) {
  const uid = `cc${++uidCounter}`;
  const mood = opts.mood || 'happy';
  const animate = opts.animate !== false;
  const flavor = findItem('flavor', cane.flavor);

  // Cane hook path: sturdy upright shaft on right curving over to left hook
  const canePath = 'M 148 278 L 148 118 C 148 56 68 56 68 118 C 68 134 74 146 82 152';

  const stripeDef = buildStripePattern(uid, flavor);
  const backOutfit = buildBackOutfit(cane.outfit);
  const frontOutfit = buildFrontOutfit(cane.outfit);
  const shoesLayer = buildShoes(cane.shoes);
  const armsLayer = buildArms(cane.prop, mood);
  const faceLayer = buildFace(cane.face, mood, uid);
  const hatLayer = buildHat(cane.hat, uid);

  return `
<svg class="cane-svg ${animate ? 'is-animated' : ''}" viewBox="0 0 280 325" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(cane.name || 'Candy Cane')}">
  <defs>
    ${stripeDef}
    <linearGradient id="${uid}-gloss" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="rgba(255,255,255,0.62)"/>
      <stop offset="45%" stop-color="rgba(255,255,255,0.06)"/>
      <stop offset="100%" stop-color="rgba(42,17,22,0.16)"/>
    </linearGradient>
    <clipPath id="${uid}-cane-clip">
      <path d="${canePath}" fill="none" stroke="#000" stroke-width="50" stroke-linecap="round"/>
    </clipPath>
  </defs>

  <!-- Ground shadow -->
  <ellipse cx="144" cy="306" rx="52" ry="11" fill="rgba(42,17,22,0.16)"/>

  <!-- Back layer (Cape / Jetpack / Dino spikes) -->
  ${backOutfit}
  ${cane.hat === 'dino' ? buildDinoSpikes() : ''}

  <!-- Shoes & Legs -->
  ${shoesLayer}

  <!-- Left Arm (behind or side) -->
  ${armsLayer.left}

  <!-- Candy Cane Body: Thick Comic Ink Outline -->
  <path d="${canePath}" fill="none" stroke="#2A1116" stroke-width="64" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Candy Cane Body: Striped Candy Coat -->
  <path d="${canePath}" fill="none" stroke="url(#${uid}-pat)" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Subtle inner gloss & 3D shading -->
  <path d="${canePath}" fill="none" stroke="url(#${uid}-gloss)" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- Crisp specular candy shine -->
  <path d="M 137 268 L 137 118 C 137 71 79 71 79 118" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="8" stroke-linecap="round"/>
  <circle cx="137" cy="276" r="3.5" fill="rgba(255,255,255,0.65)"/>

  <!-- Galaxy stars if Cosmic Swirl -->
  ${cane.flavor === 'galaxy' ? `
    <g class="sparkle-twinkle" fill="#FFF8B8">
      <circle cx="144" cy="90" r="3"/>
      <circle cx="88" cy="98" r="2.5"/>
      <circle cx="155" cy="212" r="3.2"/>
      <circle cx="138" cy="248" r="2.4"/>
      <path d="M 110 74 L 112 80 L 118 82 L 112 84 L 110 90 L 108 84 L 102 82 L 108 80 Z"/>
    </g>
  ` : ''}

  <!-- Front Outfit -->
  ${frontOutfit}

  <!-- Expressive Face -->
  ${faceLayer}

  <!-- Right Arm + Held Prop -->
  ${armsLayer.right}

  <!-- Hat / Topper -->
  ${hatLayer}
</svg>`.trim();
}

function escapeXml(str) {
  return String(str).replace(/[<>&"']/g, (c) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;',
  }[c]));
}

function buildStripePattern(uid, flavor) {
  if (flavor.stripe === 'rainbow') {
    return `
      <pattern id="${uid}-pat" width="72" height="72" patternUnits="userSpaceOnUse" patternTransform="rotate(-36)">
        <rect width="72" height="72" fill="#FFFDF8"/>
        <rect x="0" width="12" height="72" fill="#FF3B5C"/>
        <rect x="12" width="12" height="72" fill="#FF9F1C"/>
        <rect x="24" width="12" height="72" fill="#FFE135"/>
        <rect x="36" width="12" height="72" fill="#2EC4B6"/>
        <rect x="48" width="12" height="72" fill="#3A86FF"/>
        <rect x="60" width="12" height="72" fill="#9B5DE5"/>
      </pattern>`;
  }
  return `
    <pattern id="${uid}-pat" width="38" height="38" patternUnits="userSpaceOnUse" patternTransform="rotate(-34)">
      <rect width="38" height="38" fill="${flavor.base}"/>
      <rect x="0" width="15" height="38" fill="${flavor.stripe}"/>
      <rect x="19" width="5" height="38" fill="${flavor.stripe2}"/>
    </pattern>`;
}

function buildBackOutfit(outfit) {
  if (outfit === 'cape') {
    return `
      <g class="cape-flutter">
        <path d="M 136 172 C 92 184 74 238 66 286 C 102 276 130 288 158 278 C 180 286 206 278 220 264 C 204 222 188 186 164 172 Z"
          fill="#E6263F" stroke="#2A1116" stroke-width="6" stroke-linejoin="round"/>
        <path d="M 140 184 C 108 196 96 238 92 268" fill="none" stroke="#B3152A" stroke-width="5" stroke-linecap="round"/>
      </g>`;
  }
  if (outfit === 'jetpack') {
    return `
      <g>
        <rect x="164" y="170" width="28" height="62" rx="12" fill="#8D99AE" stroke="#2A1116" stroke-width="6"/>
        <rect x="172" y="182" width="12" height="22" rx="5" fill="#E6263F" stroke="#2A1116" stroke-width="3"/>
        <path d="M 168 232 L 188 232 L 192 244 L 164 244 Z" fill="#4A4E69" stroke="#2A1116" stroke-width="5" stroke-linejoin="round"/>
        <g class="jet-flame">
          <path d="M 168 244 Q 178 292 188 244 Z" fill="#FF6B00" stroke="#2A1116" stroke-width="4" stroke-linejoin="round"/>
          <path d="M 173 244 Q 178 274 183 244 Z" fill="#FFE63B"/>
        </g>
      </g>`;
  }
  return '';
}

function buildDinoSpikes() {
  return `
    <g fill="#22C55E" stroke="#2A1116" stroke-width="5" stroke-linejoin="round">
      <path d="M 172 104 L 200 94 L 178 124 Z"/>
      <path d="M 174 136 L 202 134 L 176 158 Z"/>
      <path d="M 174 174 L 200 176 L 174 198 Z"/>
      <path d="M 174 210 L 198 214 L 174 234 Z"/>
    </g>`;
}

function buildFrontOutfit(outfit) {
  if (outfit === 'cape') {
    return `
      <g>
        <path d="M 118 176 Q 148 188 178 176" fill="none" stroke="#FFB703" stroke-width="9" stroke-linecap="round"/>
        <circle cx="148" cy="184" r="10" fill="#FFB703" stroke="#2A1116" stroke-width="4.5"/>
      </g>`;
  }
  if (outfit === 'tux') {
    return `
      <g>
        <path d="M 122 184 L 148 198 L 174 184 L 174 252 L 122 252 Z" fill="#232028" stroke="#2A1116" stroke-width="5" stroke-linejoin="round"/>
        <path d="M 134 184 L 148 220 L 162 184 Z" fill="#FFF"/>
        <polygon points="148,186 126,174 126,198" fill="#E6263F" stroke="#2A1116" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="148,186 170,174 170,198" fill="#E6263F" stroke="#2A1116" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="148" cy="186" r="6" fill="#FF4D6D" stroke="#2A1116" stroke-width="3.5"/>
        <circle cx="148" cy="228" r="3.5" fill="#FFB703"/>
        <circle cx="148" cy="242" r="3.5" fill="#FFB703"/>
      </g>`;
  }
  if (outfit === 'tutu') {
    return `
      <g>
        <path d="M 118 214 C 102 246 116 254 128 242 C 136 256 158 256 166 242 C 180 254 196 244 178 214 Z"
          fill="#FF5FA2" stroke="#2A1116" stroke-width="5.5" stroke-linejoin="round"/>
        <rect x="118" y="206" width="60" height="14" rx="7" fill="#FFB703" stroke="#2A1116" stroke-width="4.5"/>
        <circle cx="132" cy="234" r="3.5" fill="#FFF7A8"/>
        <circle cx="148" cy="238" r="4" fill="#FFF7A8"/>
        <circle cx="165" cy="233" r="3.5" fill="#FFF7A8"/>
      </g>`;
  }
  if (outfit === 'scarf') {
    return `
      <g>
        <rect x="116" y="172" width="64" height="22" rx="10" fill="#1E293B" stroke="#2A1116" stroke-width="5"/>
        <path d="M 164 184 L 204 202 L 192 220 L 160 198 Z" fill="#E6263F" stroke="#2A1116" stroke-width="5" stroke-linejoin="round"/>
        <rect x="122" y="178" width="52" height="6" rx="3" fill="#E6263F"/>
      </g>`;
  }
  if (outfit === 'sweater') {
    return `
      <g>
        <rect x="118" y="182" width="60" height="66" rx="14" fill="#18B89A" stroke="#2A1116" stroke-width="5.5"/>
        <path d="M 122 204 L 132 194 L 142 204 L 152 194 L 162 204 L 174 194" fill="none" stroke="#FFFDF8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 122 232 L 132 222 L 142 232 L 152 222 L 162 232 L 174 222" fill="none" stroke="#FFB703" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="148" cy="214" r="6" fill="#E6263F"/>
      </g>`;
  }
  if (outfit === 'lei') {
    return `
      <g stroke="#2A1116" stroke-width="3.5">
        <circle cx="122" cy="184" r="10" fill="#FF4D8D"/>
        <circle cx="135" cy="194" r="10" fill="#FFB703"/>
        <circle cx="148" cy="198" r="11" fill="#2EC4B6"/>
        <circle cx="162" cy="194" r="10" fill="#FF4D8D"/>
        <circle cx="174" cy="184" r="10" fill="#FFE135"/>
        <circle cx="122" cy="184" r="3" fill="#FFF"/>
        <circle cx="148" cy="198" r="3.5" fill="#FFF"/>
        <circle cx="174" cy="184" r="3" fill="#FFF"/>
      </g>`;
  }
  if (outfit === 'jetpack') {
    return `
      <g fill="none" stroke="#2A1116" stroke-width="6">
        <path d="M 124 182 L 172 224"/>
        <path d="M 172 182 L 124 224"/>
        <circle cx="148" cy="203" r="9" fill="#FFB703"/>
      </g>`;
  }
  return '';
}

function buildShoes(shoes) {
  if (shoes === 'none') return '';

  if (shoes === 'sneakers') {
    return `
      <g class="foot-left">
        <path d="M 134 276 L 130 296" stroke="#2A1116" stroke-width="8" stroke-linecap="round"/>
        <path d="M 104 298 C 104 286 122 282 138 286 L 140 304 L 106 304 Z" fill="#E6263F" stroke="#2A1116" stroke-width="5" stroke-linejoin="round"/>
        <path d="M 106 300 L 140 300" stroke="#FFF" stroke-width="5" stroke-linecap="round"/>
      </g>
      <g class="foot-right">
        <path d="M 162 276 L 166 296" stroke="#2A1116" stroke-width="8" stroke-linecap="round"/>
        <path d="M 156 286 C 172 282 190 286 190 298 L 188 304 L 154 304 Z" fill="#E6263F" stroke="#2A1116" stroke-width="5" stroke-linejoin="round"/>
        <path d="M 154 300 L 188 300" stroke="#FFF" stroke-width="5" stroke-linecap="round"/>
      </g>`;
  }

  if (shoes === 'skates') {
    return `
      <g class="foot-left">
        <path d="M 134 274 L 130 290" stroke="#2A1116" stroke-width="8" stroke-linecap="round"/>
        <path d="M 108 292 C 108 280 124 278 138 280 L 138 296 L 108 296 Z" fill="#FF4D8D" stroke="#2A1116" stroke-width="4.5" stroke-linejoin="round"/>
        <circle cx="114" cy="303" r="6" fill="#FFB703" stroke="#2A1116" stroke-width="3.5"/>
        <circle cx="132" cy="303" r="6" fill="#18B89A" stroke="#2A1116" stroke-width="3.5"/>
      </g>
      <g class="foot-right">
        <path d="M 162 274 L 166 290" stroke="#2A1116" stroke-width="8" stroke-linecap="round"/>
        <path d="M 156 280 C 170 278 186 280 186 292 L 186 296 L 156 296 Z" fill="#FF4D8D" stroke="#2A1116" stroke-width="4.5" stroke-linejoin="round"/>
        <circle cx="162" cy="303" r="6" fill="#18B89A" stroke="#2A1116" stroke-width="3.5"/>
        <circle cx="180" cy="303" r="6" fill="#FFB703" stroke="#2A1116" stroke-width="3.5"/>
      </g>`;
  }

  if (shoes === 'bunny') {
    return `
      <g class="foot-left">
        <ellipse cx="122" cy="296" rx="20" ry="12" fill="#FFF" stroke="#2A1116" stroke-width="5"/>
        <ellipse cx="108" cy="284" rx="5" ry="11" transform="rotate(-24 108 284)" fill="#FFC8DD" stroke="#2A1116" stroke-width="4"/>
        <circle cx="110" cy="294" r="2.5" fill="#2A1116"/>
      </g>
      <g class="foot-right">
        <ellipse cx="174" cy="296" rx="20" ry="12" fill="#FFF" stroke="#2A1116" stroke-width="5"/>
        <ellipse cx="188" cy="284" rx="5" ry="11" transform="rotate(24 188 284)" fill="#FFC8DD" stroke="#2A1116" stroke-width="4"/>
        <circle cx="186" cy="294" r="2.5" fill="#2A1116"/>
      </g>`;
  }

  if (shoes === 'boots') {
    return `
      <g class="foot-left">
        <path d="M 122 272 L 140 272 L 140 304 L 104 304 L 104 294 L 122 288 Z" fill="#9C5221" stroke="#2A1116" stroke-width="5" stroke-linejoin="round"/>
        <circle cx="143" cy="298" r="4" fill="#FFB703" stroke="#2A1116" stroke-width="2.5"/>
      </g>
      <g class="foot-right">
        <path d="M 156 272 L 174 272 L 174 288 L 192 294 L 192 304 L 156 304 Z" fill="#9C5221" stroke="#2A1116" stroke-width="5" stroke-linejoin="round"/>
        <circle cx="153" cy="298" r="4" fill="#FFB703" stroke="#2A1116" stroke-width="2.5"/>
      </g>`;
  }

  if (shoes === 'rockets') {
    return `
      <g class="foot-left">
        <rect x="114" y="276" width="24" height="22" rx="8" fill="#2B8CFF" stroke="#2A1116" stroke-width="5"/>
        <path class="jet-flame" d="M 118 298 Q 126 322 134 298 Z" fill="#FF6B00" stroke="#2A1116" stroke-width="3.5"/>
      </g>
      <g class="foot-right">
        <rect x="158" y="276" width="24" height="22" rx="8" fill="#2B8CFF" stroke="#2A1116" stroke-width="5"/>
        <path class="jet-flame" d="M 162 298 Q 170 322 178 298 Z" fill="#FF6B00" stroke="#2A1116" stroke-width="3.5"/>
      </g>`;
  }
  return '';
}

function buildArms(prop, mood) {
  const celebrate = mood === 'celebrate';
  const left = `
    <g class="arm-left">
      <path d="${celebrate ? 'M 122 186 Q 90 162 80 132' : 'M 122 186 Q 90 198 84 176'}"
        fill="none" stroke="#2A1116" stroke-width="10" stroke-linecap="round"/>
      <circle cx="${celebrate ? 80 : 84}" cy="${celebrate ? 132 : 176}" r="11" fill="#FFFDF8" stroke="#2A1116" stroke-width="5"/>
    </g>`;

  const handX = celebrate ? 216 : 212;
  const handY = celebrate ? 142 : 172;

  const propSvg = buildProp(prop, handX, handY);

  const right = `
    <g class="arm-right">
      <path d="${celebrate ? 'M 172 186 Q 202 168 216 142' : 'M 172 186 Q 198 196 212 172'}"
        fill="none" stroke="#2A1116" stroke-width="10" stroke-linecap="round"/>
      ${propSvg}
      <circle cx="${handX}" cy="${handY}" r="11" fill="#FFFDF8" stroke="#2A1116" stroke-width="5"/>
    </g>`;

  return { left, right };
}

function buildProp(prop, x, y) {
  if (prop === 'hammer') {
    return `
      <g transform="translate(${x}, ${y}) rotate(18)">
        <rect x="-5" y="-58" width="10" height="68" rx="4" fill="#B5651D" stroke="#2A1116" stroke-width="4.5"/>
        <rect x="-26" y="-82" width="52" height="32" rx="12" fill="#FFFDF8" stroke="#2A1116" stroke-width="5"/>
        <path d="M -18 -72 L 18 -72" stroke="#FFB7C5" stroke-width="5" stroke-linecap="round"/>
      </g>`;
  }
  if (prop === 'wand') {
    return `
      <g transform="translate(${x}, ${y}) rotate(22)">
        <rect x="-4" y="-54" width="8" height="60" rx="4" fill="#FF4D8D" stroke="#2A1116" stroke-width="4"/>
        <path d="M 0 -80 L 7 -64 L 24 -62 L 11 -51 L 15 -34 L 0 -43 L -15 -34 L -11 -51 L -24 -62 L -7 -64 Z"
          fill="#FFB703" stroke="#2A1116" stroke-width="4.5" stroke-linejoin="round"/>
      </g>`;
  }
  if (prop === 'guitar') {
    return `
      <g transform="translate(${x - 10}, ${y - 6}) rotate(-26)">
        <rect x="-5" y="-68" width="10" height="60" rx="3" fill="#2A1116"/>
        <path d="M -16 -68 L 16 -68 L 10 -84 L -10 -84 Z" fill="#E6263F" stroke="#2A1116" stroke-width="4"/>
        <path d="M -28 -6 L 28 -18 L 18 28 L -18 22 Z" fill="#E6263F" stroke="#2A1116" stroke-width="5" stroke-linejoin="round"/>
        <rect x="-10" y="-4" width="20" height="12" rx="3" fill="#FFF"/>
      </g>`;
  }
  if (prop === 'chicken') {
    return `
      <g transform="translate(${x + 4}, ${y - 8}) rotate(14)">
        <ellipse cx="0" cy="-22" rx="14" ry="26" fill="#FFD13B" stroke="#2A1116" stroke-width="5"/>
        <circle cx="0" cy="-52" r="14" fill="#FFD13B" stroke="#2A1116" stroke-width="5"/>
        <path d="M 10 -54 L 24 -48 L 10 -44 Z" fill="#FF595E" stroke="#2A1116" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="4" cy="-56" r="3" fill="#2A1116"/>
        <path d="M -8 -66 L -2 -74 L 4 -66" fill="#E6263F" stroke="#2A1116" stroke-width="3.5"/>
      </g>`;
  }
  if (prop === 'sword') {
    return `
      <g transform="translate(${x}, ${y}) rotate(20)">
        <path d="M -8 -16 L -8 -76 L 0 -92 L 8 -76 L 8 -16 Z" fill="#C9F2FF" stroke="#2A1116" stroke-width="4.5" stroke-linejoin="round"/>
        <rect x="-20" y="-18" width="40" height="10" rx="4" fill="#FFB703" stroke="#2A1116" stroke-width="4.5"/>
        <rect x="-5" y="-8" width="10" height="20" rx="4" fill="#E6263F" stroke="#2A1116" stroke-width="4"/>
      </g>`;
  }
  if (prop === 'foam') {
    return `
      <g transform="translate(${x + 4}, ${y - 6}) rotate(10)">
        <path d="M -16 8 L -18 -30 C -18 -36 -10 -36 -10 -30 L -10 -66 C -10 -74 4 -74 4 -66 L 4 -30 C 16 -30 22 -22 22 -8 L 18 10 Z"
          fill="#2B8CFF" stroke="#2A1116" stroke-width="5" stroke-linejoin="round"/>
        <text x="0" y="-4" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="18" fill="#FFF">#1</text>
      </g>`;
  }
  if (prop === 'plunger') {
    return `
      <g transform="translate(${x}, ${y}) rotate(18)">
        <rect x="-4" y="-56" width="8" height="66" rx="4" fill="#C98A4B" stroke="#2A1116" stroke-width="4"/>
        <path d="M -22 -54 C -22 -82 22 -82 22 -54 Z" fill="#E6263F" stroke="#2A1116" stroke-width="5"/>
        <rect x="-25" y="-56" width="50" height="8" rx="4" fill="#B3152A" stroke="#2A1116" stroke-width="4"/>
      </g>`;
  }
  return '';
}

function buildFace(face, mood, uid) {
  let eyes = '';
  if (mood === 'dizzy') {
    eyes = `
      <g stroke="#2A1116" stroke-width="4" fill="none" stroke-linecap="round">
        <circle cx="134" cy="142" r="13" fill="#FFF"/>
        <circle cx="162" cy="142" r="13" fill="#FFF"/>
        <path d="M 129 137 L 139 147 M 139 137 L 129 147"/>
        <path d="M 157 137 L 167 147 M 167 137 L 157 147"/>
      </g>`;
  } else if (face === 'shades') {
    eyes = `
      <g>
        <rect x="115" y="130" width="29" height="21" rx="7" fill="#18121E" stroke="#2A1116" stroke-width="4.5"/>
        <rect x="150" y="130" width="29" height="21" rx="7" fill="#18121E" stroke="#2A1116" stroke-width="4.5"/>
        <line x1="144" y1="138" x2="150" y2="138" stroke="#2A1116" stroke-width="5"/>
        <line x1="122" y1="135" x2="130" y2="145" stroke="#48E5C2" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="157" y1="135" x2="165" y2="145" stroke="#48E5C2" stroke-width="3.5" stroke-linecap="round"/>
      </g>`;
  } else if (face === 'laser') {
    eyes = `
      <g>
        <rect x="116" y="128" width="64" height="24" rx="11" fill="#1E293B" stroke="#2A1116" stroke-width="4.5"/>
        <rect x="122" y="135" width="52" height="10" rx="5" fill="#FF2E63"/>
        <circle cx="158" cy="140" r="4" fill="#FFF"/>
      </g>`;
  } else if (face === 'hearts') {
    eyes = `
      <g fill="#FF3B7A" stroke="#2A1116" stroke-width="3.5" stroke-linejoin="round">
        <path d="M 134 152 C 122 144 120 132 128 130 C 132 129 134 134 134 134 C 134 134 136 129 140 130 C 148 132 146 144 134 152 Z"/>
        <path d="M 162 152 C 150 144 148 132 156 130 C 160 129 162 134 162 134 C 162 134 164 129 168 130 C 176 132 174 144 162 152 Z"/>
      </g>`;
  } else if (face === 'hypno') {
    eyes = `
      <g>
        <circle cx="134" cy="142" r="14" fill="#FFF" stroke="#2A1116" stroke-width="4"/>
        <circle cx="162" cy="142" r="14" fill="#FFF" stroke="#2A1116" stroke-width="4"/>
        <circle cx="134" cy="142" r="8" fill="none" stroke="#7B4DFF" stroke-width="3"/>
        <circle cx="134" cy="142" r="3" fill="#2A1116"/>
        <circle cx="162" cy="142" r="8" fill="none" stroke="#FF4D8D" stroke-width="3"/>
        <circle cx="162" cy="142" r="3" fill="#2A1116"/>
      </g>`;
  } else if (face === 'kawaii') {
    eyes = `
      <g class="eye-blink">
        <circle cx="134" cy="142" r="12" fill="#2A1116"/>
        <circle cx="162" cy="142" r="12" fill="#2A1116"/>
        <circle cx="130" cy="137" r="4.5" fill="#FFF"/>
        <circle cx="138" cy="145" r="2.2" fill="#FFF"/>
        <circle cx="158" cy="137" r="4.5" fill="#FFF"/>
        <circle cx="166" cy="145" r="2.2" fill="#FFF"/>
      </g>`;
  } else if (face === 'mustache') {
    eyes = `
      <g class="eye-blink">
        <circle cx="134" cy="140" r="11" fill="#FFF" stroke="#2A1116" stroke-width="4"/>
        <circle cx="136" cy="140" r="4.5" fill="#2A1116"/>
        <circle cx="162" cy="140" r="13" fill="rgba(160,235,255,0.6)" stroke="#FFB703" stroke-width="4.5"/>
        <circle cx="162" cy="140" r="4.5" fill="#2A1116"/>
        <path d="M 174 146 Q 182 162 174 176" fill="none" stroke="#FFB703" stroke-width="3"/>
      </g>
      <path d="M 148 158 C 138 150 124 156 118 164 C 128 168 140 166 148 162 C 156 166 168 168 178 164 C 172 156 158 150 148 158 Z"
        fill="#4A2511" stroke="#2A1116" stroke-width="3.5" stroke-linejoin="round"/>`;
  } else if (face === 'grumpy') {
    eyes = `
      <g class="eye-blink">
        <circle cx="134" cy="143" r="11" fill="#FFF" stroke="#2A1116" stroke-width="4"/>
        <circle cx="162" cy="143" r="11" fill="#FFF" stroke="#2A1116" stroke-width="4"/>
        <circle cx="136" cy="144" r="4.5" fill="#2A1116"/>
        <circle cx="160" cy="144" r="4.5" fill="#2A1116"/>
        <line x1="121" y1="128" x2="145" y2="136" stroke="#2A1116" stroke-width="6" stroke-linecap="round"/>
        <line x1="175" y1="128" x2="151" y2="136" stroke="#2A1116" stroke-width="6" stroke-linecap="round"/>
      </g>`;
  } else {
    // Googly chaos default
    const p1y = mood === 'thinking' ? 136 : 140;
    const p2y = mood === 'thinking' ? 136 : 146;
    eyes = `
      <g class="eye-blink">
        <circle cx="133" cy="142" r="13.5" fill="#FFF" stroke="#2A1116" stroke-width="4.5"/>
        <circle cx="163" cy="140" r="12" fill="#FFF" stroke="#2A1116" stroke-width="4.5"/>
        <circle cx="136" cy="${p1y}" r="5.5" fill="#2A1116"/>
        <circle cx="159" cy="${p2y}" r="5" fill="#2A1116"/>
        <circle cx="138" cy="${p1y - 2}" r="2" fill="#FFF"/>
        <circle cx="161" cy="${p2y - 2}" r="1.8" fill="#FFF"/>
      </g>`;
  }

  // Cheeks
  const cheeks = `
    <ellipse cx="122" cy="158" rx="7" ry="4.5" fill="rgba(255,77,141,0.45)"/>
    <ellipse cx="174" cy="158" rx="7" ry="4.5" fill="rgba(255,77,141,0.45)"/>`;

  // Mouth reacts to mood
  let mouth = '';
  if (face !== 'mustache') {
    if (mood === 'shocked') {
      mouth = `<ellipse cx="148" cy="168" rx="9" ry="12" fill="#2A1116"/><ellipse cx="148" cy="173" rx="5" ry="4" fill="#FF4D8D"/>`;
    } else if (mood === 'angry' || face === 'grumpy') {
      mouth = `<path d="M 136 172 Q 148 161 160 172" fill="none" stroke="#2A1116" stroke-width="5" stroke-linecap="round"/>`;
    } else if (mood === 'celebrate') {
      mouth = `<path d="M 132 161 Q 148 184 164 161 Z" fill="#2A1116" stroke="#2A1116" stroke-width="3" stroke-linejoin="round"/><ellipse cx="148" cy="172" rx="7" ry="4" fill="#FF4D8D"/>`;
    } else if (mood === 'thinking') {
      mouth = `<path d="M 138 168 Q 148 164 158 169" fill="none" stroke="#2A1116" stroke-width="5" stroke-linecap="round"/>`;
    } else if (mood === 'smug') {
      mouth = `<path d="M 136 167 Q 152 174 164 161" fill="none" stroke="#2A1116" stroke-width="5" stroke-linecap="round"/>`;
    } else {
      mouth = `<path d="M 135 162 Q 148 178 161 162" fill="none" stroke="#2A1116" stroke-width="5.5" stroke-linecap="round"/>`;
    }
  }

  return `<g id="${uid}-face">${cheeks}${eyes}${mouth}</g>`;
}

function buildHat(hat, uid) {
  if (hat === 'none' || hat === 'dino') return '';

  if (hat === 'crown') {
    return `
      <g transform="translate(110, 56) rotate(-10)">
        <path d="M -34 10 L -42 -28 L -14 -8 L 0 -36 L 14 -8 L 42 -28 L 34 10 Z"
          fill="#FFB703" stroke="#2A1116" stroke-width="5.5" stroke-linejoin="round"/>
        <circle cx="-18" cy="-4" r="4.5" fill="#E6263F"/>
        <circle cx="0" cy="-8" r="5.5" fill="#18B89A"/>
        <circle cx="18" cy="-4" r="4.5" fill="#2B8CFF"/>
      </g>`;
  }
  if (hat === 'propeller') {
    return `
      <g transform="translate(112, 60) rotate(-8)">
        <path d="M -36 10 C -36 -26 36 -26 36 10 Z" fill="#2B8CFF" stroke="#2A1116" stroke-width="5.5"/>
        <path d="M -12 -16 C -10 -24 10 -24 12 -16 L 14 10 L -14 10 Z" fill="#FFB703" stroke="#2A1116" stroke-width="4.5"/>
        <rect x="-42" y="4" width="60" height="12" rx="6" fill="#E6263F" stroke="#2A1116" stroke-width="4.5"/>
        <line x1="0" y1="-22" x2="0" y2="-34" stroke="#2A1116" stroke-width="5"/>
      </g>
      <g class="propeller-spin">
        <ellipse cx="112" cy="26" rx="28" ry="6" fill="#18B89A" stroke="#2A1116" stroke-width="4"/>
        <circle cx="112" cy="26" r="5" fill="#FFB703" stroke="#2A1116" stroke-width="3.5"/>
      </g>`;
  }
  if (hat === 'wizard') {
    return `
      <g transform="translate(112, 62) rotate(-10)">
        <ellipse cx="0" cy="8" rx="48" ry="11" fill="#5A28B8" stroke="#2A1116" stroke-width="5.5"/>
        <path d="M -30 6 L -4 -60 L 28 -48 L 14 -24 L 30 6 Z" fill="#7B4DFF" stroke="#2A1116" stroke-width="5.5" stroke-linejoin="round"/>
        <path d="M -24 -4 Q 0 4 24 -4" fill="none" stroke="#FFB703" stroke-width="6"/>
        <circle cx="-2" cy="-28" r="5" fill="#FFE135"/>
        <circle cx="12" cy="-16" r="3.5" fill="#FFE135"/>
      </g>`;
  }
  if (hat === 'pirate') {
    return `
      <g transform="translate(112, 58) rotate(-8)">
        <path d="M -48 10 C -44 -28 -16 -36 0 -36 C 16 -36 44 -28 48 10 Q 0 18 -48 10 Z"
          fill="#232028" stroke="#2A1116" stroke-width="5.5" stroke-linejoin="round"/>
        <path d="M -44 6 Q 0 -4 44 6" fill="none" stroke="#FFB703" stroke-width="5"/>
        <circle cx="0" cy="-14" r="9" fill="#FFF"/>
        <circle cx="-3" cy="-15" r="2" fill="#2A1116"/>
        <circle cx="3" cy="-15" r="2" fill="#2A1116"/>
      </g>`;
  }
  if (hat === 'chef') {
    return `
      <g transform="translate(112, 58) rotate(-8)">
        <circle cx="-20" cy="-24" r="18" fill="#FFF" stroke="#2A1116" stroke-width="5"/>
        <circle cx="0" cy="-32" r="21" fill="#FFF" stroke="#2A1116" stroke-width="5"/>
        <circle cx="20" cy="-24" r="18" fill="#FFF" stroke="#2A1116" stroke-width="5"/>
        <rect x="-26" y="-14" width="52" height="24" rx="5" fill="#FFF" stroke="#2A1116" stroke-width="5"/>
        <line x1="-22" y1="2" x2="22" y2="2" stroke="#E6263F" stroke-width="4"/>
      </g>`;
  }
  if (hat === 'cowboy') {
    return `
      <g transform="translate(112, 60) rotate(-10)">
        <path d="M -52 2 C -34 16 34 16 52 2 C 42 -6 24 0 0 0 C -24 0 -42 -6 -52 2 Z"
          fill="#C26D2D" stroke="#2A1116" stroke-width="5.5" stroke-linejoin="round"/>
        <path d="M -28 2 L -20 -32 Q 0 -22 20 -32 L 28 2 Z"
          fill="#D9823B" stroke="#2A1116" stroke-width="5.5" stroke-linejoin="round"/>
        <rect x="-26" y="-8" width="52" height="9" fill="#E6263F" stroke="#2A1116" stroke-width="3.5"/>
        <circle cx="0" cy="-3" r="5" fill="#FFB703" stroke="#2A1116" stroke-width="2.5"/>
      </g>`;
  }
  if (hat === 'duck') {
    return `
      <g transform="translate(112, 56) rotate(-6)">
        <ellipse cx="0" cy="-6" rx="26" ry="18" fill="#FFE135" stroke="#2A1116" stroke-width="5"/>
        <circle cx="-12" cy="-24" r="15" fill="#FFE135" stroke="#2A1116" stroke-width="5"/>
        <path d="M -24 -24 L -38 -19 L -24 -15 Z" fill="#FF6B00" stroke="#2A1116" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="-16" cy="-27" r="3" fill="#2A1116"/>
        <path d="M -4 -8 Q 10 -12 16 -2" fill="none" stroke="#F59F00" stroke-width="4" stroke-linecap="round"/>
      </g>`;
  }
  if (hat === 'astro') {
    return `
      <g id="${uid}-astro">
        <circle cx="146" cy="146" r="46" fill="rgba(166, 232, 255, 0.34)" stroke="#FFFDF8" stroke-width="7"/>
        <circle cx="146" cy="146" r="49" fill="none" stroke="#2A1116" stroke-width="5"/>
        <path d="M 118 120 Q 128 106 146 106" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="5" stroke-linecap="round"/>
      </g>`;
  }
  return '';
}
