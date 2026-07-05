// ═══ WhiteLedgers v3 · 2-minute walkthrough player ══════════════
// A scripted, timed canvas film (5 chapters / 120 s) with captions,
// play/pause and a seekable progress bar. Behaves like a video and
// can be replaced by a real MP4 in the same stage without touching
// the page. All drawing is procedural — nothing to download.

const VIOLET = '#7C5CFF', VIOLET_B = '#9B82FF', RED = '#FF5470',
  GREEN = '#2FBF71', INK = '#EBEBF5', DIM = 'rgba(235,235,245,0.55)';

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const ease = (t) => t * t * (3 - 2 * t);

/* chapter script: [start, caption] — 120 s total */
const SCRIPT = [
  [0, 'From raw feeds to a review-ready close — how one file moves through WhiteLedgers.'],
  [14, '01 · Connect — NDA first, then accountant-role access with MFA inside your QuickBooks, Xero or Zoho. Nothing leaves your system.'],
  [38, '02 · Reconcile — AI categorises ~95% of the feed overnight. Anomalies get flagged, investigated and resolved by the accountant — not guessed.'],
  [62, '03 · Review — a Chartered Accountant works a 10-point QC checklist and signs it. Open items go on a query log, never swept into suspense.'],
  [86, '04 · Deliver — the close lands in your software before your morning: P&L, balance sheet, workings and the signed checklist. Your brand, not ours.'],
  [106, 'One client file. Two weeks. You decide the fee. Book a call — you\'ll be talking to the CA herself.'],
];
const DUR = 120;

