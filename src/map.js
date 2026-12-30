// The unenhanced map is a set of ordinary links with a matching text list.
(function () {
  'use strict';
  const panel = document.querySelector('.map-panel');
  if (!panel) return;
  const svg = panel.querySelector('.map-svg');
  const shapes = Array.from(svg.querySelectorAll('.shapes a'));
  const views = panel.querySelectorAll('.zoom button');
  const picker = panel.querySelector('select');
  const card = panel.querySelector('.map-card');
  const tooltip = panel.querySelector('.map-hover');
  const link = card.querySelector('a');
  const byCode = new Map(shapes.map(shape => [shape.dataset.code, shape]));
  const isTown = shape => shape.classList.contains('town');

  function zoom(town) {
    panel.classList.toggle('zoomed', town);
    views.forEach((button, i) => button.setAttribute('aria-pressed', String(Boolean(i) === town)));
    svg.setAttribute('viewBox', views[Number(town)].dataset.view);
  }

  function select(shape) {
    if (!isTown(shape)) zoom(false);
    for (const item of shapes) {
      item.setAttribute('tabindex', item === shape ? '0' : '-1');
      if (item === shape) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }
    picker.value = shape.dataset.code;
    svg.querySelectorAll('.raised use').forEach(layer => layer.setAttribute('href', '#shape-' + picker.value));
    card.querySelector('[data-town]').hidden = !isTown(shape);
    card.querySelector('[data-other]').hidden = isTown(shape);
    card.querySelector('h3').textContent = shape.getAttribute('aria-label');
    card.querySelector('[data-people]').textContent = picker.selectedOptions[0].dataset.population;
    link.href = shape.getAttribute('href');
  }

  views[0].addEventListener('click', () => zoom(false));
  views[1].addEventListener('click', () => {
    if (!isTown(byCode.get(picker.value))) select(shapes.find(isTown));
    zoom(true);
  });
  picker.addEventListener('change', () => {
    const shape = byCode.get(picker.value);
    zoom(isTown(shape));
    select(shape);
  });

  function showName(shape) {
    tooltip.textContent = shape.getAttribute('aria-label');
    tooltip.hidden = false;
  }
  function hideName() { tooltip.hidden = true; }

  shapes.forEach(shape => {
    shape.addEventListener('pointerenter', () => showName(shape));
    shape.addEventListener('pointerleave', hideName);
    shape.addEventListener('focus', () => showName(shape));
    shape.addEventListener('blur', hideName);
    shape.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(shape);
      hideName();
      if (event.detail === 0) link.focus();
    });
    // A single tab stop avoids 59 presses before reaching the list.
    shape.addEventListener('keydown', event => {
      if (event.key === 'Escape') return hideName();
      const choices = panel.classList.contains('zoomed') ? shapes.filter(isTown) : shapes;
      const i = choices.indexOf(shape);
      let next;
      switch (event.key) {
        case 'Home': next = choices[0]; break;
        case 'End': next = choices.at(-1); break;
        case 'ArrowUp':
        case 'ArrowLeft': next = choices.at(i - 1); break;
        case 'ArrowDown':
        case 'ArrowRight': next = choices[(i + 1) % choices.length]; break;
        default: return;
      }
      event.preventDefault();
      select(next);
      next.focus();
    });
  });

  svg.setAttribute('aria-describedby', 'map-help');
  const initial = byCode.get(picker.querySelector('[selected]').value);
  zoom(isTown(initial));
  select(initial);
  panel.querySelector('.map-fallback').hidden = true;
  panel.querySelector('.picker').hidden = false;
  panel.querySelector('.zoom').hidden = false;
}());
