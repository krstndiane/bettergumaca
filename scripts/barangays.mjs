// Find a safe label rectangle once per polygon. Scale x by the estimated
// text aspect ratio, so every candidate rectangle is a square. The browser
// checks the actual text dimensions against this space before showing it.
function labelBox({ path, name }) {
  const ratio = Math.max(2, name.length * .47);
  const points = Array.from(path.matchAll(/[ML]([\d.]+) ([\d.]+)/g), m => [+m[1] / ratio, +m[2]]);
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const dx = (Math.max(...xs) - x0) / 28, dy = (Math.max(...ys) - y0) / 28;
  let best = 0, box;
  for (let i = 0; i < 28; i++) {
    for (let j = 0; j < 28; j++) {
      const x = x0 + (i + .5) * dx, y = y0 + (j + .5) * dy;
      let inside = false, distance = Infinity;
      let [ax, ay] = points.at(-1);
      for (const [bx, by] of points) {
        const u = bx - ax, v = by - ay;
        if ((ay > y) !== (by > y) && x < ax + u * (y - ay) / v) inside = !inside;
        // A growing square reaches the segment when their projections
        // overlap along x, y and the segment's normal (separating axes).
        const gap = Math.max(
          Math.min(ax, bx) - x, x - Math.max(ax, bx),
          Math.min(ay, by) - y, y - Math.max(ay, by),
          Math.abs((x - ax) * v - (y - ay) * u) / (Math.abs(u) + Math.abs(v) || 1)
        );
        distance = Math.min(distance, gap);
        ax = bx;
        ay = by;
      }
      if (inside && distance > best) {
        best = distance;
        const height = 2 * distance;
        box = [x * ratio, y, height * ratio, height];
      }
    }
  }
  return box.map(v => v.toFixed(3)).join(' ');
}

