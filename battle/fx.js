// Animations de la battlemap : tirs, coups, grenades lancées, explosions, impacts, secousses, dé qui roule.
// Chaque effet est une donnée { type, t0 (début, ms), dur, … }. Le calque est redessiné à chaque rendu avec
// un délai d'animation (négatif une fois commencé), donc un rafraîchissement ne coupe pas une animation en cours.

export const ROLL_MS = 700; // dé qui roule avant le résultat

const fx = { list: [], seen: new Set() };

export function activeFx(now = Date.now()) {
  fx.list = fx.list.filter(f => f.t0 + f.dur > now);
  return fx.list;
}
export function addFx(list) {
  fx.list.push(...list);
  return Math.max(0, ...list.map(f => f.t0 + f.dur));
}
/** Un effet reçu d'un autre appareil n'est joué qu'une fois. */
export function firstSeen(id) {
  if (!id || fx.seen.has(id)) return false;
  fx.seen.add(id);
  if (fx.seen.size > 200) fx.seen.delete(fx.seen.values().next().value);
  return true;
}

const timing = (f, now) => `--d:${f.dur}ms;--dl:${Math.round(f.t0 - now)}ms`;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Calque SVG des effets en cours (coordonnées de la carte). */
export function fxSvg(cell, now = Date.now()) {
  return activeFx(now)
    .map(f => {
      const t = timing(f, now);
      switch (f.type) {
        case 'tracer':
          return `<g class="bt-fx bt-fx-tracer ${f.hit ? 'hit' : 'miss'}" style="${t}">
            <line x1="${f.x1}" y1="${f.y1}" x2="${f.x2}" y2="${f.y2}" pathLength="1" stroke-width="${cell * 0.09}"/>
            <circle class="flash" cx="${f.x1}" cy="${f.y1}" r="${cell * 0.3}"/></g>`;
        case 'slash': {
          const r = cell * 0.55;
          return `<g class="bt-fx bt-fx-slash" style="${t}" transform="translate(${f.x} ${f.y})">
            <path d="M ${-r} ${-r * 0.7} Q ${r * 0.2} ${-r * 0.2} ${r} ${r * 0.8}" pathLength="1" stroke-width="${cell * 0.1}"/></g>`;
        }
        case 'arc':
          return `<g class="bt-fx" transform="translate(${f.x1} ${f.y1})"><g class="bt-fx-arcx" style="${t};--dx:${f.x2 - f.x1}px">
            <g class="bt-fx-arcy" style="${t};--dy:${f.y2 - f.y1}px;--h:${Math.max(cell * 1.5, Math.hypot(f.x2 - f.x1, f.y2 - f.y1) * 0.35)}px">
            <circle r="${cell * 0.17}"/></g></g></g>`;
        case 'boom':
          return `<g class="bt-fx bt-fx-boom ${f.smoke ? 'smoke' : ''}" style="${t}" transform="translate(${f.x} ${f.y})">
            <rect x="${-cell * 2.5}" y="${-cell * 2.5}" width="${cell * 5}" height="${cell * 5}" rx="${cell * 0.4}"/>
            <circle class="b1" r="${cell * 2.6}"/><circle class="b2" r="${cell * 1.4}"/></g>`;
        case 'impact':
          return `<g class="bt-fx bt-fx-impact ${f.hit ? 'hit' : 'miss'}" style="${t}" transform="translate(${f.x} ${f.y})">
            ${f.hit ? `<circle class="burst" r="${cell * 0.55}"/>` : ''}
            <text class="float" y="${-cell * 0.65}" font-size="${cell * 0.42}">${esc(f.text)}</text></g>`;
        default:
          return '';
      }
    })
    .join('');
}

/** Style de secousse d'un jeton touché (vide s'il n'est pas touché en ce moment). */
export function shakeStyle(id, now = Date.now()) {
  const f = activeFx(now).find(x => x.type === 'shake' && x.id === id);
  return f ? `animation:bt-shake ${f.dur}ms ${Math.round(f.t0 - now)}ms both` : '';
}
/** Secousse de toute la carte (dégâts, explosion). */
export function screenShake(now = Date.now()) {
  const f = activeFx(now).filter(x => x.type === 'screen').sort((a, b) => b.t0 - a.t0)[0];
  return f ? `animation:${f.strong ? 'bt-quake' : 'bt-jolt'} ${f.dur}ms ${Math.round(f.t0 - now)}ms both` : '';
}

