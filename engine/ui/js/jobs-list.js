// The list of jobs, refreshed every few seconds.
import {api} from './api.js';
import {$, el, say} from './dom.js';
import {jobCard} from './components/job-card.js';
import {confirmDialog} from './components/modal.js';
import {initDownload} from './components/download.js';
import {initSheet} from './components/sheet.js';

export function initJobs() {
  const onDownload = initDownload(), onSheet = initSheet();

  async function remove(job) {
    const yes = await confirmDialog({title: 'Excluir esta busca?', message: '"' + job.Name + '" e seus resultados serão removidos.',
      confirmLabel: 'Excluir'});
    if (!yes) return;
    try {
      const response = await api('DELETE', '/api/v1/jobs/' + job.ID);
      say(response.ok ? 'Busca excluída.' : 'Não foi possível excluir.', response.ok ? 'ok' : 'bad');
      refresh();
    } catch (e) {
      say(e.message, 'bad');
    }
  }

  let shown = null;  // the list's JSON on screen: redrawing only on change keeps keyboard focus

  let failed = '';  // the error this list put on screen, cleared once the engine answers again

  async function refresh() {
    try {
      const text = await (await api('GET', '/api/v1/jobs')).text();
      if (failed && $('msg').textContent === failed) say('', '');
      failed = '';
      if (text === shown) return;
      const list = JSON.parse(text) || [];
      const cards = list.map(job => jobCard(job, {onDownload, onSheet, onDelete: remove}));
      if (shown === null) for (const card of cards) card.classList.add('enter');  // fade in once, on arrival
      if (!list.length) cards.push(el('li', 'card empty', 'Nenhuma busca ainda. Comece uma acima.'));
      $('jobs').replaceChildren(...cards);
      shown = text;
    } catch (e) {
      failed = e.message;
      say(e.message, 'bad');
    }
  }

  refresh();
  setInterval(refresh, 3000);
  return {refresh};
}
