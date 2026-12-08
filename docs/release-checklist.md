# Audit Pup: Release Checklist and Backlog

Audit Pup (El Dorado Tax-Aide Case Checker) is a single HTML file that grades a counselor's TaxSlayer PDF for one step of a training case against that case's answer key. This page lists what must happen before each new release, the version rules, and the known gaps we have chosen to accept for now. The release notes for every version are one list, `docs/release-notes.md`: counselors see it under the Version button, and each GitHub Release gets its version's section from it.

## Where things live (all in this repository)

| Path | What it is |
| --- | --- |
| `docs/users-guide.md` | The Users Guide, built into the page. Must match the page exactly. |
| `docs/instructor-guide.md` | The Instructor Guide, read on GitHub. Must match Instructor mode. |
| `docs/release-checklist.md` | This page. |
| `CLAUDE.md` | Working rules and design decisions for Claude sessions. |
| `source/` | `audit-pup-template.html` (the page), `engine.js` (the reading engine), `cases/*.js` (each case's lines, hints, steps, notes), `tools/import_answer_sheet.js`, `build_html.js`, `VERSION`, `package.json`, `assets/` (built-in fonts and dog drawings), `art/` (the original dog drawings, for new crops). |
| `cases/quinn/`, `cases/baylor/`, `cases/graham/`, `cases/parks/`, `cases/kent/` | The correct TaxSlayer PDF for each step of each case. The tests read these. Parks and Kent also keep `<Case>_Golden.pdf`, the instructors' final Quality Review printout. |
| `.github/workflows/tests.yml` | Runs the build and every test on each pull request and push to main. |
| `.github/workflows/release.yml` | After the tests pass on main, tags a new version and publishes its GitHub Release. |
| `docs/test-plan.md` | How testing works today, and the work still to do (Part 6). |
| `tests/` | Test scripts, `run_all.sh`, `fixtures/` (Quinn PDFs with forms added or removed, and `fixtures/storage/`, the saved progress each released version left in the browser), and `mockdog.jpg` (a stand-in reward photo). Results and screenshots go to `tests/output/`, which is not committed. |

The live site is https://jaycarterwells.github.io/audit-pup/. The release workflow builds the page from each release tag and deploys it to GitHub Pages, with `version.json` beside it, so the site always shows the latest release, not unreleased changes on `main`. From 0.17.0 an open page or a downloaded copy asks for `version.json` and tells the counselor when a newer version is out. Each release is tagged `v<version>`.

## Running the tests

```
cd source
npm install
npx playwright install chromium   # only if Playwright says its browser is missing
node build_html.js
npm run dev-test                  # the fast developer test, about 45 seconds
npm test                          # the full suite, tests/run_all.sh, about 5 minutes
```

`run_all.sh` runs every script below, prints one line per test, and shows a script's full output only when it fails. Every script ends with a failure exit code when any check fails, so nothing needs a read by eye. The full run takes about 5 minutes. GitHub Actions runs the same suite on every pull request (see `docs/test-plan.md`).

## Release checklist

0. **GitHub checks.** The "tests" check on the release pull request is green. It runs everything below except the real-device checks.
0a. **Security check.** `security_check.js` passes (it runs in the developer test and on every pull request). A change to the page's Content Security Policy, a new outside address, or a new npm advisory needs a security review first: say what changes and why, and get Carter's approval.
1. **Planted-mistake sweep.** `engine_sweep.js` changes one printed number at a time in every step PDF of every case and confirms each checked line is read from exactly its own spot on the form, a $1 error fails, a blanked line fails, and $5 planted in a line whose answer is blank fails. Required result: "SWEEP OK". Quinn and Baylor: 9,026 planted mistakes, 0 missed.
2. **Step and file matrix.** `engine_cases.js`, for every case: every printout checked against every step at engine level. A step's own printout (or one with the same return) passes; any other printout fails or shows the wrong-step warning. `cases_matrix.js` checks a sample of pairs through the page with no on-screen error, and `engine_parity.js` proves the page reads every PDF exactly as the engine tests do. `verify7.js` also checks the warning's suggested steps and its button.
2a. **Each step and case switching.** `cases_steps.js`: every step of every case passes with its own PDF, with only the student's own items left, and the longest PDF checks in time on a slowed processor. `cases_switch.js`: progress is kept per case, TS Note boxes are per step where `case.json` says so, and Start over clears only the case picked.
3. **Added and removed forms.** `verify3.js` with the fixture PDFs, in a viewer that blocks background workers. Extra forms are ignored; a missing checked form shows "Form missing."
4. **Notes and manual items.** `verify3.js` (exact Quinn scores, N1, N2, N3 entries, NN checkbox) and `verify4.js` (bar colors, reward online and offline, pinned frame).
5. **Look and dogs.** `verify11.js`: drop box and button name the step, Zeke's guide messages, Zion, Bailey, and Zeke (with titles) match red, yellow, and green, the Approved! reward, built-in fonts load, a 19-step trail wraps onto 2 rows (11 or more paws a row) with no sideways scroll, and no paw burst when reduced motion is on.
6. **Startup and damaged copies.** `repro2.js`: scripts blocked, file cut off in three places (made fresh from the current build), file dropped outside the box, older Safari file reading.
7. **Same file reused, and the wrong-step warning.** `verify7.js`: a file that passed one step and is checked again for a later step shows the same-file warning; retries, corrections, and earlier steps do not. The wrong-step warning names the right steps and its button checks against the step it names.
8. **What's new panel.** `verify8.js`: Version button, "New" tag, panel opens and closes, fits a Chromebook screen.
9. **Saved progress.** `verify9.js`: progress, worksheet entries, TS Note box, and same-file memory survive closing and reopening; Start over clears them; a browser that refuses storage still checks and says progress is not saved. `storage_upgrade.js`: the saved progress left by every released version (`tests/fixtures/storage/`) loads in the new page with nothing lost.
10. **Moving to the next step.** `verify10.js`: a confirmed step selects the next unfinished step, clears the old file, and Zeke's bubble names it (the results hold no next-step button); failures, warnings, and unfinished manual items do not advance; a finished case says so.
11. **Chromebook sizes and speed.** `verify6.js` at 1366x768 with 100%, 125%, and 150% zoom and a slowed processor. Required result: no sideways scrolling, pinned frame stays at the top and stays a modest share of the screen, the largest PDF checks in a few seconds.
12. **Real devices (Carter does these himself).** Open the build on a managed Tax-Aide Chromebook and on a Mac (Chrome and Safari) and check one step end to end. On the Chromebook, also sign out and back in to confirm saved progress survives. GitHub already runs the main paths in WebKit (`webkit_check.js`) and an accessibility scan (`a11y_check.js`); the real Mac with Safari is still the check for Safari itself.
13. **Guide matches the code.** Update `docs/users-guide.md` for every change counselors can see: steps, buttons, labels, statuses, colors, dog titles, and the exact wording of every message in "If something goes wrong." `guide_check.js` fails when a bold phrase in the guide is not in the page; still read the guide against the built page for anything it cannot see (layout, colors, what happens when). Carter does not edit the guide separately.
14. **Version and release notes.** From the release after 1.1.0, split each section into `#### For Counselors` and `#### For Instructors` lists (Carter, December 8; the build refuses an item in neither). Set the new version in `source/VERSION` using the rules below, and add a matching section at the top of `docs/release-notes.md`, written for counselors. Each bug fix under Fixed is a title of 3 to 5 words, every word capitalized, then `Symptom:`, `Cause:`, and `Fix:` lines: short, each sentence starting with a capital letter, facts about the code only, no blame and no names (the file's introduction shows the layout). The build refuses to run if the version has no release notes, or if a heading in the file is not one it knows.
15. **Build locally (optional).** In `source/`, `node build_html.js` writes `tax-aide-quinn-checker.html` to look at. Nothing is copied into the repository: GitHub builds the page at release time.
16. **Draft, then publish (only with Carter's explicit approval).** Merging to main with a new version makes a draft GitHub Release, never a live one. Carter reads the notes in `docs/release-notes.md` on the dev branch and edits them there (the GitHub edit link, or ask Claude), before he approves the merge. The draft gets that version's section, and a later change to the file on main updates a waiting draft. Carter then clicks Publish release, which tags the commit, deploys it, sets the release's notes from the file on main again (an edit made in the draft itself would not be in the page, so it is replaced), and checks the live site: the new version number and one step of every case. Before that: commit the version, release notes, guide, and any source, test, or case changes together on a branch and open a pull request. When the "tests" check is green and Carter approves, merge it (the ruleset on `main` blocks the merge until the check is green). Do not tag by hand. If the live check fails, read its log under Actions, release.
16a. **PDF guides for emails.** Publishing also makes PDF copies of both guides (`source/tools/guide_pdf.js`), attaches them to the GitHub Release (`Audit-Pup-Users-Guide-<version>.pdf`, `Audit-Pup-Instructor-Guide-<version>.pdf`), and puts them on the live site, always for the newest version: https://jaycarterwells.github.io/audit-pup/users-guide.pdf and https://jaycarterwells.github.io/audit-pup/instructor-guide.pdf. Give Carter both links after each publish.
17. **Deploy an older release again (only if needed).** Actions, release, Run workflow, and enter the tag (for example `v0.14.0`).
18. **Keep a record of the new version's saved progress.** After the release is live, run `git show v<version>:index.html > /tmp/page.html` (or save the live page) and `node tests/make_storage_fixture.js /tmp/page.html <version>`, and commit `tests/fixtures/storage/<version>.json` in the next pull request. Every later release must then load it (`storage_upgrade.js`).
19. **The guides.** The build puts `docs/users-guide.md` into the page's Guide window (`source/guide_html.js`), pictures included, so every release carries its own guide. After a change to anything a picture shows, retake the pictures with `source/tools/guide_shots.js` and look at each one. The Instructor Guide, `docs/instructor-guide.md`, is read on GitHub. The guide is public with the page, so it names no contact details beyond Carter's first name (testers find the rest on their instructor contact list).

## Adding a new case

1. Add the correct TaxSlayer PDF for each step under `cases/<case>/` (`<Case>_Sec_<step>.pdf`), and the answer sheet as `cases/<case>/answer_sheet.doc`.
1a. Make the answer key from the sheet, never by typing: convert it with `soffice --headless --convert-to html`, then run `node source/tools/import_answer_sheet.js <case> <sheet.html>`. It writes `cases/<case>/answer_key.json` and stops on any row it cannot place. It reads Form 1040 lines (and "checked" cells as checkboxes), Schedules 1, 2, 3, and A (any spacing, or "Sch A" with "Line 1"), Form 8880, a CA 540 section, a CA 3514 section, and "CA Adj, side N" rows as Schedule CA (540) lines; step columns may be named like "R2"; an amount in parentheses is negative.
1b. Compare every printout with every answer key column before writing code (the way Graham was checked) and list any disagreement for the case owner. Ask the case author once, with the full list. Then handle each finding: a corrected file is coming: `case.json` "awaiting" with the lines it gets wrong (the tests allow exactly those lines, and the release workflow will not release while anything is awaited). The author confirms a printout is wrong and none will come: `case.json` "printoutErrors" (same test treatment; does not block a release); or use another step's printout when the values are the same (`pdf` and `pdfWhy`). The author confirms a sheet value is wrong: `cases/<case>/answer_sheet_corrections.json` (step, line, the sheet's value, the confirmed value, and why), applied by the import tool, which stops if the sheet stops saying that value. Record each confirmation where it is used.
2. Add `cases/<case>/case.json` (copy Baylor's as the pattern): the PDF for each step, the items left for the student at each step, steps with identical returns, steps with their own TS Note box, and the speed limit. No new test script is needed: every generic test and the planted-mistake sweep pick up the new case.
3. Decide for every answer key note whether it is a one-time check (`carry:false`) or checked again at every later step (`carry:true`): only notes read from the PDF that stay in the return may be `true`. `engine_cases.js` proves every later correct printout has each `true` note.
3b. Write every hint and note from the answer key, never from memory: a hint that names steps names every step where the key changes its line (`hint_steps.js`), notes are copied in full (`sheet_notes.js` compares every number with the sheet), and a note's facts are exact, never a range (`note_facts.js`).
3a. Add `source/cases/<case>.js` with the case's lines, steps (expected values from `expectedFromKey(ANSWER_KEYS.<case>)`), notes, and one teaching hint per line (see `source/cases/baylor.js` as the pattern). Have Carter approve the hints.
4. Run `bash tests/dev_test.sh <case>` while working, then `bash tests/run_all.sh`. `cases_steps.js` also fails if `case.json` and the page list different steps.
4a. Add the instructors' golden file as `cases/<case>/<Case>_Golden.pdf` and run `node source/tools/golden_data.js`, so Instructor mode can compare students' returns for the case. `golden_data.js` and `compare_golden.js` then cover it.
5. This is a MINOR version.

## Version rules (semantic versioning, MAJOR.MINOR.PATCH)

* **PATCH** (0.13.0 to 0.13.1): fixes and corrections, such as a bug, a wrong answer key value, or hint wording.
* **MINOR** (0.13.0 to 0.14.0): additions that do not disrupt anyone, such as a new case, a new check, or a new feature.
* **MAJOR** (1.x to 2.0.0): changes that break how people use it, such as dropping a supported browser or removing a case.
* Versions starting with 0 were beta. Version 1.0.0 (November 2026) is the first general release.
* Each part counts up on its own, so 0.10.0 ("zero point ten") comes after 0.9.0.
* Changes to the README alone do not need a new Audit Pup version. The counselor guide is built into the page, so a guide change reaches counselors only with a new version (a PATCH).

## Saved progress: how it works

Audit Pup saves each case's progress in the browser's local storage, under the key `auditpup.progress.v1.<case>`. It holds each step's latest result (Done, Fix, or To finish, with score, time, and file name), the N3 worksheet entries, the NN checkbox, and the same-file fingerprints. Nothing is sent anywhere. Progress on the live site is kept separately from progress in a downloaded copy of the file. Cookies were not used because they are meant for sending data to a web server with every request, hold only about 4 KB, and are often refused for files opened from the computer. If the storage format ever changes, the `v1` in the key changes so old records are not misread.

In Chrome Guest mode or an Incognito window, saving works while the window is open and is erased when it closes, without any warning. The "not saving progress" message appears only when the browser refuses storage outright.

## Known exposures (accepted for now)

* **Mistakes on lines the answer key does not check.** Audit Pup only verifies the lines and notes in the answer key. An error that does not change any checked line (for example a wrong W-2 Medicare box) will pass. Possible future fix: compare every amount on the main forms and the W-2 summary page against the correct PDF for that step, shown as warnings that hold back the dog but do not change the score.
* **Self-reported items.** The N3 worksheet totals and the NN TS Note checkbox rely on the student's honesty. TaxSlayer does not print TS Notes in the return PDF.
* **Steps with identical answers.** Steps B and D, and Steps E and F, have the same expected values by design, so their PDFs cannot be told apart. The same-file warning covers the common case of reusing the earlier step's PDF.
* **Saved progress stays on one browser and computer.** It is erased if the counselor clears browsing data, and may be erased at sign-out on a Chromebook set up to wipe local data.
* **Public answer keys.** The live site and repository are public, so anyone can see the answer key values and the correct step PDFs. Accepted because the data is fabricated and students already receive the answer keys.

## Decided not to do

* Comparing repeated copies of the same form within one PDF. TaxSlayer is trusted to print a repeated form identically.
* Extra labeling of self-reported items. The checkbox wording already makes this clear.
* A button that picks the newest PDF in Downloads by itself (tried December 1). A web page can read a folder only after the person picks it, and Chrome refuses to let a page pick the Downloads folder itself. A subfolder would mean extra setup on every Chromebook and a change to where Chrome saves, so Choose PDF, which opens in Downloads, stays the way.

## Browser requirements

* Chrome (Chromebook, Mac, Windows): current versions work.
* Safari on Mac: version 15 or newer (2021). Older Safari shows the steps but cannot read PDFs; Audit Pup says so and suggests updating or using Chrome.
* A downloaded copy must be opened in a browser, not in an email, Google Drive, or Quick Look preview. If it is shown in a preview, a red "Audit Pup did not start" message explains how to open it.
* The reward dog photo needs internet (Dog API at dog.ceo). Checking works offline once the page is open; the dog drawings and fonts are built into the file.

## Planned

* Add the live site link to the D23 bookmark import file.

## Appendix: beta issue log

* **Mac tester, early November 2026.** Step list empty in Safari and Chrome; dropping a PDF opened it in the browser. Cause: the page's script never ran (file shown in a preview with scripts blocked, or a cut-off copy). Fix (in 0.9.0): "did not start" message, incomplete-copy detection, drop anywhere on the page, older-Safari file reading, and an accurate message for Safari older than 15.
* **Hosting, November 4, 2026.** Version 0.11.0 published to GitHub Pages with a counselor guide at `docs/users-guide.md`.
* **Auto-advance, November 5, 2026.** While building 0.12.0, clearing the old file after a passed step broke the same-file memory. Caught by `verify10.js`, fixed before release. Test scripts now fail on any on-screen error message.
* **New look, November 5, 2026 (0.13.0).** Seal of Approval logo chosen by the beta group, with the green check removed (green checks are kept for good results) and dog bones added. Three dogs for results with titles: Zion, corrections officer (red); Bailey, follow-up clerk (yellow); Zeke, chief inspector (green and the guide). Drawings made with Google Gemini. The paw-print burst first pushed the page sideways on narrow screens; caught by `verify11.js` and fixed. 0.12.0 was never published; 0.13.0 includes it. Source, tests, and the Quinn step PDFs moved into this repository, so a Claude Code session has everything it needs.
* **Always the latest version, November 9, 2026 (0.17.0).** Carter noticed a browser could keep checking with an old version: a tab left open, the browser's saved copy, or a downloaded file. The page now asks the website for `version.json` on opening, on returning to the tab, and before every Check; on the website Check is turned off until the counselor clicks Update, and a downloaded copy is sent to the website.
* **Hint review fixes, November 20, 2026 (0.19.1).** The first instructor review of the hints found a false pass (Quinn N1 accepted 12 months for James because the check allowed "7 or more", and the author's own printouts said 12), hints naming only some of the steps that change a line, and Kent notes missing numbers (short lines dropped when copying). All fixed, with three developer tests so they cannot come back, and the rule (CLAUDE.md rule 11) to write hints and notes from the answer key.
* **Fifth case, November 19, 2026 (0.19.0).** Added Kent (17 steps; the problem has no F, I, or M). The Drive printouts were numbered in order rather than by step, so they were renamed to the step each one prints; then every printout matched its own column except "sec b" and "sec c", which were made before the W-2 became Step B. Carter confirmed the sheet's B and C values, so they are known printout errors. The tests and the sweep now handle a known-wrong line inside the "Lines that should be blank" row and a known line with nothing printed. From this release on, nothing merges to main without Carter's explicit approval.
* **Fourth case, November 19, 2026 (0.18.0).** Added Parks (15 steps). Every printout matched its own answer key column and no other, and the instructors' golden file matched Step M, so nothing went to the case author. Steps N and O (no change from M; O makes next year's estimate vouchers) use the golden file. The import tool learned the sheet's "Sch1-L5" and "CA 540 14" spellings and skips side tables; the sweep now plants a test amount inside the column a Schedule CA reader checks.
* **Third case, November 9 to 18, 2026 (0.17.0).** Added Graham (23 steps). Comparing every printout with every answer key column found three problems, sent to the case owner: the Step G printout includes a Step H amount, the sheet's Schedule A line 16 at N and O is a typo, and the R and R2 printouts contain the N5 QCD mistake (Step Q's printout stands in). New: checkbox lines, Schedule CA lines, a three-dependent N1, step R2, and the "awaiting" list that holds back a release. The author confirmed all three on November 17 and sends no new files, so they became a known printout error ("printoutErrors") and an answer sheet correction. Released November 18, 2026 with Carter's layout requests: the drop zone first, the case picked from the PDF, smaller paws below the Check button, and the guide inside the page (Users Guide button) in place of separate guide documents.
* **Blank lines in one row, and the wrong-PDF box, November 9, 2026 (0.16.0).** Carter found the many "blank or $0" rows cluttered: they are now one row that lists any line with an amount. He also asked why a wrong PDF could no longer be spotted: the old rule only warned on a passing check. Now a failing check whose PDF matches every line of another step names that step; the tests prove it names the right step for all 204 wrong printout and step pairs.
* **Quinn's answer key from its sheet, November 9, 2026 (0.15.0).** Quinn's answer sheet (from Carter's Drive) was imported like Baylor's: every value matched the typed key. Carter chose to check Quinn's blank cells as blank or $0, like Baylor, which added 9 lines (1040 lines 15, 16, 24, 37; CA 540 lines 14, 16, 35, 64, 111). Every Quinn line now names its reader, and the new readers were proven to read all 23 PDFs exactly as the old ones (759 readings). The FTB 3514 counts as optional when its answer is blank, because TaxSlayer prints it only with a California EITC (not at Quinn's Step A). With full answer keys no real printout triggers the wrong-step warning any more: a later printout fails an earlier step's blanks.
* **Second case, November 8, 2026 (0.14.0).** Added Baylor (15 steps, 430 checks, Schedules 1, 2, 3, A, Form 8880). The answer key was generated from the answer sheet tables and every value compared with the step PDFs before any code changed. Blank answer sheet cells are checked as blank or $0. The sweep now also plants $5 in every blank-answer line. Tests now fail with an exit code and run on GitHub Actions.
