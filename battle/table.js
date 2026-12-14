// Onglet Battlemap : carte quadrillée déposée par le MJ, jetons synchronisés, distances et portée de mouvement.
import './table.css';
import { loadSheet } from '../red-sheet.js';
import {
  MAP_KEY, PLAYERS, PLAYER_COLORS, TOKEN_COLORS, cellAt, cellCenter, cellSize, distance, distanceLabel, freeCellNear, grid,
  initials, normalizeMap, normalizePos, occupied, posKey, visibleTokens,
} from './model.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const read = key => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};
const loadMap = () => normalizeMap(read(MAP_KEY));
const saveMap = map => localStorage.setItem(MAP_KEY, JSON.stringify(map));
const loadPositions = map => Object.fromEntries(PLAYERS.map(p => [p, normalizePos(read(posKey(p)), map)]));

// État d'affichage propre à l'appareil (zoom, sélection, outil).
const ui = { view: null, selected: '', tool: '', placing: false, settings: false };

function playerTokens(positions) {
  return PLAYERS.filter(p => positions[p]).map(p => {
    const sheet = loadSheet(p);
    return { id: p, player: p, label: sheet.handle || p.toUpperCase(), color: PLAYER_COLORS[p], portrait: sheet.portrait, move: sheet.stats.MOVE || 0, ...positions[p] };
  });
}

function allTokens(map, positions, profile) {
  return [...visibleTokens(map, profile).map(t => ({ ...t })), ...playerTokens(positions)];
}

const canMove = (profile, token) => profile === 'mj' || token.player === profile;

function tokenSvg(map, t, selected) {
  const cell = cellSize(map);
  const { x, y } = cellCenter(map, t);
  const r = cell * 0.42;
  const clip = `bt-clip-${t.id}`;
  const face = t.portrait
    ? `<clipPath id="${clip}"><circle cx="0" cy="0" r="${r * 0.86}"/></clipPath><image href="${t.portrait}" x="${-r}" y="${-r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${clip})" preserveAspectRatio="xMidYMid slice"/>`
    : `<text y="${r * 0.34}" font-size="${r * 0.9}">${esc(t.kind === 'marker' ? t.label.slice(0, 2) || '◆' : initials(t.label))}</text>`;
  const shape =
    t.kind === 'marker'
      ? `<rect x="${-r * 0.8}" y="${-r * 0.8}" width="${r * 1.6}" height="${r * 1.6}" rx="${r * 0.2}" transform="rotate(45)" fill="#0b0b0bd0" stroke="${t.color}" stroke-width="${r * 0.14}"/>`
      : `<circle r="${r}" fill="#0b0b0be0" stroke="${t.color}" stroke-width="${r * 0.16}"/>`;
  return `<g class="bt-token ${selected ? 'sel' : ''} ${t.hidden ? 'hid' : ''}" data-token="${esc(t.id)}" transform="translate(${x} ${y})" style="color:${t.color}">
    ${selected ? `<circle r="${r * 1.22}" fill="none" stroke="#fff" stroke-width="${r * 0.08}" stroke-dasharray="${r * 0.3} ${r * 0.2}"/>` : ''}
    ${shape}${face}
    ${t.label ? `<text class="bt-name" y="${r * 1.75}" font-size="${r * 0.5}">${esc(t.label)}</text>` : ''}
  </g>`;
}

/** Zone de mouvement : MOVE cases autour du jeton (diagonales comprises). */
function rangeSvg(map, token) {
  if (!token?.move) return '';
  const g = grid(map);
  const c0 = Math.max(0, token.col - token.move);
  const r0 = Math.max(0, token.row - token.move);
  const c1 = Math.min(g.cols - 1, token.col + token.move);
  const r1 = Math.min(g.rows - 1, token.row + token.move);
  return `<rect class="bt-range" x="${map.offX + c0 * g.cell}" y="${map.offY + r0 * g.cell}" width="${(c1 - c0 + 1) * g.cell}" height="${(r1 - r0 + 1) * g.cell}" style="stroke:${token.color};fill:${token.color}"/>`;
}

function rulerSvg(map, from, to) {
  const a = cellCenter(map, from);
  const b = cellCenter(map, to);
  const cell = cellSize(map);
  return `<g class="bt-ruler"><line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke-width="${cell * 0.08}"/>
    <circle cx="${a.x}" cy="${a.y}" r="${cell * 0.12}"/><circle cx="${b.x}" cy="${b.y}" r="${cell * 0.12}"/>
    <text x="${b.x}" y="${b.y - cell * 0.6}" font-size="${cell * 0.42}">${distanceLabel(from, to)}</text></g>`;
}

