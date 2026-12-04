# Audit Pup: open issues

Items that must be settled before the next release. Each one says what is known, who it waits on, and what happens once it is answered. When an item is resolved, move it to "Resolved" with how it was settled.

## Must resolve before the next release

Nothing open for 1.0.0.

## Also pending (not blocking a release)

* Expert review of every hint (the review sheet "Audit Pup hint review" and the PDF in Carter's Drive, numbered like Q-1 and B-12). The instructors' first findings (November 20) are fixed in 0.19.1; her full review is due after Thanksgiving weekend.
* Possible next check: California Form 3532 line 5 (days the qualifying person lived with the taxpayer; Quinn prints 214). Not on the answer sheet, so not checked yet.
* Real Chromebook and Mac checks for 0.17.0.
* Baylor and Quinn note N1 read the credit box of the first dependent listed (`firstDependentCTC`), not the named one. Safe today (one dependent each); Carter, December 4: fix it with the Instructor mode phase 2 release, matching by name as Graham, Kent and Parks do.
* Instructor mode: match repeated forms and lists by who they are, not where they print (Mary's review of a counselor's Graham, December 4). Waiting on the instructors' answer to the email of December 4 and on that counselor's PDFs.
* Comment library rows the format check flags (Instructor mode phase 2, December 4; `node source/tools/check_library.js` lists them, and `tests/library.js` fails on any new one). Waiting on Carter and the instructors:
  * To fix: Baylor rows 35 and 36 are Step S, a step Audit Pup does not have for Baylor (add a Step S name, or move them to Step R); Graham row 37 is Form 2106, which the golden file does not have (it is the extra blank form, so it is only suggested when a counselor prints that page; blank the Form if it should be an Other comment); Kent rows 94 and 96 are Form 1099-INT and Form 1099-DIV, which the Quality Review printout does not include (the payer shows on Schedule B (Form 1040)); Kent rows 130 to 132 are Form 8962, which the Kent golden file does not have.
  * To check: Graham rows 48 and 50 (Form 1040 line 4c) and Kent rows 115 to 117 (Sales tax worksheet lines 3, 7 and 8): Audit Pup cannot read those line numbers in the golden file, so these comments are matched by their words only.

## Resolved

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
