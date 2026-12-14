# Audit Pup Test Plan

How Audit Pup is tested today, and what is left to do. Part 1 to Part 5 describe the tests as they are on `main`. Part 6, "Moving forward," is the only list of future work.

## Part 1: What the tests protect

Every test traces back to one of these promises to counselors and to Carter:

1. **Never pass a wrong line.** A false positive is the worst outcome. Grading is exact, with no tolerance, and every checked line is proven to be read from exactly one spot on the form.
2. **Never fail a right return.** Each step's correct TaxSlayer PDF passes its own step, with only the student's own items (worksheet entries, TS Note boxes) left to do.
3. **The answer key is the answer sheet.** No answer key value is typed. Each case's key is made from its answer sheet by a tool, and the tests prove the sheet has not changed since.
4. **One file that works everywhere counselors are.** Chromebooks in Chrome at 100 to 150% zoom, Macs with Safari 15 or newer, viewers that block background workers, offline use, and damaged or preview copies that must explain themselves.
5. **Progress is kept.** Saved progress survives closing the page, and progress saved by an older release loads in a newer one.
6. **Readable and usable by older volunteers.** Large print, color contrast, keyboard use, and screen reader names (WCAG 2.1 A and AA).
7. **The guide matches the page.** Every message the counselor guide quotes exists in the page.
8. **What is live is what was tested, and counselors use it.** The site is built from the release tag and checked after every deploy, and an open page or a downloaded copy that is out of date tells the counselor to update.
9. **Instructor mode never hides a real difference.** A counselor's return compared with the golden file shows every difference as a row, a missing page or an extra page, except the kinds on the unreported list, which are counted under each case.

## Part 2: When the tests run

| Tier | When | What runs | Time |
| --- | --- | --- | --- |
| **Developer** | Every change, before pushing (`npm run dev-test`, or `bash tests/dev_test.sh baylor` for one case) | Code checks, the build, the HTML and guide checks, the engine tests, the answer sheet re-import check (when LibreOffice is installed), the planted-mistake sweep, each step of every case through the page, and Instructor mode's golden data check, compare sweep and real-student test. One line per check. | About 4 minutes |
| **Check-in** | Every pull request and every push to `main` (`.github/workflows/tests.yml`) | The full suite, `tests/run_all.sh`, in Chromium and WebKit. Required: the ruleset on `main` blocks a merge until the "tests" check passes. Logs and screenshots are kept for 14 days when a run fails. | About 4 minutes of tests, about 5 minutes on GitHub with setup |
| **Release** | After the tests pass on a push to `main` with a new `source/VERSION` (`.github/workflows/release.yml`) | Makes a draft GitHub Release from `docs/release-notes.md` (the same notes as the page's What's new list). When Carter publishes it: tags `v<version>`, builds the page from the tag, deploys it to GitHub Pages, then `live_check.js` opens the live site and checks the version and the first step of every case. Carter adds the real-device checks in `docs/release-checklist.md`. | A few minutes |
| **Weekly** | Every Sunday (`.github/workflows/weekly.yml`) | The full suite on `main` and the live site check, to catch drift in Chrome, Playwright, or the site. | About 6 minutes |
| **Tool updates** | Monthly (`.github/dependabot.yml`) | Dependabot opens pull requests for the npm tools and the workflow actions; each one runs the full check-in suite. Major pdf.js versions are held back. | |

## Part 3: The tests

All tests are in `tests/`. Page tests open the built page (`source/tax-aide-quinn-checker.html`) in Playwright and give it the real TaxSlayer PDFs from `cases/`. No test contacts the Dog API: the reward photo is blocked or replaced by `mockdog.jpg`. Every script ends with a failure exit code when any check fails, and `run_all.sh` prints one line per script, showing a script's full output only when it fails.

### Code checks (before a browser opens)

