// Runs in every frame, but only does anything inside a device frame of our viewer page.
const ao = location.ancestorOrigins;
if (ao && ao.length === 1 && ao[0] === 'chrome-extension://' + chrome.runtime.id) {
  // Windows renders text with ClearType (coloured fringes), which looks wrong once the frame is
  // scaled on the canvas and in screenshots. Chrome only uses ClearType on fully opaque layers,
  // so an invisible 0.1% opacity switches the page to clean greyscale antialiasing.
  const aa = document.createElement('style');
  aa.textContent = 'html{opacity:.999!important}';
  document.documentElement.append(aa);

  // Forward Ctrl to the viewer so the hand tool works even when this page has focus.
  const hand = (on) => chrome.runtime.sendMessage({ hand: on }).catch(() => {});
  addEventListener('keydown', (e) => { if (e.key === 'Control' && !e.repeat) hand(true); }, true);
  addEventListener('keyup', (e) => { if (e.key === 'Control') hand(false); }, true);
  addEventListener('blur', () => hand(false));

  // Status bar color: theme-color meta (honouring media), else the page background.
  const themeColor = () => {
    const meta = [...document.querySelectorAll('meta[name="theme-color"]')].find((m) => !m.media || matchMedia(m.media).matches);
    if (meta) return meta.content;
    for (const el of [document.body, document.documentElement]) {
      const bg = el && getComputedStyle(el).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return bg;
    }
    return null;
  };

  let last, lastTheme;
  // ponytail: polling catches pushState/SPA routes without main-world injection; 300ms lag is the ceiling.
  setInterval(() => {
    const theme = themeColor();
    if (theme !== lastTheme) {
      lastTheme = theme;
      chrome.runtime.sendMessage({ theme, name: window.name }).catch(() => {});
    }
    if (location.href === last) return;
    last = location.href;
    chrome.runtime.sendMessage({ nav: last, name: window.name }).catch(() => {});
  }, 300);
}
