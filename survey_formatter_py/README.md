# survey_formatter_py

Python version of the [Node formatter](../survey_formatter/README.md). It writes the Qualtrics files and question HTML, byte for byte the same as the Node scripts. Python 3.8 or later, standard library only.

It does not compile the cell images (`dist/`); use `npm run compile` in `survey_formatter/` for those.

Run from the repo root.

The choice sets (which level codes go in each question) come from `Surveys/*.csv`. The wording comes from `def/*.json`: row titles from `name_display`, and cell labels from `levels[].text`, looked up by the CSV's `<KEY>_C` code. So a reworded level in the JSON shows on the next run without regenerating the CSV; the CSV's own label columns are ignored.

## Qualtrics import files

```bash
python survey_formatter_py/export_qualtrics.py --design CHD
python survey_formatter_py/export_qualtrics.py --design OLD
```

Same as `npm run export-qualtrics`: writes `<design>_block<N>_<stamp>.txt` and `<design>_all_blocks_<stamp>.txt` (Advanced Format) to `out_qualtrics/` at the repo root. Each run adds an 8-character stamp `<MMDD>_<NNN>` (local date, then that day's run number in the output folder) to every file name, e.g. `CHD_block1_1203_001.txt`, and writes `meta_<stamp>.txt` with the full date and time, the settings (design, blocks, cells, pipe titles, image and icon hosts), the source files with their MD5, the git commit, and the list of output files. Node and Python runs share the run number when they write to the same folder; apart from the stamp, the `created` and `tool` lines, their files are identical.

| Option | Meaning |
| --- | --- |
| `--design` | `CHD` or `OLD` (also `CHD_nocross`, `OLD_nocross`) |
| `--block N` | Only block N |
| `--cells text\|image` | `text` (default): icon and label as separate image and text, styled for phones. `image`: compiled PNG cells |
| `--pipe-titles yes` | Row titles as embedded-data pipes; also writes `<design>_survey_flow_fields_<stamp>.txt` with the fields to set in the Survey Flow |
| `--base URL` | Image host for `--cells image` (default: jsDelivr, `release` branch) |
| `--out DIR` | Output folder instead of `out_qualtrics/` |

Import in Qualtrics: survey editor > Tools > Import/Export > Import Survey, then choose the `.txt` file.

## One question's HTML

```bash
python survey_formatter_py/question_html.py --design CHD --block 1 --q 3 > q3.html
```

Prints the HTML the browser app copies, for pasting into the question's HTML view. Takes `--cells`, `--pipe-titles` and `--base` as above, and `--embed-block yes` to put `${e://Field/block}` in image URLs instead of the block number.

## Files

| File | Contents |
| --- | --- |
| `survey_formatter.py` | Port of `survey_formatter/shared.js`: versions, attribute icons, CSV and definition reading, question HTML |
| `export_qualtrics.py` | Port of `survey_formatter/build/export-qualtrics.mjs` |
| `question_html.py` | One question's HTML, as the app copies it |

Keep this folder in step with the Node formatter: a change to `shared.js` (styles, icon host, versions, attributes) needs the same change in `survey_formatter.py`. To check they match, export with both and compare the files.