| Test | What it proves |
| --- | --- |
| `lint.js` | ESLint (recommended rules) over all JavaScript: the engine, the case files, the page's own script taken out of the template, the tools, and the tests. Names shared between the page files are collected from the files, so a misspelled name is an error, and a top-level function defined in two page files (one silently replacing the other) fails. |
| `style_check.js` | No em dashes and no double hyphens used as dashes in any text file (rule 6). |
| `html_check.js` | html-validate (recommended rules) on the built page. Two intended exceptions are marked in the page with their reasons. |
| `hints_doc.js` | `docs/hints.md`, the hints page for expert review, matches every hint in the case files. |
| `doc_test.sh` | The documentation test, for a documentation-only check-in on a dev branch: the style rules, the build, the guide check, the release notes format, and `security_check.js --files` (the scan of every file for secrets, email addresses and names). It refuses to run when the check-in touches anything but `docs/`, `README.md` or `CLAUDE.md`. Pull requests to main always run the full suite. |
| `security_check.js` | The security check (1.0): the page's Content Security Policy is there and unchanged; in a real browser a script inside the page cannot use eval or new Function or send data to another site; every PDF opens with pdf.js's isEvalSupported off; the page code has no eval, document.write or similar and fetches only the reward photo and the version check; no secrets, no email address but the owner's, and no real person's name but the owner's in any file (names kept only as fingerprints); the workflows are read-only by default, never run on pull_request_target, and pass inputs to the shell only through env; npm audit finds no high or critical advisory for pdf.js without a proven mitigation; optional packages (pdf.js's Node-only canvas and the install tools it brings) are left out of the audit only after the check proves the page cannot contain them. |
| `guide_check.js` | Every bold phrase in `docs/users-guide.md` is in the page's displayable text (comments and release notes are left out), or is listed as not Audit Pup text with a reason. |
| `release_notes_check.js` | `docs/release-notes.md` reads cleanly, and the bug fix format rule (a 3 to 5 word title, then Symptom, Cause, and Fix lines, each sentence capitalized) refuses each kind of mistake it is for. |

### Engine tests (Node, no browser)

The reading engine (`source/engine.js`) and the case files load in Node exactly as the build puts them into the page. PDF text is read with the page's pdf.js version and kept in `tests/output/pdf-text/`, so later runs take seconds.

| Test | What it proves |
| --- | --- |
| `unit_engine.js` | 29 unit tests: amount parsing, exact matching, blank versus $0, Unread and Form missing, optional forms (including the FTB 3514), page recognition from the printed form header, the line readers, the IP PIN reader, answer keys from `answer_key.json`, and both wrong-step rules. |
| `engine_cases.js` | For every case: the answer sheet is the one the key was made from (fingerprint), every key row names a line the case reads, every step's expected values are the key's, every line has a reader, a name, and a teaching hint (rule 7), every note says whether it is a one-time or a continuous check (and no student-entered note is continuous), every continuous note is met by every later correct printout, and every printout checked against every step: a step's own printout (or one with the same return) passes, any other printout fails or shows the wrong-step warning, and the "Did you pick the right step?" box names the printout's own step. |
| `engine_sweep.js` | The planted-mistake sweep (21,860 changes over Quinn, Baylor, and Graham). In every step PDF of every case it changes each printed amount on the checked forms, one at a time, and proves each checked line is read from exactly one spot, a $1 error fails, a blanked amount fails, and $5 planted in the empty box of a line whose answer is blank fails. Each checkbox line is flipped (its X removed or added), which must fail, and every other checkbox is flipped, which must not change it. Must print SWEEP OK. |
| `engine_parity.js` | The page in Chromium and the Node engine read all case PDFs identically (every text item and position), so the engine tests hold for the real page. |

### Case tests (every case with a `case.json`)

Each case has `cases/<case>/case.json`: the PDF for each step, the items left for the student, the steps with identical returns, the steps with their own TS Note box, and a speed limit. Expectations come from `case.json` and the answer key, never from the page under test. A new case needs a `case.json` and its PDFs, not new test scripts.

| Test | What it proves |
| --- | --- |
| `cases_steps.js` | `case.json` lists the page's steps in order; each step's correct PDF passes every check on the page with only the student's items left; the case's longest PDF checks in time with the processor slowed 6 times. |
| `cases_matrix.js` | A sample of printout and step pairs through the page (each printout against the steps it may pass and the next one it may not): no wrong pass, no on-screen error. The full every-pair check runs at engine level. |
| `hint_steps.js` | Every line hint that names steps names every step where the answer key changes that line. |
| `note_facts.js` | Each fact a note reads from the PDF (each dependent's months, the filing status, each dependent's name, each PIN digit) is changed in the printout text, and the note must fail; the author's original Quinn printouts (12 months) fail N1. |
| `sheet_notes.js` | Run by `dev_test.sh` with LibreOffice: every number in every answer sheet note is in the page's text for that note. |
| `cases_switch.js` | Switching cases keeps each case's progress, TS Note boxes are per step where `case.json` says so, and Start over clears only the case picked. |
| `case_pick.js` | Every case: its PDF dropped while another case shows switches to its case, keeps the file, and Zeke says so; a step letter picked by hand is kept when the new case has it; the check then grades the new case; a PDF for the case showing changes nothing. The Guide button opens the guide. (`engine_cases.js` proves every printout names its own case.) |