function boardSvg(map, tokens, selectedId) {
  const g = grid(map);
  const selected = tokens.find(t => t.id === selectedId);
  return `<svg class="bt-svg" data-bt-svg>
    <defs><pattern id="bt-grid" x="${map.offX}" y="${map.offY}" width="${g.cell}" height="${g.cell}" patternUnits="userSpaceOnUse">
      <path d="M ${g.cell} 0 L 0 0 0 ${g.cell}" fill="none" stroke="#ffffff" stroke-opacity="0.32" stroke-width="${Math.max(1, g.cell * 0.025)}"/>
    </pattern></defs>
    <g data-bt-world>
      ${map.image ? `<image href="${map.image}" width="${map.w}" height="${map.h}"/>` : `<rect width="${map.w}" height="${map.h}" fill="#141a1c"/>`}
      <rect x="${map.offX}" y="${map.offY}" width="${g.cols * g.cell}" height="${g.rows * g.cell}" fill="url(#bt-grid)" pointer-events="none"/>
      <rect x="${map.offX}" y="${map.offY}" width="${g.cols * g.cell}" height="${g.rows * g.cell}" fill="none" stroke="#ffffff" stroke-opacity="0.5" stroke-width="${Math.max(1, g.cell * 0.03)}" pointer-events="none"/>
      <g data-bt-under>${selected ? rangeSvg(map, selected) : ''}</g>
      <g data-bt-tokens>${tokens.map(t => tokenSvg(map, t, t.id === selectedId)).join('')}</g>
      <g data-bt-over></g>
    </g>
  </svg>`;
}

function toolbar(profile, map, positions) {
  const mj = profile === 'mj';
  const measure = `<button type="button" class="${ui.tool === 'measure' ? 'is-on' : ''}" data-bt-tool="measure" title="Mesurer une distance">📏 Mesurer</button>`;
  if (!mj) {
    return `<div class="bt-bar">
      <button type="button" class="${ui.placing ? 'is-on' : ''}" data-bt-place>${positions[profile] ? '📍 Déplacer mon jeton' : '📍 Placer mon jeton'}</button>
      ${measure}
    </div>`;
  }
  return `<div class="bt-bar">
    <label class="bt-file">🗺 Carte<input type="file" accept="image/*" data-bt-upload hidden></label>
    <button type="button" data-bt-add="npc">+ PNJ</button>
    <button type="button" data-bt-add="marker">+ Repère</button>
    ${measure}
    <button type="button" class="${ui.settings ? 'is-on' : ''}" data-bt-settings>▦ Grille</button>
  </div>
  ${
    ui.settings
      ? `<div class="bt-grid-set">
      <label>Cases en largeur <span class="bt-step"><button type="button" data-bt-cols="-1">−</button><b>${map.cols}</b><button type="button" data-bt-cols="1">+</button></span></label>
      <label>Décalage ↔ <input type="range" min="0" max="${Math.floor(cellSize(map))}" value="${map.offX}" data-bt-off="offX"></label>
      <label>Décalage ↕ <input type="range" min="0" max="${Math.floor(cellSize(map))}" value="${map.offY}" data-bt-off="offY"></label>
      <button type="button" class="bt-danger" data-bt-clear>Retirer la carte et les jetons</button>
    </div>`
      : ''
  }`;
}

function panel(profile, map, tokens) {
  const t = tokens.find(x => x.id === ui.selected);
  if (!t) return '';
  if (t.player) {
    return `<div class="bt-panel"><strong style="color:${t.color}">${esc(t.label)}</strong><span>MOVE ${t.move} · ${t.move} cases / ${t.move * 2} m par action</span>
      ${canMove(profile, t) ? '<small>Glissez le jeton ou touchez une case.</small>' : ''}</div>`;
  }
  if (profile !== 'mj') return `<div class="bt-panel"><strong style="color:${t.color}">${esc(t.label || 'Repère')}</strong></div>`;
  return `<div class="bt-panel">
    <input data-bt-label value="${esc(t.label)}" maxlength="24" placeholder="${t.kind === 'marker' ? 'Repère' : 'Nom du PNJ'}" aria-label="Nom du jeton">
    <div class="bt-colors">${TOKEN_COLORS.map(c => `<button type="button" data-bt-color="${c}" style="background:${c}" class="${c === t.color ? 'is-on' : ''}" aria-label="Couleur"></button>`).join('')}</div>
    <button type="button" data-bt-hide class="${t.hidden ? 'is-on' : ''}">${t.hidden ? '🙈 Caché' : '👁 Visible'}</button>
    <button type="button" class="bt-danger" data-bt-delete>Supprimer</button>
  </div>`;
}

