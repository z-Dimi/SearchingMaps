// Small DOM helpers. Text is always set as text, never parsed as HTML.
export const $ = id => document.getElementById(id);

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function say(text, kind) {
  $('msg').textContent = text;
  $('msg').className = kind || '';
}
