// The search form: what and where (picks only), options, and one job per city.
import {api} from './api.js';
import {$, say} from './dom.js';
import {createCombobox} from './components/combobox.js';
import {renderTags} from './components/tags.js';
import {openModal, showTab} from './components/modal.js';

const notInList = text => say('"' + text + '" is not in the list. Type a few letters, then pick from it.', 'bad');

function addCategories(types, url) {  // Google's own category names, cached for 30 days, as text only
  const store = 'gmskit-categories', month = 30 * 86400000, base = s => s.toLowerCase().replace(/s$/, '');
  function add(names) {  // after the kit's own list; "Dentist" is dropped when "Dentists" is there
    const have = new Set(types.map(base));
    for (const n of names) if (!have.has(base(n))) { have.add(base(n)); types.push(n); }
  }
  try {
    const cached = JSON.parse(localStorage.getItem(store) || 'null');
    if (cached && Date.now() - cached.t < month && Array.isArray(cached.names)) return add(cached.names);
  } catch (e) { /* fetch it again */ }
  fetch(url, {credentials: 'omit'}).then(r => r.ok ? r.text() : '').then(text => {
    const names = text.split('\n').map(s => s.trim()).filter(s => s && s.length <= 80).slice(0, 5000);
    if (!names.length) return;
    add(names);
    try { localStorage.setItem(store, JSON.stringify({t: Date.now(), names})); } catch (e) { /* no cache */ }
  }).catch(() => {});
}

export function initSearchForm({types, categories, onStarted}) {
  const whats = [], wheres = [];  // picked business types, picked cities {label, lat, lon, country}
  addCategories(types, categories);

  createCombobox({
    input: $('what'), listbox: $('what-opts'), onError: notInList,
    source: (q, show) => {  // names that start with q first, then the rest; 50 at most
      q = q.toLowerCase();
      const hit = types.filter(t => t.toLowerCase().includes(q)), first = hit.filter(t => t.toLowerCase().startsWith(q));
      show(first.concat(hit.filter(t => !first.includes(t))).slice(0, 50).map(t => ({label: t})));
    },
    choose: item => { if (!whats.includes(item.label)) whats.push(item.label); renderTags($('whats'), whats); },
  });

  let timer = 0;
  createCombobox({
    input: $('where'), listbox: $('where-opts'), onError: notInList,
    source: (q, show) => {  // the biggest cities that start with q
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const response = await api('GET', '/api/v1/cities?q=' + encodeURIComponent(q));
          if (!response.ok) return;
          const found = await response.json();
          if (q === $('where').value.trim() && document.activeElement === $('where')) show(found);  // else a newer lookup is coming
        } catch (e) { say(e.message, 'bad'); }
      }, 120);
    },
    choose: city => { if (!wheres.some(w => w.label === city.label)) wheres.push(city); renderTags($('wheres'), wheres); },
  });

  function jobFor(city) {  // one job per city, its map centred on that city
    const keywords = whats.map(w => w + ' in ' + city.label);
    const body = {
      name: Array.from(keywords[0] + (keywords.length > 1 ? ' +' + (keywords.length - 1) + ' more' : '')).slice(0, 200).join(''),
      keywords, lang: $('lang').value.trim().toLowerCase(),
      country: $('country').value.trim().toLowerCase() || city.country.toLowerCase(),
      lat: city.lat, lon: city.lon, zoom: +$('zoom').value || 15, depth: +$('depth').value, max_time: +$('max_time').value,
      email: $('email').checked, socials: $('socials').checked, browser_sites: $('browser-sites').checked,
      verify_emails: $('verify').checked, reviews_max: +$('reviews').value || 0,
    };
    const proxies = $('proxies').value.split('\n').map(s => s.trim()).filter(Boolean);
    if (proxies.length) body.proxies = proxies;
    return body;
  }

  function showInvalid() {  // a field in a closed modal cannot be focused: open its modal and tab first
    const field = [...$('f').elements].find(e => e.willValidate && !e.checkValidity());
    if (!field) return false;
    const panel = field.closest('[role=tabpanel]');
    if (panel) {
      showTab(panel.id);
      openModal(panel.closest('dialog'));
    }
    field.reportValidity();
    return true;
  }

  $('f').noValidate = true;  // checked by showInvalid
  $('f').addEventListener('submit', async ev => {
    ev.preventDefault();
    for (const box of [$('what'), $('where')]) {
      if (box.value.trim()) {
        box.focus();
        return say('"' + box.value.trim() + '" is not picked yet. Pick it from the list, or clear the box.', 'bad');
      }
    }
    if (!whats.length || !wheres.length) {
      (whats.length ? $('where') : $('what')).focus();
      return say('Pick at least one business type and one city from the lists.', 'bad');
    }
    if (showInvalid()) return;
    const go = $('go');
    go.disabled = true;
    go.textContent = 'Starting…';
    let started = 0;
    try {
      for (const city of wheres) {
        const response = await api('POST', '/api/v1/jobs', jobFor(city)), data = await response.json();
        if (!response.ok) return say('Not started' + (started ? ' after ' + started + ' job(s)' : '') + ': ' + data.message, 'bad');
        started++;
      }
      say(started === 1 ? 'Started. It runs in the background, and the list below updates by itself.'
        : 'Started ' + started + ' jobs, one per city. They run one after another, and the list below updates by itself.', 'ok');
    } catch (e) {
      say(e.message, 'bad');
    } finally {
      go.disabled = false;
      go.textContent = 'Start scraping';
      onStarted();
    }
  });
}
