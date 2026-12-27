// update notice and sponsor box, removed in the next step
export function initLegacy(config) {
  const $ = id => document.getElementById(id);
(function () {  // update notice: GitHub's latest release once a day, shown only when it is newer than this copy
  const key = 'gmskit-update', day = 86400000, mine = config.version;
  const num = v => (String(v).replace(/^v/, '').split('.').slice(0, 3).map(x => parseInt(x, 10) || 0));
  const newer = (a, b) => { const x = num(a), y = num(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
  function show(tag) {
    if (!/^v?\d+\.\d+\.\d+/.test(tag || '') || !newer(tag, mine)) return;
    $('up-v').textContent = String(tag).replace(/^v/, '').slice(0, 20);
    $('up-link').href = 'https://github.com/Mahanaicoach/google-maps-scraper-kit/releases/tag/' + encodeURIComponent(tag);
    $('update').hidden = false;
  }
  try {
    const c = JSON.parse(localStorage.getItem(key) || 'null');
    if (c && Date.now() - c.t < day) return show(c.tag);
  } catch (e) {}
  fetch(config.releases, {cache: 'no-store', credentials: 'omit', headers: {Accept: 'application/vnd.github+json'}})
    .then(r => r.ok ? r.json() : null).then(d => {
      if (!d || typeof d.tag_name !== 'string') return;
      show(d.tag_name);
      try { localStorage.setItem(key, JSON.stringify({t: Date.now(), tag: d.tag_name})); } catch (e) {}
    }).catch(() => {});
})();
(function () {  // sponsor tiles: only the entries Mahan marks "ui": true in sponsors.json, as text, https links only
  const box = $('sponsors'), grid = $('sp-grid'), key = 'gmskit-sponsors', day = 86400000;
  $('sp-close').addEventListener('click', () => { box.hidden = true; });  // as gosom: hidden until the page reloads
  const svg = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  function render(list) {
    const shown = Array.isArray(list) ? list.filter(s => s && s.ui === true && typeof s.name === 'string' && s.name.trim()
      && typeof s.url === 'string' && s.url.startsWith('https://')).slice(0, 4) : [];
    if (!shown.length) return;
    grid.replaceChildren();
    for (const s of shown) {
      const a = document.createElement('a'), mark = document.createElement('span'), body = document.createElement('span');
      a.className = 'sp'; a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer sponsored';
      mark.className = 'sp-mark'; mark.setAttribute('aria-hidden', 'true'); mark.textContent = s.name.trim()[0].toUpperCase();
      if (/^#[0-9a-f]{6}$/i.test(s.color || '')) {  // the sponsor's own colour, with ink or white for contrast
        const n = parseInt(s.color.slice(1), 16), lum = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
        mark.style.setProperty('--brand', s.color); mark.style.color = lum > .6 ? '#17191c' : '#fff';
      }
      const b = document.createElement('b'); b.textContent = s.name.slice(0, 40);
      body.className = 'sp-body'; body.appendChild(b);
      if (typeof s.tagline === 'string' && s.tagline.trim()) {
        const t = s.tagline.trim().slice(0, 120), line = document.createElement('span');
        line.className = 'sp-line'; line.textContent = t[0].toUpperCase() + t.slice(1); body.appendChild(line);
      }
      const go = svg('svg', {width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'sp-go', 'aria-hidden': 'true'});
      go.appendChild(svg('path', {d: 'M7 17L17 7M8 7h9v9'}));
      a.append(mark, body, go); grid.appendChild(a);
    }
    grid.hidden = $('sp-head').hidden = false;
  }
  try {
    const c = JSON.parse(localStorage.getItem(key) || 'null');
    if (c && Date.now() - c.t < day) return render(c.list);
  } catch (e) {}
  fetch(config.sponsors, {cache: 'no-store', credentials: 'omit'}).then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !Array.isArray(d.sponsors)) return;
    render(d.sponsors);
    try { localStorage.setItem(key, JSON.stringify({t: Date.now(), list: d.sponsors})); } catch (e) {}
  }).catch(() => {});
})();
}
