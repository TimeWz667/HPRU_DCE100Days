"""Python port of survey_formatter/shared.js: reads the design and builds question HTML.

Standard library only. Output matches the Node formatter byte for byte, so either can be used.
Keep the two in step: a change to shared.js needs the same change here.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

ICON_BASE = 'https://cdn.jsdelivr.net/gh/TimeWz667/HPRU_DCE100Days@main/Icons/'
# Same image host as the app's copied HTML (jsDelivr serving the release branch)
IMAGE_BASE = 'https://cdn.jsdelivr.net/gh/TimeWz667/HPRU_DCE100Days@release/survey_formatter/dist/'

# id: output name; attrs: attribute definition file whose order sets the table row order
# hold: True => not offered for now
VERSIONS = [
    {'id': 'CHD', 'label': 'CHD pilot', 'file': 'Survey_CHD_pilot.csv', 'attrs': 'attributes_chd.json'},
    {'id': 'CHD_nocross', 'label': 'CHD pilot (no cross)', 'file': 'Survey_CHD_pilot.csv_nocross.csv', 'attrs': 'attributes_chd.json', 'hold': True},
    {'id': 'OLD', 'label': 'OLD pilot', 'file': 'Survey_OLD_pilot.csv', 'attrs': 'attributes_old.json'},
    {'id': 'OLD_nocross', 'label': 'OLD pilot (no cross)', 'file': 'Survey_OLD_pilot.csv_nocross.csv', 'attrs': 'attributes_old.json', 'hold': True},
]
ACTIVE_VERSIONS = [v for v in VERSIONS if not v.get('hold')]

# icon: name used in Icons/Attr_<icon>_<code>.png. Row titles come from name_display in def/*.json.
ATTRIBUTES = {
    'PHSM': {'icon': 'PHSM'},
    'DURATION': {'icon': 'Duration'},
    'VACCINE': {'icon': 'Vaccine'},
    'INFECTION': {'icon': 'Infection'},
    'HOSP': {'icon': 'Hosp'},
    'DEATH': {'icon': 'Death'},
    'FINANCES': {'icon': 'Finances'},
    'EDUCATION': {'icon': 'Education'},
}


def find_version(version_id):
    for v in VERSIONS:
        if v['id'] == version_id:
            return v
    raise SystemExit(f"Give --design, one of: {', '.join(v['id'] for v in VERSIONS)}")


def parse_defs(defs, file='attribute definitions'):
    """def/*.json -> (row order, row titles). name_display is required: it is the row title."""
    order, titles = [], {}
    for a in defs:
        key = a.get('name_short')
        if not key:
            raise ValueError(f'{file}: an attribute has no name_short')
        disp = a.get('name_display')
        if not isinstance(disp, str) or not disp.strip():
            raise ValueError(f'{file}: {key} has no name_display')
        if key not in ATTRIBUTES:
            raise ValueError(f'{file}: {key} has no icon entry in ATTRIBUTES')
        order.append(key)
        titles[key] = disp.strip()
    return order, titles


def apply_levels(rows, defs, file='attribute definitions'):
    """Set each cell label from the level text in def/*.json, looked up by its code (<KEY>_C).

    The CSV's own label columns are written when the design is generated, so they go stale when a level
    is reworded in the JSON. The codes are the design; the JSON is the wording.
    """
    for a in defs:
        key = a['name_short']
        texts = {str(lv['value']): lv['text'] for lv in a.get('levels', [])}
        for r in rows:
            code = r.get(f'{key}_C')
            if code is None:
                continue
            if code not in texts:
                raise ValueError(f'{file}: {key} has no level with value {code} (block {r["Block"]}, {r["Set"]}, {r["Alt"]})')
            r[key] = texts[code]
    return rows


def parse_csv(text):
    """Same rules as shared.js parseCsv: blank lines skipped, values trimmed, header kept as is."""
    rows, row, field, quoted = [], [], '', False
    i, n = 0, len(text)
    while i < n:
        c = text[i]
        if quoted:
            if c == '"' and i + 1 < n and text[i + 1] == '"':
                field += '"'
                i += 1
            elif c == '"':
                quoted = False
            else:
                field += c
        elif c == '"':
            quoted = True
        elif c == ',':
            row.append(field)
            field = ''
        elif c in '\n\r':
            if c == '\r' and i + 1 < n and text[i + 1] == '\n':
                i += 1
            row.append(field)
            field = ''
            if any(v != '' for v in row):
                rows.append(row)
            row = []
        else:
            field += c
        i += 1
    if field != '' or row:
        row.append(field)
        rows.append(row)
    header, body = rows[0], rows[1:]
    return header, [{h: (r[j] if j < len(r) else '').strip() for j, h in enumerate(header)} for r in body]


def _js_key_order(keys):
    """Key order of a JavaScript object: integer-like keys ascending, then the rest in insertion order."""
    ints = [k for k in keys if re.fullmatch(r'0|[1-9]\d*', k)]
    return sorted(ints, key=int) + [k for k in keys if k not in ints]


def _set_number(s):
    return int(re.sub(r'\D', '', s))


def group_by_block(rows):
    """{block: [{'alt1': row, 'alt2': row}, ...]} with sets in numeric order; question n = index + 1."""
    blocks = {}
    for r in rows:
        blocks.setdefault(r['Block'], {}).setdefault(r['Set'], {})[r['Alt']] = r
    out = {}
    for b in _js_key_order(list(blocks)):
        sets = blocks[b]
        out[b] = [sets[s] for s in sorted(_js_key_order(list(sets)), key=_set_number)]
    return out


def load_design(version):
    _, rows = parse_csv((ROOT / 'Surveys' / version['file']).read_text(encoding='utf-8'))
    defs = json.loads((ROOT / 'def' / version['attrs']).read_text(encoding='utf-8'))
    order, titles = parse_defs(defs, version['attrs'])
    apply_levels(rows, defs, version['attrs'])
    return rows, order, titles


def image_path(version_id, block, n, alt, key):
    """Positional path of a compiled attribute image, relative to dist/."""
    return f'{version_id}/b{block}/q{n:02d}/a{alt}_{key}.png'


def alt_text(title, label):
    return f'{title}: {label}'


# Row titles as Qualtrics embedded data, so they can be renamed in the Survey Flow without re-importing.
def title_field(key):
    return f'disp_{key}'


def title_pipe(key):
    return '${e://Field/' + title_field(key) + '}'


# ---- Question HTML ----

CELL = 'border: 1px solid rgb(204, 204, 204); padding: 8px;'
CELL_FIRST = 'border: 1px solid rgb(204, 204, 204); padding: 8px 4px; font-size: clamp(11px, 3.4vw, 16px); overflow-wrap: break-word; hyphens: auto;'
# Icon + text cells, sized for phones (icon at 42% of the cell, at most 110 px; label wraps)
CELL_TEXT = 'border: 1px solid rgb(204, 204, 204); padding: 6px 4px; text-align: center; vertical-align: middle;'
ICON_STYLE = 'display: block; width: 42%; max-width: 110px; height: auto; margin: 0 auto 4px;'
LABEL_STYLE = 'font-size: clamp(13px, 4vw, 16px); line-height: 1.3; overflow-wrap: break-word; hyphens: auto;'


def _escape_attr(s):
    return s.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')


def _title_for(key, titles, title_pipes):
    return title_pipe(key) if title_pipes else titles[key]


def _legacy_cell(key, row):
    code = row.get(f'{key}_C')
    img = '' if not code else (
        f'<img src="{ICON_BASE}Attr_{ATTRIBUTES[key]["icon"]}_{code}.png" alt="" style="{ICON_STYLE}">\n\t\t\t\t')
    return (f'\t\t\t\t<td style="{CELL_TEXT}">\n'
            f'\t\t\t\t<div>{img}<div style="{LABEL_STYLE}">{row[key]}</div>\n'
            f'\t\t\t\t</div>\n'
            f'\t\t\t\t</td>')


def _image_cell(key, n, alt_no, row, o):
    src = o['image_base'] + image_path(o['version_id'], o['block'], n, alt_no, key)
    alt = _escape_attr(alt_text(_title_for(key, o['titles'], o['title_pipes']), row[key]))
    return (f'\t\t\t\t<td style="{CELL}">\n'
            f'\t\t\t\t<img src="{src}" alt="{alt}" style="width: 95%; display: block; margin: 0 auto;">\n'
            f'\t\t\t\t</td>')


def question_html(n, choice_set, version_id, block, order, titles,
                  legacy=False, title_pipes=False, image_base=IMAGE_BASE):
    """HTML of one choice question: a table of the two versions.

    legacy: icon + text cells instead of compiled images. title_pipes: row titles as embedded-data pipes.
    """
    o = {'version_id': version_id, 'block': block, 'image_base': image_base,
         'titles': titles, 'title_pipes': title_pipes}
    a1, a2 = choice_set['alt1'], choice_set['alt2']
    rows = '\n'.join(
        f'\t\t\t<tr>\n'
        f'\t\t\t\t<td style="{CELL_FIRST}">{_title_for(key, titles, title_pipes)}</td>\n'
        f'{_legacy_cell(key, a1) if legacy else _image_cell(key, n, 1, a1, o)}\n'
        f'{_legacy_cell(key, a2) if legacy else _image_cell(key, n, 2, a2, o)}\n'
        f'\t\t\t</tr>'
        for key in order)
    fixed = ' table-layout: fixed;' if legacy else ''
    return (f'<div>\n<h4>Question: {n}</h4>\n\n'
            f'<table style="width: 100%;{fixed} border-collapse: collapse; border: 1px solid rgb(204, 204, 204); font-family: Arial, sans-serif;">\n'
            f'\t<colgroup>\n\t\t<col style="width: 26%;">\n\t\t<col style="width: 37%;">\n\t\t<col style="width: 37%;">\n\t</colgroup>\n'
            f'\t<thead>\n'
            f'\t\t<tr style="background-color: rgb(242, 242, 242);">\n'
            f'\t\t\t<th style="{CELL_FIRST} text-align: left;">Attribute</th>\n'
            f'\t\t\t<th style="{CELL} text-align: left;">Version 1</th>\n'
            f'\t\t\t<th style="{CELL} text-align: left;">Version 2</th>\n'
            f'\t\t</tr>\n'
            f'\t</thead>\n'
            f'\t<tbody>\n{rows}\n\t</tbody>\n'
            f'</table>\nWhich version would you choose?\n</div>')


def parse_args(argv):
    """--key value pairs, as in the Node scripts."""
    return {a[2:]: (argv[i + 1] if i + 1 < len(argv) else None)
            for i, a in enumerate(argv) if a.startswith('--')}


def truthy(value):
    return str(value).lower() in ('yes', 'true', '1')
