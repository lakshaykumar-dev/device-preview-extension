const canvas = document.getElementById('canvas');
const stage = document.getElementById('stage');
const zoomLabel = document.getElementById('zoom');
const frames = [...document.querySelectorAll('iframe')];

let x = 0, y = 0, s = 1, current = '', tabId, windowId;

// Keep the device pages from navigating this viewer tab away (frame-busting scripts).
for (const f of frames) {
  f.sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-presentation';
  f.allow = 'fullscreen; clipboard-write';
}

// ---------- status bars ----------
const SIGNAL = '<svg width="18" height="12" viewBox="0 0 18 12"><rect y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" width="3" height="12" rx="1"/></svg>';
const WIFI = '<svg width="16" height="12" viewBox="0 0 16 12"><path d="M2 4.6a8.5 8.5 0 0 1 12 0M4.4 7a5.2 5.2 0 0 1 7.2 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="8" cy="10" r="1.7"/></svg>';
const BATTERY = '<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="18" height="9" rx="2"/><path d="M25 4.5v4a2 2 0 0 0 0-4z" opacity=".4"/></svg>';
for (const bar of document.querySelectorAll('.status')) {
  bar.innerHTML =
    bar.closest('.laptop') ? `<span class="icons">${WIFI}${BATTERY}<span class="time mac"></span></span>` // menu bar, clock right
    : bar.closest('.tablet') ? `<span class="time ipad"></span><span class="icons">${WIFI}<span>100%</span>${BATTERY}</span>`
    : `<span class="time"></span><span class="icons">${SIGNAL}${WIFI}${BATTERY}</span>`;
}

const tick = () => {
  const d = new Date();
  const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const short = t.replace(/\s?[AP]M$/i, '');
  const date = d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
  for (const el of document.querySelectorAll('.time')) {
    el.textContent = el.classList.contains('mac') ? date + '  ' + t : el.classList.contains('ipad') ? short + '   ' + date : short;
  }
};
tick();
setInterval(tick, 10000);

// Paint a device's status bar with the site's theme color, picking black/white text for contrast.
const px = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function setTheme(name, color) {
  const bar = frames.find((f) => f.name === name)?.previousElementSibling;
  if (!bar?.classList.contains('status')) return;
  px.clearRect(0, 0, 1, 1);
  px.fillStyle = '#fff';
  px.fillStyle = color || '#fff'; // invalid colors are ignored, leaving white
  px.fillRect(0, 0, 1, 1);
  let [r, g, b, a] = px.getImageData(0, 0, 1, 1).data;
  if (a < 128) r = g = b = 255; // transparent page background -> white bar
  bar.style.background = `rgb(${r},${g},${b})`;
  bar.style.color = r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#000' : '#fff';
}

// ---------- canvas: pan & zoom ----------
function apply() {
  stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  zoomLabel.textContent = Math.round(s * 100) + '%';
}

function animate() {
  stage.classList.add('anim');
  setTimeout(() => stage.classList.remove('anim'), 260);
}

function zoomAt(factor, cx, cy) {
  const ns = Math.min(4, Math.max(0.05, s * factor));
  x = cx - (cx - x) * ns / s;
  y = cy - (cy - y) * ns / s;
  s = ns;
  apply();
}

// panel = room kept clear for the floating panel on the right.
function fitScale(el, pad = 40, panel = 70) {
  const r = canvas.getBoundingClientRect();
  return Math.min((r.width - panel - pad * 2) / el.offsetWidth, (r.height - pad * 2) / el.offsetHeight);
}

function fit(el, anim = true, pad = 40, panel = 70) {
  const r = canvas.getBoundingClientRect();
  const ox = el === stage ? 0 : el.offsetLeft, oy = el === stage ? 0 : el.offsetTop;
  const w = el.offsetWidth, h = el.offsetHeight;
  s = fitScale(el, pad, panel);
  x = (r.width - panel - w * s) / 2 - ox * s;
  y = (r.height - h * s) / 2 - oy * s;
  if (anim) animate();
  apply();
}

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  if (e.ctrlKey || e.metaKey) {
    // Mouse wheel notches are ~100px (or 3 "lines"); trackpad pinch sends many small deltas. Clamp so a notch is ~20%.
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    zoomAt(Math.exp(-Math.max(-50, Math.min(50, dy)) * 0.004), e.clientX - r.left, e.clientY - r.top);
  }
  else { x -= e.deltaX; y -= e.deltaY; apply(); }
}, { passive: false });

