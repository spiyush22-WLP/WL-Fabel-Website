// ═══ WhiteLedgers v3 · page behaviour ═══════════════════════════
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

/* cinematic layers — skipped entirely for reduced motion */
if (!reduced) {
  import('./hero.js').then((m) => m.initHero());
  import('./clips.js').then((m) => {
    m.initSignal('signalCanvas', { density: 1, drift: 1 });
    m.initSignal('servicesCanvas', { density: 0.9, drift: 0.85 });
    m.initSignal('ctaCanvas', { density: 0.7, drift: 0.6 });
  });
} else {
  const dash = document.getElementById('heroDash');
  if (dash) dash.style.opacity = 1;
}

/* nav: solid once the light sheet scrolls under it */
const nav = document.getElementById('nav');
const hero = document.querySelector('.hero');
const onNavScroll = () => {
  const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - window.innerHeight * 0.9 : 200;
  nav.classList.toggle('is-solid', window.scrollY > heroEnd);
};
window.addEventListener('scroll', onNavScroll, { passive: true });
onNavScroll();

/* mobile overlay */
const burger = document.getElementById('navBurger');
const overlay = document.getElementById('navOverlay');
function setMenu(open) {
  burger.setAttribute('aria-expanded', String(open));
  overlay.hidden = !open;
  document.body.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
overlay.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) setMenu(false); });

/* pinned Reconcile · Review · Deliver */
const how = document.querySelector('.how');
const steps = document.querySelectorAll('.how-step');
const dots = document.querySelectorAll('.how-progress span');
function onHowScroll() {
  if (!how || reduced) return;
  const max = how.offsetHeight - window.innerHeight;
  const p = max > 0 ? clamp((window.scrollY - how.offsetTop) / max, 0, 0.999) : 0;
  const active = Math.floor(p * 3);
  steps.forEach((s, i) => s.classList.toggle('is-on', i <= active));
  dots.forEach((d, i) => d.classList.toggle('is-on', i <= active));
}
window.addEventListener('scroll', onHowScroll, { passive: true });
onHowScroll();
if (reduced) steps.forEach((s) => s.classList.add('is-on'));

/* reveals */
const reveals = document.querySelectorAll('.h2, .section-lead, .route-card, .metric, .tier, .scope-col, .browser, .founder-grid > *, .pillar-row li, .svc-card, .sec-item');
reveals.forEach((el) => el.classList.add('reveal'));
if (!reduced && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('is-in'));
}

/* metric counters */
const counts = document.querySelectorAll('.count');
function runCount(el) {
  const end = parseInt(el.dataset.count, 10);
  const t0 = performance.now();
  const tick = (now) => {
    const p = clamp((now - t0) / 1300, 0, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
if (!reduced && 'IntersectionObserver' in window) {
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); }
    });
  }, { threshold: 0.7 });
  counts.forEach((el) => cio.observe(el));
} else {
  counts.forEach((el) => { el.textContent = el.dataset.count; });
}

/* currency toggle — USD / GBP / AED; honours ?cur= and the route cards */
const curBtns = document.querySelectorAll('.cur-btn');
function setCurrency(cur) {
  curBtns.forEach((b) => {
    const on = b.dataset.cur === cur;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('[data-usd]').forEach((el) => {
    el.textContent = el.dataset[cur] || el.dataset.usd;
  });
}
curBtns.forEach((btn) => btn.addEventListener('click', () => setCurrency(btn.dataset.cur)));
const curParam = new URLSearchParams(location.search).get('cur');
if (['usd', 'gbp', 'aed'].includes(curParam)) setCurrency(curParam);

/* market selection is unified: route cards, services tabs and FAQ tabs
   all switch the same market — choose once, the whole page follows. */
const MARKETS = ['us', 'uk', 'ae'];
const MARKET_CUR = { us: 'usd', uk: 'gbp', ae: 'aed' };

/* generic tab group: id prefix for buttons (`${prefix}tab-`) + panels (`${prefix}panel-`) */
function makeTabGroup(tabPrefix, panelPrefix) {
  const t = Object.fromEntries(MARKETS.map((k) => [k, document.getElementById(`${tabPrefix}${k}`)]));
  const p = Object.fromEntries(MARKETS.map((k) => [k, document.getElementById(`${panelPrefix}${k}`)]));
  return { t, p };
}
const faqGroup = makeTabGroup('tab-', 'panel-');       // FAQ (existing markup)
const svcGroup = makeTabGroup('svctab-', 'svcpanel-'); // Services (new)

function applyGroup(group, market) {
  for (const k of MARKETS) {
    if (!group.t[k]) continue;
    const on = k === market;
    group.t[k].classList.toggle('is-active', on);
    group.t[k].setAttribute('aria-selected', String(on));
    if (group.p[k]) group.p[k].hidden = !on;
  }
}

/* one entry point everything routes through */
function selectMarket(market, { currency = true } = {}) {
  applyGroup(faqGroup, market);
  applyGroup(svcGroup, market);
  if (currency) setCurrency(MARKET_CUR[market] || 'usd');
}

/* individual tab clicks sync the whole page (but don't scroll) */
MARKETS.forEach((k) => {
  if (faqGroup.t[k]) faqGroup.t[k].addEventListener('click', () => selectMarket(k));
  if (svcGroup.t[k]) svcGroup.t[k].addEventListener('click', () => selectMarket(k));
});

/* route cards select the market, then the href="#services" scrolls there */
document.querySelectorAll('.route-card').forEach((card) => {
  card.addEventListener('click', () => selectMarket(card.dataset.market));
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  });
});

/* ?market= deep link (e.g. share a US-scoped page) */
const marketParam = new URLSearchParams(location.search).get('market');
if (MARKETS.includes(marketParam)) selectMarket(marketParam);

/* ── modals: contact + walkthrough ──────────────────────────────
   "Book a call" → contact modal (WhatsApp deep link or prefilled
   email, with response expectations spelled out). "Watch the 2-min
   walkthrough" → scripted player. */
const contactModal = document.getElementById('contactModal');
const walkthroughModal = document.getElementById('walkthroughModal');
let player = null;
let lastFocus = null;

function openModal(modal) {
  lastFocus = document.activeElement;
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  const x = modal.querySelector('.modal-x');
  if (x) x.focus();
}
function closeModal(modal) {
  modal.hidden = true;
  document.body.style.overflow = '';
  if (modal === walkthroughModal && player) player.close();
  if (lastFocus) lastFocus.focus();
}
async function openWalkthrough() {
  if (!player) {
    const m = await import('./walkthrough.js');
    player = m.initWalkthrough();
  }
  openModal(walkthroughModal);
  if (player) player.open();
}
document.querySelectorAll('[data-open="contact"]').forEach((b) =>
  b.addEventListener('click', () => openModal(contactModal)));
document.querySelectorAll('[data-open="walkthrough"]').forEach((b) =>
  b.addEventListener('click', openWalkthrough));
[contactModal, walkthroughModal].forEach((m) => {
  if (!m) return;
  m.querySelectorAll('[data-close]').forEach((el) =>
    el.addEventListener('click', () => closeModal(m)));
});
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  [contactModal, walkthroughModal].forEach((m) => { if (m && !m.hidden) closeModal(m); });
});

/* debug hooks for verification */
const q = new URLSearchParams(location.search);
if (q.get('contact') === '1') openModal(contactModal);
if (q.get('walkthrough') === '1') {
  openWalkthrough().then(() => {
    const seek = parseFloat(q.get('wt'));
    if (player && !Number.isNaN(seek)) {
      player.close();
      player.seek(seek);
    }
  });
}

/* footer year */
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
