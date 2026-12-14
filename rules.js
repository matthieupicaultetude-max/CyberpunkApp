// Aide-mémoire des règles : sections dépliables, tableaux de portée et recherche.
import './rules.css';
import { autofireTable, rangeBands, rangeTable, ruleSections } from './rules-data.js';

const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function line(text) {
  const bullet = text.startsWith('• ');
  const body = esc(bullet ? text.slice(2) : text);
  return bullet ? `<li>${body}</li>` : `<p>${body}</p>`;
}

function lines(list) {
  // Regroupe les puces consécutives dans une liste.
  let html = '';
  let open = false;
  for (const text of list) {
    const bullet = text.startsWith('• ');
    if (bullet && !open) html += '<ul>';
    if (!bullet && open) html += '</ul>';
    open = bullet;
    html += line(text);
  }
  return html + (open ? '</ul>' : '');
}

function table(title, rows) {
  return `<div class="rules-table-wrap"><table class="rules-table">
    <caption>${esc(title)} <small>(DD selon la distance en m)</small></caption>
    <thead><tr><th>Arme</th>${rangeBands.map(b => `<th>${b}</th>`).join('')}</tr></thead>
    <tbody>${rows
      .map(([name, dvs]) => `<tr><th>${esc(name)}</th>${dvs.map(dv => `<td>${dv ?? '—'}</td>`).join('')}</tr>`)
      .join('')}</tbody>
  </table></div>`;
}

export function rulesView() {
  return `<section class="rules panel" data-rules>
    <div class="rules-head">
      <label class="rules-search">Rechercher une règle
        <input type="search" data-rules-search placeholder="ex. sauvegarde, tir visé, netrunner…" autocomplete="off">
      </label>
      <p class="hint" data-rules-count>Cyberpunk RED, règles de base condensées.</p>
    </div>
    ${ruleSections
      .map(
        section => `<details class="rules-section" data-rules-section ${section.id === 'tests' ? 'open' : ''}>
          <summary>${esc(section.title)}</summary>
          ${section.entries
            .map(
              ([title, body]) => `<article class="rules-entry" data-rules-entry data-text="${esc(fold(section.title + ' ' + title + ' ' + body.join(' ')))}">
                <h4>${esc(title)}</h4>${lines(body)}
              </article>`
            )
            .join('')}
          ${
            section.table === 'range'
              ? `<div data-rules-entry data-text="${esc(fold('portee distance tableau dd ' + rangeTable.map(r => r[0]).join(' ') + ' tir automatique'))}">
                  ${table('Tir simple', rangeTable)}${table('Tir automatique', autofireTable)}
                </div>`
              : ''
          }
        </details>`
      )
      .join('')}
    <p class="rules-empty hint" data-rules-empty hidden>Aucune règle ne correspond à cette recherche.</p>
  </section>`;
}

export function bindRules(scope = document) {
  const root = scope.querySelector('[data-rules]');
  if (!root) return;
  const input = root.querySelector('[data-rules-search]');
  const count = root.querySelector('[data-rules-count]');
  input.addEventListener('input', () => {
    const terms = fold(input.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    root.querySelectorAll('[data-rules-section]').forEach(section => {
      let any = false;
      section.querySelectorAll('[data-rules-entry]').forEach(entry => {
        const match = terms.every(t => entry.dataset.text.includes(t));
        entry.hidden = !match;
        if (match) any = true;
        if (match) shown++;
      });
      section.hidden = !any;
      if (terms.length) section.open = any;
    });
    root.querySelector('[data-rules-empty]').hidden = shown > 0;
    count.textContent = terms.length ? `${shown} résultat${shown > 1 ? 's' : ''}` : 'Cyberpunk RED, règles de base condensées.';
  });
}