function hint(profile, map, positions) {
  if (ui.placing) return 'Touchez une case pour y poser votre jeton.';
  if (ui.tool === 'measure') return 'Glissez sur la carte pour mesurer (1 case = 2 m, diagonale = 1 case).';
  if (!map.image && profile === 'mj') return 'Déposez une carte avec « 🗺 Carte », puis réglez la grille.';
  if (profile !== 'mj' && !positions[profile]) return 'Placez votre jeton pour rejoindre le plateau.';
  return '';
}

function tableHtml(profile) {
  const map = loadMap();
  const positions = loadPositions(map);
  const tokens = allTokens(map, positions, profile);
  if (ui.selected && !tokens.some(t => t.id === ui.selected)) ui.selected = '';
  const h = hint(profile, map, positions);
  return `${toolbar(profile, map, positions)}
  <div class="bt-stage" data-bt-stage>
    ${boardSvg(map, tokens, ui.selected)}
    <div class="bt-zoom"><button type="button" data-bt-zoom="1.25" aria-label="Zoomer">+</button><button type="button" data-bt-zoom="0.8" aria-label="Dézoomer">−</button><button type="button" data-bt-fit aria-label="Toute la carte">⤢</button></div>
    <div class="bt-info" data-bt-info ${h ? '' : 'hidden'}>${esc(h)}</div>
  </div>
  ${panel(profile, map, tokens)}`;
}

export function battleView(profile) {
  return `<div class="bt" data-battle="${profile}">${tableHtml(profile)}</div>`;
}

/** Carte réduite à 2048 px max (JPEG) pour rester légère à synchroniser. */
async function shrinkMap(file, max = 2048) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { image: canvas.toDataURL('image/jpeg', 0.78), w: canvas.width, h: canvas.height };
}

