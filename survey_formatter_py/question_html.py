"""Print the HTML of one question, as the browser app copies it, for pasting into Qualtrics.

Usage: python survey_formatter_py/question_html.py --design CHD --block 1 --q 1 [--cells text|image] [--pipe-titles yes]
       [--embed-block yes]
--cells text (default): icon + text cells; image: compiled PNG cells.
--embed-block yes: image URLs use ${e://Field/block} instead of the block number (one question for all blocks).
"""
import sys

from survey_formatter import (IMAGE_BASE, find_version, group_by_block, load_design, parse_args, question_html,
                              truthy)


def main(argv):
    args = parse_args(argv)
    version = find_version(args.get('design'))
    cells = args.get('cells') or 'text'
    if cells not in ('text', 'image'):
        raise SystemExit('--cells must be text or image')
    rows, order, titles = load_design(version)
    blocks = group_by_block(rows)
    block = args.get('block') or next(iter(blocks))
    if block not in blocks:
        raise SystemExit(f"--block must be one of: {', '.join(blocks)}")
    sets = blocks[block]
    n = int(args.get('q') or 1)
    if not 1 <= n <= len(sets):
        raise SystemExit(f'--q must be 1 to {len(sets)}')
    url_block = '${e://Field/block}' if truthy(args.get('embed-block')) else block
    sys.stdout.write(question_html(n, sets[n - 1], version['id'], url_block, order, titles,
                                   legacy=cells == 'text', title_pipes=truthy(args.get('pipe-titles')),
                                   image_base=args.get('base') or IMAGE_BASE) + '\n')


if __name__ == '__main__':
    main(sys.argv[1:])
