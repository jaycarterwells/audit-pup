#!/usr/bin/env bash
# Documentation test: the checks for a documentation-only check-in on a dev branch (Carter, November 30). When a change
# touches only documents (docs/, the guides and their pictures, README.md, CLAUDE.md), the code checks of dev_test.sh can
# be skipped; these still run. Pull requests to main always run the full suite (run_all.sh): there is no exception for main.
#
#   bash tests/doc_test.sh
#
# It refuses to run when the check-in (commits not yet pushed, and changes not yet committed) touches anything but
# documents, so code never skips its checks.
# What it covers: the writing style rules, the build (the Users Guide is built into the page), the guides against the
# page (bold phrases, headings, pictures, version line), the release notes format, and the security scan of every file
# for secrets, email addresses and names.
cd "$(dirname "$0")/.."
mkdir -p tests/output
# the check-in: commits not yet pushed to this branch on GitHub, and changes not yet committed
base=$(git rev-parse -q --verify '@{upstream}' 2>/dev/null || git rev-parse origin/main)
others=$( { git diff --name-only "$base"...HEAD; git diff --name-only HEAD; git ls-files --others --exclude-standard; } | sort -u |
  grep -v -E '^(docs/|README\.md$|CLAUDE\.md$)' )
if [ -n "$others" ]; then echo "Not a documentation-only change; run tests/dev_test.sh. Changed outside the documents:"; echo "$others" | sed 's/^/  /'; exit 1; fi
bad=0
run(){ local name=$1; shift; local start=$SECONDS
  if "$@" > "tests/output/$name.log" 2>&1 && ! grep -qE '^FAIL' "tests/output/$name.log"; then echo "ok   $name ($((SECONDS-start)) s)"
  else echo "FAIL $name ($((SECONDS-start)) s)"; sed 's/^/    /' "tests/output/$name.log"; bad=1; fi; }
run style_check node tests/style_check.js
run build bash -c 'cd source && node build_html.js'
run guide_check node tests/guide_check.js
run release_notes_check node tests/release_notes_check.js
run security_files node tests/security_check.js --files
echo
if [ $bad -eq 0 ]; then echo "DOCUMENTATION TEST PASSED"; else echo "DOCUMENTATION TEST FAILED"; exit 1; fi
