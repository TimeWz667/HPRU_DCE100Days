// DOM-free helpers shared by the browser app (app.js) and the Node image compiler (build/compile.mjs)
// Ported to Python in survey_formatter_py/survey_formatter.py: keep the two in step

export const ICON_BASE = 'https://cdn.jsdelivr.net/gh/TimeWz667/HPRU_DCE100Days@main/Icons/';

// id: output folder name; attrs: attribute definition file whose order sets the table row order
// hold: true => not compiled and not offered in the app for now
export const VERSIONS = [
  { id: 'CHD', label: 'CHD pilot', file: 'Survey_CHD_pilot.csv', attrs: 'attributes_chd.json' },
  { id: 'CHD_nocross', label: 'CHD pilot (no cross)', file: 'Survey_CHD_pilot.csv_nocross.csv', attrs: 'attributes_chd.json', hold: true },
  { id: 'OLD', label: 'OLD pilot', file: 'Survey_OLD_pilot.csv', attrs: 'attributes_old.json' },
  { id: 'OLD_nocross', label: 'OLD pilot (no cross)', file: 'Survey_OLD_pilot.csv_nocross.csv', attrs: 'attributes_old.json', hold: true },
];

export const ACTIVE_VERSIONS = VERSIONS.filter(v => !v.hold);

// icon: name used in Icons/Attr_<icon>_<code>.png
// Row titles come from name_display in def/*.json (see parseDefs), not from here
export const ATTRIBUTES = {
  PHSM: { icon: 'PHSM' },
  DURATION: { icon: 'Duration' },
  VACCINE: { icon: 'Vaccine' },
  INFECTION: { icon: 'Infection' },
  HOSP: { icon: 'Hosp' },
  DEATH: { icon: 'Death' },
  FINANCES: { icon: 'Finances' },
  EDUCATION: { icon: 'Education' },
};

// Attribute definitions (def/*.json) -> row order and row titles.
// name_display is required: it is the row title shown in the form, so keep it to short words that wrap well.
export function parseDefs(defs, file = 'attribute definitions') {
  const order = [], titles = {};
  for (const a of defs) {
    if (!a.name_short) throw new Error(`${file}: an attribute has no name_short`);
    if (typeof a.name_display !== 'string' || !a.name_display.trim()) throw new Error(`${file}: ${a.name_short} has no name_display`);
    if (!ATTRIBUTES[a.name_short]) throw new Error(`${file}: ${a.name_short} has no icon entry in ATTRIBUTES (shared.js)`);
    order.push(a.name_short);
    titles[a.name_short] = a.name_display.trim();
  }
  return { order, titles };
}

// Set each cell label from the level text in def/*.json, looked up by its code (<KEY>_C).
// The CSV's own label columns are written when the design is generated, so they go stale when a level
// is reworded in the JSON. The codes are the design; the JSON is the wording.
export function applyLevels(rows, defs, file = 'attribute definitions') {
  for (const a of defs) {
    const key = a.name_short;
    const texts = Object.fromEntries((a.levels ?? []).map(lv => [String(lv.value), lv.text]));
    for (const r of rows) {
      const code = r[`${key}_C`];
      if (code === undefined) continue;
      if (!(code in texts)) throw new Error(`${file}: ${key} has no level with value ${code} (block ${r.Block}, ${r.Set}, ${r.Alt})`);
      r[key] = texts[code];
    }
  }
  return rows;
}

export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(v => v !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows;
  return { header, rows: body.map(r => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? '').trim()]))) };
}

const setNumber = s => parseInt(s.replace(/\D/g, ''), 10);

// { block: [ {alt1: row, alt2: row}, ... ] } with sets ordered numerically; question n = index + 1
export function groupByBlock(rows) {
  const blocks = {};
  for (const r of rows) {
    const sets = (blocks[r.Block] ??= {});
    (sets[r.Set] ??= {})[r.Alt] = r;
  }
  return Object.fromEntries(Object.entries(blocks).map(([b, sets]) => [
    b,
    Object.keys(sets).sort((a, c) => setNumber(a) - setNumber(c)).map(s => sets[s]),
  ]));
}

// Positional path of a compiled attribute image, relative to the Pages root
export function imagePath(id, block, n, alt, key) {
  return `${id}/b${block}/q${String(n).padStart(2, '0')}/a${alt}_${key}.png`;
}

