// "Abrir planilha": sheets.new only opens a blank sheet, so the rows go to the clipboard and the person
// pastes them. Returns the function that opens the modal for one job.
import {api} from '../api.js';
import {$, el, say} from '../dom.js';
import {openModal} from './modal.js';

const FORMULA = /^[=+\-@\t\r]/;  // the plain-text copy: quoted so a paste never runs it (phones keep their +)
const PHONE = /^\+[\d ()\-.]+$/;
const plain = value => {
  const line = value.replace(/[\t\r\n]+/g, ' ');
  return FORMULA.test(line) && !PHONE.test(line) ? "'" + line : line;
};

// Google Sheets reads data-sheets-value: {1:2} is text (never a formula), {1:3} a number.
function htmlTable({headers, rows, numeric}) {
  const table = el('table');
  for (const [i, row] of [headers, ...rows].entries()) {
    const tr = el('tr');
    row.forEach((value, column) => {
      const td = el(i ? 'td' : 'th', '', value);
      const number = i && numeric.includes(column) && /^-?\d+(\.\d+)?$/.test(value);
      td.setAttribute('data-sheets-value', JSON.stringify(number ? {1: 3, 3: Number(value)} : {1: 2, 2: value}));
      tr.appendChild(td);
    });
    table.appendChild(tr);
  }
  return table.outerHTML;
}

export function initSheet() {
  const dialog = $('dlg-sheet'), go = $('sheet-go'), status = $('sheet-status');
  let data = null;

  go.addEventListener('click', async () => {
    const text = [data.headers, ...data.rows].map(row => row.map(plain).join('\t')).join('\n');
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([htmlTable(data)], {type: 'text/html'}),
        'text/plain': new Blob([text], {type: 'text/plain'}),
      })]);
    } catch (e) {
      status.textContent = 'O navegador não deixou copiar. Use "Baixar" e importe o arquivo na planilha.';
      return;
    }
    status.textContent = 'Copiado! Na aba nova, clique em A1 e aperte Ctrl+V.';
    window.open('https://sheets.new', '_blank', 'noopener');
  });

  return async job => {
    try {
      const response = await api('GET', '/api/v1/jobs/' + job.ID + '/download?export=rows');
      data = response.ok ? await response.json() : null;
    } catch (e) {
      return say(e.message, 'bad');
    }
    if (!data || !data.rows.length) return say('Esta busca ainda não tem resultados.', 'bad');
    $('sheet-count').textContent = data.rows.length === 1 ? '1 empresa pronta.' : data.rows.length + ' empresas prontas.';
    status.textContent = '';
    openModal(dialog);
  };
}
