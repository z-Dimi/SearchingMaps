// The picked values: each is a button; pressing it removes the pick.
import {el} from '../dom.js';

export function renderTags(container, list) {
  container.replaceChildren();
  list.forEach((value, i) => {
    const text = value.label || value, tag = el('button', 'tag', '✓ ' + text + ' ×');
    tag.type = 'button';
    tag.setAttribute('aria-label', 'Remover ' + text);
    tag.addEventListener('click', () => { list.splice(i, 1); renderTags(container, list); });
    container.appendChild(tag);
  });
}
