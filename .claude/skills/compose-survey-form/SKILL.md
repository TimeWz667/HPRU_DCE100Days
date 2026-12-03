---
name: compose-survey-form
description: Compose the DCE choice questions for Qualtrics from the design (attributes, choice sets, icons) with survey_formatter. Use when building or updating question tables, adding a survey version or attribute, publishing images, or checking which questions need re-pasting.
---

# Compose survey forms for Qualtrics

Questions are built by `survey_formatter/` from `def/`, `Surveys/` and `Icons/`. Its [README](../../../survey_formatter/README.md) and [HOSTING.md](../../../survey_formatter/HOSTING.md) are the reference; this skill is the procedure.

Respondent-facing steps (`npm run release`, pasting into Qualtrics, freezing `release`) need the owner's explicit go-ahead. Everything else can be done and shown for review.

## How a question is built

- One question = one set: a table with a row per attribute (order from `def/attributes_{chd,old}.json`) and two columns, Version 1 (`alt1`) and Version 2 (`alt2`), then "Which version would you choose?".
- Question N of block B = the Nth set of block B, sets sorted by set number (see the `read-design` skill).
- Each cell is one compiled PNG (icon + label): `survey_formatter/dist/<VERSION>/b<B>/q<NN>/a<1|2>_<KEY>.png`. Alt text is `<title>: <label>`.
- Row titles come from `name_display` in `def/*.json` (required; the formatter stops if it is missing). Keep them to short words that wrap on a phone, e.g. `Hospital admissions` rather than `Hospitalisation per day`.
- Icon names come from `ATTRIBUTES` in `survey_formatter/shared.js`. Icons are `Icons/Attr_<icon>_<value>.png`, where `<value>` is the level's `value`.
- Survey versions come from `VERSIONS` in `shared.js` (`id`, CSV `file`, `attrs` JSON, `hold`).

## Procedure

1. Check the design first: `check_design()` from the `read-design` skill on every active version. Fix the design, not the formatter, if it fails.
2. Make sure every level has an icon: for each attribute `KEY` in use and each level `value`, `Icons/Attr_<ATTRIBUTES[KEY].icon>_<value>.png` must exist.
3. Compile images:
   ```bash
   cd survey_formatter && npm install && node build/compile.mjs
   # subset: node build/compile.mjs --design CHD --block 1 --q 1
   ```
4. Preview: from the repo root run `python -m http.server 8000`, open `http://localhost:8000/survey_formatter/?base=/survey_formatter/dist/`, pick version and block, click a question to copy its HTML. Check one question per block against the CSV.
5. Commit `dist/` with the design change on a branch and open a pull request.
6. After approval: push `main`, then `npm run release` (moves `release`, purges jsDelivr).
7. After pasting into Qualtrics: `npm run changed -- --mark` and commit `last_pasted.txt`. Later, `npm run changed` lists questions whose labels changed (re-paste) versus images only (release, no re-paste).

## Adding a survey version or attribute

- New version: copy `def/attributes_template.json` to `def/attributes_<version>.json` and keep the attributes that version shows, in display order. Add a `VERSIONS` entry in `shared.js` (set `hold: true` until ready), with its CSV under `Surveys/`.
- New attribute: add it (with `name_display`) to `def/attributes_template.json` and the version files that use it, add an `ATTRIBUTES` entry (`icon`) in `shared.js`, and add `Icons/Attr_<icon>_<value>.png` for every level.
- Changing a level label or a `name_display` changes the alt text, so affected questions must be re-pasted. Changing only an icon does not.

## Importing instead of pasting

`npm run export-qualtrics -- --design CHD` writes Advanced Format TXT files (one per block, plus all blocks) to `out_qualtrics/` (the Python version in `survey_formatter_py/` writes the same files), for Tools > Import/Export > Import Survey. Question IDs are `<VERSION>_b<B>_q<NN>`. Cells default to icon + text (icon from `Icons/`, label as real text, sized for phones); `--cells image` uses the compiled PNGs. Add `--pipe-titles yes` for embedded-data row titles. The question HTML is the same as the app's copy (`questionHtml()` in `shared.js`). Check a trial import before relying on it.

## Embedding options

- Image table (default): the copied HTML points at jsDelivr `@release`. Tick the block checkbox to use `${e://Field/block}` (needs embedded data `block` in the Survey Flow).
- Piped row titles (recommended before launch): tick "Row titles from embedded data". Titles become `${e://Field/disp_<KEY>}`; set those fields once in the Survey Flow ("Show Survey Flow fields" lists them from `name_display`). Renaming then needs only the Survey Flow value and `def/*.json`, no re-paste. See the formatter README.
- iframe: tick "iframe snippet" to copy a one-line `<iframe>` to `q.html` on GitHub Pages. See HOSTING.md for trade-offs.
- Full data collection: move images to the Qualtrics graphics library once the design is frozen (HOSTING.md).

## Do not

- Rename the repo or rewrite history: live links use the repo name.
- Edit `dist/` by hand or edit the `release` branch directly.
- Put respondent data in this repo (it is public).
