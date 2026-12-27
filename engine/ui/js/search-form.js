// The search form: what and where (picks only), options, and one job per city.
import {api} from './api.js';
import {$, say} from './dom.js';
import {createCombobox} from './components/combobox.js';
import {renderTags} from './components/tags.js';
import {matchTypes, translateMessage} from './format.js';
import {openModal, showTab} from './components/modal.js';

const notInList = text => say('"' + text + '" não está na lista. Digite algumas letras e escolha uma opção.', 'bad');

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

  function flip(list, box, value, same) {  // picks, or unpicks what was already picked
    const i = list.findIndex(same);
    if (i < 0) list.push(value);
    else list.splice(i, 1);
    renderTags(box, list);
  }

  const what = createCombobox({
    input: $('what'), listbox: $('what-opts'), onError: notInList,
    source: (q, show) => {  // names that start with q first, then the rest; 50 at most
      show(matchTypes(types, q).slice(0, 50).map(t => ({label: t})));
    },
    isPicked: item => whats.includes(item.label),
    toggle: item => flip(whats, $('whats'), item.label, w => w === item.label),
  });

  let timer = 0;
  const where = createCombobox({
    input: $('where'), listbox: $('where-opts'), onError: notInList,
    source: (q, show) => {  // the biggest cities that start with q
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const response = await api('GET', '/api/v1/cities?country=BR&q=' + encodeURIComponent(q));
          if (!response.ok) return;
          const found = await response.json();
          if (q === $('where').value.trim() && document.activeElement === $('where')) show(found);  // else a newer lookup is coming
        } catch (e) { say(e.message, 'bad'); }
      }, 120);
    },
    isPicked: city => wheres.some(w => w.label === city.label),
    toggle: city => flip(wheres, $('wheres'), city, w => w.label === city.label),
  });

  function jobFor(city) {  // one job per city, its map centred on that city
    const keywords = whats.map(w => w + ' em ' + city.label);
    const body = {
      name: Array.from(keywords[0] + (keywords.length > 1 ? ' +' + (keywords.length - 1) + ' mais' : '')).slice(0, 200).join(''),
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
    what.settle();
    where.settle();
    for (const box of [$('what'), $('where')]) {
      if (box.value.trim()) {
        box.focus();
        return say('"' + box.value.trim() + '" ainda não foi escolhido. Selecione na lista ou limpe o campo.', 'bad');
      }
    }
    if (!whats.length || !wheres.length) {
      (whats.length ? $('where') : $('what')).focus();
      return say('Escolha pelo menos um tipo de negócio e uma cidade nas listas.', 'bad');
    }
    if (showInvalid()) return;
    const go = $('go');
    go.disabled = true;
    go.textContent = 'Iniciando…';
    let started = 0;
    try {
      for (const city of wheres) {
        const response = await api('POST', '/api/v1/jobs', jobFor(city)), data = await response.json();
        if (!response.ok) return say('Não iniciada' + (started ? ' depois de ' + started + ' busca(s)' : '') + ': ' + translateMessage(data.message), 'bad');
        started++;
      }
      say(started === 1 ? 'Busca iniciada. Ela roda em segundo plano e a lista abaixo se atualiza sozinha.'
        : started + ' buscas iniciadas, uma por cidade. Elas rodam em sequência e a lista abaixo se atualiza sozinha.', 'ok');
    } catch (e) {
      say(e.message, 'bad');
    } finally {
      go.disabled = false;
      go.textContent = 'Iniciar busca';
      onStarted();
    }
  });
}