// Alt text of a compiled cell image; also recorded in dist/manifest.json to detect when pasted HTML is out of date
export const altText = (title, label) => `${title}: ${label}`;

// Row titles as Qualtrics embedded data, so they can be renamed in the Survey Flow without re-pasting.
// Field names: disp_<name_short>, e.g. disp_PHSM.
export const titleField = key => `disp_${key}`;
export const titlePipe = key => `\${e://Field/${titleField(key)}}`;

// ---- Question HTML (used by the app and by build/export-qualtrics.mjs) ----

const CELL = 'border: 1px solid rgb(204, 204, 204); padding: 8px;';
// First column: font scales with the viewport (inline styles cannot use media queries) and long words wrap
const CELL_FIRST = 'border: 1px solid rgb(204, 204, 204); padding: 8px 4px; font-size: clamp(11px, 3.4vw, 16px); overflow-wrap: break-word; hyphens: auto;';

const escapeAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Icon + text cells (icon image and label as real text). Sized for phones, matching q.css:
// icon at 42% of the cell (at most 110 px), label centred in a font that scales with the screen and wraps.
const CELL_TEXT = 'border: 1px solid rgb(204, 204, 204); padding: 6px 4px; text-align: center; vertical-align: middle;';
const ICON_STYLE = 'display: block; width: 42%; max-width: 110px; height: auto; margin: 0 auto 4px;';
const LABEL_STYLE = 'font-size: clamp(13px, 4vw, 16px); line-height: 1.3; overflow-wrap: break-word; hyphens: auto;';

function renderLegacyCell(key, row) {
  const code = row[`${key}_C`];
  const img = code === undefined || code === ''
    ? ''
    : `<img src="${ICON_BASE}Attr_${ATTRIBUTES[key].icon}_${code}.png" alt="" style="${ICON_STYLE}">\n\t\t\t\t`;
  return `\t\t\t\t<td style="${CELL_TEXT}">
\t\t\t\t<div>${img}<div style="${LABEL_STYLE}">${row[key]}</div>
\t\t\t\t</div>
\t\t\t\t</td>`;
}

// Row title: the name_display text, or its embedded-data pipe when titles are set in the Survey Flow
const titleFor = (key, titles, titlePipes) => (titlePipes ? titlePipe(key) : titles[key]);

// alt text carries the same label that is drawn into the image
function renderImageCell(key, n, altNo, row, o) {
  const src = o.imageBase + imagePath(o.versionId, o.block, n, altNo, key);
  const alt = escapeAttr(altText(titleFor(key, o.titles, o.titlePipes), row[key]));
  return `				<td style="${CELL}">
				<img src="${src}" alt="${alt}" style="width: 95%; display: block; margin: 0 auto;">
				</td>`;
}

// HTML of one choice question (a table of the two versions). Options:
//   versionId, block (number or pipe written into image URLs), imageBase, order, titles (from parseDefs),
//   legacy (icon + text cells instead of compiled images), titlePipes (row titles as embedded-data pipes)
export function questionHtml(n, set, o) {
  const legacy = o.legacy ?? false, titlePipes = o.titlePipes ?? false;
  const rows = o.order.map(key => `\t\t\t<tr>
\t\t\t\t<td style="${CELL_FIRST}">${titleFor(key, o.titles, titlePipes)}</td>
${legacy ? renderLegacyCell(key, set.alt1) : renderImageCell(key, n, 1, set.alt1, o)}
${legacy ? renderLegacyCell(key, set.alt2) : renderImageCell(key, n, 2, set.alt2, o)}
\t\t\t</tr>`).join('\n');
  return `<div>
<h4>Question: ${n}</h4>

<table style="width: 100%;${legacy ? ' table-layout: fixed;' : ''} border-collapse: collapse; border: 1px solid rgb(204, 204, 204); font-family: Arial, sans-serif;">
\t<colgroup>
\t\t<col style="width: 26%;">
\t\t<col style="width: 37%;">
\t\t<col style="width: 37%;">
\t</colgroup>
\t<thead>
\t\t<tr style="background-color: rgb(242, 242, 242);">
\t\t\t<th style="${CELL_FIRST} text-align: left;">Attribute</th>
\t\t\t<th style="${CELL} text-align: left;">Version 1</th>
\t\t\t<th style="${CELL} text-align: left;">Version 2</th>
\t\t</tr>
\t</thead>
\t<tbody>
${rows}
\t</tbody>
</table>
Which version would you choose?
</div>`;
}
