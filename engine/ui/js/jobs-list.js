// The list of jobs, refreshed every few seconds.
import {api} from './api.js';
import {$, el, say} from './dom.js';
import {fileName} from './format.js';
import {jobCard} from './components/job-card.js';
import {confirmDialog} from './components/modal.js';

async function download(job, format) {
  try {
    const response = await api('GET', '/api/v1/jobs/' + job.ID + '/download' + (format === 'csv' ? '' : '?format=' + format));
    if (!response.ok) return say('Esta busca ainda não tem resultados.', 'bad');
    const link = el('a');
    link.href = URL.createObjectURL(await response.blob());
    link.download = fileName(job) + (format === 'leads' ? '-leads.csv' : '.' + format);
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (e) {
    say(e.message, 'bad');
  }
}

export function initJobs() {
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
      const cards = list.map(job => jobCard(job, {onDownload: download, onDelete: remove}));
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
