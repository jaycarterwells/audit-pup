# Audit Pup: open issues

Items that must be settled before the next release. Each one says what is known, who it waits on, and what happens once it is answered. When an item is resolved, move it to "Resolved" with how it was settled.

## Must resolve before the next release

* **Parks and Kent pay by Mail Payment (1.3.0 E-File checks, waiting on the D23 lead instructor).** The lead instructor asked (December 23, 2026) for the E-File section to be checked at every case's last step and said no return should show mail any longer. Both Parks and Kent owe tax, and their golden returns, every counselor return Audit Pup has (AB, CD, EF, JD), and the step printouts all print FED TYPE and ST TYPE: Electronic Mail. Kent Step T says "For IRS Direct Pay, select 'Mail Payment' option in e-file," and Karl's Intake form has IRS.gov Direct Pay checked; the Parks problem gives no bank account and its Intake form shows no payment choice. TaxSlayer prints Electronic Mail for both Mail Payment and IRS Direct Pay. 1.3.0 expects Electronic Mail for Parks and Kent, as the golden returns print. If the lead instructor wants Direct Debit instead, the Parks and Kent problems and golden returns change first; then change `fed` and `st` of note NE in `source/cases/parks.js` and `kent.js`, replace the golden files, and rerun `source/tools/golden_data.js`.
* **Graham's spouse PIN on the consent page (question for the lead instructor).** The Graham golden return prints a Spouse PIN on page 2 of the consent; AB's and JD's Graham returns do not. Note NC checks the taxpayer PIN only. Instructor mode still reports the missing spouse PIN.

## Also pending (not blocking a release)

* Possible next check: California Form 3532 line 5 (days the qualifying person lived with the taxpayer; Quinn prints 214). Not on the answer sheet, so not checked yet.
* Comment library rows the format check flags (Instructor mode phase 2; `node source/tools/check_library.js` lists them, and `tests/library.js` fails on any new one). None today: Baylor rows 35 and 36 (Step S, a step Baylor does not have) moved to Step R on December 8, as the instructors answered (library version 5).
  * Kent rows 130 to 132 (Form 8962) are right: the Kent golden file has Form 8962 (page 28, family size 2), but its title prints in a font Audit Pup cannot read. Fixed December 5: every golden page whose title Audit Pup cannot read is named by hand in its case file (`goldenPageNames`), so this page is Form 8962.
  * A form the golden file does not print (Graham row 37, Kent rows 94, 96, 130 to 132) is not flagged: the comment is listed under Other comments, as intended. Only a probable misspelling of a golden form is. A line number the golden form does not show as text (Graham rows 48 and 50, Kent rows 115 to 117) is not flagged either: the comment matches by its words.

* Held for instructor feedback after the next release (Carter, December 8): one row for an amount that moved from one line to another (the Baylor HSA interest shows as 3 or 4 rows).
* Settled (Carter, December 8): US and UNITED STATES stay a reported difference. The payer name must match (library comment 78, Graham Step O: a name that does not match the EIN is the most common e-file reject). Also settled: a difference printed on several pages that is not the same words stays one row per difference; instructors decide.
* After this release: the D23 lead instructor checks the unreported list in the published Instructor Guide (Carter, December 8), mainly the first 6 characters rule.
* Settled (Carter, December 8): the Graham itemized golden file prints Schedule A line 5a $1,437 and line 17 $10,912, while the instructors' note with it says $1,635 and $11,110. Audit Pup relies on the PDF.

* An instructor's Graham Step J comment (in the Form Responses tab) says Box 5 should be $550; the golden file and the library say $650. Asked of the instructor, December 10; the comment stays flagged until answered.
* Backlog (Carter, December 6; done by hand for library version 7, December 10): at each new build, move the comments added with the form from the Sheet's Form Responses tab into its Comments tab, so the instructors keep one list. Today Audit Pup reads both tabs, so nothing is lost meanwhile. When this is done, `check_library.js` could do the move (or list the rows to move) as part of copying the Sheet at release.

* Instructor mode phase 2 was released as 1.1.0 on December 8 (the saved-progress record for 1.1.0 is in `tests/fixtures/storage/`).
* 1.1.1 (December 8): Instructor mode checks for a new version before each report, and the release notes are split for counselors and instructors.

## Resolved

### 7. An instructor's rerun of counselor RK's returns, December 10, 2026

An instructor reran RK's five returns with 1.1.1. Settled: Kent misspelled names stay reported (both instructors agree); the Graham railroad payer name stays reported (US RAILROAD is not UNITED STATES RAILROAD in the first 6 characters; Carter: a 1099 payer name must match). Fixed in 1.1.2: the Baylor Form 8863 1098-T box looked unreported because the row read X and X with no line name; the day care name was unreported on Form 2441 but reported on FTB 3506 (Carter: treat FTB 3506 like Form 2441). Found while fixing: check mark rows were merged across pages (counselor CD's Form 1040 QCD box), and Add to library filled in Line 0. Why the instructors sent repeats and misfiled comments: the link's line guess, the form name taken from the page the difference printed on, no word that a comment was already in the library, and freely typed Google Form fields. Fixed in 1.1.2 except the last; turning the Google Form's Case, Form and Step into drop-down lists is held until it proves needed (Carter, December 10). Open: an instructor's Graham Step J comment says Box 5 should be $550; the golden file and the library say $650 (asked of the instructor).

