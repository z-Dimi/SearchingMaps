// One job of the list.
import {el} from '../dom.js';
import {describeProgress, translateMessage} from '../format.js';

function action(container, label, name, run) {
  const button = el('button', '', label);
  button.type = 'button';
  button.dataset.action = name;
  button.addEventListener('click', run);
  container.appendChild(button);
}

export function jobCard(job, {onDownload, onDelete}) {
  const row = el('tr', 'job-card');
  const name = el('td', '', job.Name);
  if (job.Error) name.appendChild(el('div', 'note', translateMessage(job.Error)));

  const date = new Date(job.Date);  // shown in this computer's time zone
  const when = el('td', 'when', isNaN(date) ? job.Date : date.toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'}));

  const progress = job.Progress || {}, {state, detail} = describeProgress(job);
  const status = el('td');
  status.appendChild(el('div', 'state ' + job.Status, state));
  if (detail) status.appendChild(el('div', 'count', detail));
  if (job.Status === 'working') {
    const bar = el('progress');
    bar.max = 100;
    bar.value = progress.percent || 0;
    bar.setAttribute('aria-label', 'Progress of ' + job.Name);
    status.appendChild(bar);
  }

  const last = el('td'), actions = el('div', 'row');
  last.appendChild(actions);
  if (job.Status !== 'pending' || progress.places) {
    action(actions, 'Leads CSV', 'leads', () => onDownload(job, 'leads'));
    action(actions, 'Full CSV', 'csv', () => onDownload(job, 'csv'));
    action(actions, 'JSON', 'json', () => onDownload(job, 'json'));
  }
  action(actions, 'Delete', 'delete', () => onDelete(job));

  row.append(name, when, status, last);
  return row;
}
