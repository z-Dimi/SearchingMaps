// One job of the list.
import {el} from '../dom.js';
import {describeProgress, translateMessage} from '../format.js';

const ICON = {pending: '⏳', working: '⏸️', ok: '✅', failed: '❌'};

const BIN = ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v5', 'M14 11v5'];

function icon(paths) {
  const make = (tag, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const name in attrs) node.setAttribute(name, attrs[name]);
    return node;
  };
  const svg = make('svg', {width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'});
  for (const d of paths) svg.appendChild(make('path', {d}));
  return svg;
}

function action(container, label, name, style, run) {
  const button = el('button', 'btn ' + style, label);
  button.type = 'button';
  button.dataset.action = name;
  button.addEventListener('click', run);
  container.appendChild(button);
  return button;
}

export function jobCard(job, {onDownload, onSheet, onDelete}) {
  const card = el('li', 'card job-card');
  const progress = job.Progress || {}, {state, detail, count} = describeProgress(job);

  const title = el('div', 'job-title');
  const date = new Date(job.Date);  // shown in this computer's time zone
  title.append(el('div', 'job-name', job.Name),
    el('div', 'job-date', isNaN(date) ? job.Date : date.toLocaleString('pt-BR', {dateStyle: 'medium', timeStyle: 'short'})));
  const top = el('div', 'job-top');
  const badge = el('span', 'state ' + job.Status), mark = el('span', 'state-icon', ICON[job.Status]);
  mark.setAttribute('aria-hidden', 'true');  // the word says the state
  badge.append(mark, el('span', '', state));
  top.append(title, badge);
  card.appendChild(top);

  if (job.Status === 'working') {
    const bar = el('progress');
    bar.max = 100;
    bar.value = progress.percent || 0;
    bar.setAttribute('aria-label', 'Progresso de ' + job.Name);
    card.appendChild(bar);
  }
  if (job.Error) card.appendChild(el('div', 'note', translateMessage(job.Error)));

  const actions = el('div', 'job-actions');
  if (job.Status !== 'pending' || progress.places) {
    action(actions, 'Baixar', 'download', 'btn-secondary', () => onDownload(job));
    action(actions, 'Abrir planilha', 'sheet', 'btn-accent', () => onSheet(job));
  }
  const bin = action(actions, '', 'delete', 'btn-ghost btn-icon', () => onDelete(job));
  bin.setAttribute('aria-label', 'Excluir');
  bin.title = 'Excluir';
  bin.appendChild(icon(BIN));
  const summary = el('div', 'job-summary');  // beside the buttons: the number of places and what is happening
  if (count) summary.appendChild(el('div', 'job-count', count));
  if (detail) summary.appendChild(el('div', 'job-detail', detail));
  const footer = el('div', 'job-footer');
  footer.append(summary, actions);
  card.appendChild(footer);
  return card;
}