export function bindBattle(scope = document) {
  const root = scope.querySelector('[data-battle]');
  if (!root) return () => {};
  const profile = root.dataset.battle;
  const pointers = new Map();
  let gesture = null;

  const els = () => ({ svg: root.querySelector('[data-bt-svg]'), world: root.querySelector('[data-bt-world]'), over: root.querySelector('[data-bt-over]'), under: root.querySelector('[data-bt-under]'), info: root.querySelector('[data-bt-info]') });
  const applyView = () => {
    const { world } = els();
    if (world && ui.view) world.setAttribute('transform', `translate(${ui.view.tx} ${ui.view.ty}) scale(${ui.view.s})`);
  };
  const fit = () => {
    const { svg } = els();
    const map = loadMap();
    const r = svg.getBoundingClientRect();
    const s = Math.min(r.width / map.w, r.height / map.h) || 1;
    ui.view = { s, tx: (r.width - map.w * s) / 2, ty: (r.height - map.h * s) / 2, key: map.image.slice(-32) + map.w };
    applyView();
  };
  const render = () => {
    root.innerHTML = tableHtml(profile);
    const map = loadMap();
    if (!ui.view || ui.view.key !== map.image.slice(-32) + map.w) fit();
    else applyView();
  };
  const setInfo = text => {
    const { info } = els();
    if (!info) return;
    info.hidden = !text;
    info.textContent = text;
  };
  const toWorld = (cx, cy) => {
    const r = els().svg.getBoundingClientRect();
    return { x: (cx - r.left - ui.view.tx) / ui.view.s, y: (cy - r.top - ui.view.ty) / ui.view.s };
  };
  const zoomAt = (factor, cx, cy) => {
    const r = els().svg.getBoundingClientRect();
    const px = cx - r.left;
    const py = cy - r.top;
    const s = Math.min(8, Math.max(0.05, ui.view.s * factor));
    const k = s / ui.view.s;
    ui.view = { ...ui.view, s, tx: px - (px - ui.view.tx) * k, ty: py - (py - ui.view.ty) * k };
    applyView();
  };

  const tokenById = id => {
    const map = loadMap();
    return allTokens(map, loadPositions(map), profile).find(t => t.id === id);
  };
  const moveToken = (id, cell) => {
    const map = loadMap();
    const positions = loadPositions(map);
    if (occupied(map, positions, cell, id)) return false;
    if (PLAYERS.includes(id)) localStorage.setItem(posKey(id), JSON.stringify(cell));
    else {
      const t = map.tokens.find(x => x.id === id);
      if (!t) return false;
      Object.assign(t, cell);
      saveMap(map);
    }
    return true;
  };
  const updateToken = change => {
    const map = loadMap();
    const t = map.tokens.find(x => x.id === ui.selected);
    if (!t) return;
    change(t, map);
    saveMap(map);
    render();
  };

  root.addEventListener('pointerdown', event => {
    const { svg } = els();
    if (!svg || !svg.contains(event.target)) return;
    event.preventDefault();
    svg.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = { type: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y) };
      els().over.innerHTML = '';
      return;
    }
    const map = loadMap();
    const p = toWorld(event.clientX, event.clientY);
    const cell = cellAt(map, p.x, p.y);
    const tokenEl = event.target.closest('[data-token]');
    const token = tokenEl && tokenById(tokenEl.dataset.token);
    if (ui.tool === 'measure') {
      gesture = { type: 'measure', from: cell };
      return;
    }
    if (token && canMove(profile, token) && !ui.placing) {
      gesture = { type: 'drag', token, from: { col: token.col, row: token.row }, to: cell, moved: false, sx: event.clientX, sy: event.clientY };
      return;
    }
    gesture = { type: 'pan', sx: event.clientX, sy: event.clientY, tx: ui.view.tx, ty: ui.view.ty, moved: false, token: token?.id || '', cell };
  });

  root.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const map = loadMap();
    if (gesture.type === 'pinch' && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt(dist / gesture.dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
      gesture.dist = dist;
      return;
    }
    const p = toWorld(event.clientX, event.clientY);
    const cell = cellAt(map, p.x, p.y);
    const { over, under } = els();
    if (gesture.type === 'measure') {
      over.innerHTML = rulerSvg(map, gesture.from, cell);
      setInfo(distanceLabel(gesture.from, cell));
      return;
    }
    if (gesture.type === 'drag') {
      if (Math.hypot(event.clientX - gesture.sx, event.clientY - gesture.sy) > 6) gesture.moved = true;
      if (!gesture.moved) return;
      gesture.to = cell;
      const c = cellCenter(map, cell);
      root.querySelector(`[data-token="${CSS.escape(gesture.token.id)}"]`)?.setAttribute('transform', `translate(${c.x} ${c.y})`);
      under.innerHTML = rangeSvg(map, { ...gesture.token, ...gesture.from });
      over.innerHTML = rulerSvg(map, gesture.from, cell);
      const d = distance(gesture.from, cell);
      setInfo(`${distanceLabel(gesture.from, cell)}${gesture.token.move ? (d.cells > gesture.token.move ? ' · au-delà de MOVE' : '') : ''}`);
      return;
    }
    if (gesture.type === 'pan') {
      const dx = event.clientX - gesture.sx;
      const dy = event.clientY - gesture.sy;
      if (Math.hypot(dx, dy) > 6) gesture.moved = true;
      ui.view = { ...ui.view, tx: gesture.tx + dx, ty: gesture.ty + dy };
      applyView();
    }
  });

  const end = event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    const g = gesture;
    if (pointers.size > 0) return;
    gesture = null;
    if (!g || g.type === 'pinch') return;
    if (g.type === 'measure') return;
    if (g.type === 'drag') {
      if (g.moved) {
        if (!moveToken(g.token.id, g.to)) setInfo('Case occupée.');
        ui.selected = g.token.id;
      } else ui.selected = ui.selected === g.token.id ? '' : g.token.id;
      return render();
    }
    if (g.type === 'pan' && !g.moved) {
      const map = loadMap();
      if (ui.placing) {
        const positions = loadPositions(map);
        const cell = occupied(map, positions, g.cell, profile) ? freeCellNear(map, positions, g.cell) : g.cell;
        localStorage.setItem(posKey(profile), JSON.stringify(cell));
        ui.placing = false;
        ui.selected = profile;
        return render();
      }
      if (g.token) {
        ui.selected = ui.selected === g.token ? '' : g.token;
        return render();
      }
      const sel = ui.selected && tokenById(ui.selected);
      if (sel && canMove(profile, sel)) {
        if (!moveToken(sel.id, g.cell)) return setInfo('Case occupée.');
        const d = distanceLabel(sel, g.cell);
        render();
        return setInfo(`${sel.label || 'Jeton'} : ${d}`);
      }
      if (ui.selected) {
        ui.selected = '';
        render();
      }
    }
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('wheel', event => {
    if (!els().svg?.contains(event.target)) return;
    event.preventDefault();
    zoomAt(event.deltaY < 0 ? 1.15 : 1 / 1.15, event.clientX, event.clientY);
  }, { passive: false });

  root.addEventListener('click', event => {
    const b = event.target.closest('button');
    if (!b) return;
    const ds = b.dataset;
    if (ds.btZoom) {
      const r = els().svg.getBoundingClientRect();
      return zoomAt(Number(ds.btZoom), r.left + r.width / 2, r.top + r.height / 2);
    }
    if ('btFit' in ds) return fit();
    if (ds.btTool) {
      ui.tool = ui.tool === ds.btTool ? '' : ds.btTool;
      ui.placing = false;
      return render();
    }
    if ('btPlace' in ds) {
      ui.placing = !ui.placing;
      ui.tool = '';
      return render();
    }
    if ('btSettings' in ds) {
      ui.settings = !ui.settings;
      return render();
    }
    if (ds.btCols) {
      const map = loadMap();
      map.cols = Math.min(80, Math.max(4, map.cols + Number(ds.btCols)));
      saveMap(normalizeMap(map));
      return render();
    }
    if (ds.btAdd) {
      const map = loadMap();
      const r = els().svg.getBoundingClientRect();
      const c = toWorld(r.left + r.width / 2, r.top + r.height / 2);
      const cell = freeCellNear(map, loadPositions(map), cellAt(map, c.x, c.y));
      const count = map.tokens.filter(t => t.kind === ds.btAdd).length + 1;
      const token = { id: `n${Date.now().toString(36)}`, kind: ds.btAdd, label: ds.btAdd === 'marker' ? String(count) : `PNJ ${count}`, color: ds.btAdd === 'marker' ? TOKEN_COLORS[1] : TOKEN_COLORS[0], ...cell, hidden: false };
      map.tokens.push(token);
      saveMap(map);
      ui.selected = token.id;
      return render();
    }
    if (ds.btColor) return updateToken(t => (t.color = ds.btColor));
    if ('btHide' in ds) return updateToken(t => (t.hidden = !t.hidden));
    if ('btDelete' in ds) {
      return updateToken((t, map) => {
        map.tokens = map.tokens.filter(x => x.id !== t.id);
        ui.selected = '';
      });
    }
    if ('btClear' in ds) {
      if (!b.classList.contains('warn')) {
        b.classList.add('warn');
        b.textContent = 'Tout retirer ? Touchez encore';
        return;
      }
      localStorage.setItem(MAP_KEY, JSON.stringify(normalizeMap(null)));
      PLAYERS.forEach(p => localStorage.removeItem(posKey(p)));
      ui.selected = '';
      return render();
    }
  });

  root.addEventListener('change', async event => {
    const el = event.target;
    if (el.matches('[data-bt-upload]') && el.files?.[0]) {
      try {
        const img = await shrinkMap(el.files[0]);
        const map = loadMap();
        saveMap(normalizeMap({ ...map, ...img, offX: 0, offY: 0 }));
        ui.settings = true;
      } catch {
        setInfo('Image illisible.');
      }
      return render();
    }
    if (el.matches('[data-bt-label]')) return updateToken(t => (t.label = el.value.slice(0, 24)));
  });
  root.addEventListener('input', event => {
    const el = event.target;
    if (!el.matches('[data-bt-off]')) return;
    const map = loadMap();
    map[el.dataset.btOff] = Number(el.value);
    saveMap(normalizeMap(map));
    // On ne redessine que le plateau pour ne pas interrompre le curseur.
    const fresh = document.createElement('div');
    fresh.innerHTML = tableHtml(profile);
    root.querySelector('[data-bt-stage]').replaceWith(fresh.querySelector('[data-bt-stage]'));
    applyView();
  });

  const onResize = () => root.isConnected && fit();
  window.addEventListener('resize', onResize);
  const onStorage = event => {
    if (!root.isConnected) return window.removeEventListener('storage', onStorage);
    if (gesture) return;
    if (event.key === MAP_KEY || event.key?.startsWith('fia-table-pos-') || event.key?.startsWith('fia-red-sheet-')) render();
  };
  window.addEventListener('storage', onStorage);
  requestAnimationFrame(() => (ui.view = null, render()));
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('resize', onResize);
  };
}
