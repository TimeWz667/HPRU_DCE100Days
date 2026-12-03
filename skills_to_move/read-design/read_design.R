# Read the DCE survey design: attribute definitions (def/*.json) and
# choice sets (Surveys/*.csv). Owned by the design repo
# (TimeWz667/HPRU_DCE100Days); the analysis repo fetches this file with
# R/fetch_design.R and must not edit its copy.
#
# Usage:
#   source("read_design.R")   # or the fetched copy under design/
#   attrs <- read_attributes("def/attributes_chd.json")
#   cs    <- read_choice_sets("Surveys/Survey_CHD_pilot.csv", attrs)
#   check_design(cs, attrs)   # stops on any mismatch
#
# Needs: jsonlite. Returns base data.frames (work with tibbles too).

# One row per attribute level, in definition order.
# Columns: attr_order, name_short, name, name_display, level_order, value, text
read_attributes <- function(path) {
  defs <- jsonlite::read_json(path)
  rows <- lapply(seq_along(defs), function(i) {
    a <- defs[[i]]
    disp <- a$name_display
    if (is.null(disp) || !nzchar(trimws(disp)))
      stop(path, ": ", a$name_short, " has no name_display (required: it is the row title in the form)")
    data.frame(
      attr_order = i,
      name_short = a$name_short,
      name = a$name,
      name_display = disp,
      level_order = seq_along(a$levels),
      value = vapply(a$levels, function(l) as.numeric(l$value), numeric(1)),
      text = vapply(a$levels, function(l) l$text, character(1)),
      stringsAsFactors = FALSE
    )
  })
  do.call(rbind, rows)
}

# Choice sets in wide form: one row per alternative, as in the CSV, plus
#   question: position of the set within its block (sets sorted by number),
#             the order the formatter shows them in Qualtrics
#   alt_no:   1 or 2
# For each attribute KEY the CSV holds the label (KEY) and the level value (KEY_C).
# attrs (optional): if given, KEY_C columns are converted to numeric.
read_choice_sets <- function(path, attrs = NULL) {
  cs <- utils::read.csv(path, stringsAsFactors = FALSE, check.names = FALSE,
                        strip.white = TRUE)
  need <- c("Block", "Set", "Alt")
  if (!all(need %in% names(cs))) stop(path, ": needs columns ", paste(need, collapse = ", "))
  cs$set_no <- as.integer(gsub("\\D", "", cs$Set))
  cs$alt_no <- as.integer(gsub("\\D", "", cs$Alt))
  cs <- cs[order(cs$Block, cs$set_no, cs$alt_no), ]
  cs$question <- stats::ave(cs$set_no, cs$Block,
                            FUN = function(s) match(s, sort(unique(s))))
  if (!is.null(attrs)) {
    for (k in intersect(paste0(unique(attrs$name_short), "_C"), names(cs))) {
      cs[[k]] <- as.numeric(cs[[k]])
    }
  }
  rownames(cs) <- NULL
  cs
}

# Long form: one row per block x question x alternative x attribute,
# with labels and values joined to the attribute definitions.
design_long <- function(cs, attrs) {
  keys <- unique(attrs$name_short)
  keys <- keys[keys %in% names(cs)]
  out <- do.call(rbind, lapply(keys, function(k) {
    data.frame(
      Block = cs$Block, Set = cs$Set, question = cs$question, alt_no = cs$alt_no,
      name_short = k, text = cs[[k]], value = as.numeric(cs[[paste0(k, "_C")]]),
      stringsAsFactors = FALSE
    )
  }))
  out <- merge(out, unique(attrs[, c("name_short", "attr_order")]), by = "name_short")
  out[order(out$Block, out$question, out$alt_no, out$attr_order), ]
}

# Stop if the choice sets and the attribute definitions disagree:
# missing columns, unknown attributes, labels that do not match the value,
# or sets that are not exactly alt1 + alt2.
check_design <- function(cs, attrs) {
  problems <- character(0)
  keys <- unique(attrs$name_short)
  for (k in keys) {
    if (!k %in% names(cs)) problems <- c(problems, sprintf("missing column %s", k))
    if (!paste0(k, "_C") %in% names(cs)) problems <- c(problems, sprintf("missing column %s_C", k))
  }
  fixed <- c("Block", "Set", "Alt", "set_no", "alt_no", "question")
  extra <- setdiff(sub("_C$", "", setdiff(names(cs), fixed)), keys)
  if (length(extra)) problems <- c(problems, sprintf("columns not in definitions: %s", paste(unique(extra), collapse = ", ")))
  for (k in intersect(keys, names(cs))) {
    ck <- paste0(k, "_C")
    if (!ck %in% names(cs)) next
    lv <- attrs[attrs$name_short == k, ]
    i <- match(as.numeric(cs[[ck]]), lv$value)
    bad_value <- is.na(i)
    bad_text <- !bad_value & cs[[k]] != lv$text[i]
    if (any(bad_value)) problems <- c(problems, sprintf("%s: %d rows with a value not in definitions", k, sum(bad_value)))
    if (any(bad_text)) problems <- c(problems, sprintf("%s: %d rows whose label does not match its value (e.g. '%s')",
                                                      k, sum(bad_text), cs[[k]][which(bad_text)[1]]))
  }
  alts <- tapply(cs$alt_no, paste(cs$Block, cs$Set), function(a) paste(sort(a), collapse = ","))
  if (any(alts != "1,2")) problems <- c(problems, sprintf("%d sets without exactly alt1 and alt2", sum(alts != "1,2")))
  if (length(problems)) stop("Design check failed:\n- ", paste(problems, collapse = "\n- "), call. = FALSE)
  invisible(TRUE)
}
