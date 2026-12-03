---
name: read-design
description: Read and check the DCE survey design (attribute definitions in def/*.json and choice sets in Surveys/*.csv). Use when loading the design for analysis, checking a regenerated design, or explaining what a block, set, question or level code means.
---

# Read the survey design

The design repo (`TimeWz667/HPRU_DCE100Days`) owns the design. The analysis repo fetches this skill and `read_design.R` into its own `.claude/skills/read-design/`, and the design files into `design/`, with `R/fetch_design.R`. Never edit the fetched copies; change them in the design repo.

## Files

| File | What it is |
| --- | --- |
| `def/attributes_chd.json` | Attributes and levels, CHD version |
| `def/attributes_old.json` | Attributes and levels, OLD version |
| `def/attributes_template.json` | Template: all attributes and levels in the reference format. Not used by active versions; start new versions from it |
| `Surveys/Survey_{CHD,OLD}_pilot.csv` | Pilot choice sets, with cross-alternative constraints (in use) |
| `Surveys/Survey_{CHD,OLD}_pilot.csv_nocross.csv` | Same, without cross-alternative constraints (on hold) |
| `Surveys/Survey_*_Blocks_*.rdata` | `idefix::Blocks()` output (`blks`): dummy-coded design matrices per block |
| `Surveys/full_surveys_prepilot*.csv`, `Blocks_prepilot*.rdata` | Pre-pilot design (Legacy) |
| `Surveys/test_surveys.csv` | Early long-format test file (`Feature` = all attributes in one string). Not used by current code |

Written by `Scripts/1_1_*`, `2_1_*` (CHD) and `2_2_*` (OLD), using `idefix::Modfed` with 48 sets, 2 alternatives, 4 blocks.

## Attribute definitions (`def/*.json`)

An array, one object per attribute, in display order:

```json
{"name": "Public health measures", "name_short": "PHSM", "name_display": "Measure",
 "levels": [{"value": 0, "text": "Basic measures"}, ...]}
```

- `name_short` is the column key in the choice-set CSVs.
- `value` is the level code: an ordinal index (PHSM 0/1/2, VACCINE 0/1, FINANCES 0/1/2) or the quantity itself (DURATION months, INFECTION %, HOSP and DEATH per day, EDUCATION in 25).
- `text` is the exact label shown to respondents.
- `name_display` is required. It is the row title in the survey form (and the start of each image's alt text), so use short words that wrap well, e.g. `Hospital admissions`, not `Hospitalisation per day`. `name` is the full descriptive name and is not shown in the form. `read_attributes()` stops if `name_display` is missing.
- Array order sets the row order of the question table.

## Choice sets (`Surveys/Survey_*.csv`)

One row per alternative. Columns: `Block`, `Set`, `Alt`, then for each attribute `KEY` (label) and `KEY_C` (level value).

- `Block`: 1 to 4. Each respondent sees one block.
- `Set`: `setN`, numbered across the whole design, not within a block.
- `Alt`: `alt1` or `alt2` (shown as Version 1 and Version 2).
- Question number = position of the set within its block, sets sorted by N. This matches the order in Qualtrics and in `survey_formatter`. Each block has 12 questions.
- `KEY_C` must equal a `value` in the definitions, and `KEY` must equal that level's `text`.

## Reading in R

```r
source(".claude/skills/read-design/read_design.R")   # path is the same in both repos
attrs <- read_attributes("def/attributes_chd.json")
cs    <- read_choice_sets("Surveys/Survey_CHD_pilot.csv", attrs)  # adds set_no, alt_no, question
check_design(cs, attrs)    # stops with a list of mismatches
long  <- design_long(cs, attrs)  # one row per block x question x alt x attribute
```

In the analysis repo, prefix paths with `design/` (e.g. `here::here("design", "Surveys", "Survey_CHD_pilot.csv")`).

Always run `check_design()` after regenerating a design or before fitting a model on a new one.

## Legacy

The pre-pilot files (`full_surveys_prepilot*.csv`) do not match `def/attributes_template.json`: they use older labels (e.g. `Available`, `90%`). Copies fetched before the typo fix also spell `FINANCES` as `FINANACES`. `check_design()` reports these. Read them with `read_choice_sets()` without `check_design()`, and use the `_C` columns rather than labels.
