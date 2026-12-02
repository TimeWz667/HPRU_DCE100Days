# survey_formatter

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
