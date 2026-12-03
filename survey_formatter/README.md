# survey_formatter

A Python version of the Qualtrics export (no image compiling) is in [survey_formatter_py](../survey_formatter_py/README.md).

Turns the choice sets in `Surveys/` into HTML tables for pasting into Qualtrics. Each option cell is one compiled image (icon plus label), so the pasted HTML only holds the table shape.

## Use

1. Compile the images after any change to `Surveys/`, `def/` or `Icons/`, then commit and push `dist/`:

   ```bash
   cd survey_formatter
   npm install
   node build/compile.mjs
   ```

   Options: `--design CHD --block 1 --q 1` compile a subset. Designs on hold (`hold: true` in `shared.js`) are skipped.

2. Run the app from the repo root and open <http://localhost:8000/survey_formatter/>:

   ```bash
   python -m http.server 8000
   ```

3. Pick a survey version, a block tab, then click a question button. The HTML table for that block and question is copied to the clipboard and the button turns green. Paste it into the question's HTML view in Qualtrics.

The copied HTML has the selected block number in the image URLs. Tick the checkbox to use `${e://Field/block}` instead (needs embedded data `block` in the Survey Flow).

## Details

- Row order follows `def/attributes_{chd,old}.json` (VACCINE last). Questions are numbered by ascending set number within a block.
- Image paths: `dist/<design>/b<block>/q<NN>/a<1|2>_<ATTR>.png`. `dist/manifest.json` lists each image's label and icon.
- Images are served from jsDelivr, from the `release` branch (`IMAGE_BASE` in `app.js`). After compiling: commit and push `main`, then run `npm run release` to publish them. Override locally with `?base=/survey_formatter/dist/`.
- The first column font scales with screen width.
- Alt text is `<attribute>: <label>` and is fixed when pasted. Changing an image's file never needs a re-paste (the URL stays the same), but changing a label does.

## Import a block into Qualtrics (instead of pasting)

`npm run export-qualtrics -- --design CHD` writes Qualtrics Advanced Format files to `out_qualtrics/` at the repo root (`--out <folder>` to change): one file per block and one with all blocks. Each run adds an 8-character stamp `<MMDD>_<NNN>` (local date, then that day's run number in the output folder) to every file name, e.g. `CHD_block1_1203_001.txt`, and writes `meta_<stamp>.txt` with the full date and time, the settings (design, blocks, cells, pipe titles, image and icon hosts), the source files with their MD5, the git commit, and the list of output files. Each block has its 12 questions in order, one per page, as single-answer multiple choice with choices "Version 1" and "Version 2". Cells are icon + text by default: the icon (from `Icons/`) and the label as real text, styled to stay readable on phones. Use `--cells image` for the compiled PNG cells instead. Icons load from jsDelivr (`cdn.jsdelivr.net/gh/TimeWz667/HPRU_DCE100Days@main/Icons/`), which caches branch files for up to about 12 hours, so a changed icon can take that long to show. Question IDs are `CHD_b<block>_q<NN>`, so exported data columns match the design.

- Options: `--block 2` (one block only), `--pipe-titles yes` (row titles from embedded data; also writes `CHD_survey_flow_fields_<stamp>.txt`), `--base <URL>` (image host; default jsDelivr `@release`).
- Import: survey editor > Tools > Import/Export > Import Survey, then pick the file.
- Image URLs carry the literal block number, so no `block` embedded data is needed.
- Re-run after any change to `Surveys/`, `def/` or the question layout; the files are generated, do not edit them.

Not yet confirmed in Qualtrics (check on a test survey first): that the HTML table and images survive the import, and whether importing into an existing survey adds the block or replaces content.

## Row titles from embedded data (rename without re-pasting)

Row titles come from `name_display` in `def/*.json`. Tick **Row titles from embedded data** to copy HTML whose titles (and the title part of each alt text) are Qualtrics pipes, `${e://Field/disp_<KEY>}`, instead of fixed text. The preview still shows the names.

1. Click **Show Survey Flow fields**. It lists one `disp_<KEY> = <name_display>` per attribute for the selected version.
2. In Qualtrics, add a **Set Embedded Data** element at the top of the Survey Flow with those fields and values.
3. Paste the questions with the box ticked. Check one question in Preview: an empty row title means a field is missing or misspelt.

To rename an attribute later, change `name_display` in `def/*.json` and the matching value in the Survey Flow. No re-paste or release is needed. `npm run changed` still reports the alt text change; for questions pasted with piped titles, a change only in the title part needs no re-paste.

## iframe version (alternative)

Tick **iframe snippet (needs GitHub Pages)** to copy a one-line `<iframe>` pointing at `q.html` instead of the table. `q.html?design=CHD&block=3&q=7` builds that question live from `Surveys/`, `def/` and `Icons/`. See [HOSTING.md](HOSTING.md) for setup and trade-offs.

## Keeping the pasted HTML up to date

After you paste questions into Qualtrics, record the commit: `npm run changed -- --mark` (then commit `last_pasted.txt`). After later changes, `npm run changed` lists the questions whose alt text changed, so you re-paste only those. It also says which questions only had their images updated (no re-paste; run `npm run release`).

Hosting for the pilot and for full data collection: see [HOSTING.md](HOSTING.md).
