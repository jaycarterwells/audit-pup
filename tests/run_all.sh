#!/usr/bin/env bash
# Runs every Audit Pup test against the current build. Build first: cd ../source && node build_html.js
# Each script ends with a failure exit code when any of its checks fails; this script fails if any script does.
# Output is one line per script; the full output of a script is shown only when it fails.
cd "$(dirname "$0")"
[ -f ../source/tax-aide-quinn-checker.html ] || { echo "No build found. Run: cd source && npm install && node build_html.js"; exit 1; }
mkdir -p output
bad=0
for t in lint style_check html_check guide_check security_check release_notes_check hints_doc verify3 verify4 verify7 verify8 update_check notes_carry verify9 storage_upgrade verify10 verify11 repro2 verify6 a11y_check webkit_check unit_engine hint_steps note_facts engine_parity engine_cases engine_sweep golden_data compare_golden compare_counselor efile_checks page_titles library instructor_mode review_aids cases_steps cases_switch case_pick file_picker cases_matrix; do
  start=$SECONDS
  timeout 900 node "$t.js" > "output/$t.log" 2>&1; code=$?
  if [ $code -ne 0 ] || grep -qE '^FAIL|SOME CASES FAILED|SWEEP FAILED|ERROR MESSAGE SHOWN' "output/$t.log"; then
    echo "FAIL $t ($((SECONDS-start)) s)"; sed 's/^/    /' "output/$t.log"; bad=1
  elif grep -q "^SKIPPED" "output/$t.log"; then
    echo "skip $t: $(grep -m1 "^SKIPPED" "output/$t.log" | cut -c10-80)"
  else
    echo "ok   $t ($((SECONDS-start)) s)$(grep -m1 "^SWEEP:" "output/$t.log" | sed "s/^/ | /")"
  fi
done
echo; [ $bad -eq 0 ] && echo "ALL TESTS PASSED" || echo "SOME TESTS FAILED"
exit $bad
