# Slide outline — public health experts, 10 minutes

Audience: public health experts (not statisticians) — keep technical
language light, lead with what each result means for interpreting the
DCE, not the mechanics of getting there. ~9 slides, roughly one minute
each plus a buffer for questions.

## 1. Title

"Using simulated data to stress-test our DCE survey design and analysis"
— presenter, date, one-line framing: before fielding the real survey, we
built a synthetic population and simulated respondents to check the
design and modelling choices hold up.

## 2. Why simulate first?

- A discrete choice experiment (DCE) commits to a design and a set of
  modelling assumptions before real data exists.
- Simulating a synthetic population, then simulating plausible survey
  responses, lets us test the design and the analysis pipeline against
  data whose "true" properties we control — before spending real
  fieldwork budget.
- What this talk covers: which duration modelling assumptions were
  tested, whether the sample size can tell them apart, and whether the
  fitted model behaves the way theory predicts.

## 3. The survey design in brief

- Attributes: public health measures (PHM), vaccine availability,
  duration, economic impact, infection risk, mortality, education impact.
- Respondents choose between two policy packages — a standard DCE choice
  task, no assumption baked in about how any attribute affects choice.
- Duration (3/6/9 months) is the attribute of greatest current interest:
  several plausible ways it could affect people's choices, not just one.

## 4. Seven ways duration could matter (variants A–G)

Show a table or simple diagram of the seven behavioural hypotheses tested,
in plain language, e.g.:

| Variant | Idea |
|---|---|
| A | No assumed pattern — just "3 vs 6 vs 9 months" |
| B | A steady cost per extra month |
| C | Longer hurts more under stricter measures |
| D | A vaccine promised later is worth less now |
| E | Economic damage builds up the longer measures run |
| F | People differ in how fast they fatigue |
| G | Fatigue accelerates the longer strict measures run |

Key message: we don't assume which of these is right — we fit all seven
and let the data (once real) distinguish them.

## 5. Can our sample size actually tell these apart?

- Before trusting any one variant, ask: with a sample this size, can we
  even pin down the coefficients precisely, or are we chasing noise?
- Show posterior uncertainty for a couple of key coefficients (width of
  the credible interval) as a concrete illustration of "how precisely do
  we know this?" rather than a p-value.
- Headline finding to report here: the economic-impact coefficients
  (businesses closed 20%/40%) come out with an unstable sign depending on
  which duration variant is fitted — a sign of a coefficient this sample
  cannot yet pin down confidently, unlike the public-health-measure and
  health-outcome coefficients, which are stable and precisely estimated
  across every variant tested.
- Message to the audience: sample size adequacy isn't a single yes/no —
  it can differ attribute by attribute.

## 6. A second check: does the fitted model behave sensibly?

- Precision isn't enough — a precisely estimated model can still get the
  direction of an effect wrong.
- Introduce "direction tests": before trusting a fitted model, check it
  reproduces patterns we'd expect from basic behavioural theory.
- Three tested comparisons (plain language, no formulas):
  1. A successful lockdown (good outcome) vs an uncontrolled outbreak
     under weak measures (bad outcome) — does a vaccine help in both
     cases? Does a long lockdown wear people down more than weak
     measures would?
  2. The same good outcome achieved two ways — strict measures vs weak
     measures — does fatigue set in under the strict measures? Does the
     economic cost of strict measures pull against their benefit?
  3. Across all seven duration variants: do the shared parts of the model
     (that should behave identically regardless of the duration
     assumption) actually agree with each other?

## 7. What the direction tests found

- Show the bar-plot grid (or a simplified version of it) as the visual
  anchor for this slide.
- Headline results, in plain language:
  - Vaccine availability makes policies more attractive in every
    scenario tested — as expected.
  - Fatigue and "strict measures wear people down over time" show up
    clearly, but only in the variants built to allow it — a reminder
    that a model can only show a pattern it was given room to capture.
  - The economic-cost coefficients are the one place the model disagrees
    with itself across variants (echoing slide 5) — worth flagging as a
    priority for the real fieldwork sample size.

## 8. What this means for the live survey

- The design and the seven duration hypotheses are shown to behave as
  intended on simulated data — no red flags in how the choice model
  interprets PHM, vaccine, health outcomes or duration itself.
- One concrete design implication: consider oversampling or a design
  adjustment to sharpen precision on the economic-impact attribute
  specifically, since it's the weakest link identified so far.
- This is a check of the design and analysis pipeline, not a preview of
  real results — every number shown today comes from simulated, not
  real, respondents.

## 9. Questions / discussion

Prompt: "Which of the seven duration stories matches what you'd expect
from the public's response to a long-running set of measures?" — invites
domain expertise on which variant(s) to prioritise once real data lands.

---

## Notes for the presenter

- Keep slides 4 and 7 visual (table / bar chart) — they carry the most
  content per minute for a non-technical audience.
- Slide 5's power/precision framing should stay qualitative
  ("wide/narrow", "stable/unstable") rather than presenting raw credible
  intervals or coefficient tables, which will read as noise to this
  audience.
- Everything under "headline finding"/"headline results" above reflects
  what has actually been run and found in this project so far
  (`scripts_LLM_gen/direction_test_report.md`); no additional formal
  power analysis (e.g. simulation-based power curves) has been run yet —
  if the talk needs a firmer power statement, that analysis should be
  done before this slide is finalised.
