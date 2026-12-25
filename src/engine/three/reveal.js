/* The reward reveal: the ticket with the discount code rises out of the game box.
   One layout spec draws the ticket twice: on a canvas texture (the 3D card that comes out of the
   box) and as real HTML (the card you can read, select and copy). When the 3D card has landed, the
   HTML card takes its exact place on screen, so the code never appears anywhere before the box opens. */
import * as THREE from 'three';

export const RATIO = 0.64; // ticket height / width

/* every element in fractions of the ticket width (x, y, size) and height (y for vertical centre) */
const LAYOUT = (p) => [
  { t: 'text', s: 'BUNBITE', font: 'logo', size: 0.064, x: 0.06, y: 0.14, color: '#c8231b' },
  {
    t: 'text',
    s: 'REWARD UNLOCKED',
    font: 'mono-b',
    size: 0.028,
    x: 0.94,
    y: 0.14,
    align: 'right',
    ls: 0.12,
    color: '#141110',
  },
  { t: 'dash', y: 0.25 },
  { t: 'text', s: `${p.percent}%`, font: 'display', size: 0.19, x: 0.06, y: 0.425, color: '#c8231b' },
  {
    t: 'text',
    s: 'OFF YOUR',
    font: 'mono-b',
    size: 0.032,
    x: 0.94,
    y: 0.355,
    align: 'right',
    ls: 0.08,
    color: '#141110',
  },
  {
    t: 'text',
    s: 'NEXT ORDER',
    font: 'mono-b',
    size: 0.032,
    x: 0.94,
    y: 0.415,
    align: 'right',
    ls: 0.08,
    color: '#141110',
  },
  {
    t: 'text',
    s: `SCORE ${p.score}`,
    font: 'mono',
    size: 0.026,
    x: 0.94,
    y: 0.485,
    align: 'right',
    ls: 0.08,
    color: 'rgba(20,17,16,.6)',
  },
  { t: 'code', s: p.code, x: 0.06, y: 0.6, w: 0.6, h: 0.165, size: 0.056 },
  { t: 'button', s: 'COPY CODE', x: 0.69, y: 0.6, w: 0.25, h: 0.165, size: 0.034 },
  {
    t: 'text',
    s: `VALID UNTIL ${p.until} · ONE USE`,
    font: 'mono',
    size: 0.026,
    x: 0.06,
    y: 0.85,
    ls: 0.04,
    color: 'rgba(20,17,16,.72)',
  },
];
const FONTS = {
  logo: '"Bowlby One SC"',
  display: '"League Gothic"',
  mono: '"Space Mono"',
  'mono-b': '"Space Mono"',
  sans: 'Oswald',
};
const until = (ms) =>
  new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();
export const ticketData = (promo) => ({ ...promo, until: until(promo.expiresAt) });

function zigzag(g, W, H, teeth) {
  const tooth = W / teeth,
    d = tooth / 2; // 45° teeth, same as the CSS edge
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(W, 0);
  g.lineTo(W, H - d);
  for (let i = teeth; i > 0; i--) {
    g.lineTo((i - 0.5) * tooth, H);
    g.lineTo((i - 1) * tooth, H - d);
  }
  g.closePath();
}

