// One job of the list.
import {el} from '../dom.js';
import {describeProgress, translateMessage} from '../format.js';

function action(container, label, name, style, run) {
  const button = el('button', 'btn ' + style, label);
  button.type = 'button';
  button.dataset.action = name;
  button.addEventListener('click', run);
  container.appendChild(button);
}

export function jobCard(job, {onDownload, onSheet, onDelete}) {
  const card = el('li', 'card job-card');
  const progress = job.Progress || {}, {state, detail} = describeProgress(job);

  const title = el('div', 'job-title');
  const date = new Date(job.Date);  // shown in this computer's time zone
  title.append(el('div', 'job-name', job.Name),
    el('div', 'job-date', isNaN(date) ? job.Date : date.toLocaleString('pt-BR', {dateStyle: 'medium', timeStyle: 'short'})));
  const top = el('div', 'job-top');
  top.append(title, el('span', 'state ' + job.Status, state));
  card.appendChild(top);

  if (job.Status === 'working') {
    const bar = el('progress');
    bar.max = 100;
    bar.value = progress.percent || 0;
    bar.setAttribute('aria-label', 'Progresso de ' + job.Name);
    card.appendChild(bar);
  }
  if (detail) card.appendChild(el('div', 'job-detail', detail));
  if (job.Error) card.appendChild(el('div', 'note', translateMessage(job.Error)));

  const actions = el('div', 'job-actions');
  if (job.Status !== 'pending' || progress.places) {
    action(actions, 'Baixar', 'download', 'btn-secondary', () => onDownload(job));
    action(actions, 'Abrir planilha', 'sheet', 'btn-secondary', () => onSheet(job));
  }
  action(actions, 'Excluir', 'delete', 'btn-ghost', () => onDelete(job));
  card.appendChild(actions);
  return card;
}
