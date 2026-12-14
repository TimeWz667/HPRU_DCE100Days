"""Write the choice questions as Qualtrics Advanced Format TXT (Python version of build/export-qualtrics.mjs).

One file per block plus one with all blocks, in out_qualtrics/ at the repo root (or --out <folder>).
Each run is stamped <MMDD>_<NNN> (local date, then that day's run number in the output folder), so
file names are e.g. CHD_block1_1203_001.txt, and meta_<stamp>.txt records the settings and sources.
Usage: python survey_formatter_py/export_qualtrics.py --design CHD [--block 1] [--cells text|image]
                                                      [--pipe-titles yes] [--base <image base URL>] [--out <folder>]
--cells text (default): icon and label as separate image and text, styled for phones; image: one compiled PNG per cell
Import in Qualtrics: survey editor > Tools > Import/Export > Import Survey, choose the .txt file.
"""
import hashlib
import json
import platform
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

from survey_formatter import (ICON_BASE, IMAGE_BASE, ROOT, apply_levels, find_version, group_by_block, parse_args,
                              parse_csv, parse_defs, question_html, title_field, truthy)



def one_line(html):
    """Advanced Format reads the question text up to the next [[tag]], so keep the HTML on one line."""
    html = re.sub(r'>\s+<', '><', html)
    return re.sub(r'\s*\n\s*', ' ', html).strip()


def block_text(version, block, sets, order, titles, legacy, title_pipes, image_base):
    questions = []
    for i, choice_set in enumerate(sets):
        n = i + 1
        html = question_html(n, choice_set, version['id'], block, order, titles,
                             legacy=legacy, title_pipes=title_pipes, image_base=image_base)
        questions.append('\n'.join([
            '[[Question:MC:SingleAnswer:Horizontal]]',
            f"[[ID:{version['id']}_b{block}_q{n:02d}]]",
            one_line(html),
            '',
            '[[Choices]]',
            'Version 1',
            'Version 2',
        ]))
    return f"[[Block:{version['label']} - block {block}]]\n\n" + '\n\n[[PageBreak]]\n\n'.join(questions) + '\n'


def git(*args):
    try:
        r = subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
        return r.stdout.strip() if r.returncode == 0 else None
    except OSError:
        return None


def main(argv):
    args = parse_args(argv)
    version = find_version(args.get('design'))
    title_pipes = truthy(args.get('pipe-titles'))
    image_base = args.get('base') or IMAGE_BASE
    cells = args.get('cells') or 'text'
    if cells not in ('text', 'image'):
        raise SystemExit('--cells must be text or image')
    legacy = cells == 'text'
    out = Path(args['out']).resolve() if args.get('out') else ROOT / 'out_qualtrics'

    # Read bytes and decode, so line endings are kept as on disk (same text and MD5 as the Node script)
    csv_rel, defs_rel = f"Surveys/{version['file']}", f"def/{version['attrs']}"
    csv_bytes, defs_bytes = (ROOT / csv_rel).read_bytes(), (ROOT / defs_rel).read_bytes()
    _, rows = parse_csv(csv_bytes.decode('utf-8'))
    defs = json.loads(defs_bytes.decode('utf-8'))
    order, titles = parse_defs(defs, version['attrs'])
    apply_levels(rows, defs, version['attrs'])  # labels from def/*.json, not the CSV's label columns
    blocks = group_by_block(rows)

    # Run stamp
    now = datetime.now().astimezone()
    created = now.isoformat(timespec='seconds')
    out.mkdir(parents=True, exist_ok=True)
    day = f'{now:%m%d}'
    meta_re = re.compile(rf'^meta_{day}_(\d{{3}})\.txt$')
    seq = max((int(m.group(1)) for m in (meta_re.match(p.name) for p in out.iterdir()) if m), default=0) + 1
    if seq > 999:
        raise SystemExit(f'Over 999 runs on {day} in {out}')
    stamp = f'{day}_{seq:03d}'

    written = []

    def write(name, text):
        with open(out / name, 'w', encoding='utf-8', newline='') as f:
            f.write(text)
        written.append(name)

    exported, parts = [], []
    for block, sets in blocks.items():
        if args.get('block') and args['block'] != block:
            continue
        text = block_text(version, block, sets, order, titles, legacy, title_pipes, image_base)
        parts.append(text)
        exported.append((block, len(sets)))
        write(f"{version['id']}_block{block}_{stamp}.txt", f'[[AdvancedFormat]]\n\n{text}')
    if not exported:
        raise SystemExit(f"No block {args.get('block')}; blocks are {', '.join(blocks)}")
    if not args.get('block'):
        write(f"{version['id']}_all_blocks_{stamp}.txt", '[[AdvancedFormat]]\n\n' + '\n'.join(parts))
    if title_pipes:
        write(f"{version['id']}_survey_flow_fields_{stamp}.txt",
              '\n'.join(f'{title_field(k)} = {titles[k]}' for k in order) + '\n')

    # Meta file: settings, sources and outputs of this run
    commit = git('rev-parse', 'HEAD')
    dirty = 'unknown' if commit is None else ('yes' if git('status', '--porcelain', '--', csv_rel, defs_rel) else 'no')
    meta = [
        f'stamp: {stamp}',
        f'created: {created}',
        f'tool: python {platform.python_version()}, survey_formatter_py/export_qualtrics.py',
        f"git_commit: {commit or 'unknown'}",
        f'sources_uncommitted: {dirty}',
        f"design: {version['id']} ({version['label']})",
        f'choice_sets: {csv_rel} (md5 {hashlib.md5(csv_bytes).hexdigest()})',
        f'attributes: {defs_rel} (md5 {hashlib.md5(defs_bytes).hexdigest()})',
        f"blocks: {', '.join(b for b, _ in exported)}",
        f"questions_per_block: {', '.join(f'{b}={n}' for b, n in exported)}",
        f'cells: {cells}',
        f"pipe_titles: {'yes' if title_pipes else 'no'}",
        f'icon_base: {ICON_BASE}',
        f"image_base: {image_base}{' (not used with cells text)' if legacy else ''}",
        f"row_order: {', '.join(order)}",
        'row_titles:',
        *(f'  {k} = {titles[k]}' for k in order),
        'outputs:',
        *(f'  {f}' for f in written),
        '',
    ]
    write(f'meta_{stamp}.txt', '\n'.join(meta))

    for name in written:
        p = out / name
        try:
            print(p.relative_to(ROOT).as_posix())
        except ValueError:
            print(p)


if __name__ == '__main__':
    main(sys.argv[1:])
