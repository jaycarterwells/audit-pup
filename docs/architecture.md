# Audit Pup Architecture

The working copy of this document is the Claude doc "Audit Pup Architecture" (https://claude.ai/artifact/TxNuWciMTLcn2pDoELhMfF). This file is its copy in the repository, kept up to date with each release; the pictures are in `docs/architecture/`.

## Introduction and goals

Audit Pup checks a counselor's TaxSlayer PDF for one step of a practice case against that step's answer key, and shows a hint for every line that is wrong. Instructors use its Instructor mode to compare a counselor's final returns with the golden files. Users are volunteer counselors on Chromebooks, and instructors.

Goals, most important first:

1. **Never mark a wrong line correct.** Exact match only. In Instructor mode, never hide a real difference.
2. **Hints teach.** A hint shows how to find the problem, not how to fix it, and gives the value from the published answer key.
3. **User friendly for all, on a Chromebook.** Easy for every counselor and instructor to understand and use: large print, plain words, few steps, one clear next action.
4. **Free and private.** Runs in the browser: no accounts, no server, works offline.

## Constraints

- **One file, under 10 MB.** The live site is one self-contained web page that can also be downloaded and used offline. A build check fails if the page file reaches 10 MB. Today it is about 4 MB, and each case adds about 0.3 MB.
- **Browsers.** Chrome on Chromebooks, and Safari 15 or newer on Macs.
- **Practice data only.** Every case is made-up TaxSlayer Practice Lab data.
- **Answer keys from the answer sheets.** Imported by a tool, never typed.
- **Known-good code only.** All work is on a dev branch per feature, made from main and kept current with it. A change reaches main only through a pull request whose full test suite passes, and only with the product owner's approval.
- **Release timing.** A merge to main only makes a draft release. Nothing goes live until the product owner reads the release notes and publishes. After each publish, the product owner decides which open dev branches are brought up to date with main.

## Context and scope

![Context: Audit Pup and the people and systems around it](architecture/context.png)

In scope: checking PDFs and showing results. Out of scope: TaxSlayer itself, and keeping any record of counselors' scores or reports. Audit Pup stores nothing outside the browser it runs in.

## Building blocks

![Building blocks: what is inside the page, and the files behind each box](architecture/building-blocks.png)

Arrows point from the user of a part to the part it uses. The step printouts and golden PDFs are not in the page: the tests use them to prove each answer key and reader.

## Control files

These files decide what Audit Pup does, so a person reviews every change to them. Everything else is code that the tests check.

| File | What it decides | Reviewed by |
| --- | --- | --- |
| [source/unreported.js](../source/unreported.js) | The differences Instructor mode leaves out of the rows | Instructors |
| [docs/hints.md](hints.md) | Every hint counselors see, listed for review (made from the case files) | Instructors |
| cases/&lt;case&gt;/answer_sheet.doc | The answer key, imported by a tool | Case author |
| cases/&lt;case&gt;/answer_sheet_corrections.json and the exceptions in case.json | Answer sheet and printout errors the case author confirmed | Case author |
| cases/&lt;case&gt;/&lt;Case&gt;_Golden.pdf | The return Instructor mode compares against | Instructors |
| [docs/release-notes.md](release-notes.md) | What's new and the GitHub release notes | Product owner |
| [docs/users-guide.md](users-guide.md) | The Users Guide | Product owner |
| The comment library Sheet ("Audit Pup comment library"), copied into source/library/ at each release | The comments Instructor mode suggests, and its version | Instructors |
| cases/&lt;case&gt;/&lt;Case&gt;_Golden_&lt;Name&gt;.pdf | A second golden return a case accepts (Graham, itemized) | Instructors |
| The passcode, in source/instructor.js | Who can turn on Instructor mode | Product owner |

## How a check runs

![How a check runs: from dropped PDF to result, with the file doing each step](architecture/check-flow.png)

**Read each amount:** for every line the step checks (its case file, such as quinn.js, lists them), the engine finds that line's printed label on its form (for example "1a" on Form 1040) and reads the dollar amount printed in the same row.

## How Instructor mode compares a return

An instructor drops a counselor's final PDFs and sees every difference from the golden return, by form and line, in place of the manual PDF compare. Counselors never see Instructor mode.

1. Click **Instructor** at the bottom of the page and enter the passcode. It stays on in that browser until **Leave instructor mode**.
2. Drop one counselor's Quality Review PDFs, up to 5, all at once or one at a time. Each file's case is picked from the 1040 name. One report is one counselor: the report lists which of the five cases it has so far. A file named for another counselor starts a new report, and Audit Pup asks first when the report on screen does not have all five cases.
3. While it works, the screen says which file and case it is reading and comparing. Then read the report: one section per case, in alphabetical order, as in the example below.
4. Under each row, pick a suggested comment, write one, or add a new one to the library. Mark each TS Note Found, Needs improvement, or Missing.
5. Click **Copy report** to paste the report into notes or an email, or **Copy feedback letter** for the letter to the counselor.

![Instructor mode report: an example for one counselor, made-up values](architecture/instructor-report.png)

Each row is one difference. Missing and extra pages come first. Under each row is a picture of the whole printed line on the counselor's page, with the difference outlined, so the instructor sees it in context, and then the suggested comment from the library.

**Any order.** Repeated forms (W-2s, 1099s) pair by payer, ID numbers first, and two forms printed on one page are split and paired one by one. Lists inside a page (dependents, payers, donations) pair by who each entry is, never by position. A taxpayer and spouse swapped is still reported.

**Repeated differences are one row.** A difference printed on several pages (an address on every form, an amount carried forward) is one row that names its other pages, and the same word difference is one row wherever it prints. Pages of the same name, such as four estimate vouchers, are one row. Each Supporting Notes page (the notepad of one TaxSlayer screen) is one row showing both sets of notes, since every counselor words notes differently.

**The Return summary is one report.** TaxSlayer's Return summary runs on from page to page, so a counselor who leaves out a few lines (no direct deposit lines, a form not listed) moves every later line up, across the page breaks. `flowUnits` in `compare.js` joins each side's summary pages into one long page before pairing rows (the header repeated at the top of each later continuation page is left out only when it is exactly the first continuation page's header, so a header that differs is still compared), and each row is put back on the page where it prints (`flowPart`). A summary one page longer or shorter is not a missing or extra page; a summary page removed is reported as its lines. `FLOWING` names the reports that run on; today only the Return summary does. The compare sweep leaves out a line near the top of every golden summary and checks that it is the only row, and changes every number and word of the joined summary (an instructor's report, December 13, 2026).

**Supporting pages keep their printed title.** TaxSlayer's Supporting Notes for each screen ("Supporting Notes for SCHEDULE A"), Supporting Statements ("Supporting Statements for Schedule CA") and other statements ("Statement of Publicly Traded Partnerships") are named by their own title, the words after "for" as printed, and pair only with a page of the same title (an instructor, December 14, 2026). Neither kind is e-filed: both are for the taxpayer's records and quality review. So a Supporting Notes page only the golden return has is missing (Graham's Schedule A notes list the PSO and OPM premiums, a best practice), one only the counselor's return has is extra for the instructor to comment on, and a statement never takes its form's name.

**The counselor's name.** The report header shows the counselor's initials from the file names ("JD Quinn.pdf": initials, a space, the case name), or Unknown, and the date each PDF was printed.

**How the comparison works** (`compare.js`):

![How Instructor mode compares a return: from dropped PDFs to the report, with the file doing each step](architecture/instructor-flow.png)

One TaxSlayer font prints its letters 29 places early; the comparison shifts them back so those pages are compared too. Characters printed one per box (an SSN, a total) are read as one value. A case can have more than one golden return (Graham, for the itemized choice); the report uses the closer one and names it.

### Unreported differences

These differences are never shown as rows. Each case lists them in a closed list with a count, so nothing is lost. The instructors own this list; Audit Pup reads it from source/unreported.js, a control file, and this table changes with it.

| Unreported difference | Where it prints | Why it is not reported |
| --- | --- | --- |
| Dates the return was printed, prepared or signed | Summary pages, Form 8879, FTB 8879, consent forms, paid preparer box | They change every time a return is printed |
| Paid preparer details (PTIN, firm, phone) | Form 1040 page 2, California forms | Set by each practice lab account, not entered by the counselor |
| Self-select e-file signature PINs | Form 8879, FTB 8879, consent forms | Any 5 digits the counselor chooses are correct. The IP PIN is still reported |
| Page order | The whole printout | Pages are paired by form, so a different order is not a difference |
| TaxSlayer's own Link numbers (for example Link:5004) | Schedule E and other forms TaxSlayer links | TaxSlayer prints them; the counselor never types them |
| A middle initial added or left out | Names of the taxpayer, spouse and dependents, except on Form 1040 and 1040-SR (the instructors, December 8) | A middle initial does not matter elsewhere. First and last names must be spelled exactly, so every other spelling difference in a name or address is reported |
| A street type or direction written out or abbreviated (Court or CT, Avenue or AVE, North or N) | Addresses on every form | The same address either way, checked on the whole printed address of the line (from 1.3.0), so a house number printed apart from its street still counts. A misspelled street name, a different street type or a different number is still reported |
| A payer's, provider's or charity's name or address whose first 6 characters and every number match (the instructors, December 8) | W-2, 1099, 1098, SSA-1099, RRB-1099; Form 2441 Part I and FTB 3506 Part II (Carter, December 10); Form 8283 Section A | A small typo there does not change the return. Never the filer, spouse or dependents, and never the property description |
| FORM 8867 (due diligence checklist) listed or not | Return summary | TaxSlayer lists it on its own |
| Social Security and railroad retirement benefits on one line or on two (the instructors, December 2) | Return summary, page 2 (Graham) | Two rows read together: left out only when the one-line amounts equal the two lines added together, amount by amount. Any other amount is still reported |
| Kent only: FTB 3532 Part I marital status on line 1a instead of 1b, or the other way round (the instructors, December 9) | FTB 3532 (Kent) | Two rows read together: the golden file checks 1b (surviving spouse) and the instructors also accept 1a (not legally married). Left out only when the X moved between exactly those two lines; any other box, or both, is still reported. Every other case is compared exactly |

Everything else is reported. On Schedule C, a difference on an expense line other than lines 1, 7, 8, 9, 16b, 22, 28 and 31 is reported and tagged **Placement may vary**.

## Comment suggestions and the feedback letter

Each report row gets the best matching comment from a library the instructors keep, and the chosen comments become a feedback letter.

### What the instructor gets

- Under each row, the library's best matching comment (two when tied), with the counselor's value filled in where a comment says $xxxx. A comment matches when it names a word of the row, its line number, or the whole page or part on that form. Check one to use it, edit its words, or write a new one. A comment written for several steps is offered once, with a step menu.
- **Add to library** opens the Google Form with the case, form, line and the comment written for the row already filled in; the instructor submits it, and Audit Pup uses it at once (it reads the form's responses too). There is no approval step.
- **Copy feedback letter** gives the checked comments grouped by case and step, in the style of the instructors' comments document.
- **TS Notes checklist:** TaxSlayer does not print TS Notes, so instructors check them live in TaxSlayer. For each case, the screen lists every TS Note the case expects (the case files already name them, for example Graham Steps C, E, F, G, K, L, M and P). The instructor marks each one Found, Needs improvement, or Missing, and the letter quotes the answer sheet's example note for each one not found.

### The library

- One Google Sheet in a shared Drive folder, owned by the D23 lead instructor, with a second owner. The product owner brings its requirements to development. Columns: Case, Form, Line or box, Step, Comment, Status. Instructors edit it freely; Google's version history undoes mistakes.
- New comments come through a Google Form, which always writes the same columns.
- "Publish to web" gives Audit Pup read-only CSV links (the Comments, Version and Form Responses tabs). With the newer-version check, these are Instructor mode's only internet calls. The page's security policy allows docs.google.com and googleusercontent.com for reading only. Google answers these links only for the website, so a downloaded copy uses its built-in copy and says to use the website.
- **Versions:** the Sheet has a Version tab with a version number and date, which the owner raises after each round of changes. The report header shows the version in use and when it was read, for example "Comment library version 7 (December 2), read just now."
- It started from the instructors' 2026 comment list, checked against this year's golden files. A format check lists any row entered the wrong way (an unknown case, form or step), so no comment goes silent.

### How it fits the code

![Comment library: where comments come from, and the fallbacks](architecture/comment-library.png)

- **`library.js`, the one swappable part:** loads the library (columns read by header name, rows it cannot use listed), finds the comments for a report row (same case, form and line; the row already carries all three), and makes the Form link. Moving the library to a database later changes only this file.
- **`instructor.js`:** shows the suggestions, Add to library, and the letter. `compare.js` does not change.
- **Build:** a copy of the Sheet goes into each release (`source/library/`), so Instructor mode never starts empty.

### Guards and tests

- The Sheet cannot be reached: Audit Pup uses the last copy saved in this browser, else the copy built into the release, and shows a yellow warning on the report, for example "The comment library could not be reached. Using version 6 from November 30, which may be out of date."
- Comments are always shown as plain text, and a library that suddenly shrinks by a lot is flagged.
- Tests: reading the CSV (moved columns, bad rows), every fallback with the network off, the warning when the Sheet cannot be reached, the TS Notes checklist for every case, and counselor JD, where each instructor comment the report shows must match a library row.

## Deployment

1. Work happens on a dev branch and goes to main through a pull request; GitHub runs the full test suite on it.
2. The product owner approves, and it is merged to main. A new version number makes a **draft** release; nothing is live yet.
3. The product owner clicks **Publish release**. GitHub builds the page from that release, puts it on GitHub Pages, and checks the live site.
4. Open copies of Audit Pup see the yellow update box, on the counselor screen and on the Instructor screen, before the next check or report. Saved progress is kept.

## Crosscutting concepts

- **Read by position.** A value is found by where it sits on the page, next to its line label, not by guessing from the text.
- **One shared engine.** The page and every test load the same `engine.js`, and Instructor mode calls it too, so a fix reaches every use at once.
- **Blank means blank or $0.** An empty answer key cell is checked, not skipped.
- **Progress stays in the browser.** Saved per case on that computer; nothing is sent anywhere.
- **Words in one place.** The Users Guide and What's new are built into the page from `docs/`, so they always match the version.
- **Accessible.** Large print, keyboard use, screen readers, light and dark themes.

## Quality and testing

Testing has its own document: [docs/test-plan.md](test-plan.md). In short, a 4 minute developer test runs on every change and the full suite runs on every pull request. The planted-mistake sweep changes 36,000 single numbers and proves each one fails its check. The compare sweep plants 34,000 differences in the golden files and proves each one is reported, and a real graded counselor's returns prove every instructor comment a PDF can show is in the report (goal 1).

## Glossary

| Word | Meaning |
| --- | --- |
| Case | One practice tax problem (Quinn, Baylor, Graham, Parks, Kent): the taxpayer's story and documents, split into steps the counselor enters in TaxSlayer in order. Its answer sheet gives the correct values after each step |
| Case file | The file for each case (quinn.js, baylor.js and so on) that lists the lines it checks, its steps, its notes, and the hint for each line |
| Step | One stage of a case (A, B, C and so on), with its own correct values |
| Form | A tax form or schedule as TaxSlayer prints it, such as Form 1040, Schedule A, California Form 540, or a W-2. Audit Pup knows each page's form from its printed header |
| Line | One entry Audit Pup checks, such as Form 1040 line 1a, plus where to find it on the page |
| Answer key | The correct value of every line at every step, imported from the case's answer sheet |
| Note | An answer sheet note checked as a whole: filing status and dependents, IP PIN, Preparer Note, or a TS Note box the counselor checks. From 1.3.0 each case's last step also has two notes for the E-File section, read from the PDF: NE, the refund or payment method (FED TYPE and ST TYPE on the return summary), and NC, the Global Carry Forward consent accepted and signed with the taxpayer PIN |
| Hint | The one message under a failed line. It teaches how to find the problem rather than how to fix it, and gives the answer key value from the published key |
| Step printout | TaxSlayer's PDF of one step (`Quinn_Sec_A.pdf` and so on). Used only by the tests, to prove each step's answer key and reading |
| Golden file | The instructors' final printout of a case ("JA &lt;Case&gt; GOLDEN"), kept as `cases/<case>/<Case>_Golden.pdf`. Instructor mode compares counselors' returns with it |
| Golden data | Every readable value on every page of a golden file, with its position, made by a tool as `golden.json` and built into the page |
| Quality Review PDF | TaxSlayer's full printout: the return plus input forms (W-2s, 1099s) and worksheets |
| Unreported difference | A difference on the defined list that instructors never comment on, such as print dates. Counted under each case in a closed list |
| Comment library | The instructors' Google Sheet of comments, by case, step, form and line, that Instructor mode suggests for report rows |

## Appendix A: State Pilot Plan

A short plan for trying Audit Pup with the California Tax-Aide state training cases (TY2026). It changes as we learn; nothing here is built yet.

### What We Know

- The state training has 7 cases (Alzinga, Binh, Castro, Dorsey, Ewing, Fontanilla, Gupta), each with a Core and an Expanded checkpoint: 14 checkpoints in all.
- Each answer key is a table in the case's student guide PDF (form, line, Core amount, Expanded amount). The keys are federal only: Form 1040 and Schedules 1, 1-A, 2, 3, A, B, C and D, plus Worksheet 4-1. There are no notes (filing status, dependents) and no TS Notes.
- There are no golden PDFs and no step printouts.
- None of the 7 last names match the D23 cases, so the case can still be picked from the PDF.
- A few key values need the state team to confirm them (one Fontanilla total that disagrees with its source line, one Binh row whose text runs together, and values the guides say may change when Practice Lab updates its tables).

### Decisions So Far (Carter, December 8)

- **A pilot only**, with one or two districts, before any statewide use.
- **Counselor mode only.** No Instructor mode for the state cases.
- **Version one has no hints.** The state cases are checked once at the end of each checkpoint, so one early mistake shows on many lines and a line hint would mislead. A failed line shows the answer key value and what the PDF printed. This is an exception to goal 2 for the state cases only.
- **No question up front.** The case comes from the name on the PDF, as today. The counselor picks Core or Expanded; the "Did you pick the right step?" box catches a wrong choice.

### What The Pilot Needs From The State

1. One correct Practice Lab printout for each checkpoint (14 PDFs), to prove every reader and run the planted-mistake sweep.
2. A state contact who confirms the answer keys and tells us when a key changes during the season.
3. The pilot districts and a rough count of counselors.

### Work On Our Side

1. A reader for the answer key tables in the student guides, so the keys are imported, never typed.
2. Readers for the forms Audit Pup does not read yet (Schedules 1-A, B and C), and key rows that name several lines for one amount ("1a, z", "16, 18").
3. Seven case files with two steps each, and the tests over them.
4. How the case menu shows two sets of cases (to decide: grouped headings, one list, or a separate pilot link).
5. A short pilot section in the Users Guide, and a feedback route that is not only one inbox.

### Open Questions

- Which districts, how many counselors, and when the pilot starts.
- Whether the pilot uses the same website or its own link.
- Who answers counselors' questions during the pilot.
- What we measure to decide whether to go further.

### Risks

- **Keys that change mid-season.** Exact matching marks a counselor wrong when Practice Lab has newer values than the key. We need a fast way to update a key.
- **Support load.** Hundreds of counselors means more questions than D23's classes.
- **Hosting.** Not a concern at pilot size: GitHub Pages serves the page, and each browser keeps a copy.

## Appendix B: Instructor Review Aids

Two additions to Instructor mode, proposed December 14, 2026, approved by the D23 lead instructor the same day, and built in 1.2.0 (`source/review.js`). The pictures are the mock-ups the instructors reviewed, drawn on a real Audit Pup report with real TaxSlayer pages.

### No Comment Needed

Each row gets one small checkbox, **No comment needed**, so an instructor can mark a difference as looked at and fine. A Graham report can have 40 rows; today nothing shows which ones the instructor has already decided on, so after a break, or on a long report, it is easy to lose the place or skip a row.

* A row is **reviewed** when the instructor checks No comment needed or picks or writes a comment for it. A reviewed row is grayed as a whole, and its box can still be unchecked.
* The case heading counts them, with every TS Note marked in the TS Notes checklist as one more item, for example **3 of 49 reviewed** (41 rows and 8 TS Notes; Carter, December 14), so the instructor knows when the case is done. Each case heading is a gold banner with space above it, so the five cases are easy to tell apart (Carter, December 14).
* A live summary at the top of the report has one button per case ("Baylor: 3 of 21 reviewed", green when done) that goes to that case, and the total for the counselor (Carter, December 14).
* **Hide reviewed rows** (off at first) leaves only the rows still to decide visible.
* The whole review is kept in the browser (local storage, `auditpup.review.v1`) by counselor and case: the No comment needed checkboxes, the comments checked (as edited, with their step), the comments written, and the TS Notes checklist, so it is all there when the instructor drops the same counselor's PDF again later (the lead instructor and Carter, December 14). A row is known by what it shows (its form, line, golden and counselor values), never its place in the list, so a fixed row drops out with its marks. A fully marked counselor (five cases, every row) takes about 50 KB, so a browser holds about a hundred; a review not opened for 200 days is dropped, and when storage is full the oldest review makes room. **Clear this review** clears one case after a yes or no question. The No comment needed checkboxes never go into the copied report or the feedback letter.

It does not clutter the report: it is one line under each row, shared with the Show both pages button below. The counter replaces counting by hand, and hiding handled rows makes a long report shorter as the instructor works.

![The case banner with the reviewed count](architecture/review-aids-counter.png)

![The summary at the top of the report, one button per case](architecture/review-aids-summary.png)

![One row with its suggestion, No comment needed, and Show both pages](architecture/review-aids-row.png)

### Show Both Pages

An instructor who wants more context than the row picture opens the real golden page and the real counselor page side by side, with the row marked on both.

One-time setup. A box on the Instructor screen asks the instructor to pick the golden PDFs once. Audit Pup keeps its own copy of them in the browser's storage on that computer, the same place it keeps saved progress, so they are there at every visit. It never sends them anywhere. It finds each case by what the PDF says, not its file name, and checks that each PDF is the same golden return it compares with (its `golden.json`). The one-line box says how many golden PDFs are "remembered in this browser" and names any still to pick (Carter, December 14: the instructor's own files are never moved or changed; a web page cannot find a file on the computer again by itself, so the browser keeps a copy). When a golden file changes, it asks for that one again. One button, **Pick golden PDFs**, at the right, replaces what the browser remembers (no remove button: it read as deleting the instructor's own files). Carter kept this pick-once step (December 17) over two other ways: building the golden PDFs into the page (about 9 MB more, past the 10 MB page limit, loaded by every counselor) or fetching them from the Audit Pup website, so Audit Pup still runs as a standalone page with no network. If that standalone goal is ever dropped, look at this decision again: fetching the golden PDFs from the website would remove the step.

![The setup box before the golden PDFs are picked](architecture/review-aids-setup.png)

![The setup box once the golden PDFs are remembered](architecture/review-aids-setup-done.png)

The viewer. With the golden PDFs kept, each row has a **Show both pages** button. It opens both pages at the row: the golden page boxed in gold, the counselor's in red. **Previous row** and **Next row** step through the report without closing it, and each page can be scrolled or zoomed. The counselor's page comes from the PDF already dropped.

![Show both pages on the Graham dependents row: the real golden page 13 and the counselor's page 13](architecture/review-aids-both-pages.png)

How it fits the code: `review.js` (put into the page after `instructor.js`) keeps the golden PDFs in the browser's storage (IndexedDB, database `auditpup-golden`, which Chrome, Edge and Safari all have) and draws the two pages with pdf.js, as the row pictures are drawn; `compare.js` gives each row its golden page and place (`goldenPage`, `gy`, `gxr`) beside the counselor's. A PDF is accepted when its SHA-256 matches a `golden.json`, or, for a golden PDF saved again, when its printed text matches exactly, or, for the golden return printed again on another day, when every line matches but dates after the tax year (`sameReturnReprinted` in `compare.js`, 1.2.2: the instructors' shared "JA Graham.pdf" was printed December 4 instead of October 3); a variant golden return (Graham itemized) draws each page from the PDF it came from. It works the same in every browser the instructors use, Chromebooks and Macs (Chrome or Safari) alike. Safari can clear a site's storage after a few weeks without a visit, so after a long break Audit Pup may ask for the golden PDFs again. Without them nothing changes. No new outside address, so the security policy stays as it is.

## Appendix C: Return Summary Compared Section By Section

A change to how Instructor mode compares TaxSlayer's Return summary, proposed December 16, 2026, chosen by Carter the same day, and built in 1.2.1 (Carter: a bug from the instructors' point of view, so in the same release).

### Why The Summary Needs Its Own Approach

Every other page Audit Pup compares is a fixed form: Form 1040 line 11 is always in the same place. The Return summary is a report that TaxSlayer builds from what was entered, so what it holds, and where, changes from return to return:

* Sections come and go. Parks has an Estimated Payment Voucher Amounts section only when vouchers were made; a Baylor return with mail instead of direct debit has no Direct Debit Information block; a return with no W-2G has no W-2G section.
* The same section changes length. A W-2 section lists as many W-2s as were entered, in the order they were entered.
* The report runs on from page to page, so one block more or less moves every later line, across the page breaks.

Today the summary is compared line by line, as a form is, with fixes on top: the pages are joined into one long page (1.1.3), rows that moved are paired by what they print (1.1.3), and list entries pair by EIN or name (1.2.1). Each fix answered one report from the instructors (EF's Graham, December 13; GS's Baylor, December 16), and the next variation can still put lines out of step. The cause is that the summary is read as lines on a page instead of as the report it is.

### How The Summary Is Built

All 25 returns Audit Pup has (the five golden returns and four counselors' five each) print the summary the same way:

* **Client facts** at the top of the first page, each a label and a value: CLIENT, ADDRESS, BIRTH DATE, STATUS, FED TYPE (Direct Debit, Direct Deposit, Electronic Mail and so on), ST TYPE, E-MAIL, the phone numbers, PREPARER, PROCESS DATE.
* **Dependents**, one line each: name, birth date, age, SSN, relation, months.
* **Listing Of Forms For This Return**: one form a line, in TaxSlayer's order.
* **Sections**, each starting with a title between stars: \* QUICK SUMMARY \* (the federal and state totals by label, then, on a later page, the direct debit or direct deposit block), \* W-2 INCOME FORMS SUMMARY \*, \* FORM 1099-G INCOME FORMS SUMMARY \*, \* 1099-R INCOME FORMS SUMMARY \*, \* ESTIMATED PAYMENT VOUCHER AMOUNTS FOR NEXT YEAR \*, and others. An income section is a numbered list of entries (EIN, payer, amounts) and a TOTALS line.

### How The Comparison Works

The summary is read into its parts first, and each part is compared by what it is, never by where it prints:

1. **Client facts** pair by label: STATUS with STATUS, FED TYPE with FED TYPE. A different value is one row with the label ("FED TYPE: Direct Debit, Electronic Mail"). The unreported list applies as today (dates after the tax year, the preparer's number).
2. **Dependents** pair by SSN, then by name, as the dependents on Form 1040 do.
3. **Listing of forms** is compared as a set: each form only the golden return lists is one row ("FORM 8863 listed in the golden return only"), each form only the counselor's lists is one row. The order does not matter.
4. **Sections** pair by their title. A section only one return has is **one row** for the whole section ("Direct Debit Information: in the golden return, not in the counselor's"), not one row per line. Inside a paired section:
   * a table of labels (the Quick Summary totals) pairs by label, so TOTAL INCOME is compared with TOTAL INCOME;
   * a list pairs its entries by EIN, then by payer name, so entries in another order are the same entries and a wrong EIN is one row; an entry only one return has is one row;
   * the TOTALS line pairs with TOTALS.
5. **Anything Audit Pup cannot place** in one of these parts (a new kind of line TaxSlayer adds some year) is still compared line by line, as today, so nothing is ever left out of the report.

Page breaks no longer matter at all: a part may start on one page and end on the next. Each row still names the page where it prints on each side, so the row picture and Show both pages box the right line on both pages, and a section only one return has is boxed as a whole.

### What The Instructor Sees

The report looks the same: rows under the case, with a picture, suggestions and the review checkboxes. The rows on the summary are fewer and say more. Examples from the returns in hand:

* GS's Baylor (mail, not direct debit), checked on EF's Baylor, which also chose mail: one row for the payment method (Direct Debit in the golden return, Electronic Mail in the counselor's, on FED TYPE and ST TYPE), one for the forms list (DIRECT DEBIT PAYMENT in the golden return, PAYMENT VOUCHER in the counselor's), one for the missing Direct Debit Information block, and one for W-2 3's EIN. Today the missing block alone is four rows.
* AB's Parks (no vouchers): one row for the missing Estimated Payment Voucher Amounts section. Today it is four rows, besides the vouchers' own pages.
* EF's Graham (no direct deposit): one row for the missing Direct Deposit Information block, and rows only for the 1099-R and benefits entries that really differ: 8 summary rows instead of 11.

### Other Pages Like This

Carter asked whether other pages work the same way. Every page of the 25 returns was compared with its golden page, counting lines that print in another place: the Return summary had 155 such lines in 10 of the 20 counselor returns. The others were few: Graham's Supporting Notes for Schedule A (20 lines, the counselor's own words, already one row per page), the two consent pages (12 lines in 3 Graham returns: TaxSlayer's text and signature block run across "1 of 2" and "2 of 2", and move when a line such as the spouse PIN comes or goes), and one or two check marks on the Sales tax worksheet and FTB 3853 (covered by the 1.2.1 check mark fix). The government forms print every line in a fixed place. The rule: TaxSlayer's own reports run on from page to page and change with what was entered; the forms do not. So the consent pages, known by their "n of m" footer, are joined into one document across the page break as the summary is, and any other TaxSlayer report printed with such a footer is joined the same way.

### How It Fits The Code

The change stays in `compare.js`, behind the same `compareReturn` the report uses, so the report, the comment library, the review aids and the feedback letter do not change. `summarySections` splits the joined summary (`flowUnits` joins it) into its sections by the starred titles and the titles of capitals over a rule; the header repeated at the top of a continuation page is a block of its own. `compareSummary` pairs sections by title (a title with nothing under it pairs only with such a title, in order; a title that reads differently pairs with the section that prints most of the same lines) and compares each pair as its own page, lined up at its title, with the same row comparison as every form, so the client facts pair by label, the forms list as a set and list entries by EIN or payer. `flowKey` joins the Return summary and any report with an "n of m" footer. Section titles are not listed anywhere: any title between stars is a section, so a section TaxSlayer adds later is handled without a change. Rows keep each side's own page and place (`page`, `y`, `goldenPage`, `gy`), as since 1.2.1.

Tests: every planted change in the summary (each value, each entry, each title) must still be a row (the compare sweep, "never hide a real difference"); each section of every golden summary is left out in turn, with every later line moved up, and must be exactly one row naming the section; two entries of a list swapped must give no rows; the counselors' summaries are checked row by row against their PDFs; a consent line moved across the page break is no row, and the spouse PIN left out is one row.

The comment library needs no change: summary comments are filed under Return summary and matched by the words of the row, as today.