/** canvas texture of the ticket (for the 3D card) */
export function ticketTexture(p, px = 1024) {
  const W = px,
    H = Math.round(px * RATIO);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  zigzag(g, W, H, 26);
  g.fillStyle = '#fbf8f1';
  g.fill();
  for (const e of LAYOUT(p)) {
    if (e.t === 'dash') {
      g.save();
      g.setLineDash([W * 0.012, W * 0.008]);
      g.strokeStyle = 'rgba(20,17,16,.4)';
      g.lineWidth = W * 0.004;
      g.beginPath();
      g.moveTo(W * 0.06, H * e.y);
      g.lineTo(W * 0.94, H * e.y);
      g.stroke();
      g.restore();
      continue;
    }
    if (e.t === 'code') {
      g.save();
      g.fillStyle = '#f4ecdd';
      g.setLineDash([W * 0.01, W * 0.007]);
      g.strokeStyle = 'rgba(20,17,16,.55)';
      g.lineWidth = W * 0.004;
      roundRect(g, W * e.x, H * e.y, W * e.w, H * e.h, W * 0.022);
      g.fill();
      g.stroke();
      g.restore();
      text(
        g,
        e.s,
        `700 ${W * e.size}px ${FONTS.mono}`,
        W * (e.x + e.w / 2),
        H * (e.y + e.h / 2),
        'center',
        '#141110',
        0.1 * W * e.size,
      );
      continue;
    }
    if (e.t === 'button') {
      g.fillStyle = '#141110';
      roundRect(g, W * e.x, H * e.y, W * e.w, H * e.h, W * 0.022);
      g.fill();
      text(
        g,
        e.s,
        `600 ${W * e.size}px ${FONTS.sans}`,
        W * (e.x + e.w / 2),
        H * (e.y + e.h / 2),
        'center',
        '#f4ecdd',
        0.06 * W * e.size,
      );
      continue;
    }
    const weight = e.font === 'mono-b' ? '700 ' : '';
    text(
      g,
      e.s,
      `${weight}${W * e.size}px ${FONTS[e.font]}`,
      W * e.x,
      H * e.y,
      e.align || 'left',
      e.color,
      (e.ls || 0) * W * e.size,
    );
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function text(g, s, font, x, y, align, color, spacing = 0) {
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = 'middle';
  g.textAlign = align;
  if ('letterSpacing' in g) g.letterSpacing = `${spacing}px`;
  g.fillText(s, x, y);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** the same ticket as real HTML (sizes in container-query units, so it matches the canvas at any size) */
export function ticketHTML(p) {
  const pct = (v) => `${(v * 100).toFixed(2)}%`;
  const cq = (v) => `${(v * 100).toFixed(3)}cqw`;
  const parts = LAYOUT(p)
    .map((e) => {
      if (e.t === 'dash')
        return `<i class="absolute block border-t-[0.4cqw] border-dashed border-ink/40" style="left:6%;right:6%;top:${pct(e.y)}"></i>`;
      if (e.t === 'code')
        return `<code class="js-code absolute grid place-items-center rounded-[2.2cqw] border-[0.4cqw] border-dashed border-ink/55 bg-paper font-mono font-bold text-ink select-all" style="left:${pct(e.x)};top:${pct(e.y)};width:${pct(e.w)};height:${pct(e.h)};font-size:${cq(e.size)};letter-spacing:.1em">${e.s}</code>`;
      if (e.t === 'button')
        return `<button type="button" class="js-copy absolute grid place-items-center rounded-[2.2cqw] bg-ink font-sans font-semibold whitespace-nowrap text-paper transition-colors hover:bg-ketchup" style="left:${pct(e.x)};top:${pct(e.y)};width:${pct(e.w)};height:${pct(e.h)};font-size:${cq(e.size)};letter-spacing:.06em">${e.s}</button>`;
      const fam = { logo: 'font-logo', display: 'font-display', mono: 'font-mono', 'mono-b': 'font-mono font-bold' }[
        e.font
      ];
      const pos = e.align === 'right' ? `right:${pct(1 - e.x)}` : `left:${pct(e.x)}`;
      return `<span class="absolute leading-none whitespace-nowrap ${fam}" style="${pos};top:${pct(e.y)};transform:translateY(-50%);font-size:${cq(e.size)};letter-spacing:${e.ls || 0}em;color:${e.color}">${e.s}</span>`;
    })
    .join('');
  return `<div class="relative size-full [container-type:inline-size]"><div class="zigzag-ticket absolute inset-0 bg-receipt"></div>${parts}</div>`;
}

/* ------------------------------------------------------------------ glow + sparkles */
function radialTex(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export function makeFX(scene) {
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTex([
        [0, 'rgba(255,236,170,1)'],
        [0.35, 'rgba(255,196,80,.55)'],
        [1, 'rgba(255,170,40,0)'],
      ]),
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  // light rays: a fan of soft beams behind the ticket
  const rays = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    map: radialTex([
      [0, 'rgba(255,230,160,.9)'],
      [1, 'rgba(255,200,90,0)'],
    ]),
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 7).translate(0, 3.5, 0), rayMat);
    m.rotation.z = (i - 4) * 0.2;
    rays.add(m);
  }
  const sparkTex = radialTex([
    [0, 'rgba(255,255,240,1)'],
    [0.25, 'rgba(255,220,120,.9)'],
    [1, 'rgba(255,190,60,0)'],
  ]);
  const sparks = [];
  for (let i = 0; i < 46; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sparkTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    s.visible = false;
    scene.add(s);
    sparks.push({ s, v: new THREE.Vector3(), life: 0 });
  }
  const light = new THREE.PointLight(0xffc35a, 0, 9, 1.6);
  scene.add(glow, rays, light);
  let on = false;
  return {
    glow,
    rays,
    light,
    rayMat,
    burst(at, scale = 1) {
      on = true;
      sparks.forEach((p, i) => {
        p.s.visible = true;
        p.s.position.copy(at);
        p.life = 0.9 + Math.random() * 0.8;
        const a = Math.random() * Math.PI * 2,
          up = 4 + Math.random() * 6;
        p.v.set(Math.cos(a) * (1 + Math.random() * 2.6), up, Math.sin(a) * 1.2).multiplyScalar(scale);
        p.s.scale.setScalar((0.12 + Math.random() * 0.22) * scale);
        p.s.material.opacity = 1;
      });
    },
    step(dt) {
      if (!on) return false;
      let alive = false;
      sparks.forEach((p) => {
        if (!p.s.visible) return;
        p.life -= dt;
        if (p.life <= 0) {
          p.s.visible = false;
          return;
        }
        alive = true;
        p.v.y -= 9 * dt;
        p.v.multiplyScalar(0.985);
        p.s.position.addScaledVector(p.v, dt);
        p.s.material.opacity = Math.min(1, p.life * 1.6) * (0.75 + Math.random() * 0.25); // twinkle
      });
      on = alive;
      return alive;
    },
    reset() {
      sparks.forEach((p) => (p.s.visible = false));
      on = false;
      glow.material.opacity = 0;
      rayMat.opacity = 0;
      light.intensity = 0;
    },
  };
}
