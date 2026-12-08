# Audit Pup Instructor Guide

Instructor mode compares a counselor's final Quality Review PDFs with the instructors' golden files and lists every difference, in place of the manual PDF compare. Counselors never see it.

This guide is for Audit Pup 1.1.1. It changes with every release, so use the guide for the version on the website.

## Use It

1. Click **Instructor** at the bottom of the page and enter the passcode (ask the Tax-Aide instructor lead). It stays on in this browser until you click **Leave instructor mode**.
2. Counselors name each PDF with their initials, a space, and the case name, for example `JD Quinn.pdf` (John Doe) (the Users Guide tells them to). Rename any that are not named this way: the report reads the initials from the file names, or says **Unknown**.
3. Drop up to 5 PDFs on the box, one per case, or click **Choose PDFs** (it opens in Downloads). Each file's case comes from the name on its Form 1040, and page order does not matter. One report is one counselor: you can drop the files one at a time, and the line under the counselor's initials says which of the five cases the report has so far and which are not added yet. A file named with other initials starts a new report. If the report on screen does not have all five cases yet, Audit Pup asks first in a yellow box, **Start a new report?**, which names both counselors and the cases still missing: you can start the new report or keep the one on screen. When a new report starts, a yellow box says so and which cases the earlier report had (drop that counselor's files again to see it). A yellow box also warns when one drop holds files named for different counselors.
4. Read the report: one section per case, in alphabetical order. Missing and extra pages come first, then one row per difference with the golden value and the counselor's value, and under it a picture of that whole printed line on the counselor's page, with the difference outlined. On Schedule C, lines 1, 7, 8, 9, 16b, 22, 28 and 31 must match the golden file; a difference on any other expense line is tagged **Placement may vary**, since a counselor can reasonably put a cost on another line, so decide whether to comment.
5. Click **Copy report** to paste it into notes or an email.
6. Under each row is the comment from the instructors' comment library that best matches that difference (two when they match equally well), from any form of the case. When no comment really matches, none is shown. A comment the instructors wrote for several steps (such as the 1099-R state boxes, once for each 1099-R) is shown once, with a menu of its steps: choose the step where the counselor made the mistake, and the letter puts the comment under that step. Open **More comments** for the other comments on that form. Tick a comment to use it; its words open so you can change them. Where a comment says what the counselor entered, the counselor's value is already filled in. Click **Write a comment** to add your own, and pick the step it belongs to. To keep a comment for every instructor, click **Add to library** beside the row: the instructors' Google Form opens with the case and form filled in, the line when the row has a line number, and the comment and step you wrote for that row with **Write a comment**. Write $xxxx where the counselor's value goes, so the comment fits every counselor. Check the answers and submit. It is used from the next report on, with no approval step.
7. Below each case's table, **Other comments** lists the case's comments for mistakes the PDF does not show, and the **TS Notes checklist** lists every TS Note the case expects. TaxSlayer does not print TS Notes, so open the return in TaxSlayer and mark each one **Found**, **Needs improvement** (there, but it does not say why and how the entry was made), or **Missing**.
8. Click **Copy feedback letter**: it puts every comment you ticked or wrote, and each TS Note marked missing or needing improvement (with the answer sheet's example note), into one letter grouped by case and step, ready to paste into an email. The header says which version of the comment library is in use, read from the instructors' Google Sheet each time Instructor mode makes its first report; a yellow box means the Sheet could not be reached and an older copy is used (the last one read in this browser, else the one built into Audit Pup). Use Instructor mode on the Audit Pup website: Google lets only the website read the Sheet, so a copy of Audit Pup saved on your computer always uses an older copy and its yellow box says so.
9. Under the comment library line, Audit Pup lists any library rows it cannot use or uses the wrong way, with the row number in the Sheet and the reason (a misspelled form, case, step or status, a form name written the short way such as Sch E or CA 540, with the exact name to use, a step the case does not have, a line number with no word in front, a misspelled $xxxx, or a repeated row). Fix those rows in the Sheet, so no comment goes silent. A form the return does not print is fine: that comment is listed under Other comments for the case, for mistakes the PDF does not show.

## What The Report Leaves Out

Instructors never comment on these differences, so the report does not list them in its table of differences. Instead, each case shows how many there were, under **unreported differences**, in a list you can open to see each one:

* Dates after the tax year (when the return was printed, prepared or signed)
* The paid preparer's PTIN
* Self-select e-file signature PINs (the IP PIN is always reported)
* TaxSlayer's own Link numbers
* A middle initial added or left out, on any form but Form 1040 (on Form 1040 and 1040-SR, dependents included, names must match exactly, middle initial too; first and last names must match exactly everywhere)
* A street type written out or abbreviated, such as Court or CT
* A direction written out or abbreviated in an address, such as North or N
* FORM 8867 (DUE DILIGENCE CHECKLIST) in the list of forms on the Return summary
* A payer's, employer's, care provider's or charity's name or address (on a W-2, 1099, 1098 or SSA-1099, in Form 2441 Part I, or in Form 8283 Section A, not its property description) whose first 6 characters and every number match the golden file (for example WELLS FARGO BANK for WELLS FARGO BANK NA). Never the taxpayer, spouse or a dependent: their names are always compared exactly.
* Social Security and railroad retirement benefits entered on one line instead of two (or two instead of one) on page 2 of the return summary, when the amounts add up exactly

The instructors own this list. To add or change an item, tell Carter.

## Good To Know

* A difference printed on several pages (an address on every form) is one row that names its other pages, even when each form prints it a little differently (with ADDRESS : in front, or the house number in its own box). Wrong amounts on different lines stay separate rows.
* Numbers and names TaxSlayer prints one character per box (Form 8949 totals, CA 540 names and SSNs) are compared as whole numbers and names. Pages of the same name, such as four estimate vouchers, are one row.
* TaxSlayer's notes page is one row with both sets of notes, since every counselor words notes differently.
* TS Notes are not printed in any PDF. Check them in TaxSlayer.
* Some TaxSlayer pages print their title in a font Audit Pup cannot read. Every such page in the golden files has been named by hand (for example Form 8962 in Kent), so the report shows its real name. When a counselor's return has an extra page like this that is not in the golden file, a yellow box at the top of the case says "A page Audit Pup cannot identify" and gives the page number. Audit Pup cannot compare that page line by line, so check it by hand, and send Carter the case and page number so it can be named.
* Forms and lists can be entered in any order. Repeated forms (W-2s, 1099-Rs, even two 1099-Rs printed on one page) pair by the payer or employer, and lists (the forms on the Return summary, payers, sales, providers, dependents on Form 1040 and CA Form 540) pair by who each entry is. A wrong amount is then one row, not a row for every entry that moved. A taxpayer and spouse entered the other way round is still reported.
* Graham has two golden files: Stacey's itemized deductions at Step R2 do not exceed the California standard deduction (answer sheet Note N15), so entering them is not needed but is allowed. Audit Pup compares the Graham return with both and uses the one it matches best; the line under the file name says which ("Compared with the golden file with the Step R2 itemized list, which this return matches best.").
* When a new version of Audit Pup is out, a yellow box on the Instructor screen says **Please update Audit Pup before you make a report.** Audit Pup asks the website before each report, and until you click Update it reads no new PDFs, so every report uses the newest golden files and rules. The report already on screen stays until you update; updating clears it, so copy it first if you still need it. A copy of Audit Pup saved on your computer says it is out of date instead and still works.
* When a golden file changes, send the new PDF to Carter so Audit Pup compares against it.
* Questions or problems: Carter Wells, jcwells74@yahoo.com.