// Static directory, individual pages and the shared interactive map.
export function buildBarangays(data, { layout, pageHead, filterBar, noMatch, attrs, addIdx, esc, t, ta, href, fmtDate, badge, staleFlag, EN }) {
  const { barangays, sources, viewBox } = data;
  const byCode = new Map(barangays.map(r => [r.psgc, r]));
  const town = barangays.filter(r => r.poblacion);
  const path = r => `barangays/${r.id.slice('barangay-'.length)}/`;
  const link = r => `<a href="${href(path(r))}">${esc(r.name)}</a>`;
  const population = n => n.toLocaleString('en-PH');
  const kind = r => r.poblacion ? 'town_label' : 'barangay';
  const date = r => `<time datetime="${esc(r.retrieved)}">${fmtDate(r.retrieved)}</time>`;

  // Keep each credit attached to the source that supplied it, including intermediaries.
  const credits = sources.map(s => `<a href="${esc(s.url)}">${esc(s.org)}</a>`);
  const checked = r => `${badge(r.status)}${r.id ? staleFlag(r) : ''} ${t('last_checked')} ${date(r)}`;
  const sourceLine = `<p class="small map-credit">${checked(data)} · ${t('boundary_credit')} ${credits[0]} · ${t('shape_credit')} ${credits[1]}.
    ${t('map_guide')} ${t('population_credit')} ${credits[2]} · ${t('town_credit')} ${credits[3]}.</p>`;
  const tower = `<section class="tower">
    <div><img src="${href('assets/logo-primary.svg')}" width="340" height="340" alt="Kutang San Diego"></div>
    <div><h2>${t('tower_title')}</h2><p>${t('tower_story')}</p><p>${t('tower_treasure')}</p>
    <p class="small">${t('sources')}
      <a href="https://gumaca.gov.ph/kutang-san-diego-recognized-as-a-national-cultural-treasure-by-the-national-museum-of-the-philippines/">${t('municipality')}</a>,
      <a href="${esc(sources[4].url)}">${t('wikidata_location')}</a>,
      <a href="https://www.thebackpackadventures.com/2016/05/quezon-san-diego-de-alcala-fortress.html">${t('backpack_history')}</a></p>
    <p class="small">${badge(data.status)}</p>
    </div></section>`;

  // Reuse the actual linked geometry for the raised edge and selected overlay.
  const land = barangays.map(r => `<use href="#shape-${r.psgc}"/>`).join('');
  const layers = [5, 4, 3, 2, 1].map(n => `<use href="#land" class="layer-${n}"/>`).join('');
  const shapes = barangays.map(r => `<a href="${href(path(r))}" aria-label="${esc(r.name)}" data-code="${r.psgc}" data-label-box="${labelBox(r)}"${r.poblacion ? ' class="town"' : ''}>
    <path vector-effect="non-scaling-stroke" id="shape-${r.psgc}" d="${esc(r.path)}"/></a>`).join('');
  const list = barangays.map(r => `<li ${attrs(`${r.name} ${r.psgc} ${r.id}`)}>${link(r)}</li>`).join('');

  const eyebrow = r => `<div class="eyebrow"><span data-town${r.poblacion ? '' : ' hidden'}>${t('town_label')}</span><span data-other${r.poblacion ? ' hidden' : ''}>${t('barangay')}</span></div>`;
  function map(selected, current = false) {
    const options = barangays.map(r => `<option value="${r.psgc}" data-population="${population(r.population_2024)}"${r === selected ? ' selected' : ''}>${esc(r.name)}</option>`).join('');
    return `<section class="map-column" id="map" aria-labelledby="map-heading">
    <div class="map-panel" data-current="${current ? selected.psgc : ''}">
      <div class="map-head">
        <div><h2 id="map-heading">${t('find_barangay')}</h2>${t('map_hint')}</div>
        <div class="zoom" hidden>
          <button type="button" data-view="${esc(viewBox)}" aria-pressed="true">${t('map_all')}</button>
          <button type="button" data-view="212 92 72 66" aria-pressed="false">${t('town')}</button>
        </div>
      </div>
      <a class="skip" href="#map-list">${t('map_skip')}</a>
      <span class="sr" id="map-help" hidden>${t('map_keyboard')}</span>
      <div class="map-canvas">
        <svg class="map-svg" viewBox="${esc(viewBox)}" role="group" ${ta('map_label','aria-label')}>
          <defs><g id="land">${land}</g></defs>
          <g class="edge" aria-hidden="true">${layers}</g>
          <g class="shapes">${shapes}</g>
          <g class="raised" aria-hidden="true">
            <use href="#shape-${selected.psgc}"/><use href="#shape-${selected.psgc}"/>
          </g>
          <g class="preview" aria-hidden="true"></g>
          <g class="labels" aria-hidden="true"></g>
        </svg>
        <div class="map-hover" role="group" aria-labelledby="map-name" aria-hidden="true" hidden>
          <div class="map-info">
            ${eyebrow(selected)}<strong id="map-name"></strong>
            <span data-people></span> ${t('people_2024')}
          </div>
          <div class="map-actions">
            <a class="button">${t('open_barangay')}</a>
            <button type="button" ${ta('map_close', 'aria-label')} hidden>×</button>
          </div>
        </div>
        <span class="map-label" aria-hidden="true" hidden></span>
        <span class="sr" role="status" aria-atomic="true"></span>
      </div>
      <div class="map-tools">
        <div class="legend"><span>${t('town')} (${town.length})</span><span>${t('other_barangays')} (${barangays.length - town.length})</span></div>
        <div class="map-controls" hidden>
          <button type="button" data-zoom="in" ${ta('map_zoom_in', 'aria-label')}>+</button>
          <button type="button" data-zoom="out" ${ta('map_zoom_out', 'aria-label')}>−</button>
          <button type="button" data-zoom="reset" ${ta('map_reset', 'aria-label')}>
            <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 6M4 4v6h6"/></svg>
          </button>
        </div>
      </div>
      <div id="map-list" tabindex="-1">
        <div class="picker" hidden><label for="brgy">${t('choose_barangay')}</label>
        <select id="brgy"><option value="" hidden disabled data-i18n="map_prompt">${esc(EN.map_prompt)}</option>${options}</select></div>
        <details class="map-fallback"><summary>${t('choose_barangay')}</summary><ul class="directory">${list}</ul></details>
      </div>
    </div>
    ${sourceLine}
    </section>`;
  }

  layout({
    p: 'barangays/', title: EN.nav_barangays, desc: EN.barangays_intro,
    body: `${pageHead(t('nav_barangays'), t('barangays_intro'))}
    <div class="wrap" data-filter-root>
      <a class="pill" href="${href('#map')}">${t('back_map')}</a>
      ${filterBar('barangay')}<ul class="directory" data-filter-list>${list}</ul>${noMatch}
      ${sourceLine}
    </div>`,
  });
  for (const r of barangays) {
    addIdx(r.name, EN.barangay, path(r), r.id, `${r.psgc} ${r.id} ${r.poblacion ? 'Poblacion' : ''}`);
    const neighbors = r.neighbors.map(code => `<li>${link(byCode.get(code))}</li>`).join('');
    const facts = `<div class="barangay" id="${r.id}">
      <a class="pill" href="${href('#map')}">${t('back_map')}</a>
      <div><div class="eyebrow">${t(kind(r))}</div><h1>${esc(r.name)}</h1></div>
      <dl class="tiles">
        <div><dt>${t('census_2024')}</dt><dd>${population(r.population_2024)}</dd>
          <dd>${population(r.population_2020)} ${t('census_2020')}</dd>
          <dd>${population(r.population_2015)} ${t('census_2015')}</dd></div>
        <div><dt>${t('land_area')}</dt><dd>${r.area_km2} km²</dd><dd>${t('area_note')}</dd></div>
        <div><dt>${t('psgc')}</dt><dd>${r.psgc}</dd><dd>${t('psgc_note')}</dd></div>
      </dl>
      <div><h2>${t('neighbors')}</h2><ul class="neighbors">${neighbors}</ul></div>
      <div class="card"><h2>${t('not_added')}</h2><p>${t('barangay_missing')}</p></div>
      <div class="small">${checked(r)}
        <p>${t('population_credit')} ${credits[2]} · ${t('boundary_credit')} ${credits[0]}.</p>
        <p>${t('barangay_review')}</p>
      </div>
    </div>`;
    layout({
      p: path(r), title: r.name, desc: `${r.name} · ${EN.barangays_intro}`,
      body: `<div class="wrap feature">${facts}${map(r, true)}</div>${r.id === 'barangay-san-diego-poblacion' ? `<div class="wrap">${tower}</div>` : ''}`,
    });
  }
  return { homeMap: map(barangays.find(r => r.id === 'barangay-san-vicente')), tower };
}
