# Audit Pup release notes

This is the one list of release notes. Audit Pup shows it under the Version button (What's new), and the release workflow copies each version's section to its GitHub Release, so the two always say the same thing.

How to edit it: change the words under a version, keep the headings as they are, and save. A new version goes at the top as `## <version>, <Month> <day>, <year>`, with any of the sections Added, Fixed, Changed, and What this version includes, each item starting with `* `. Write for counselors: plain words, no em dashes, and no user names.

From the release after 1.1.0, each section is split for its two audiences: the counselors' changes under `#### For Counselors`, then the Instructor mode changes under `#### For Instructors` (leave out a list that has no items). Audit Pup shows both lists to everyone, under the headings For counselors and For instructors.

Each item under Fixed (from 0.19.1 on) is a short title of 3 to 5 words that names the improvement, with every word capitalized, then three lines, each indented two spaces: `Symptom:` what the counselor saw, `Cause:` what was wrong in the code, and `Fix:` what changed. Keep each line to one or two short sentences, start every sentence with a capital letter (also right after Symptom, Cause, or Fix), and state facts only: generic, with no blame on a person or a source file. The build refuses a Fixed item that does not follow this.

## 1.3.0, December 23, 2026

### Added

#### For Counselors

* The last step of every case now checks the E-File section: how the refund is paid or the balance due is paid, federal and California (for example Direct Debit for Baylor and Direct Deposit for Quinn and Graham), and that the Global Carry Forward consent was accepted and signed with every PIN the problem gives (the taxpayer's PIN, and on a joint return such as Graham the spouse's PIN too). Before, a return set to mail, or with the consent declined, could pass the last step.
* Parks has a Step P, Finish the return, the E-File section of the Parks problem.

### Changed

#### For Counselors

* The last step of Quinn (F), Baylor (R), and Graham (W) is named Finish the return, as Kent's Step T already was.

### Fixed

#### For Instructors

* Street Types Left Out Everywhere
  Symptom: A street type written out or abbreviated (ST or STREET, DR or DRIVE) was still shown as a difference on a few forms, such as the Form 1099-NEC recipient address and Schedule E line 1a.
  Cause: The street type rule looked only at the words that changed. On some forms the house number prints apart from the street, and after a longer street word the rest of the address prints further right, so the rule did not see a whole address.
  Fix: The rules now look at the whole printed address on the line. A misspelled street name or a different house number is still shown.

## 1.2.2, December 17, 2026

### Changed

#### For Instructors

* The comment library is version 12: five comments the instructors added with Add to library are in the Comments tab, corrected (Graham Steps A and L, Kent Steps N and R, Parks Step M), and the Kent Step N comment on combined donations names the furniture and the clothes.

### Fixed

#### For Instructors

* Reprinted Golden Files Accepted
  Symptom: Pick golden PDFs refused the instructors' shared copy of the Graham golden file, saying it is a Graham return but not the golden file Audit Pup compares with.
  Cause: A golden PDF was accepted only when its file or its printed text matched exactly. That copy is the same return printed on another day, so its print and signature dates differ.
  Fix: A golden PDF whose pages match the golden file in every line, except dates after the tax year (when it was printed, prepared or signed), is accepted as that golden file. Any other difference is still refused.

## 1.2.1, December 16, 2026

### Changed

#### For Instructors

* One drop with PDFs named for different counselors (for example every counselor's files at once) is no longer read: a yellow box names the counselors and asks for one counselor's files at a time, and the report on screen stays as it was. Before, every file was read and each case showed whichever counselor's file was read last.

### Fixed

#### For Instructors

* Rows Stay On Their Lines
  Symptom: When a counselor's return left out a block the golden return has, such as the direct debit lines of the Quick Summary, a later list entry with a different EIN showed as two rows (one only in the golden file, one only in the counselor's), and Show both pages boxed an unrelated line on the golden page.
  Cause: A list entry was paired with its golden entry only by its EIN, so an entry with a wrong EIN was not paired when the lines above had moved. A row was also boxed at the same height on both pages, even when it prints higher or lower on one of them.
  Fix: A list entry whose EIN differs is paired by its name, so the report shows one row, the EIN. Show both pages boxes each row where it prints on each page, and a line only one return has is boxed where it would print on the other.
* Summary Compared By Section
  Symptom: When a counselor's Return summary left out a block the golden return has, such as the direct debit lines or the estimated payment vouchers, the report showed a row for each of its lines, and later lines could be paired with the wrong ones.
  Cause: The Return summary was compared line by line like a fixed form, but TaxSlayer builds it from what was entered, so its sections come and go and change length.
  Fix: The summary is compared section by section, each section paired by its title and each entry by its EIN or payer. A section only one return has is one row, labeled with its title and (whole section). The consent pages are compared as one document across their page break.
* Check Marks In Other Questions
  Symptom: A check mark in another question's box could be left out of the report when the mark was alone on its printed line, as on the Sales tax worksheet.
  Cause: A line holding only a check mark was paired with the nearest identical line, even one printed for another question.
  Fix: A line holding only a check mark is compared only where it prints, so a box checked for another question is a row.

## 1.2.0, December 14, 2026

### Added

#### For Instructors

* No comment needed: each row of the report has a No comment needed checkbox. A row with that box checked, or with a comment checked or written for it, is grayed as a whole and counted beside the case heading (for example "3 of 49 reviewed", where each TS Note marked in the TS Notes checklist also counts), and Hide reviewed rows shows only the rows still to decide. The No comment needed checkboxes never go into the copied report or the feedback letter.
* The review is kept: everything an instructor marks (No comment needed checkboxes, comments checked or written, and the TS Notes checklist) is kept in the browser for that counselor and case, so it is all back when the same counselor's PDF is dropped again later, on the rows that still show the same difference. Clear this review clears one case, after a question.
* Show both pages: opens the real golden page and the counselor's page side by side in a window over the report, with the row boxed in gold on the golden page and in red on the counselor's. Previous row and Next row move through the case without closing it, and each page can be scrolled and zoomed.
* Golden PDFs: a one-line box on the Instructor screen to pick the golden PDFs once. Audit Pup checks that each one is the golden return it compares with and remembers it in the browser (never sent anywhere; the instructor's own files are never moved or changed), names any still to pick, and asks for one again when a golden file changes. It works the same in Chrome, Edge and Safari.
* Review summary: under the cases in the report, one button per case shows how much of it is reviewed, rows and TS Notes (for example "Baylor: 3 of 21 reviewed", green when done) and goes to that case, followed by the total for the counselor.

### Changed

#### For Counselors

* Baylor, Schedule A line 5a: the hint now says the line is state income tax, not general sales tax, so a counselor who added the sales tax worksheet sees why the line is wrong.

#### For Instructors

* The Instructor link at the bottom of the page is now an outlined button, Instructor mode, so it is clear that it is a button.
* The comment library is version 11: an instructor's Parks Step G comment on the date won on the CA State Lottery Form W-2G is complete (05/15/2025) and in the Comments tab.
* Each case in the report starts with a gold banner and more space above it, so the cases are easy to tell apart, and the top of the Instructor screen is shorter (a one-line introduction and a one-line golden PDFs box).

### Fixed

#### For Instructors

* Payment Voucher Named Automatically
  Symptom: A counselor's California payment voucher (FTB 3582) that the golden file did not have showed as "A page Audit Pup cannot identify".
  Cause: The voucher prints its form number after several lines of instructions, where Audit Pup did not look for a form name.
  Fix: Audit Pup names the page FTB 3582 from its "Payment Voucher for Individual e-filed Returns FTB 3582" heading.

## 1.1.3, December 14, 2026

### Changed

#### For Counselors

* Quinn Step E: the hints for California wages (CA 540 line 12, FTB 3514 lines 13 and 19) and for the refund check now quote the small print at the bottom of the MWP Worksheet: when all options have been tried, return to the MWP Detail handout Section D, because there are more steps before the process is complete.

### Fixed

#### For Instructors

* Supporting Pages Named Correctly
  Symptom: A TaxSlayer Supporting Notes page was reported as "TaxSlayer notes", whatever screen it came from, and a Supporting Statements page was named after its form alone, so an extra statement read as an extra Schedule CA.
  Cause: Audit Pup gave every Supporting Notes page the same name and named a statement by the first form it found in its title. Pages with the same name could also be compared with each other, such as Schedule C notes with Schedule A notes.
  Fix: Supporting Notes and Supporting Statements pages are shown by their printed title, such as "Supporting Notes for SCHEDULE A", and are compared only with a page of the same title. A Supporting Notes page only the golden return has is missing, and one only the counselor's return has is extra.
* Library Repeats Matched Better
  Symptom: A comment added with Add to library was called much like a library comment for another step, form, or box, and the yellow box could not be cleared without deleting a comment the instructors wanted.
  Cause: The repeat check compared only the words of the two comments.
  Fix: A comment in the library is called a repeat only when the case, the step, and the form match too. Add to library, which does not know the step yet, asks only about a comment on the same form.
* Return Summary Compared Whole
  Symptom: When a counselor's Return summary left out a few lines, such as the direct deposit lines, many rows after them paired the wrong lines, until the report reached the forms.
  Cause: The Return summary runs on from page to page, but Audit Pup compared it one page at a time, so every line that moved to the next page looked missing on one page and extra on the other.
  Fix: The Return summary is compared as one report across its pages. Only the lines that really differ are rows, each shown on the page where it prints.
* Letter Lists Comments Once
  Symptom: The feedback letter could show the same comment twice under one step.
  Cause: The same comment ticked for two rows of a step (one mistake that shows on two forms) was written once for each row.
  Fix: Each comment is written once per step.
* Better Comment Suggestions
  Symptom: A middle initial left out was offered a comment about a misspelled name, the occupation by the signature was offered a QCD comment, and a missing or extra page such as the Simplified Method Worksheet had no suggestion.
  Cause: Suggestions matched any shared word, even an ordinary one, and no library comment was filed under those page names.
  Fix: A middle initial or an occupation row is offered only a comment about it, and the comment library (version 10) has comments filed under the Simplified Method Worksheet, FTB 8455, Form 1040-V, and FTB 3853 pages and for the occupation.

## 1.1.2, December 10, 2026

### Changed

#### For Instructors

* In the Kent case, FTB 3532 Part I marital status checked on line 1a (Not legally married) instead of line 1b (Surviving spouse) is counted with the unreported differences instead of listed, because the instructors accept either. Any other box is still listed, and every other case must match the golden file.
* A care provider's name or address on FTB 3506 Part II follows the same first 6 characters rule as Form 2441 Part I, so one typo is treated the same on both forms.
* A comment sent with Add to library that needs a look (one Audit Pup cannot use, a misspelled form, a line with no word, or one much like a library comment) is listed at the top of the Instructor screen in a yellow box. Add to library also says when the library already has a comment much like the one written for the row.

### Fixed

#### For Instructors

* Yes And No Boxes Labeled
  Symptom: When the golden file had Yes checked and the counselor checked No, the report row showed only "X" and "X" with no line name, so it was easy to miss.
  Cause: The report showed the check mark but not which box it was in. It also could not find the question when the question was printed on a different line from the box.
  Fix: The row now shows which box is checked, such as "X Yes" and "X No", and uses the question beside the box as the line name.
* Missing Check Marks Shown
  Symptom: A check mark missing on Form 1040 did not get its own row. It was listed only as an extra page of a Form 1099-R row.
  Cause: Differences that look the same on several pages are joined into one row, and every check mark looks the same ("X").
  Fix: Check marks are joined into one row only when their line names also match.
* Add To Library Line Fixed
  Symptom: Add to library filled in Line 0 for a row on the list of income forms.
  Cause: The last number of the row, an amount, was read as its line number.
  Fix: A number after other amounts, or after the word line in a sentence, is not read as a line number.

## 1.1.1, December 8, 2026

### Changed

#### For Counselors

* What's new lists each version's changes in two lists, For counselors and For instructors, so each reader finds their own changes.

### Fixed

#### For Instructors

* Instructor Update Check Added
  Symptom: Instructor mode made reports with an older version of Audit Pup after a new version was published.
  Cause: The newer-version check ran only on the counselor screen.
  Fix: Instructor mode checks for a new version before each report and shows the update box on the Instructor screen. On the website it makes no new report until Update, and the report on screen stays.

## 1.1.0, December 8, 2026

### Added

* Instructor mode suggests comments from the instructors' comment library for each difference in a counselor's return, with the counselor's own amount filled in. The library is the instructors' Google Sheet, read each time a report is made, with a built-in copy when the Sheet cannot be reached.
* Add to library: an instructor can add a new comment with a short form, and it is offered at once.
* Instructor mode has a TS Notes checklist (Found, Needs improvement, or Missing) and a Write a comment box for each row, and Copy feedback letter puts every chosen comment into one letter for the counselor.
* Graham has a second golden return for the itemized choice (Step R2). Instructor mode compares with both and uses the closer one, and the report says which.
* One report is one counselor: you can drop the files one at a time, and the report lists which of the five cases it has so far. A file named for another counselor asks before clearing a report that does not have all five cases.

### Changed

* Instructor mode pairs repeated forms (W-2s, 1099s) by payer and lists (dependents, payers, donations) by who each entry is, so a return entered in a different order is no longer reported as many differences.
* Instructor mode no longer reports: a payer's name or address on a W-2, 1099, 1098, SSA-1099 or RRB-1099, a care provider on Form 2441, or a charity on Form 8283, when its first 6 characters and every number match; directions in an address (North or N); and FORM 8867 on the Return summary. A middle initial is now reported on Form 1040 and 1040-SR.
* On Schedule C, a difference on an expense line other than lines 1, 7, 8, 9, 16b, 22, 28 and 31 is tagged Placement may vary.
* Each difference shows a picture of the whole printed line on the counselor's page, with the difference outlined.
* Characters printed one per box (an SSN or a total) are read as one number, and the same word difference printed on several pages is one row.

### Fixed

* Dependent Credit Box Read
  Symptom: Baylor and Quinn note N1 checked the child tax credit box of the first dependent column on Form 1040.
  Cause: The box was read by position instead of by the dependent the note names.
  Fix: The note now reads the box in the named dependent's column.

## 1.0.0, December 2, 2026

### Changed

* Audit Pup is out of beta: version 1.0 is for every counselor.
* Choose PDF opens the file window in Downloads, where Chrome saves the PDF from TaxSlayer, and after that in the folder you used last.
* One Users Guide for everyone: the Audit Pup pack, a Quick Start on the first page, then a step by step part with pictures, from Preview Return in TaxSlayer to reading your results, and how to turn in your five cases at the end. It is also a PDF, for email. The beta testers section is gone.
* A short Instructor Guide, also a PDF, linked from Instructor mode.
* Zeke's first message says to click Preview Return in TaxSlayer and download the PDF.
* Instructor mode counts a street type written out or abbreviated in an address (Court or CT, Avenue or AVE) with the unreported differences instead of listing it. Misspelled street names are still listed.
* Security: Audit Pup tells the browser exactly what the page may load or contact (its own code, the reward dog photo, and the version check), so text read from a PDF can never run as code or send data anywhere. Names read from a PDF are always shown as plain text, and the reward photo is only taken from the dog photo site.

## 0.21.0, November 24, 2026

### Added

* Parks Step O checks next year's federal estimated tax vouchers in your PDF: four Form 1040-ES vouchers of $803 each.
* Kent Steps K and O check the Capital Loss Carryover Worksheet in your PDF (answer key notes N9 and N13b). Form 1040 line 7a stops at -$3,000, so a capital loss carryover mistake can leave that line correct; the worksheet shows it.
* Instructor mode compares Parks returns with the instructors' new Parks golden file, which has the four estimate vouchers, so a counselor who makes them no longer sees them reported as extra pages.

### Fixed

* Clearer Medicaid Waiver Hint
  Symptom: The Quinn hint for Form 1040 line 1d said the Medicaid Waiver Payment had no W-2.
  Cause: The hint did not match the problem, where the payment is on a W-2 with nothing in box 1.
  Fix: The hint and the line's name now say the payment is not in box 1 of a W-2.
* Complete Adjusted Gross Income Hint
  Symptom: The Baylor hint for Form 1040 line 11a listed only some of the items that change it.
  Cause: The hint named the adjustments but not the Schedule 1 income.
  Fix: The hint now names the Schedule 1 income on lines 1 through 9 as well.
* Kent Capital Gain Hint Completed
  Symptom: The Kent hint for Form 1040 line 7a did not name Step O.
  Cause: The hint left out last year's capital loss carryover, which Step O adds.
  Fix: The hint now names Step O and points to Schedule D lines 6 and 14.

## 0.20.0, November 23, 2026

### Added

* Instructor mode, for the instructors who grade students' final returns. Click Instructor at the bottom of the page and enter the passcode. Drop a counselor's Quality Review PDFs (up to 5) and Audit Pup compares each one with the case's golden file: missing and extra pages, then every difference by form and line, with a small picture of that place on the counselor's page and its PDF page number. A difference printed on several pages is one row that lists them. Dates, the preparer's PTIN, e-file PINs, TaxSlayer's Link numbers and middle initials are counted in a closed list instead. Copy report puts the report into your notes or an email. Counselors checking their steps see no change.

## 0.19.2, November 20, 2026

### Changed

* What's new shows each fix with a short title, then what you saw (Symptom), why it happened (Cause), and what changed (Fix), each on its own line. The fixes in version 0.19.1 are written this way too.

## 0.19.1, November 20, 2026

### Fixed

* Dependent Months Checked Exactly
  Symptom: A dependent's months in the home could be marked correct when they did not match the problem.
  Cause: The check accepted any number of months from 7 up.
  Fix: The months must now match the problem exactly, in every case.
* Hints Name Every Step
  Symptom: Some hints named only some of the steps that change their line.
  Cause: Those hints did not list every step where the answer key changes the line.
  Fix: 17 hints now name every step that changes their line.
* Answer Key Notes Completed
  Symptom: Three Kent answer key notes were missing some numbers.
  Cause: Short lines of those notes were left out.
  Fix: The missing numbers are restored, and every note is now checked against the answer sheet.
* Corrected PDF Read Again
  Symptom: A corrected PDF chosen under the same file name was not checked.
  Cause: The file picker kept the last file chosen.
  Fix: The picker is now cleared after each choice.
* Congratulations After The Last Step
  Symptom: After the last step of a case, Zeke said to start Step A.
  Cause: The message pointed to the first step not yet checked.
  Fix: Zeke now congratulates you and names any steps not yet checked.

### Changed

* The Start over link now names the case, for example Start Kent Over, and asks you to confirm erasing that case only. Your other cases are never changed.

## 0.19.0, November 19, 2026

### Added

* A fifth case: Kent (Karl Kent, 2025), with 17 steps covering a W-2, seller-financed mortgage interest, interest and dividends from brokerage statements, last year's state refund, the sale of a home, brokerage sales, a partnership K-1, itemizing, estimated payments, dependent care, an IRA contribution, and the 1095-A. Drop a Kent PDF and Audit Pup picks the case for you, or choose it in the Case box.

## 0.18.0, November 19, 2026

### Added

* A fourth case: Parks (Mary Parks, 2025), with 15 steps covering last year's state refund, a Canadian pension, 1099-NEC and 1099-MISC income, casino and California Lottery winnings, alimony, an IRA distribution with basis, itemizing for California, and the California health coverage penalty. Drop a Parks PDF and Audit Pup picks the case for you, or choose it in the Case box.

## 0.17.0, November 18, 2026

### Added

* A third case: Graham (Stacey and Sean Graham, 2025), with 23 steps covering self-employment, IRA and pension 1099-R forms, Social Security, railroad retirement, military retirement, adjustments, itemizing, and the education credit. Drop a Graham PDF and Audit Pup picks the case for you, or choose it in the Case box.
* Some answer key notes, such as a Preparer Note or your filing status, are checked again at every later step, in one row, Notes from earlier steps. If one is missing from a later PDF, that row names it. Boxes you tick yourself, such as a TS Note, are not asked about again.
* Checkboxes on the return are checked too, such as the Rollover, QCD, and PSO boxes on Form 1040 lines 4c and 5c, and lines on California Schedule CA.
* Audit Pup checks for a newer version when you open it, when you come back to its tab, and before every check. If there is one, a yellow box asks you to click Update, and Check stays off until you do, so you never check against an old answer key. Your progress is kept.
* A downloaded copy of Audit Pup tells you when it is out of date and opens the website for you.
* Audit Pup picks the case for you from the name on the Form 1040. If you drop a PDF for a different case than the one showing, it switches to that case and Zeke tells you.
* A Users Guide button at the top opens the counselor guide inside Audit Pup, including a section for beta testers on what to try and how to report a problem.

### Fixed

* Baylor Step I: the Preparer Note hint now says plainly that a Preparer Note is not the same as a TS Note, and that Pub 4012 gives the steps for entering it for election worker pay.

### Changed

* The drop box is now at the top, with a solid outline and a Choose PDF button, and it lights up when you drag a file over the page. The case and step boxes and the Check button come next.
* After you choose a PDF, the drop box shrinks to one gray bar with your file name, and the Check button turns gold with an arrow, so the next click is clear. Until then it says Choose a PDF first. Your progress is now below it, with smaller paws (the step letter and its status), so long cases fit on two rows.

## 0.16.0, November 9, 2026

### Added

* If your PDF does not pass the step you picked but matches a different step, for example the PDF you printed for the previous step, a yellow box names that step, with a button to check against it. Your progress for the step you picked does not change.

### Changed

* The lines that should still be blank at your step are now checked together in one row, Lines that should be blank, at the end of the list. If any of them has an amount, that row lists each one. The list of checks is much shorter.

## 0.15.0, November 9, 2026

### Fixed

* Screen readers now read the step trail, the drop box, and the reward the same way they appear on screen, and the What's new panel can be scrolled with the keyboard.

### Changed

* Quinn now checks every line on its answer sheet, including the lines that should be blank or $0 (federal lines 15, 16, 24, and 37, and California lines 14, 16, 35, 64, and 111), the same way Baylor does. Quinn steps now have more checks, so a score such as 4 of 4 is now 34 of 34.
* Checking a later step's PDF for an earlier step now shows the lines that do not match, instead of a "Did you pick the right step?" box.
* The New tag on the Version button is a deeper gold, so it is easier to read.

## 0.14.0, November 8, 2026

### Added

* A second case: Baylor (Michael Baylor, 2025), with 15 steps from basic information to e-filing. Pick it in the first box.
* Each case keeps its own progress. Switch cases and come back without losing your place. Start over erases only the case you picked.
* Audit Pup opens on the case you used last.
* Lines that should still be blank at a step are checked too. If one has an amount, its hint shows the answer key as blank or $0.
* Some answer key notes are now read from your PDF: the Identity Protection PIN, a Preparer Note, the child tax credit box, and the address on a W-2.
* Baylor has a TS Note box at each step that needs one (Steps A, E, I, and N).

## 0.13.0, November 5, 2026

### Added

* A new look: the Audit Pup seal with a drawing of Zeke, warm sketchbook colors, and Atkinson Hyperlegible, a typeface made for easy reading.
* Zeke, the chief inspector, tells you what to do next in a speech bubble at the top of the page.
* Three dogs show your result: Zion, the corrections officer, when something needs fixing (red); Bailey, the follow-up clerk, when there is more to do (yellow); and Zeke when the step is done (green).
* Your progress is now a paw-print trail of steps. Long cases wrap onto more rows.
* The drop box and the Check button name the selected step, for example "Drop your Step D PDF here" and "Check Step D".
* The reward dog photo now appears in an "Approved!" snapshot with a few paw prints.

### Changed

* The "Check Step D now" button is gone from the results. Zeke names the next step at the top of the page instead, and the trail shows it selected.

## 0.12.0, November 5, 2026

### Added

* When a step is done, Audit Pup selects the next step for you and clears the old file. Tap "Check Step D now" (or whichever step is next) to jump back to the drop box.
* When every step of the case is done, Audit Pup tells you so.

### Fixed

* On the website, a page that did not finish loading now says to reload it, instead of asking you to download a fresh copy.

## 0.11.0, November 5, 2026

### Added

* Audit Pup now remembers your progress on this computer: which steps you finished, your MWP Worksheet totals, and your TS Note checkbox. It is still there after you close and reopen the page.
* A progress row under the step picker shows each step as Done, Fix, To finish, or Not checked. Tap a step to select it.
* Audit Pup opens on the first step you have not finished.
* Start over erases your saved progress for the case.

### Changed

* Progress is saved only in this browser on this computer. Clearing your browsing history erases it, and it does not follow you to another computer.

## 0.10.0, November 4, 2026

### Added

* A Version button at the top of the page. Tap it to see what changed in each version. A small "New" tag appears on it the first time you open a new version.

## 0.9.0, November 4, 2026

### Added

* Same-file warning: if you check a PDF for a later step that you already checked for an earlier step, Audit Pup asks you to print a new PDF from TaxSlayer first.
* The version number and build date at the bottom of the page and in the file name.
* A clear message if the file is opened in a preview instead of a browser, or if the file was damaged in sending.

### What this version includes

* Case: Quinn (Raymond Quinn, 2025), Steps A, B, D, E, and F.
* Checks for Form 1040, California Form 540, and FTB 3514 in answer key order, plus answer key notes N1, N2, N3, and NN.
* A hint with the answer key value on every line that needs another look.
* A warning if the PDF looks like it belongs to a later step.
* A score that stays at the top while you scroll, and a dog when everything is done.
* Large print, and a layout that fits Chromebook screens.
* Works offline in Chrome, and in Safari 15 or newer on a Mac.

## Earlier test copies

Earlier test copies had no version number (dated October 26 to November 4, 2026). If you still have one, replace it with this version.
