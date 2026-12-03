# HPRU_DCE100Days

Survey design for the discrete choice experiment (DCE) for the 100 Days Mission: attributes, choice-set design, and the tables loaded into Qualtrics.

Analysis lives in [HPRU_DCE100Days_analysis](https://github.com/TimeWz667/HPRU_DCE100Days_analysis).

## How the two repos relate

```
HPRU_DCE100Days (design)  ──fetch, pinned──▶  HPRU_DCE100Days_analysis
  def/, Surveys/                                design/  (read-only copy)
```

| | This repo (design) | Analysis repo |
| --- | --- | --- |
| Owns | Attribute definitions, choice-set designs, icons, Qualtrics formatter | Response data, models, results, outputs for simulations |
| Depends on | Nothing in the analysis repo | Design files, at a pinned version |

Dependency runs one way: analysis depends on design, never the reverse. Code here must not read from, link to or wait on the analysis repo, and response data never comes here (this repo is public).

## What the analysis repo uses from here

The analysis repo fetches these files with its `R/fetch_design.R`. Treat their paths and columns as a contract: renaming, moving or changing the format of one means updating that script too.

- `def/attributes_chd.json`, `def/attributes_old.json`
- `Surveys/` choice-set designs: `Survey_{CHD,OLD}_*`, `Blocks_*`, `full_surveys_prepilot*.csv`, `test_surveys.csv`
- `.claude/skills/read-design/` (`SKILL.md`, `read_design.R`): how to read and check the design

To release a design version for analysis, tag it (for example `design-pilot-v1`). The analysis repo pins to that tag.

## Layout

| Path | Contents |
| --- | --- |
| `def/` | Attribute definitions and levels: `attributes_chd.json`, `attributes_old.json` (in use) and `attributes_template.json` (template; see below) |
| `Scripts/` | Choice-set design scripts (`idefix`) |
| `Surveys/` | Design outputs written by `Scripts/` |
| `Icons/` | Attribute icons |
| `.claude/skills/` | Claude Code skills: `read-design` (read and check the design) and `compose-survey-form` (build Qualtrics questions) |
| `survey_formatter/` | Builds the Qualtrics tables and images; see its [README](survey_formatter/README.md) and [HOSTING.md](survey_formatter/HOSTING.md) |
| `survey_formatter_py/` | Python version of the Qualtrics export and question HTML (same output, no image compiling); see its [README](survey_formatter_py/README.md) |

Live survey links use this repo's name (jsDelivr on the `release` branch for images and on `main` for icons, and GitHub Pages). Do not rename the repo or rewrite its history.

## Attribute template

`def/attributes_template.json` is the reference format for attribute definitions. It is not used by any active survey version. Copy it to start a new `def/attributes_<version>.json`, then keep only the attributes that version shows, in display order. Fields are described in the `read-design` skill.

Every attribute needs `name_display`: it is the row title in the survey form and the start of each image's alt text. Use short words that wrap well on a phone, e.g. `Hospital admissions`, not `Hospitalisation per day`. `name` is the full descriptive name and is not shown. The pre-pilot script `Scripts/1_1_choiceset_design_pilot.R` still reads it.

## Study stage

- [x] Think aloud, round 1
- [x] Think aloud, round 2
- [ ] Pilot 100 cases
- [ ] Pilot analysis
- [ ] Data collection
- [ ] Full analysis
