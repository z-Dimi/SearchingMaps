// Native <dialog> modals: data-open="id" opens one, data-close closes it, a click outside or Enter in one of
// its boxes closes it. Tabs (data-tab="panel id") switch what a modal shows.
import {$} from '../dom.js';

export function openModal(dialog) {
  if (!dialog.open) dialog.showModal();
}

export function showTab(panelId) {
  const dialog = $(panelId).closest('dialog');
  for (const tab of dialog.querySelectorAll('[data-tab]')) {
    const on = tab.dataset.tab === panelId;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    $(tab.dataset.tab).hidden = !on;
  }
}

export function confirmDialog({title, message, confirmLabel}) {
  const dialog = $('dlg-confirm'), yes = dialog.querySelector('[data-confirm]');
  $('confirm-title').textContent = title;
  $('confirm-message').textContent = message;
  yes.textContent = confirmLabel;
  yes.onclick = () => dialog.close('yes');
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise(resolve => dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), {once: true}));
}

function outside(dialog, ev) {
  const box = dialog.getBoundingClientRect();
  return ev.clientX < box.left || ev.clientX > box.right || ev.clientY < box.top || ev.clientY > box.bottom;
}

export function initModals() {
  document.addEventListener('click', ev => {
    const opener = ev.target.closest('[data-open]');
    if (opener) return openModal($(opener.dataset.open));
    if (ev.target.closest('[data-close]')) return ev.target.closest('dialog').close();
    const tab = ev.target.closest('[data-tab]');
    if (tab) return showTab(tab.dataset.tab);
    if (ev.target.tagName === 'DIALOG' && outside(ev.target, ev)) ev.target.close();
  });
  document.addEventListener('keydown', ev => {
    const dialog = ev.target.closest && ev.target.closest('dialog');
    if (!dialog) return;
    if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') {  // never submits the search form
      ev.preventDefault();
      dialog.close();
    } else if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && ev.target.matches('[data-tab]')) {
      const tabs = [...dialog.querySelectorAll('[data-tab]')];
      const next = tabs[(tabs.indexOf(ev.target) + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      showTab(next.dataset.tab);
      next.focus();
    }
  });
}