export function initWalkthrough() {
  const modal = document.getElementById('walkthroughModal');
  const canvas = document.getElementById('wtCanvas');
  if (!modal || !canvas) return null;
  const ctx = canvas.getContext('2d');
  const caption = document.getElementById('wtCaption');
  const playBtn = document.getElementById('wtPlay');
  const bigPlay = document.getElementById('wtBigPlay');
  const bar = document.getElementById('wtBar');
  const fill = document.getElementById('wtFill');
  const timeEl = document.getElementById('wtTime');

  let W = 0, H = 0, t = 0, playing = false, rafId = null, lastTs = 0;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ── drawing helpers ─────────────────────────────────────────── */
  function bg() {
    ctx.fillStyle = '#07060B';
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, W * 0.5);
    g.addColorStop(0, 'rgba(124,92,255,0.10)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { // ambient dust
      const x = (i * 97.3) % W, y = (i * 61.7 + t * 6) % H;
      ctx.fillStyle = `rgba(155,130,255,${0.05 + (i % 5) * 0.02})`;
      ctx.fillRect(x, y, 1.6, 1.6);
    }
  }

  function chapterTag(n, total = 4) {
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillStyle = VIOLET_B;
    ctx.textAlign = 'left';
    ctx.fillText(`${String(n).padStart(2, '0')} / 0${total}`, 24, 30);
  }

  function title(txt, sub, k) {
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(235,235,245,${k})`;
    ctx.font = `700 ${Math.min(W * 0.055, 44)}px "Space Grotesk", sans-serif`;
    ctx.fillText(txt, W / 2, H * 0.44);
    if (sub) {
      ctx.fillStyle = `rgba(155,130,255,${k})`;
      ctx.font = `600 ${Math.min(W * 0.03, 20)}px "Space Grotesk", sans-serif`;
      ctx.fillText(sub, W / 2, H * 0.44 + Math.min(W * 0.055, 44));
    }
  }

  function logoTile(cx, cy, s, k) {
    // the Night Owl on the violet tile — matches assets/favicon.svg
    ctx.save();
    ctx.globalAlpha = k;
    ctx.translate(cx - s / 2, cy - s / 2);
    const u = s / 64;
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, VIOLET_B); g.addColorStop(1, '#6D4AFF');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(0, 0, s, s, s * 0.25); ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineCap = ctx.lineJoin = 'round';
    // ear tufts
    ctx.lineWidth = 4.2 * u;
    ctx.beginPath();
    ctx.moveTo(17 * u, 15 * u); ctx.lineTo(24 * u, 20.5 * u);
    ctx.moveTo(47 * u, 15 * u); ctx.lineTo(40 * u, 20.5 * u);
    ctx.stroke();
    // body
    ctx.beginPath();
    ctx.moveTo(18 * u, 30 * u);
    ctx.bezierCurveTo(18 * u, 20.5 * u, 23 * u, 16 * u, 32 * u, 16 * u);
    ctx.bezierCurveTo(41 * u, 16 * u, 46 * u, 20.5 * u, 46 * u, 30 * u);
    ctx.lineTo(46 * u, 38 * u);
    ctx.bezierCurveTo(46 * u, 45.8 * u, 40 * u, 50.5 * u, 32 * u, 50.5 * u);
    ctx.bezierCurveTo(24 * u, 50.5 * u, 18 * u, 45.8 * u, 18 * u, 38 * u);
    ctx.closePath();
    ctx.stroke();
    // eyes
    ctx.lineWidth = 3.1 * u;
    ctx.beginPath(); ctx.arc(26 * u, 30 * u, 5.9 * u, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(38 * u, 30 * u, 5.9 * u, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(26 * u, 30 * u, 1.9 * u, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(38 * u, 30 * u, 1.9 * u, 0, Math.PI * 2); ctx.fill();
    // beak
    ctx.beginPath();
    ctx.moveTo(32 * u, 36 * u); ctx.lineTo(29.6 * u, 39.3 * u);
    ctx.lineTo(32 * u, 42.2 * u); ctx.lineTo(34.4 * u, 39.3 * u);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function card(x, y, w, h, k = 1) {
    ctx.save();
    ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(18,16,30,0.92)';
    ctx.strokeStyle = 'rgba(124,92,255,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function mono(txt, x, y, color = DIM, size = 12, align = 'left') {
    ctx.font = `500 ${size}px "JetBrains Mono", monospace`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(txt, x, y);
  }

  /* ── chapters ────────────────────────────────────────────────── */
  function scene0(s) { // 0–14 · title
    const inK = ease(clamp(s / 1.2, 0, 1));
    const outK = 1 - ease(clamp((s - 12) / 2, 0, 1));
    const k = Math.min(inK, outK);
    logoTile(W / 2, H * 0.30, Math.min(W * 0.11, 84) * (0.8 + 0.2 * inK), k);
    title('Your books. Closed by morning.', 'a 2-minute walkthrough', k);
    ctx.fillStyle = `rgba(235,235,245,${0.4 * k})`;
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText('US CPA FIRMS · UK PRACTICES · UAE BUSINESSES', W / 2, H * 0.62);
  }

  function scene1(s) { // 14–38 · connect
    chapterTag(1);
    const k = ease(clamp(s / 1, 0, 1));
    const apps = ['QuickBooks', 'Xero', 'Zoho Books'];
    const cw = Math.min(W * 0.24, 210), ch = cw * 0.62;
    apps.forEach((a, i) => {
      const slide = ease(clamp((s - i * 0.5) / 1.2, 0, 1));
      const x = W * (0.5 + (i - 1) * 0.27) - cw / 2;
      const y = H * 0.34 - ch / 2 + (1 - slide) * 40;
      card(x, y, cw, ch, slide * k);
      ctx.globalAlpha = slide * k;
      mono(a, x + 14, y + 24, INK, 13);
      for (let r = 0; r < 3; r++) {
        ctx.fillStyle = 'rgba(155,130,255,0.35)';
        ctx.fillRect(x + 14, y + 38 + r * 12, cw - 28 - r * 26, 5);
      }
      // lock chip: NDA → MFA
      const lockK = ease(clamp((s - 3 - i * 0.4) / 0.8, 0, 1));
      if (lockK > 0) {
        ctx.globalAlpha = lockK * k;
        ctx.fillStyle = 'rgba(47,191,113,0.14)';
        ctx.strokeStyle = GREEN;
        ctx.beginPath(); ctx.roundRect(x + cw - 96, y + ch - 30, 84, 20, 10); ctx.fill(); ctx.stroke();
        mono('MFA · role', x + cw - 88, y + ch - 16, GREEN, 10);
      }
      ctx.globalAlpha = 1;
    });
    const ndaK = ease(clamp((s - 6) / 1, 0, 1));
    if (ndaK > 0) {
      ctx.globalAlpha = ndaK;
      mono('NDA SIGNED  ✓        ACCESS GRANTED BY YOU  ✓        NOTHING LEAVES YOUR SYSTEM', W / 2, H * 0.72, DIM, 12, 'center');
      ctx.globalAlpha = 1;
    }
  }

  function scene2(s) { // 38–62 · reconcile
    chapterTag(2);
    // feed chips streaming to two columns
    const labels = ['STRIPE +2,140.00', 'AWS 312.55', 'GUSTO 8,420.00', 'ZELLE 650.00', 'AMZN 213.97', 'CHECK 3,500.00', 'WIRE +12,000.00', 'UBER 32.18'];
    labels.forEach((L, i) => {
      const lp = ease(clamp((s - i * 0.55) / 2.2, 0, 1));
      const x0 = W * 0.12 + (i % 3) * 40, y0 = H * (0.2 + (i % 4) * 0.16);
      const x1 = W * (i % 2 ? 0.62 : 0.38), y1 = H * 0.26 + Math.floor(i / 2) * H * 0.115;
      const x = x0 + (x1 - x0) * lp, y = y0 + (y1 - y0) * lp;
      ctx.globalAlpha = 0.4 + 0.6 * lp;
      ctx.fillStyle = 'rgba(18,16,30,0.9)';
      ctx.strokeStyle = lp > 0.8 ? 'rgba(47,191,113,0.7)' : 'rgba(124,92,255,0.4)';
      ctx.beginPath(); ctx.roundRect(x - 74, y - 12, 148, 24, 7); ctx.fill(); ctx.stroke();
      mono((lp > 0.8 ? '✓ ' : '') + L, x - 64, y + 4, lp > 0.8 ? GREEN : INK, 10);
      ctx.globalAlpha = 1;
    });
    // the anomaly: flagged then caught
    const ax = W * 0.5, ay = H * 0.78;
    const aIn = clamp((s - 8) / 0.5, 0, 1);
    if (aIn > 0) {
      const caught = s > 15;
      const pulse = caught ? 1 : 0.6 + 0.4 * Math.sin(s * 9);
      ctx.globalAlpha = aIn;
      ctx.fillStyle = caught ? 'rgba(18,30,22,0.95)' : 'rgba(58,20,32,0.95)';
      ctx.strokeStyle = caught ? GREEN : RED;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(ax - 130, ay - 16, 260, 32, 9); ctx.fill(); ctx.stroke();
      mono(caught ? '✓ RESOLVED BY CA — reclassed to COGS' : `⚠ ANOMALY — TRANSFER?? 5,000.00`, ax, ay + 4, caught ? GREEN : RED, 11, 'center');
      if (!caught) {
        ctx.strokeStyle = `rgba(255,84,112,${0.5 * pulse})`;
        ctx.beginPath(); ctx.roundRect(ax - 138, ay - 23, 276, 46, 12); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    mono('AI CATEGORISED: 95%', W * 0.5, H * 0.14, VIOLET_B, 12, 'center');
  }

  function scene3(s) { // 62–86 · review
    chapterTag(3);
    const items = ['Bank recs tie', 'Feeds categorised', 'Suspense = 0', 'AR/AP reviewed', 'Payroll posted',
      'Accruals booked', 'Assets & dep.', 'Tax control tied', 'Variance scan', 'CA sign-off'];
    const cw = Math.min(W * 0.5, 420), x = W / 2 - cw / 2, y = H * 0.16;
    card(x, y, cw, H * 0.64, 1);
    mono('10-POINT QC CHECKLIST', x + 18, y + 26, VIOLET_B, 12);
    items.forEach((it, i) => {
      const done = s > 2 + i * 1.6;
      const rowY = y + 48 + i * (H * 0.64 - 60) / 10;
      mono(it, x + 40, rowY, done ? INK : DIM, 12);
      if (done) {
        ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x + 18, rowY - 4); ctx.lineTo(x + 22, rowY); ctx.lineTo(x + 30, rowY - 9);
        ctx.stroke();
      }
    });
    const signK = ease(clamp((s - 19) / 1.2, 0, 1));
    if (signK > 0) {
      ctx.globalAlpha = signK;
      ctx.fillStyle = 'rgba(124,92,255,0.15)';
      ctx.strokeStyle = VIOLET;
      ctx.beginPath(); ctx.roundRect(x + cw - 168, y + H * 0.64 - 40, 152, 26, 13); ctx.fill(); ctx.stroke();
      mono('SIGNED — S. AHUJA, CA', x + cw - 92, y + H * 0.64 - 23, VIOLET_B, 10, 'center');
      ctx.globalAlpha = 1;
    }
  }

  function scene4(s) { // 86–106 · deliver
    chapterTag(4);
    const k = ease(clamp(s / 1.2, 0, 1));
    const cw = Math.min(W * 0.56, 460), x = W / 2 - cw / 2, y = H * 0.2;
    card(x, y, cw, H * 0.52, k);
    ctx.globalAlpha = k;
    mono('MARCH CLOSE — FINAL', x + 18, y + 28, INK, 13);
    mono('delivered 6:42 AM · your time zone', x + 18, y + 46, DIM, 10);
    const rows = [['Revenue', '128,400.00'], ['Cost of sales', '(41,210.00)'], ['Op. expenses', '(32,845.00)'], ['Net income', '54,345.00']];
    rows.forEach(([a, b], i) => {
      const rowK = ease(clamp((s - 1.5 - i * 0.9) / 0.8, 0, 1));
      ctx.globalAlpha = k * rowK;
      const rowY = y + 78 + i * 30;
      mono(a, x + 18, rowY, i === 3 ? INK : DIM, 12);
      mono(b, x + cw - 18, rowY, i === 3 ? VIOLET_B : INK, 12, 'right');
      ctx.globalAlpha = 1;
    });
    const tieK = ease(clamp((s - 6.5) / 1, 0, 1));
    if (tieK > 0) {
      ctx.globalAlpha = tieK;
      ctx.fillStyle = 'rgba(47,191,113,0.12)';
      ctx.strokeStyle = GREEN;
      ctx.beginPath(); ctx.roundRect(x + 18, y + H * 0.52 - 46, cw - 36, 30, 9); ctx.fill(); ctx.stroke();
      mono('BALANCE SHEET TIES · UNMATCHED 0.00 · QC ATTACHED', x + cw / 2, y + H * 0.52 - 27, GREEN, 11, 'center');
      ctx.globalAlpha = 1;
    }
  }

  function scene5(s) { // 106–120 · outro
    const k = ease(clamp(s / 1.2, 0, 1));
    logoTile(W / 2, H * 0.26, 56, k);
    title('One client file. Two weeks.', 'You decide the fee. No contract.', k);
    const btnK = ease(clamp((s - 2) / 1, 0, 1));
    if (btnK > 0) {
      ctx.globalAlpha = btnK;
      const bw = 150, bx = W / 2 - bw / 2, by = H * 0.60;
      const g = ctx.createLinearGradient(bx, by, bx + bw, by + 40);
      g.addColorStop(0, VIOLET_B); g.addColorStop(1, VIOLET);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, 40, 11); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '600 14px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Book a call', W / 2, by + 25);
      mono('hello@whiteledgers.com · WhatsApp +91 93194 01172', W / 2, by + 68, DIM, 11, 'center');
      ctx.globalAlpha = 1;
    }
  }

  const SCENES = [[0, scene0], [14, scene1], [38, scene2], [62, scene3], [86, scene4], [106, scene5]];

  function draw() {
    bg();
    let idx = 0;
    for (let i = 0; i < SCENES.length; i++) if (t >= SCENES[i][0]) idx = i;
    SCENES[idx][1](t - SCENES[idx][0]);
    // caption + chrome
    let cap = SCRIPT[0][1];
    for (const [at, txt] of SCRIPT) if (t >= at) cap = txt;
    caption.textContent = cap;
    fill.style.width = `${(t / DUR) * 100}%`;
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    timeEl.textContent = `${m}:${String(s).padStart(2, '0')} / 2:00`;
  }

  function frame(ts) {
    rafId = requestAnimationFrame(frame);
    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.1) : 0;
    lastTs = ts;
    if (playing) {
      t += dt;
      if (t >= DUR) { t = DUR; setPlaying(false); }
    }
    draw();
  }

  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? '❚❚' : '▶';
    bigPlay.style.display = on ? 'none' : '';
    if (on && t >= DUR) t = 0;
  }

  playBtn.addEventListener('click', () => setPlaying(!playing));
  bigPlay.addEventListener('click', () => setPlaying(true));
  bar.addEventListener('pointerdown', (e) => {
    const r = bar.getBoundingClientRect();
    t = clamp(((e.clientX - r.left) / r.width), 0, 1) * DUR;
    draw();
  });

  window.addEventListener('resize', () => {
    if (modal.hidden) return;
    size();
    draw(); // re-sizing clears the buffer — repaint even while paused
  });

  return {
    open() {
      size();
      t = 0; lastTs = 0;
      setPlaying(true);
      if (rafId === null) rafId = requestAnimationFrame(frame);
    },
    close() {
      setPlaying(false);
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    },
    seek(sec) { t = clamp(sec, 0, DUR); size(); draw(); },
  };
}
