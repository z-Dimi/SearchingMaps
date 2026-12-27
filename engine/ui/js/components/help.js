// The "?" inside a chip: its text shows while the mouse or the keyboard is on it, and only then.
export function initHelp() {
  for (const choice of document.querySelectorAll('.collect-choice')) {
    const icon = choice.querySelector('.help'), tip = choice.querySelector('.tip');

    function show() {
      tip.hidden = false;
      tip.style.setProperty('--shift', '0px');
      const box = tip.getBoundingClientRect(), edge = 16, width = document.documentElement.clientWidth;
      const shift = Math.min(0, width - edge - box.right);  // never past the right edge...
      tip.style.setProperty('--shift', Math.max(shift, edge - box.left) + 'px');  // ...nor the left one
    }
    const hide = () => { tip.hidden = true; };

    icon.addEventListener('mouseenter', show);
    icon.addEventListener('focus', show);
    icon.addEventListener('blur', hide);
    choice.addEventListener('mouseleave', hide);
    icon.addEventListener('click', ev => { ev.preventDefault(); icon.focus(); show(); });  // a tap; never toggles the box
    icon.addEventListener('keydown', ev => { if (ev.key === 'Escape') hide(); });
  }
}
