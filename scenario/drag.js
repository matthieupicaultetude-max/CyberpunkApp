// Glisser-déposer à la souris et au doigt (le glisser natif du navigateur ne marche pas au doigt).
// Souris : dès 5 px. Doigt : appui long, pour laisser le défilement normal ; immédiat sur [data-drag-now].
const LONG_PRESS = 280;
const EDGE = 48;

/**
 * `start(el)` renvoie { label, image?, ... } ou null ; `over(item, x, y)` prépare la cible et la renvoie ;
 * `drop(item, target)` applique ; `toggle(on, item)` signale le début et la fin.
 */
export function makeDraggable(root, { start, over, drop, toggle }) {
  let d = null;
  let dragged = false;

  const scrollers = (x, y) => {
    for (let el = document.elementFromPoint(x, y); el && el !== document.body; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return el;
    }
    return null;
  };

  function begin() {
    clearTimeout(d.timer);
    const item = start(d.el);
    if (!item) return cancel();
    d.item = item;
    dragged = true;
    d.ghost = document.createElement('div');
    d.ghost.className = 'sc-ghost';
    if (item.image) {
      const img = document.createElement('img');
      img.referrerPolicy = 'no-referrer';
      img.src = item.image;
      d.ghost.append(img);
    }
    d.ghost.append(item.label || '');
    document.body.append(d.ghost);
    d.el.classList.add('is-dragged');
    toggle(true, item);
    navigator.vibrate?.(12);
    move();
    d.frame = requestAnimationFrame(tick);
  }

  function move() {
    d.ghost.style.transform = `translate(${d.x + 12}px, ${d.y + 12}px)`;
    d.target = over(d.item, d.x, d.y);
  }

  // Défilement automatique près des bords, pour atteindre un acte ou une scène hors de l'écran.
  function tick() {
    if (!d?.ghost) return;
    let moved = false;
    const top = d.y < EDGE + 52 ? -10 : d.y > innerHeight - EDGE ? 10 : 0;
    if (top) {
      const before = scrollY;
      scrollBy(0, top);
      moved = scrollY !== before;
    }
    const box = scrollers(d.x, d.y);
    if (box) {
      const r = box.getBoundingClientRect();
      const left = d.x < r.left + EDGE ? -10 : d.x > r.right - EDGE ? 10 : 0;
      if (left) {
        const before = box.scrollLeft;
        box.scrollLeft += left;
        moved ||= box.scrollLeft !== before;
      }
    }
    if (moved) d.target = over(d.item, d.x, d.y);
    d.frame = requestAnimationFrame(tick);
  }

  function cancel() {
    if (!d) return;
    clearTimeout(d.timer);
    cancelAnimationFrame(d.frame);
    d.ghost?.remove();
    d.el.classList.remove('is-dragged');
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', onKey);
    const item = d.item;
    d = null;
    if (item) toggle(false, item);
  }

  function onMove(event) {
    if (event.pointerId !== d.id) return;
    d.x = event.clientX;
    d.y = event.clientY;
    if (d.ghost) return move();
    if (Math.hypot(d.x - d.sx, d.y - d.sy) < 5) return;
    if (d.wait) cancel(); // le doigt défile
    else begin();
  }

  function onUp(event) {
    if (event.pointerId !== d.id) return;
    const { item, target } = d;
    cancel();
    if (item && target) drop(item, target);
  }

  function onKey(event) {
    if (event.key === 'Escape') cancel();
  }

  root.addEventListener('pointerdown', event => {
    dragged = false;
    if (d) return cancel(); // second doigt : on abandonne
    if (event.button !== 0 || event.target.closest('input, textarea, select, [data-no-drag]')) return;
    const el = event.target.closest('[data-drag]');
    if (!el || !root.contains(el)) return;
    const wait = event.pointerType === 'touch' && !el.closest('[data-drag-now]');
    d = { el, id: event.pointerId, wait, sx: event.clientX, sy: event.clientY, x: event.clientX, y: event.clientY };
    if (wait) d.timer = setTimeout(begin, LONG_PRESS);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', onKey);
  });
  root.addEventListener('touchmove', event => d?.ghost && event.preventDefault(), { passive: false });
  root.addEventListener('contextmenu', event => d && event.preventDefault());
  root.addEventListener('dragstart', event => event.preventDefault());
  // Le clic qui suit un glisser ne doit rien ouvrir.
  root.addEventListener('click', event => {
    if (!dragged) return;
    dragged = false;
    event.stopPropagation();
    event.preventDefault();
  }, true);

  return { active: () => !!d?.ghost };
}
