// Static directory, individual pages and the shared interactive map.
export function buildBarangays(data, { layout, pageHead, filterBar, noMatch, attrs, addIdx, esc, t, ta, href, fmtDate, badge, staleFlag, EN }) {
  const { barangays, sources, viewBox, fort_position } = data;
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
    ${t('map_guide')} ${t('population_credit')} ${credits[2]} · ${t('town_credit')} ${credits[3]} · ${t('fort_credit')} ${credits[4]}.</p>`;
  const tower = `<section class="tower">
    <div><img src="${href('assets/logo-primary.svg')}" width="340" height="340" alt="Kutang San Diego"></div>
    <div><h2>${t('tower_title')}</h2><p>${t('tower_story')}</p><p>${t('tower_treasure')}</p>
    <p class="small">${t('sources')}
      <a href="https://gumaca.gov.ph/kutang-san-diego-recognized-as-a-national-cultural-treasure-by-the-national-museum-of-the-philippines/">${t('municipality')}</a>,
      <a href="${esc(sources[4].url)}">${t('wikidata_location')}</a>,
      <a href="https://www.thebackpackadventures.com/2016/05/quezon-san-diego-de-alcala-fortress.html">${t('backpack_history')}</a></p>
    <p class="small">${badge(data.status)} ${t('guide_date')} ${date(data)}</p>
    </div></section>`;

  // Reuse the actual linked geometry for the raised edge and selected overlay.
  const land = barangays.map(r => `<use href="#shape-${r.psgc}"/>`).join('');
  const layers = [5, 4, 3, 2, 1].map(n => `<use href="#land" class="layer-${n}"/>`).join('');
  const shapes = barangays.map(r => `<a href="${href(path(r))}" aria-label="${esc(r.name)}" data-code="${r.psgc}"${r.poblacion ? ' class="town"' : ''}>
    <path vector-effect="non-scaling-stroke" id="shape-${r.psgc}" d="${esc(r.path)}"/></a>`).join('');
  const list = barangays.map(r => `<li ${attrs(`${r.name} ${r.psgc} ${r.id}`)}>${link(r)}</li>`).join('');

  function map(selected) {
    const options = barangays.map(r => `<option value="${r.psgc}" data-population="${population(r.population_2020)}"${r === selected ? ' selected' : ''}>${esc(r.name)}</option>`).join('');
    return `<section class="map-column" id="map" aria-labelledby="map-heading">
    <div class="map-panel">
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
          <g transform="translate(${fort_position.join(' ')})" class="fort" role="img" aria-label="Kutang San Diego">
            <g><path d="M0 0V-30"/><circle r="4"/>
              <image x="-25" y="-76" width="51" height="48" href="${href('assets/logo-small.svg')}"/>
              <text x="30" y="-42">Kutang San Diego</text>
            </g>
          </g>
        </svg>
        <span class="map-hover" hidden></span>
      </div>
      <div class="legend"><span>${t('town')} (${town.length})</span><span>${t('other_barangays')} (${barangays.length - town.length})</span></div>
      <div id="map-list" tabindex="-1">
        <div class="picker" hidden><label for="brgy">${t('choose_barangay')}</label>
        <select id="brgy">${options}</select></div>
        <details class="map-fallback"><summary>${t('choose_barangay')}</summary><ul class="directory">${list}</ul></details>
      </div>
      <div class="map-card">
        <div aria-live="polite" aria-atomic="true">
          <div class="eyebrow"><span data-town${selected.poblacion ? '' : ' hidden'}>${t('town_label')}</span><span data-other${selected.poblacion ? ' hidden' : ''}>${t('barangay')}</span></div>
          <h3>${esc(selected.name)}</h3><span data-people>${population(selected.population_2020)}</span> ${t('people_2020')}
        </div>
        <a class="button" href="${href(path(selected))}">${t('open_barangay')}</a>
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
        <div><dt>${t('census_2020')}</dt><dd>${population(r.population_2020)}</dd><dd>${population(r.population_2015)} ${t('census_2015')}</dd></div>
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
      body: `<div class="wrap feature">${facts}${map(r)}</div>${r.id === 'barangay-san-diego-poblacion' ? `<div class="wrap">${tower}</div>` : ''}`,
    });
  }
  return { homeMap: map(barangays.find(r => r.id === 'barangay-san-vicente')), tower };
}
