// ═══ WhiteLedgers v3 · ambient clip stand-ins ═══════════════════
// Clip-2 ("THE SIGNAL"): a macro drift across holographic chart
// lines and streaming number columns; every few seconds one red
// anomaly lights up, gets ringed, and is caught (turns green).
// Used behind the pinned Reconcile/Review/Deliver section and,
// dimmed, behind the final CTA. Swap with a real Seedance MP4 by
// replacing the canvas with a <video> — layout is untouched.

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

export function initSignal(canvasId, { density = 1, drift = 1 } = {}) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  let cols = [], waves = [], anomaly = null;
  let last = 0, rafId = null;
  let visible = true;

  function build() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const nCols = Math.round((W / 90) * density);
    cols = [];
    for (let i = 0; i < nCols; i++) {
      cols.push({
        x: (i + 0.5) * (W / nCols) + (Math.random() - 0.5) * 30,
        speed: 12 + Math.random() * 26,
        seed: Math.random() * 1000,
        digits: 4 + (Math.random() * 5 | 0),
      });
    }
    waves = [];
    for (let i = 0; i < 3; i++) {
      waves.push({ amp: 30 + i * 22, yc: H * (0.30 + i * 0.22), speed: 0.12 + i * 0.05, ph: i * 2.1 });
    }
    anomaly = null;
  }

  function spawnAnomaly(t) {
    anomaly = {
      x: W * (0.25 + Math.random() * 0.5),
      y: H * (0.25 + Math.random() * 0.5),
      t0: t,
    };
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);

    // streaming number columns
    ctx.font = '500 11px "JetBrains Mono", monospace';
    for (const c of cols) {
      const off = (t * c.speed * drift + c.seed * 100) % 44;
      for (let y = -44; y < H + 44; y += 44) {
        const yy = y + off;
        const row = Math.floor((y + c.seed * 997) / 44);
        const v = Math.abs(Math.sin(row * 12.9898 + c.seed) * 43758.5453) % 1;
        const num = (v * Math.pow(10, c.digits) | 0).toLocaleString('en-US');
        const fade = 0.05 + 0.09 * Math.abs(Math.sin(row * 3.7 + c.seed));
        ctx.fillStyle = `rgba(150,160,200,${fade})`;
        ctx.fillText(num + (v > 0.7 ? '.00' : v > 0.4 ? '.50' : '.25'), c.x, yy);
      }
    }

    // holographic chart waves
    for (const w of waves) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 14) {
        const y = w.yc
          + Math.sin(x * 0.008 + t * w.speed * drift + w.ph) * w.amp
          + Math.sin(x * 0.021 + t * w.speed * 1.7 * drift) * w.amp * 0.3;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(124,92,255,0.16)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // grid whisper
    ctx.strokeStyle = 'rgba(150,160,200,0.045)';
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 72) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // the anomaly: flare red → ringed → caught (green tick) → gone
    if (!anomaly && (t % 7) < 0.05) spawnAnomaly(t);
    if (anomaly) {
      const age = t - anomaly.t0;
      const { x, y } = anomaly;
      if (age < 1.6) { // red flare, pulsing
        const pulse = 0.5 + 0.5 * Math.sin(age * 12);
        const g = ctx.createRadialGradient(x, y, 0, x, y, 46);
        g.addColorStop(0, `rgba(255,84,112,${0.5 * pulse})`);
        g.addColorStop(1, 'rgba(255,84,112,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 46, y - 46, 92, 92);
        ctx.fillStyle = 'rgba(255,84,112,0.95)';
        ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
      } else if (age < 2.6) { // scanning ring closes in
        const k = (age - 1.6);
        const r = 46 - k * 34;
        ctx.strokeStyle = 'rgba(155,130,255,0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,84,112,0.9)';
        ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
      } else if (age < 4.2) { // caught: green tick
        ctx.strokeStyle = 'rgba(47,191,113,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 5, y); ctx.lineTo(x - 1, y + 4); ctx.lineTo(x + 6, y - 4);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        anomaly = null;
      }
    }
  }

  function frame(ts) {
    rafId = requestAnimationFrame(frame);
    const t = ts * 0.001;
    if (ts - last < 33) return; // ~30fps is plenty for ambience
    last = ts;
    if (visible) draw(t);
  }

  const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0 });
  io.observe(canvas);

  let resizeT;
  window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(build, 150); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(rafId); rafId = null; }
    else if (rafId === null) rafId = requestAnimationFrame(frame);
  });

  build();
  rafId = requestAnimationFrame(frame);
}
