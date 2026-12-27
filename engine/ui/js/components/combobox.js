// A text box that takes only picks from its own list: arrows move, Enter or a click picks or unpicks. The list
// stays open and marks what is picked, so several can be chosen in a row.
import {el, say, $} from '../dom.js';

export function createCombobox({input, listbox, source, toggle, isPicked, onError}) {
  let items = [], active = -1, stale = false, used = false;  // used: something was picked with the text in the box

  function show(list) {
    items = list; active = list.length ? 0 : -1; stale = false;
    listbox.replaceChildren();
    list.forEach((item, i) => {
      const option = el('li', '', item.label);
      option.id = listbox.id + '-' + i;
      option.setAttribute('role', 'option');
      option.addEventListener('mousedown', ev => { ev.preventDefault(); pick(i); });
      listbox.appendChild(option);
    });
    mark();
    listbox.hidden = !list.length;
    input.setAttribute('aria-expanded', String(!listbox.hidden));
  }

  function mark() {
    [...listbox.children].forEach((li, i) => {
      li.setAttribute('aria-selected', String(isPicked(items[i])));
      li.classList.toggle('active', i === active);
    });
    if (active < 0) return input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-activedescendant', listbox.id + '-' + active);
    listbox.children[active].scrollIntoView({block: 'nearest'});
  }

  function pick(i) {
    toggle(items[i]);
    active = i;
    used = true;
    say('', '');
    mark();
  }

  function settle() {  // text that led to a pick is done with; text that led to none stays, to be pointed out
    if (used) input.value = '';
    used = false;
  }

  input.addEventListener('input', () => {  // the list shown belongs to the old text until the source answers
    items = []; active = -1; stale = true; used = false; listbox.replaceChildren(); mark();
    if ($('msg').className === 'bad') say('', '');
    source(input.value.trim(), show);
  });
  input.addEventListener('focus', () => source(input.value.trim(), show));
  input.addEventListener('blur', () => { settle(); show([]); });
  input.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (!items.length) return;
      active = (active + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      mark();
    } else if (ev.key === 'Enter') {  // never submits the form
      ev.preventDefault();
      if (active >= 0) pick(active);
      else if (input.value.trim() && !stale) onError(input.value.trim());
    } else if (ev.key === 'Escape') {
      show([]);
    }
  });

  return {settle};
}
