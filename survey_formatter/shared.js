// DOM-free helpers shared by the browser app (app.js) and the Node image compiler (build/compile.mjs)

export const ICON_BASE = 'https://raw.githubusercontent.com/TimeWz667/HPRU_DCE100Days/refs/heads/main/Icons/';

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