canvas.addEventListener('pointerdown', (e) => {
  if (e.button > 1 || e.target.closest('button')) return;
  const sx = e.clientX - x, sy = e.clientY - y;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('panning');
  const move = (ev) => { x = ev.clientX - sx; y = ev.clientY - sy; apply(); };
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', () => {
    canvas.removeEventListener('pointermove', move);
    canvas.classList.remove('panning');
  }, { once: true });
});

// Hold Ctrl: hand tool. Devices stop taking the mouse, so left-drag pans and wheel zooms over them.
const hand = (on) => canvas.classList.toggle('hand', on);
addEventListener('keydown', (e) => {
  if (e.key === 'Control') hand(true);
  if (e.code === 'Digit1' && e.shiftKey) showAll();
  if (e.key === 'Escape' && focusOn) setFocus(false);
});
addEventListener('keyup', (e) => { if (e.key === 'Control') hand(false); });
addEventListener('blur', () => hand(false));

// ---------- device switching & focus mode ----------
// Focus mode: only one device on the canvas, scaled to fill the window. Others are hidden, not unloaded.
let focusOn = false, active = 'laptop';
const focusBtn = document.getElementById('focus');
const deviceEl = (name) => document.querySelector('.device.' + name);

function show(name) {
  active = name;
  for (const d of document.querySelectorAll('.device')) d.classList.toggle('active', d.classList.contains(name));
  for (const b of document.querySelectorAll('[data-go]')) b.classList.toggle('on', focusOn && b.dataset.go === name);
  fit(deviceEl(name), !focusOn); // no slide animation when the layout itself just changed
}

function setFocus(on) {
  focusOn = on;
  stage.classList.toggle('focus', on);
  focusBtn.classList.toggle('on', on);
  if (on) show(active);
  else {
    for (const b of document.querySelectorAll('[data-go]')) b.classList.remove('on');
    fit(stage, false);
  }
}

function showAll() { focusOn ? setFocus(false) : fit(stage); }

for (const label of document.querySelectorAll('.label')) {
  label.onclick = () => show([...label.parentElement.classList].find((c) => c !== 'device' && c !== 'active'));
}
for (const btn of document.querySelectorAll('[data-go]')) btn.onclick = () => show(btn.dataset.go);
focusBtn.onclick = () => setFocus(!focusOn);
document.getElementById('fit').onclick = showAll;
const center = (f) => { const r = canvas.getBoundingClientRect(); animate(); zoomAt(f, r.width / 2, r.height / 2); };
document.getElementById('in').onclick = () => center(1.25);
document.getElementById('out').onclick = () => center(0.8);
addEventListener('resize', () => fit(focusOn ? deviceEl(active) : stage, false));

// ---------- screenshot: device + frame -> clipboard ----------
const toastEl = document.getElementById('toast');
let toastTimer;
function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2000);
}

const nextPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const panelEl = document.getElementById('panel');
const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const inView = (r) => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;

// Capture the tab, cut out just the device frame shape, add a soft shadow.
// For sharpness the device should fill the window: if it is shown smaller (or partly off-screen),
// we briefly blow it up edge-to-edge for the capture and put the view back (a short blink).
// Already that big (e.g. Focus mode) -> captured in place, no blink.
// ponytail: max resolution = window size x screen DPR; a debugger-based capture could go beyond, at the cost of Chrome's "debugging" bar.
async function snap(device) {
  const parts = [...device.querySelectorAll('.body, .base')];
  let rects = parts.map((e) => e.getBoundingClientRect());
  const saved = [x, y, s];
  const SHOT_PAD = 8;
  const moved = !rects.every(inView) || s < fitScale(device, SHOT_PAD, 0) * 0.85; // Focus mode lands ~0.88-0.9 -> no blink
  let url, scale;
  try {
    if (moved) {
      panelEl.style.visibility = 'hidden';
      fit(device, false, SHOT_PAD, 0);
      await nextPaint();
      rects = parts.map((e) => e.getBoundingClientRect());
    }
    if (rects.some((r) => overlaps(r, panelEl.getBoundingClientRect()))) {
      panelEl.style.visibility = 'hidden';
      await nextPaint();
    }
    scale = s;
    url = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
  } finally {
    panelEl.style.visibility = '';
    if (moved) { [x, y, s] = saved; apply(); }
  }
  const img = new Image();
  img.src = url;
  await img.decode();
  return frameShot(img, parts, rects, scale, img.width / innerWidth);
}

