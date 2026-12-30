// Each SVG link is the stationary hit target. All visual layers ignore pointers.
(function () {
  'use strict';
  const panel = document.querySelector('.map-panel');
  if (!panel) return;
  const svg = panel.querySelector('.map-svg');
  const canvas = panel.querySelector('.map-canvas');
  const picker = panel.querySelector('select');
  const card = panel.querySelector('.map-hover');
  const openLink = card.querySelector('a');
  const closeButton = card.querySelector('button');
  const hint = panel.querySelector('.map-label');
  const status = panel.querySelector('[role="status"]');
  const preview = svg.querySelector('.preview');
  const raised = svg.querySelector('.raised');
  const shapes = Array.from(svg.querySelectorAll('.shapes a'));
  const byCode = new Map(shapes.map(shape => [shape.dataset.code, shape]));
  const isTown = shape => shape.classList.contains('town');
  const shortcuts = panel.querySelectorAll('.zoom button');
  const [all, town] = Array.from(shortcuts, button => button.dataset.view.split(' ').map(Number));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
  const center = ([x, y, w, h]) => [x + w / 2, y + h / 2];
  const initial = byCode.get(picker.querySelector('[selected]').value);
  let view = isTown(initial) ? town : all;
  let selected, hovered, animation, drag, touch, gesture;
  let moved = false, keyboard = false, pinned = false, restoreFocus = false;
  const at = target => view.every((v, i) => Math.abs(v - target[i]) < .001);

  // Inverse scaling keeps the letters and vertical relief in screen pixels.
  const labels = new Map();
  const layer = svg.querySelector('.labels');
  for (const shape of shapes) {
    const text = document.createElementNS(svg.namespaceURI, 'text');
    text.textContent = shape.getAttribute('aria-label');
    layer.append(text);
    const [x, y, width, height] = shape.dataset.labelBox.split(' ').map(Number);
    labels.set(shape, { text, x, y, width, height });
  }

  function measure() {
    for (const label of labels.values()) label.bounds = label.text.getBBox();
  }

  function draw({ reposition = true } = {}) {
    const [,, width, height] = view;
    const rect = svg.getBoundingClientRect();
    const scale = Math.min(rect.width / width, rect.height / height);
    const [cx, cy] = center(view);
    svg.setAttribute('viewBox', view.join(' '));
    svg.style.setProperty('--step', 1.4 / scale + 'px');
    svg.style.setProperty('--lift', -5 / scale + 'px');
    svg.classList.toggle('magnified', !at(all));
    shortcuts[0].setAttribute('aria-pressed', String(at(all)));
    shortcuts[1].setAttribute('aria-pressed', String(at(town)));
    for (const [shape, label] of labels) {
      const { text, bounds: b } = label;
      const lift = shape === hovered ? 7 : shape === selected ? 5 : 0;
      const fits = width < all[2] && label.width * scale >= b.width + 6 && label.height * scale >= b.height + 4 &&
        Math.abs(label.x - cx) * scale + b.width / 2 < rect.width / 2 &&
        Math.abs((label.y - cy) * scale - lift) + b.height / 2 < rect.height / 2;
      text.style.visibility = fits ? 'visible' : 'hidden';
      if (!fits) continue;
      text.classList.toggle('on-top', Boolean(lift));
      const baseline = label.y - (b.y + b.height / 2 + lift) / scale;
      text.setAttribute('transform', `translate(${label.x} ${baseline}) scale(${1 / scale})`);
    }
    if (reposition && pinned) positionPin(rect);
  }

  function fill(shape) {
    card.querySelector('[data-town]').hidden = !isTown(shape);
    card.querySelector('[data-other]').hidden = isTown(shape);
    card.querySelector('strong').textContent = shape.getAttribute('aria-label');
    card.querySelector('[data-people]').textContent = picker.querySelector(`option[value="${shape.dataset.code}"]`).dataset.population;
    openLink.hidden = shape.dataset.code === panel.dataset.current;
  }

  function select(shape) {
    if (selected) {
      selected.setAttribute('tabindex', '-1');
      selected.removeAttribute('aria-current');
    }
    selected = shape;
    selected.setAttribute('tabindex', '0');
    selected.setAttribute('aria-current', 'true');
    picker.value = pinned ? shape.dataset.code : '';
    raised.querySelectorAll('use').forEach(use => use.setAttribute('href', '#shape-' + shape.dataset.code));
    preview.classList.toggle('current', shape === hovered);
    draw();
  }

  function place(element, x, y, rect) {
    const left = Math.round(clamp(x, 0, rect.width - element.offsetWidth));
    const top = Math.round(clamp(y, 0, rect.height - element.offsetHeight));
    element.style.transform = `translate(${left}px, ${top}px)`;
  }

  // A concave barangay's bounding box can still be on screen after the
  // land has left. Check for a visible edge or a viewport entirely inside.
  function visible(shape, rect) {
    const m = svg.getScreenCTM().inverse();
    const min = new DOMPoint(rect.left, rect.top).matrixTransform(m);
    const max = new DOMPoint(rect.right, rect.bottom).matrixTransform(m);
    const polygon = polygons[shapes.indexOf(shape)];
    const halfWidth = (max.x - min.x) / 2, halfHeight = (max.y - min.y) / 2;
    let [ax, ay] = polygon.at(-1);
    for (const [bx, by] of polygon) {
      // Test the viewport and edge on the two axes and the edge normal.
      const dx = bx - ax, dy = by - ay;
      if (Math.max(ax, bx) >= min.x && Math.min(ax, bx) <= max.x &&
          Math.max(ay, by) >= min.y && Math.min(ay, by) <= max.y &&
          Math.abs((min.x + halfWidth - ax) * dy - (min.y + halfHeight - ay) * dx)
            <= halfWidth * Math.abs(dy) + halfHeight * Math.abs(dx)) return true;
      ax = bx;
      ay = by;
    }
    return shape.firstElementChild.isPointInFill(min);
  }

  function positionPin(rect) {
    const b = selected.getBoundingClientRect();
    card.hidden = b.right <= rect.left || b.left >= rect.right || b.top >= rect.bottom ||
      b.bottom <= rect.top || !visible(selected, rect);
    canvas.style.paddingBottom = '';
    if (card.hidden) return;
    const w = card.offsetWidth, h = card.offsetHeight;
    const left = Math.max(0, b.left - rect.left), right = Math.min(rect.width, b.right - rect.left);
    const top = Math.max(0, b.top - rect.top), bottom = Math.min(rect.height, b.bottom - rect.top);
    const x = (left + right - w) / 2, y = (top + bottom - h) / 2;
    if (right + 10 + w <= rect.width) place(card, right + 10, y, rect);
    else if (left >= w + 10) place(card, left - w - 10, y, rect);
    else if (rect.width >= 400 && top >= h + 16) place(card, x, top - h - 16, rect);
    else if (rect.width >= 400) place(card, x, bottom + 10, rect);
    else {
      // Let the bottom edge extend just enough to reveal a southern shape.
      // The SVG and its hit targets stay put, even under the pointer.
      const extra = clamp(bottom + 8 + h - rect.height, 0, h);
      canvas.style.paddingBottom = extra + 'px';
      place(card, x, rect.height + extra - h, { width: rect.width, height: rect.height + extra });
    }
  }

  function pin(shape, focus = false) {
    hide();
    pinned = true;
    fill(shape);
    card.classList.add('pinned');
    card.removeAttribute('aria-hidden');
    closeButton.hidden = false;
    if (!openLink.hidden) openLink.href = shape.getAttribute('href');
    else openLink.removeAttribute('href');
    select(shape);
    status.replaceChildren(shape.getAttribute('aria-label'), ', ', card.querySelector('[data-people]').textContent,
      ' ', card.querySelector('[data-i18n="people_2024"]').cloneNode(true));
    if (focus) (openLink.hidden ? closeButton : openLink).focus({ preventScroll: true });
  }

  function dismiss(restore = card.contains(document.activeElement)) {
    hide();
    if (!pinned) return;
    pinned = false;
    // A fresh change event lets the user reopen the same barangay.
    picker.value = '';
    canvas.style.paddingBottom = '';
    card.hidden = true;
    card.classList.remove('pinned');
    card.setAttribute('aria-hidden', 'true');
    openLink.removeAttribute('href');
    closeButton.hidden = true;
    status.textContent = '';
    if (restore) {
      keyboard = false;
      selected.focus({ preventScroll: true });
    }
  }

  function hide() {
    if (!hovered) return;
    hovered = null;
    preview.replaceChildren();
    hint.hidden = true;
    if (!pinned) card.hidden = true;
    draw({ reposition: false });
  }

  function show(shape, point) {
    if (shape === selected && pinned) return hide();
    const box = pinned ? hint : card;
    if (shape !== hovered) {
      hovered = shape;
      if (pinned) hint.textContent = shape.getAttribute('aria-label');
      else fill(shape);
      box.hidden = false;
      const layers = Array.from(raised.children, child => child.cloneNode());
      layers.forEach(use => use.setAttribute('href', '#shape-' + shape.dataset.code));
      preview.classList.toggle('current', shape === selected);
      preview.replaceChildren(...layers);
      draw({ reposition: false });
    }
    const rect = svg.getBoundingClientRect();
    const x = point.clientX - rect.left, y = point.clientY - rect.top;
    const w = box.offsetWidth, h = box.offsetHeight;
    const beside = x + 14 + w <= rect.width || x >= w + 14;
    const left = beside ? (x + 14 + w <= rect.width ? x + 14 : x - 14 - w) : x - w / 2;
    const top = beside ? y - h / 2 : y + h + 14 <= rect.height ? y + 14 : y - h - 14;
    place(box, left, top, rect);
    if (pinned && !card.hidden) {
      const a = card.getBoundingClientRect(), b = hint.getBoundingClientRect();
      if (b.right > a.left && b.left < a.right && b.bottom > a.top && b.top < a.bottom) {
        const above = a.top - rect.top - h - 5, below = a.bottom - rect.top + 5;
        place(hint, x - w / 2, above >= 0 && (y < above + h || below + h > rect.height) ? above : below, rect);
      }
    }
  }

  // A rectangular clamp alone would let the user get lost over empty water.
  // Limit the distance from the viewport centre to the nearest shoreline.
  const polygons = shapes.map(shape => Array.from(shape.firstElementChild.getAttribute('d')
    .matchAll(/[ML]([\d.]+) ([\d.]+)/g), m => [+m[1], +m[2]]));
  function constrain([x, y, width, height]) {
    if (width >= all[2]) return all;
    const bounded = (cx, cy) => [clamp(cx - width / 2, 0, all[2] - width),
      clamp(cy - height / 2, 0, all[3] - height), width, height];
    const box = bounded(x + width / 2, y + height / 2);
    const [cx, cy] = center(box);
    const point = new DOMPoint(cx, cy);
    if (shapes.some(a => a.firstElementChild.isPointInFill(point))) return box;
    let nearest = Infinity, nx, ny;
    for (const polygon of polygons) {
      let [ax, ay] = polygon.at(-1);
      for (const [bx, by] of polygon) {
        const u = bx - ax, v = by - ay;
        const t = clamp(((cx - ax) * u + (cy - ay) * v) / (u * u + v * v || 1), 0, 1);
        const px = ax + u * t, py = ay + v * t;
        const distance = (cx - px) ** 2 + (cy - py) ** 2;
        if (distance < nearest) { nearest = distance; nx = px; ny = py; }
        ax = bx;
        ay = by;
      }
    }
    const ratio = height * .32 / Math.sqrt(nearest);
    return ratio >= 1 ? box : bounded(nx + (cx - nx) * ratio, ny + (cy - ny) * ratio);
  }

  function go(target, smooth = false) {
    cancelAnimationFrame(animation);
    hide();
    if (!smooth || reduced.matches || at(target)) {
      view = target;
      draw();
      return;
    }
    const start = performance.now(), from = view;
    function frame(now) {
      const t = clamp((now - start) / 280, 0, 1);
      view = t === 1 ? target : from.map((v, i) => v + (target[i] - v) * (1 - (1 - t) ** 3));
      draw();
      if (t < 1) animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }

  // Map the old pointer/midpoint to the new one, combining pan and zoom.
  function move(factor, previous, next = previous, smooth = false) {
    const [cx, cy] = center(view);
    const [,, w, h] = view;
    const rect = svg.getBoundingClientRect();
    const scale = Math.min(rect.width / w, rect.height / h);
    const width = clamp(w / factor, all[2] / 64, all[2]);
    const height = h * width / w;
    const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const delta = axis => previous ? ((previous[axis] - origin[axis]) - (next[axis] - origin[axis]) * width / w) / scale : 0;
    go(constrain([cx + delta('x') - width / 2, cy + delta('y') - height / 2, width, height]), smooth);
  }

  shortcuts[0].addEventListener('click', () => go(all, true));
  shortcuts[1].addEventListener('click', () => {
    if (!pinned && !isTown(selected)) select(shapes.find(isTown));
    go(town, true);
  });
  panel.querySelector('[data-zoom="reset"]').addEventListener('click', () => go(all, true));
  panel.querySelector('[data-zoom="in"]').addEventListener('click', () => move(1.6, null, null, true));
  panel.querySelector('[data-zoom="out"]').addEventListener('click', () => move(1 / 1.6, null, null, true));
  picker.addEventListener('change', () => {
    pin(byCode.get(picker.value));
    go(isTown(selected) ? town : all, true);
    canvas.scrollIntoView({ block: 'nearest' });
  });

  const point = event => ({ x: event.clientX, y: event.clientY });
  svg.addEventListener('wheel', event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    if (gesture) return;
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? svg.clientHeight : 1;
    move(Math.exp(-event.deltaY * units * .006), point(event));
  }, { passive: false });

  // Safari sends trackpad magnification as GestureEvents instead of wheel.
  svg.addEventListener('gesturestart', event => {
    event.preventDefault();
    if (!touch) gesture = event.scale;
  });
  svg.addEventListener('gesturechange', event => {
    event.preventDefault();
    if (!gesture || touch) return;
    move(event.scale / gesture, point(event));
    gesture = event.scale;
  });
  svg.addEventListener('gestureend', () => { gesture = null; });

  closeButton.addEventListener('click', () => dismiss(true));
  canvas.addEventListener('click', event => {
    if (event.target === canvas || (!moved && event.target === svg)) dismiss(restoreFocus);
  });
  canvas.addEventListener('pointerdown', () => {
    restoreFocus = card.contains(document.activeElement);
  });
  svg.addEventListener('dragstart', event => event.preventDefault());
  svg.addEventListener('pointerdown', event => {
    keyboard = false;
    hide();
    if (event.pointerType === 'touch' || event.button !== 0) return;
    moved = false;
    cancelAnimationFrame(animation);
    drag = { id: event.pointerId, last: point(event) };
    event.target.setPointerCapture(event.pointerId);
  });
  function pastThreshold(a, b) { return Math.hypot(b.x - a.x, b.y - a.y) > 5; }
  svg.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    if (drag && drag.id === event.pointerId) {
      const next = point(event);
      if (!moved && !pastThreshold(drag.last, next)) return;
      moved = true;
      if (at(all)) return;
      svg.classList.add('dragging');
      move(1, drag.last, next);
      drag.last = next;
      return;
    }
    const shape = event.target.closest('.shapes a');
    if (shape && !event.buttons) show(shape, event);
    else hide();
  });
  function finishDrag(event) {
    if (drag && event.pointerId === drag.id) {
      drag = null;
      svg.classList.remove('dragging');
    }
  }
  svg.addEventListener('pointerup', finishDrag);
  svg.addEventListener('pointercancel', finishDrag);
  svg.addEventListener('lostpointercapture', finishDrag);
  svg.addEventListener('pointerleave', hide);

  // Let the browser own single-finger page scrolling until the view magnifies.
  function fingers(touches) {
    const a = point(touches[0]);
    if (touches.length === 1) return { center: a, span: 0 };
    const b = point(touches[1]);
    return { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  }
  svg.addEventListener('touchstart', event => {
    touch = fingers(event.touches);
    moved = Boolean(touch.span);
    if (touch.span && event.cancelable) event.preventDefault();
    hide();
  }, { passive: false });
  svg.addEventListener('touchmove', event => {
    if (!touch) return;
    const next = fingers(event.touches);
    if (!touch.span && at(all)) {
      if (pastThreshold(touch.center, next.center)) moved = true;
      return;
    }
    if (event.cancelable) event.preventDefault();
    if (!moved && !pastThreshold(touch.center, next.center)) return;
    moved = true;
    move(touch.span && next.span ? next.span / touch.span : 1, touch.center, next.center);
    touch = next;
  }, { passive: false });
  function finishTouch(event) {
    touch = event.touches.length ? fingers(event.touches) : null;
    hide();
  }
  svg.addEventListener('touchend', finishTouch);
  svg.addEventListener('touchcancel', finishTouch);

  function focusShape(shape) {
    const { x, y } = labels.get(shape);
    const [left, top, w, h] = view;
    if (x < left || x > left + w || y < top || y > top + h) {
      go(constrain([x - w / 2, y - h / 2, w, h]));
    }
    const pos = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
    show(shape, { clientX: pos.x, clientY: pos.y });
  }
  document.addEventListener('keydown', event => {
    keyboard = true;
    if (event.key === 'Escape') dismiss();
  }, true);
  shapes.forEach(shape => {
    shape.setAttribute('tabindex', '-1');
    shape.addEventListener('focus', () => { if (keyboard) focusShape(shape); });
    shape.addEventListener('blur', hide);
    shape.addEventListener('click', event => {
      if (moved && event.detail) return event.preventDefault();
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      pin(shape, event.detail === 0);
    });
    shape.addEventListener('keydown', event => {
      const choices = at(town) ? shapes.filter(isTown) : shapes;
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
      if (!pinned) select(next);
      next.focus({ preventScroll: true });
    });
  });

  svg.setAttribute('aria-describedby', 'map-help');
  svg.classList.add('interactive');
  measure();
  select(initial);
  panel.querySelector('.map-fallback').hidden = true;
  panel.querySelector('.picker').hidden = false;
  panel.querySelector('.zoom').hidden = false;
  panel.querySelector('.map-controls').hidden = false;
  new ResizeObserver(() => { hide(); draw(); }).observe(svg);
  new ResizeObserver(() => {
    if (pinned) positionPin(svg.getBoundingClientRect());
  }).observe(card);
  document.fonts.ready.then(() => { measure(); draw(); });
}());
