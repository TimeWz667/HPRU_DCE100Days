"""Write the choice questions as Qualtrics Advanced Format TXT (Python version of build/export-qualtrics.mjs).

One file per block plus one with all blocks, in out_qualtrics/ at the repo root (or --out <folder>).
Usage: python survey_formatter_py/export_qualtrics.py --design CHD [--block 1] [--cells text|image]
                                                      [--pipe-titles yes] [--base <image base URL>] [--out <folder>]
--cells text (default): icon and label as separate image and text, styled for phones; image: one compiled PNG per cell
Import in Qualtrics: survey editor > Tools > Import/Export > Import Survey, choose the .txt file.
"""
import re
import sys
from pathlib import Path

from survey_formatter import (IMAGE_BASE, ROOT, find_version, group_by_block, load_design, parse_args,
                              question_html, title_field, truthy)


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


def main(argv):
    args = parse_args(argv)
    version = find_version(args.get('design'))
    title_pipes = truthy(args.get('pipe-titles'))
    image_base = args.get('base') or IMAGE_BASE
    cells = args.get('cells') or 'text'
    if cells not in ('text', 'image'):
        raise SystemExit('--cells must be text or image')
    out = Path(args['out']).resolve() if args.get('out') else ROOT / 'out_qualtrics'

    rows, order, titles = load_design(version)
    blocks = group_by_block(rows)

    def write(name, text):
        path = out / name
        with open(path, 'w', encoding='utf-8', newline='') as f:
            f.write(text)
        written.append(path)

    out.mkdir(parents=True, exist_ok=True)
    written, parts = [], []
    for block, sets in blocks.items():
        if args.get('block') and args['block'] != block:
            continue
        text = block_text(version, block, sets, order, titles, cells == 'text', title_pipes, image_base)
        parts.append(text)
        write(f"{version['id']}_block{block}.txt", f'[[AdvancedFormat]]\n\n{text}')
    if not args.get('block'):
        write(f"{version['id']}_all_blocks.txt", '[[AdvancedFormat]]\n\n' + '\n'.join(parts))
    if title_pipes:
        write(f"{version['id']}_survey_flow_fields.txt",
              '\n'.join(f'{title_field(k)} = {titles[k]}' for k in order) + '\n')
    for p in written:
        try:
            print(p.relative_to(ROOT).as_posix())
        except ValueError:
            print(p)


if __name__ == '__main__':
    main(sys.argv[1:])