// Pure image work: clip the captured tab image to the device's rounded outline, then drop a shadow under it.
function frameShot(img, parts, rects, scale, k) {
  // Whole-pixel crop so the copy is 1:1 with the capture (fractional offsets would resample and blur it).
  const L = Math.max(0, Math.floor(Math.min(...rects.map((r) => r.left)) * k));
  const T = Math.max(0, Math.floor(Math.min(...rects.map((r) => r.top)) * k));
  const W = Math.min(img.width, Math.ceil(Math.max(...rects.map((r) => r.right)) * k)) - L;
  const H = Math.min(img.height, Math.ceil(Math.max(...rects.map((r) => r.bottom)) * k)) - T;
  const dev = document.createElement('canvas');
  dev.width = W;
  dev.height = H;
  const g = dev.getContext('2d');
  g.beginPath();
  parts.forEach((el, i) => {
    const cs = getComputedStyle(el), r = rects[i];
    const radii = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((c) => {
      const [rx, ry = rx] = cs[`border${c}Radius`].split(' ').map(parseFloat);
      return { x: rx * scale * k, y: ry * scale * k };
    });
    g.roundRect(r.left * k - L, r.top * k - T, r.width * k, r.height * k, radii);
  });
  g.clip();
  g.drawImage(img, L, T, W, H, 0, 0, W, H);

  const m = Math.round(48 * k); // room for the shadow
  const out = document.createElement('canvas');
  out.width = W + m * 2;
  out.height = H + m * 2;
  const o = out.getContext('2d');
  o.shadowColor = 'rgba(0,0,0,.28)';
  o.shadowBlur = 32 * k;
  o.shadowOffsetY = 14 * k;
  o.drawImage(dev, m, m);
  return new Promise((res) => out.toBlob(res, 'image/png'));
}

// Viewer buttons must not steal focus from the site: a focus change blurs the device frame,
// and many sites close open popups/menus on blur — so the screenshot would miss them.
addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });

for (const btn of document.querySelectorAll('.shot')) {
  btn.onclick = () => {
    // Pass the promise straight to ClipboardItem so the write keeps this click's user activation.
    navigator.clipboard.write([new ClipboardItem({ 'image/png': snap(btn.closest('.device')) })])
      .then(() => toast('Screenshot copied — paste it anywhere'))
      .catch((err) => { console.error(err); toast('Could not copy screenshot'); });
  };
}

// ---------- navigation sync ----------
// Strip frame-blocking headers: rule 2t for frames in this tab, rule 2t+1 for the site's own
// service worker (a PWA's worker fetches the page itself, so that request has no tab: tabId -1).
// ponytail: removes the whole CSP header; rewrite just frame-ancestors if a site needs its CSP intact.
// ponytail: the worker rule also applies to that host in other tabs while the preview is open.
const strip = { type: 'modifyHeaders', responseHeaders: [
  { header: 'x-frame-options', operation: 'remove' },
  { header: 'content-security-policy', operation: 'remove' },
] };
let ruleHost;
function rules(url) {
  const host = new URL(url).hostname;
  if (host === ruleHost) return Promise.resolve();
  ruleHost = host;
  return chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [tabId * 2, tabId * 2 + 1],
    addRules: [
      { id: tabId * 2, priority: 1, action: strip, condition: { tabIds: [tabId], resourceTypes: ['sub_frame'] } },
      { id: tabId * 2 + 1, priority: 1, action: strip, condition: { tabIds: [-1], requestDomains: [host] } },
    ],
  });
}

function go(url, skipFrame) {
  current = url;
  // Keep ?u= current so Exit / the extension icon / a reload return to this page.
  history.replaceState(null, '', '?u=' + encodeURIComponent(url));
  document.title = 'Device Preview – ' + url.replace(/^https?:\/\//, '');
  rules(url).then(() => { for (const f of frames) if (f.name !== skipFrame) f.src = url; });
}

// content.js in each device frame reports its URL; mirror it to the other two.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (sender.tab?.id !== tabId) return;
  if ('hand' in msg) return hand(msg.hand); // Ctrl pressed while focus is inside a device
  if ('theme' in msg) return setTheme(msg.name, msg.theme);
  if (!msg.nav || msg.nav === current) return;
  go(msg.nav, msg.name);
});

document.getElementById('reload').onclick = () => current && go(current);
document.getElementById('exit').onclick = () => current && location.replace(current);

(async () => {
  ({ id: tabId, windowId } = await chrome.tabs.getCurrent());
  // Header stripping only works on sites the extension has access to. If site access is set to
  // "On click" or "On specific sites", ask once for all sites (needed for login redirects too).
  const all = { origins: ['<all_urls>'] };
  const grant = document.getElementById('grant');
  if (!(await chrome.permissions.contains(all))) grant.hidden = false;
  grant.onclick = async () => {
    if (await chrome.permissions.request(all)) { grant.hidden = true; go(current); }
  };
  fit(stage, false);
  const u = new URLSearchParams(location.search).get('u');
  if (u) go(u);
})();
