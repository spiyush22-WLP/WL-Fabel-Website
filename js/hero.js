// ═══ WhiteLedgers v3 · hero scrub ═══════════════════════════════
// Clip-1 stand-in + the product story in one canvas: a void of
// drifting data particles and raw transaction chips that, as the
// visitor scrolls, reconcile themselves into the clean P&L and
// balance-sheet cards (the DOM #heroDash fades in as the chaos
// snaps to order). Scrub is scroll-driven and damped; a real
// Seedance MP4 can replace the canvas by dropping a <video> into
// #heroCanvas's place — the progress API stays the same.

const VIOLET = [124, 92, 255];
const VIOLET_B = [155, 130, 255];
const SLATE = [122, 128, 158];
const RED = [255, 84, 112];
const GREEN = [47, 191, 113];

const CHIP_DATA = [
  ['STRIPE PAYOUT', '+2,140.00', 0], ['AWS', '312.55', 0], ['GUSTO PAYROLL', '8,420.00', 0],
  ['HOME DEPOT', '148.12', 0], ['UNCATEGORIZED', '?', 1], ['SQ *COFFEE CO', '6.40', 0],
  ['SHOPIFY', '+984.20', 0], ['DUPLICATE?', '412.00', 1], ['DELTA AIR', '542.80', 0],
  ['VERIZON', '96.44', 0], ['WEWORK', '1,250.00', 0], ['MISSING RECEIPT', '?', 1],
  ['ADP FEES', '84.00', 0], ['AMZN MKTP', '213.97', 0], ['CHECK #1042', '3,500.00', 0],
  ['ZELLE J HART', '650.00', 1], ['QUICKBOOKS', '85.00', 0], ['USPS', '18.60', 0],
  ['TRANSFER??', '5,000.00', 1], ['FACEBK ADS', '740.33', 0], ['UBER TRIP', '32.18', 0],
  ['WIRE IN', '+12,000.00', 0], ['COMCAST', '129.99', 0], ['PETTY CASH', '200.00', 1],
];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (t) => t * t * (3 - 2 * t);
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export function initHero() {
  const hero = document.querySelector('.hero');
  const canvas = document.getElementById('heroCanvas');
  const dash = document.getElementById('heroDash');
  const copy = document.querySelector('.hero-copy');
  if (!hero || !canvas || !dash) return;

  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  let particles = [];
  let chips = [];
  let progress = 0;
  let target = 0;
  let rafId = null;
  const mobile = () => window.innerWidth < 768;

  // debug hook for verification: ?p=0.9 forces a scrub position
  const forced = new URLSearchParams(location.search).get('p');
  const forcedP = forced !== null ? clamp(parseFloat(forced), 0, 1) : null;

  function dashRect() {
    const r = dash.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
  }

  function build() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.75);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const d = dashRect();
    const n = mobile() ? 380 : 950;
    const chaosCX = mobile() ? W * 0.5 : W * 0.62;

    particles = [];
    for (let i = 0; i < n; i++) {
      // chaos: a loose swirl filling the right void (whole screen on mobile)
      const a = Math.random() * Math.PI * 2;
      const r = Math.pow(Math.random(), 0.6);
      const cx = chaosCX + Math.cos(a) * r * W * 0.42;
      const cy = H * 0.5 + Math.sin(a) * r * H * 0.55;
      // order: the dashboard's edges, rules and graph
      let tx, ty;
      const kind = Math.random();
      if (kind < 0.45) { // card perimeters
        const per = Math.random() * 2 * (d.w + d.h);
        if (per < d.w) { tx = d.x + per; ty = d.y; }
        else if (per < d.w + d.h) { tx = d.x + d.w; ty = d.y + (per - d.w); }
        else if (per < 2 * d.w + d.h) { tx = d.x + (per - d.w - d.h); ty = d.y + d.h; }
        else { tx = d.x; ty = d.y + (per - 2 * d.w - d.h); }
      } else if (kind < 0.75) { // row lines inside
        const row = Math.floor(Math.random() * 9);
        tx = d.x + 18 + Math.random() * (d.w - 36);
        ty = d.y + 24 + row * ((d.h - 48) / 9);
      } else { // rising graph diagonal in the P&L card
        const t = Math.random();
        tx = d.x + 20 + t * (d.w - 40);
        ty = d.y + d.h * 0.30 - t * d.h * 0.16 + (Math.random() - 0.5) * 6;
      }
      particles.push({
        cx, cy, tx, ty,
        drift: Math.random() * Math.PI * 2,
        ds: 0.2 + Math.random() * 0.8,
        stag: Math.random() * 0.55,
        size: 0.8 + Math.random() * 1.8,
        hot: Math.random() < 0.16, // brighter violet motes
        inner: kind >= 0.45, // lands inside the cards → yields to the DOM UI
      });
    }

    const chipN = mobile() ? 12 : CHIP_DATA.length;
    chips = [];
    for (let i = 0; i < chipN; i++) {
      const [label, amt, bad] = CHIP_DATA[i];
      const a = (i / chipN) * Math.PI * 2 + Math.random() * 0.8;
      const r = 0.35 + Math.random() * 0.6;
      chips.push({
        label, amt, bad,
        cx: chaosCX + Math.cos(a) * r * W * 0.36,
        cy: H * 0.5 + Math.sin(a) * r * H * 0.46,
        rot: (Math.random() - 0.5) * 0.5,
        drift: Math.random() * Math.PI * 2,
        stag: (i / chipN) * 0.45,
        // order: stacked, aligned rows sliding into the dashboard
        tx: d.x + d.w * 0.5,
        ty: d.y + 26 + (i % 12) * ((d.h - 52) / 12),
      });
    }
  }

  function scrollProgress() {
    if (forcedP !== null) return forcedP;
    const max = hero.offsetHeight - window.innerHeight;
    return max > 0 ? clamp((window.scrollY - hero.offsetTop) / max, 0, 1) : 1;
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    const p = progress;
    const t = time * 0.001;

    // void backdrop: two soft violet nebulae that tighten as order forms
    const g1 = ctx.createRadialGradient(W * 0.68, H * 0.42, 0, W * 0.68, H * 0.42, W * 0.5 * (1 - p * 0.35));
    g1.addColorStop(0, rgba(VIOLET, 0.10 + p * 0.05));
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    // particles
    const dashIn = smooth(clamp((p - 0.72) / 0.2, 0, 1));
    for (const pt of particles) {
      const lp = smooth(clamp((p - pt.stag) / (1 - pt.stag - 0.05), 0, 1));
      const wob = (1 - lp);
      const x = lerp(pt.cx + Math.cos(t * pt.ds + pt.drift) * 26 * wob, pt.tx, lp);
      const y = lerp(pt.cy + Math.sin(t * pt.ds * 1.3 + pt.drift) * 20 * wob, pt.ty, lp);
      const col = pt.hot ? VIOLET_B : SLATE;
      let alpha = (pt.hot ? 0.85 : 0.5) * (0.35 + 0.65 * Math.max(lp, 0.35));
      if (pt.inner) alpha *= 1 - dashIn * 0.85; // hand the interior to the DOM UI
      ctx.fillStyle = rgba(lp > 0.65 ? VIOLET_B : col, alpha);
      const s = pt.size * (1 + lp * 0.3);
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }

    // transaction chips → aligned ledger rows
    const chipFade = 1 - smooth(clamp((p - 0.78) / 0.17, 0, 1)); // hand over to DOM cards
    if (chipFade > 0.01) {
      ctx.font = `500 10px "JetBrains Mono", monospace`;
      ctx.textBaseline = 'middle';
      for (const ch of chips) {
        const lp = smooth(clamp((p - ch.stag) / (1 - ch.stag - 0.12), 0, 1));
        const wob = 1 - lp;
        const x = lerp(ch.cx + Math.cos(t * 0.7 + ch.drift) * 18 * wob, ch.tx, lp);
        const y = lerp(ch.cy + Math.sin(t * 0.9 + ch.drift) * 14 * wob, ch.ty, lp);
        const rot = ch.rot * wob;
        const bad = ch.bad && lp < 0.7;
        const pulse = bad ? 0.65 + 0.35 * Math.sin(t * 4 + ch.drift * 7) : 1;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        const w = 118 + ch.label.length * 2.4, h = 22;
        ctx.globalAlpha = chipFade * (0.5 + 0.5 * Math.min(1, lp + 0.55)) * pulse;
        ctx.fillStyle = bad ? 'rgba(58,20,32,0.85)' : 'rgba(18,16,30,0.85)';
        ctx.strokeStyle = bad ? rgba(RED, 0.75) : (lp > 0.7 ? rgba(GREEN, 0.65) : rgba(VIOLET, 0.35));
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = bad ? rgba(RED, 0.95) : 'rgba(235,235,245,0.9)';
        ctx.fillText(ch.label, -w / 2 + 9, 0.5);
        ctx.fillStyle = bad ? rgba(RED, 0.9) : (lp > 0.7 ? rgba(GREEN, 0.95) : rgba(VIOLET_B, 0.95));
        ctx.textAlign = 'right';
        ctx.fillText(lp > 0.7 && !bad ? '✓ ' + ch.amt : ch.amt, w / 2 - 9, 0.5);
        ctx.textAlign = 'left';
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // hand-off: the crisp DOM deliverable
    dash.style.opacity = smooth(clamp((p - 0.72) / 0.2, 0, 1));
    if (copy) copy.style.transform = mobile() ? '' : `translateY(calc(-50% - ${p * 26}px))`;
    const cue = document.querySelector('.hero-cue');
    if (cue) cue.style.opacity = 1 - clamp(p / 0.18, 0, 1);
  }

  function frame(time) {
    rafId = requestAnimationFrame(frame);
    target = scrollProgress();
    if (forcedP !== null) progress = target; // debug hook: snap, don't damp
    else {
      progress += (target - progress) * 0.085;
      if (Math.abs(target - progress) < 0.0005) progress = target;
    }
    draw(time);
  }

  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(build, 150);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(rafId); rafId = null; }
    else if (rafId === null) rafId = requestAnimationFrame(frame);
  });

  build();
  rafId = requestAnimationFrame(frame);
}