### 6. Kent FTB 3532 marital status, December 9, 2026

An instructor asked that FTB 3532 Part I line 1 accept both boxes for Kent, and the D23 lead instructor agreed. The Kent golden file checks line 1b (Surviving spouse); line 1a (Not legally married) is also accepted (the instructor's note named them the other way round, and the rule accepts either direction). Carter, December 9: Kent only (Quinn's golden file checks 1a, and only 1a is right there), counted with the unreported differences and named in the Instructor Guide. Rule `kent3532` in `UNREPORTED_PAIRS`; `tests/compare_counselor.js` proves 1c, both boxes, and Quinn are still reported.

### 5. Release notes layout, December 8, 2026

* From the release after 1.1.0, each section of a version's notes (Added, Changed, Fixed) is split into a For Counselors list and a For Instructors list (Carter's choice: type first, then audience). Everyone sees both lists in What's new. The build refuses an item in neither.

### 4. The instructors' answers of December 8, 2026 (Instructor mode phase 2)

* **Hint review:** an instructor finished the full review of every hint (Carter, December 8). Nothing left open.
* **Forms and lists in any order:** repeated forms pair by payer or employer (EINs and SSNs first, then the rest of the page, Box 1 included), and two forms printed on one page (1099-Rs) are split and paired one by one. Lists pair by who each entry is: Return summary entries, payers, sales, providers and donations by EIN or name; dependents on Form 1040 and CA Form 540 by SSN. Never a person's own row: a taxpayer and spouse swapped stays reported. Counselor CD's Graham went from 36 rows to 14. Baylor and Quinn note N1 now read the child tax credit box in the named dependent's column (`dependentCTC`), not the first column.
* **Middle initial:** reported on Form 1040 and 1040-SR (dependents included); still unreported elsewhere.
* **Directions:** North or N and the like in an address are unreported, like street types.
* **Due diligence:** FORM 8867 (DUE DILIGENCE CHECKLIST) on the Return summary is unreported.
* **First 6 characters:** a payer's or employer's name or address on a W-2, 1099, 1098, SSA-1099 or RRB-1099 is unreported when its first 6 characters and every number match (never the filer, spouse or dependents; Carter, December 8). Also applied to care providers (Form 2441 Part I) and charities (Form 8283 Section A, not the property description) (Carter, December 8). It hides WELLS FARGA for WELLS FARGO, as the instructors asked.
* **Graham's second golden file:** the itemized golden file (Step R2) is in `cases/graham/Graham_Golden_Itemized.pdf`; Audit Pup compares with both and uses the closer one, and the report says which. This replaces the yellow review box.
* **Baylor Step S comments:** moved to Step R.

### 1. Baylor Step I: the Preparer Note (NP), November 18, 2026

* The case producer confirmed Audit Pup was right: the student's printout had no Preparer Note. No change to the check. Students confuse TS Notes and Preparer Notes, so the hint now says the missing item is a Preparer Note, not a TS Note, and that Pub 4012, "Election Worker Income", gives the steps for entering it for election workers.

### 2. Graham answer key and printouts, November 17 to 18, 2026

The case author confirmed all three findings. No corrected files will be sent, so each is handled in the repository, with the confirmation recorded:

* **Step G printout** (Schedule A line 1 shows $983; the sheet's $700 is right): kept as a known printout error in `cases/graham/case.json` "printoutErrors". The tests allow exactly that line on that printout. It does not hold back a release.
* **Steps N and O** (sheet typo: $3,475 is line 17; the right value is $3,425): fixed by `cases/graham/answer_sheet_corrections.json`, which the import tool applies. The key records each correction and why. The import stops if the sheet ever stops saying $3,475 there.
* **Steps R and R2 printouts** (the QCD mistake from note N5): Step Q's printout stands in, as its values are the same.

### 3. Notes checked again at later steps, November 17, 2026

* Carter chose: notes Audit Pup reads from the PDF and that stay in the return are checked again at every later step, in one row, "Notes from earlier steps", that fails when one is missing. TS Note boxes and worksheets are one-time checks and are never asked again. Every note in every case says which it is (`carry`), and the tests enforce it.
* Continuous: Quinn N1; Baylor N1, N2, NP; Graham N1 (after the reader learned the "Child tax" label printed as one piece, as on a counselor's Step H printout). One-time: everything the student ticks or enters, and Baylor N4 (later printouts do not show that W-2 address).