const hitFx = (t0, id, dmg, strong = false) =>
  dmg > 0 ? [{ type: 'shake', id, t0, dur: 480 }, { type: 'screen', t0, dur: strong ? 520 : 300, strong }] : [];

/**
 * Tir ou coup : traçante (ou entaille en mêlée) puis impact avec le texte (« −12 », « Raté »…).
 * `pos` donne le centre d'une case.
 */
export function shotFx(pos, e, delay = ROLL_MS, now = Date.now()) {
  const a = pos(e.from);
  const b = pos(e.to);
  const t0 = now + delay;
  const hitAt = t0 + (e.melee ? 120 : 230);
  const list = e.melee
    ? [{ type: 'slash', t0, dur: 320, x: b.x, y: b.y }]
    : [{ type: 'tracer', t0, dur: 300, hit: e.hit, x1: a.x, y1: a.y, x2: b.x, y2: b.y }];
  list.push({ type: 'impact', t0: hitAt, dur: 1100, x: b.x, y: b.y, hit: e.hit, text: e.text, target: e.target, dmg: e.dmg || 0 });
  if (e.target) list.push(...hitFx(hitAt, e.target, e.dmg || 0));
  return list;
}

/** Grenade : lancer en cloche, explosion sur 5 × 5 cases, impacts sur les personnages pris dedans. */
export function blastFx(pos, e, delay = ROLL_MS, now = Date.now()) {
  const a = pos(e.from);
  const b = pos(e.to);
  const t0 = now + delay;
  const flight = 650;
  const boomAt = t0 + flight;
  const list = [
    { type: 'arc', t0, dur: flight, x1: a.x, y1: a.y, x2: b.x, y2: b.y },
    { type: 'boom', t0: boomAt, dur: 900, x: b.x, y: b.y, smoke: !!e.smoke },
  ];
  if (e.damage) list.push({ type: 'screen', t0: boomAt, dur: 600, strong: true });
  for (const h of e.hits || []) {
    const p = pos(h.cell);
    list.push({ type: 'impact', t0: boomAt + 120, dur: 1200, x: p.x, y: p.y, hit: h.dmg > 0 || !!h.effect, text: h.text, target: h.id, dmg: h.dmg || 0 });
    if (h.dmg > 0) list.push({ type: 'shake', id: h.id, t0: boomAt + 80, dur: 520 });
  }
  return list;
}

/** Dé qui roule (petit badge d10) : affiche des faces au hasard jusqu'à `until`, puis la valeur finale. */
export function dieHtml(value, at, now = Date.now()) {
  const until = at + ROLL_MS;
  const rolling = until > now;
  return `<span class="bt-die ${rolling ? 'rolling' : ''}" data-final="${value}" data-until="${until}" aria-label="d10 : ${value}">${rolling ? '?' : value}</span>`;
}
/** Le résultat apparaît quand le dé s'arrête (pas d'effet sur les rendus suivants). */
export function reveal(at, now = Date.now()) {
  const left = at + ROLL_MS - now;
  return left > -250 ? { cls: 'bt-reveal', style: `animation-delay:${Math.round(left)}ms` } : { cls: '', style: '' };
}
export function spinDice(root) {
  for (const el of root.querySelectorAll('.bt-die.rolling')) {
    if (el.dataset.spin) continue;
    el.dataset.spin = '1';
    const until = Number(el.dataset.until);
    const tick = () => {
      if (!el.isConnected) return;
      if (Date.now() >= until) {
        el.textContent = el.dataset.final;
        el.classList.remove('rolling');
        el.classList.add('done');
        return;
      }
      el.textContent = String(1 + Math.floor(Math.random() * 10));
      setTimeout(tick, 60);
    };
    tick();
  }
}
