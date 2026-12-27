// The "Baixar" sheet: one job, four formats. Returns the function that opens it.
import {api} from '../api.js';
import {$, el, say} from '../dom.js';
import {fileName} from '../format.js';
import {openModal} from './modal.js';

export function initDownload() {
  const dialog = $('dlg-download');
  let job = null;

  async function save(format) {
    const all = $('download-all').checked;
    dialog.close();
    try {
      const response = await api('GET', '/api/v1/jobs/' + job.ID + '/download?export=' + format + (all ? '&columns=all' : ''));
      if (!response.ok) return say('Esta busca ainda não tem resultados.', 'bad');
      const link = el('a');
      link.href = URL.createObjectURL(await response.blob());
      link.download = fileName(job) + (all ? '' : '-leads') + '.' + format;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch (e) {
      say(e.message, 'bad');
    }
  }

  for (const button of dialog.querySelectorAll('[data-format]')) {
    button.addEventListener('click', () => save(button.dataset.format));
  }

  return chosen => {
    job = chosen;
    $('download-name').textContent = chosen.Name;
    openModal(dialog);
  };
}