### Page behavior tests (using Quinn)

These test the page itself, so they use one case.

| Test | What it proves |
| --- | --- |
| `verify3.js` | In a viewer that blocks background workers and blob links: Quinn's exact scores at every step (A 5/5, B and D 22/22, E and F 28/28, each with one row for the lines that should be blank), notes N1, N2, N3 (worksheet entries, a wrong total marks one field, a wrong circled option fails), the TS Note box, printouts with extra forms (ignored), a removed form that is not checked (no change), a removed 3514 (its filled lines show Form missing), and no console errors. |
| `verify4.js` | Bar colors for every state, the reward online (mocked photo) and offline (check mark only), unticking a note takes the reward back, and the score frame stays pinned at the top. |
| `verify6.js` | Chromebook screen at 100, 125, and 150% zoom: no sideways scrolling, the pinned frame stays a modest share of the screen, no text under 12px; the largest PDF checks in time with the processor slowed 6 times, and the page opens in under 5 seconds. |
| `verify7.js` | The same-file warning (a file that passed one step, checked again for a later step), and that retries, corrections, and earlier steps do not warn. The "Did you pick the right step?" box: a later printout checked too early and the previous step's printout checked again both fail and name their own step, Zeke says earlier or later, the button re-checks, and only one yellow box shows when the same-file note applies. The passing-check warning with a partial Step A key (see Part 5). |
| `verify8.js` | The Version button and New tag, the What's new panel opens and closes (Esc, a click outside, the footer link), fits a 150% zoom screen, and the footer shows the version with scripts blocked. |
| `update_check.js` | The newer-version check, with a stand-in website (counselor screen and Instructor mode, where on the website a newer version found before a report makes no new report and keeps the one on screen): a newer version shows the update box and turns Check off (also when it appears only at Check time, or when the tab comes back), Zeke says to update, Update loads the newest page; the same version or no answer changes nothing; a downloaded copy is told it is out of date, can still check, and is sent to the website. |
| `notes_carry.js` | Notes from earlier steps: Baylor Step R lists N1, N2, and NP and passes; with the Preparer Notes page left out (the beta tester's November 17 case) every line passes but the row fails and names NP; the first step has no such row; TS Note boxes are never asked again; Quinn Step B carries N1. |
| `verify9.js` | Saved progress: statuses, worksheet entries, TS Note box, and same-file memory survive a reload; tapping a chip picks that step; Start over clears everything; only Audit Pup keys are stored; a browser that refuses storage still checks and says progress is not saved. |
| `storage_upgrade.js` | The saved progress left by every released version (`tests/fixtures/storage/`, made by `make_storage_fixture.js` from the released page) loads in the current page: the same step statuses, the first unfinished step, worksheet entries, TS Note boxes, same-file memory, the last case used, and nothing lost. Records for 0.13.0, 0.14.0, 0.15.0, 0.16.0, and 0.17.0 are kept. |
| `verify10.js` | Moving to the next step after a confirmed step, clearing the old file, Zeke's next-step message; failures, warnings, and unfinished items do not advance; a finished case says so. |
| `verify11.js` | Zeke, Zion, and Bailey with their titles match green, red, and yellow; the drop box and button name the step; the built-in fonts load; a 19-step trail wraps onto 3 rows; no paw-print burst with reduced motion. |
| `repro2.js` | Startup failures: scripts blocked (the "did not start" note), copies cut off in three places (made fresh from the current build), a PDF dropped outside the box, and older Safari file reading. |

### Instructor mode tests

| Test | What it proves |
| --- | --- |
| `golden_data.js` | Every case has its golden file, and its `golden.json` (the data the page compares against) was made from that PDF as it is now by `source/tools/golden_data.js`. |
| `compare_golden.js` | The compare sweep (promise 9): each golden file against itself shows nothing, `golden.json` reads like the golden PDF, and about 34,000 planted differences, one at a time on every page of every golden file (a changed number, a changed letter, a removed value, an added value, a removed page), are each reported. A line added near the top of each page, which pushes the rows below it down, is the only row reported. Only changes the unreported list (`source/unreported.js`) covers may be left out (dates after the tax year, the preparer's PTIN, self-select PINs), and changes of only those kinds plus a middle initial produce no rows. Must print 0 hidden. The Return summary, joined across its pages, is swept too: a line left out near the top of every golden summary (the lines below move up across the page breaks) must be the only row, and every number and word of the joined summary, changed one at a time, must be reported. |
| `compare_counselor.js` | A real graded counselor (JD, November 2026): each of the 16 instructor comments a PDF can show appears in the report, and Quinn, which the instructor called perfect, shows nothing. One comment (Kent Step N, the sales tax worksheet) cannot be seen in any PDF. Each distinct difference is one row (the FREEMONT address printed on 6 pages is one row naming the others; TaxSlayer's notes page is one row). Also the counselor's initials from the file names, and Unknown when they cannot be read.. The instructors' December 2 choices: JD's Graham benefits on one line are unreported and a total off by one is reported, Schedule C lines 10 and 23 are tagged Placement may vary and the eight exact lines are not, and Graham is compared with both golden files (the Step R2 itemized one too) and uses the closer one. Counselor CD (`fixtures/instructor/CD *.pdf`, December 5), who entered the 1099-Rs and dependents in another order: the order shows no rows (1099-Rs printed two to a page pair by payer, the Return summary list and the dependents on Form 1040 and CA Form 540 pair by who each entry is), a dependent's SSN swapped, a taxpayer and spouse swapped, and a moved Return summary entry with a wrong amount (one row) stay reported, and real mistakes stay rows (Graham 1099-R box 5 of $550 for $650, benefits under the spouse with the wrong total, the missing Simplified Method Worksheet, the Parks apartment number), Quinn shows nothing, and the instructors' December 8 rules (middle initials reported on Form 1040, directions, due diligence, the first 6 characters on W-2s and 1099s). Page names (December 5): every golden page Audit Pup cannot name for sure has a hand-given name and no other page does, the report shows that name (Kent Form 8962), and an extra counselor page it cannot name (counselor AB's blank Form 2106, and a planted one) is listed to check by hand, while an extra page it can name is not. The Return summaries of counselors EF and AB (December 14) show only their real differences, with no summary page missing or extra. |
| `page_titles.js` | TaxSlayer's supporting pages (Supporting Notes for each screen, Supporting Statements, other statements) in every golden return and every counselor fixture: each is named for sure by its printed title, never a form's name, two printed titles never share a name, and a counselor's Graham return with its Schedule A notes taken out shows the Schedule A notes missing and the Schedule C notes extra, never paired (an instructor, December 14, 2026). |
| `library.js` | The comment library (`source/library.js`), in Node: reading CSV as Google Sheets writes it, columns found by name in any order, a missing column refused, rows it cannot use listed with the reason, Retired comments left out, the built-in copy read with no bad rows, $xxxx filled with the counselor's value, the Add to library link, the feedback letter grouped by case and step, JD's rows showing the matching 2026 comment as the one suggestion, counselor AB's Baylor and Graham rows (`fixtures/instructor/AB *.pdf`, December 2) showing the comment the instructors made for each difference the PDF can show, never more than two per row, the format check (each way a row can be entered wrong is flagged with its row number, the likely form name offered (every golden form written the short way, such as Sch E, CA 540 or W2, is recognized and never taken for another form), the same comment written for several steps offered once with all its steps, the Add to library link sending the line number, a form the golden file does not print and a line not shown as text left unflagged, the built-in copy holding only its known issues), and every fallback with the network off (no Sheet set, Sheet unreachable with and without a saved copy, a Sheet that shrinks by a lot, a missing column, a damaged saved copy). |
| `file_picker.js` | Choose PDF opens the file window in Downloads (Chrome remembers the folder used last), the PDF picked there checks like a dropped one, cancelling changes nothing, Instructor mode's Choose PDFs does the same with several files, and a browser without the picker (Safari) opens its usual file window. |
| `instructor_mode.js` | The screen: the Instructor link and passcode (a wrong one is refused), JD's five PDFs dropped, the progress message naming the file and case being read and compared, the report (the counselor's initials, a section per case in alphabetical order, Counselor as the column name, rows (a difference printed on several pages is one row naming the others; Parks' 1040-ES vouchers match the golden file), the missing Preparer Notes page, every spot picture drawn, the closed unreported lists), Copy report, the comment library line, a suggested comment with the counselor's value filled in, checking and editing a comment, Write a comment, the TS Notes checklist (Found, Needs improvement and Missing; the letter quotes the answer sheet's example), the Placement may vary tags, benefits on one line in the unreported list, the Graham Step R2 review box, Copy feedback letter, the yellow warning when the library cannot be reached, Unknown initials, staying on after a reload, and Leave instructor mode. |
| `review_aids.js` | The review aids (architecture Appendix B), in Chromium and in WebKit (Safari's engine; skipped where WebKit is not installed, a failure on GitHub if missing): the outlined Instructor mode button, the golden files box (a counselor's return refused, the six golden PDFs kept), No comment needed (the whole row grayed, the reviewed count, Hide reviewed rows, nothing in the report text), Show both pages (both pages drawn with the row boxed, Previous row, Next row, zoom, Esc back to the row, a missing page), the No comment needed checkboxes and the golden PDFs kept after a reload, another counselor starting with nothing marked. |

### Browsers and accessibility

| Test | What it proves |
| --- | --- |
| `a11y_check.js` | axe-core (WCAG 2.1 A and AA) on 44 screens in light and dark themes: each case's start page, results with a failing line and its hint open, a finished step with the reward, the What's new panel, the Guide window, and Instructor mode (the passcode window, the golden files box, a report with a reviewed row and its unreported list open, and the Show both pages window). Every finding fails. |
| `webkit_check.js` | The main counselor paths in WebKit, Safari's engine: the page starts, each case's first step passes, a wrong PDF fails and its hint opens, progress survives a reload, and the What's new panel opens and closes. GitHub installs WebKit; elsewhere the test reports skip, and on GitHub a missing WebKit fails. |

### Release

| Test | What it proves |
| --- | --- |
| `live_check.js` | After every deploy and every Sunday: the live site shows the released version, the first step of every case on it passes, `version.json` names the same version, and both the live page and a downloaded copy of it can read `version.json` (from 0.17.0). |

## Part 4: How a case is tested

1. **Answer sheet to answer key.** `source/tools/import_answer_sheet.js` reads the answer sheet (converted to HTML by LibreOffice) into `cases/<case>/answer_key.json`. It reads Form 1040 lines, Schedules 1, 2, 3, and A, Form 8880, a CA 540 section, and a CA 3514 section, treats an amount in parentheses as negative, and stops on any row it cannot place. A blank cell means "blank or $0." The key records the sheet's fingerprint; `engine_cases.js` fails if the sheet changes without a new import, and the developer test re-imports and compares when LibreOffice is installed. Both Quinn and Baylor are imported this way.
2. **Lines and readers.** Each line in `source/cases/<case>.js` names its reader and has one teaching hint. The sweep proves every reader reads its own spot and nothing else.
3. **Steps and printouts.** `case.json` ties each step to its correct PDF. When a printout or the answer sheet must be corrected, `case.json` "awaiting" lists the step and the lines it gets wrong: every test allows exactly those lines (`WAITING` in the output), fails once they match (time to remove the entry), and the release workflow will not release while anything is listed. The engine checks every printout against every step; the page checks each step and a sample of pairs.
4. **Optional forms.** A blank answer on a form TaxSlayer leaves out when nothing goes on it (Schedules 1, 2, 3, A, Form 8880, FTB 3514) passes when the form is not printed. A filled answer on a missing form shows Form missing.

Adding a case is in `docs/release-checklist.md`, "Adding a new case."

## Part 5: How the tests are written

* **Expectations come from outside the page:** the answer key, `case.json`, and fixed values in the test. A test never asks the page what the right answer is.
* **Every new check is proven to fail.** When a check is added, a planted bug shows it fails (for example: a changed storage key fails `storage_upgrade.js`, removing the motion wait fails the bar color check).
* **No fixed waits.** `tests/page.js` waits on the page's own signals: the page has started, the Check button is ready, CSS motion and scrolling have ended, and the mocked reward photo is in. Everything else the page does happens before the click or keypress returns.
* **No network.** The Dog API and the real website's `version.json` are blocked or mocked in every test (`offline()` and `noUpdateCheck()` in `tests/page.js`); only `live_check.js` reaches the real site.
* **Short output.** One line per test unless it fails, so a run costs few tokens to read.
* **The "Did you pick the right step?" box.** When a check fails and the PDF matches every line of another step, the box names that step. `engine_cases.js` proves, for every wrong printout and step pair of every case (over 600 today), that the box names the printout's own step and no other. A passing check also warns when a step with more checks passes too; only partial keys can do that, so `verify7.js` tests it with a partial Step A key.
* **Blank lines are one row.** Lines whose answer is blank or $0 are shown together in one row that lists any line with an amount. The engine and the sweep still check each of those lines on its own.

**Not covered by automatic tests** (covered by the release checklist or accepted): real Safari 15 (WebKit in Playwright is current WebKit), a real managed Chromebook (sign-out wiping, real zoom), TaxSlayer layout changes in a new tax year, and mistakes on lines the answer key does not check (see "Known exposures" in the release checklist).

## Part 6: Moving forward

In the order I recommend.

| # | What | Why | Needs from Carter | Size |
| --- | --- | --- | --- | --- |
| 1 | **(Done November 18: the author confirmed; see docs/open-issues.md) Finish Graham, then release 0.17.0.** Replace the awaited files: a corrected Step G printout, and the answer sheet with Schedule A line 16 at N and O fixed to $3,425 (re-import it). Remove each from `case.json` "awaiting" (the tests say when). Correct R and R2 printouts can replace Step Q's stand-in when convenient. Then release; the release workflow holds back until nothing is awaited. | Graham is built and tested but must not reach counselors with known mismatches. | The corrected files from the case owner. | Small |
| 2 | **(Done December 8: an instructor reviewed every hint) Expert review of the hints.** `docs/hints.md` lists every hint of every case as the page shows it (Quinn's 9 lines added in 0.15.0 and all of Graham's hints have not been reviewed yet). Fold the experts' changes into the case files, re-run `source/tools/hints_report.js`, and release them as a PATCH. | Hints teach (rule 7); new hints need an expert's eye. | The experts' comments. | Small |
| 3 | **Keep a saved-progress record for each release.** Done for 0.15.0 to 0.19.1 (release checklist step 18). Next: make `storage_upgrade.js` fail when a published version in the page's release notes has no record, so the step cannot be forgotten. | Protects counselors' progress across every future release, not only the two kept today. | Nothing. | Small |
| 4 | **New tax year (once a year).** When TaxSlayer moves to a new year: print one return of each form, run the answer key import, `engine_cases.js`, and the sweep on them before updating any case, and write the steps into the release checklist. | Form layouts can move between years, which would break reading. The sweep is the safety net, but only on new-year PDFs. | New-year printouts of each form, when TaxSlayer releases them. | Small, once a year |
| 5 | **Check every case's own notes in the page tests.** The page behavior tests use Quinn; Baylor's notes read from the PDF (N1, N2, N4, NP) are checked through `cases_steps.js` on correct PDFs only. Add one wrong-PDF check per note kind (for example a missing IP PIN fails N2), driven by `case.json`. | A note that always passes would be a false positive the sweep cannot see, since notes are not amounts. | Nothing. | Small |
| 6 | **A pdf.js upgrade plan.** pdf.js major versions are held back. When one is taken: `engine_parity.js`, the sweep, and `webkit_check.js` must pass, and the page's size and opening time compared before and after. | pdf.js reads every amount; a change in how it reports text positions would move every reader. | Approve the upgrade when it comes. | Small, when needed |
| 7 | **Split the GitHub check by case** only if the full suite passes 15 minutes as cases are added (about 1 minute per Baylor-size case today, so not before about 10 cases). The required check must keep the name "tests," or the ruleset on `main` must be updated with it. | Keeps check-in fast at the peak. | Update the ruleset if the check name changes. | Small |
