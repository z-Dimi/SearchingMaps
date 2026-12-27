// The list of jobs, refreshed every few seconds.
import {api} from './api.js';
import {$, el, say} from './dom.js';
import {fileName} from './format.js';
import {jobCard} from './components/job-card.js';

async function download(job, format) {
  const response = await api('GET', '/api/v1/jobs/' + job.ID + '/download' + (format === 'csv' ? '' : '?format=' + format));
  if (!response.ok) return say('No results yet for this job.', 'bad');
  const link = el('a');
  link.href = URL.createObjectURL(await response.blob());
  link.download = fileName(job) + (format === 'leads' ? '-leads.csv' : '.' + format);
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function initJobs() {
  async function remove(job) {
    if (!confirm('Delete this job and its results?')) return;
    const response = await api('DELETE', '/api/v1/jobs/' + job.ID);
    say(response.ok ? 'Deleted.' : 'Could not delete it.', response.ok ? 'ok' : 'bad');
    refresh();
  }

  async function refresh() {
    try {
      const list = await (await api('GET', '/api/v1/jobs')).json() || [];
      const body = $('jobs');
      body.replaceChildren(...list.map(job => jobCard(job, {onDownload: download, onDelete: remove})));
      if (!list.length) {
        const row = el('tr'), cell = el('td', 'soft', 'No jobs yet. Start a search above.');
        cell.colSpan = 4;
        row.appendChild(cell);
        body.appendChild(row);
      }
    } catch (e) {
      say(e.message, 'bad');
    }
  }

  refresh();
  setInterval(refresh, 3000);
  return {refresh};
}
