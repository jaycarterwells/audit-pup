#!/usr/bin/env bash
# Developer test: the fast checks to run on every code change (about a minute). One line per check; a check's full
# output is shown only when it fails. GitHub runs the full suite (run_all.sh) on every pull request.
#
#   bash tests/dev_test.sh              all cases
#   bash tests/dev_test.sh baylor       case checks for Baylor only (engine, sweep, steps), the rest as usual
#
# What it covers: ESLint, the writing style rules, the build, the HTML check of the built page, the guide's quoted
# messages and labels against the page, the engine unit tests, each answer key against its sheet (when
# LibreOffice is installed), every case's answer key, steps, and printouts at engine level, the planted-mistake
# sweep, and each step's own PDF through the page (answer key notes included).
cd "$(dirname "$0")/.."
mkdir -p tests/output
CASEARGS=""; [ $# -gt 0 ] && CASEARGS="--case $*"
bad=0
run(){ local name=$1; shift; local start=$SECONDS
  if "$@" > "tests/output/$name.log" 2>&1 && ! grep -qE '^FAIL|SWEEP FAILED' "tests/output/$name.log"; then
    echo "ok   $name ($((SECONDS-start)) s)$(grep -m1 -E '^SWEEP:|engine unit tests run' "tests/output/$name.log" | sed 's/^/ | /')"
  else echo "FAIL $name ($((SECONDS-start)) s)"; sed 's/^/    /' "tests/output/$name.log"; bad=1; fi; }
run lint node tests/lint.js
run style_check node tests/style_check.js
run build bash -c 'cd source && node build_html.js'
run html_check node tests/html_check.js
run guide_check node tests/guide_check.js
run security_check node tests/security_check.js
run release_notes_check node tests/release_notes_check.js
run hints_doc node tests/hints_doc.js
run unit_engine node tests/unit_engine.js
run hint_steps node tests/hint_steps.js
run note_facts node tests/note_facts.js $CASEARGS
if command -v soffice >/dev/null; then
  for d in cases/*/; do c=$(basename "$d"); [ -n "$CASEARGS" ] && [[ " $* " != *" $c "* ]] && continue
    [ -f "$d/answer_key.json" ] || continue
    sheet=$(ls "$d"answer_sheet.* 2>/dev/null | head -1); out="tests/output/sheet-$c"; rm -rf "$out"; mkdir -p "$out"
    run "answer_sheet_$c" bash -c "timeout 120 soffice --headless --convert-to html --outdir '$out' '$sheet' >/dev/null 2>&1 && node source/tools/import_answer_sheet.js '$c' '$out/answer_sheet.html' --check && timeout 120 soffice --headless --convert-to txt:Text --outdir '$out' '$sheet' >/dev/null 2>&1 && node tests/sheet_notes.js '$c' '$out/answer_sheet.txt'"
  done
fi
run engine_cases node tests/engine_cases.js $CASEARGS
run engine_sweep node tests/engine_sweep.js $CASEARGS
run cases_steps node tests/cases_steps.js $CASEARGS
run golden_data node tests/golden_data.js
run compare_golden node tests/compare_golden.js
run compare_counselor node tests/compare_counselor.js
run efile_checks node tests/efile_checks.js
run page_titles node tests/page_titles.js
run library node tests/library.js
echo; [ $bad -eq 0 ] && echo "DEVELOPER TEST PASSED" || echo "DEVELOPER TEST FAILED"
exit $bad
