# Audit Pup Users Guide

Audit Pup checks your TaxSlayer Practice Lab PDF for one step of a training case against the answer key, and gives a hint for every line that needs another look. It runs in Chrome on your Chromebook, and nothing is uploaded.

This guide is for Audit Pup 1.3.0. Audit Pup also works in Safari on a Mac, with the same steps.

**Open it here:** https://jaycarterwells.github.io/audit-pup/ (press **Ctrl + D** to bookmark it). The **Users Guide** button at the top of Audit Pup opens this guide; **Close** (or Esc) goes back.

## Meet The Pack

Audit Pup is run by a pack of three pups who check your work with you:

* **Zeke, chief inspector**, leads the pack. He tells you what to do next, and wears the green ring when a step is done.
* **Zion, corrections officer**, wears the red ring when something needs fixing.
* **Bailey, follow-up clerk**, wears the yellow ring when there is more to do.

## Quick Start

1. In TaxSlayer, finish the step, then click **Preview Return** at the top of the screen.
2. The PDF opens in a new Chrome tab. Click the **Download** arrow at the top right. If a Save window opens, check that it says **Downloads**, then click **Save**.
3. In Audit Pup, click **Choose PDF**. The file window opens in **Downloads**. Pick the newest PDF and click **Open**. Audit Pup picks the case for you.
4. Check that the step under the box is the one you just finished, then click the gold button, for example **Check Step A**.
5. Green means done. Red means something needs fixing: click **Show a hint**, fix it in TaxSlayer, make a new PDF, and check again.

Make a **new** PDF after every step. When you finish all five cases, see "Turning In Your Five Cases" at the end.

## Step By Step

### Before You Start

* Sign in to your Chromebook with your own account and use a normal Chrome window. **In Guest mode or an Incognito window, your progress is erased when you close the window**.
* Keep TaxSlayer and Audit Pup open in two Chrome tabs. Press **Ctrl + Tab** to switch between them.

### 1. Make The PDF In TaxSlayer

1. Finish the step in TaxSlayer, as the case tells you.
2. Click **Preview Return** at the top of any return screen.

![The top of a TaxSlayer return screen, with Preview Return marked in gold](guide/ts-preview.png)

3. The PDF of the return opens in a new Chrome tab. Click the **Download** arrow at the top right.

![The return's PDF in a Chrome tab, with the Download arrow at the top right marked in gold](guide/ts-preview-pdf.png)

4. If a Save window opens, check that the folder at the top says **Downloads**, then click **Save**. You do not need to rename the file. Chrome remembers the folder for next time.

![The Save window: the folder at the top says Downloads and the Save button is at the bottom right, both marked in gold](guide/save-as.png)

### 2. Choose The PDF In Audit Pup

Switch to the Audit Pup tab. Zeke tells you what to do next, and the box names the step Audit Pup expects.

![Audit Pup when it opens: Zeke's message, the box that says Drop your Step A PDF here with its Choose PDF button, the case and step boxes, and the gray Choose a PDF first button](guide/open.png)

1. Click **Choose PDF**. The file window opens in **Downloads** (later, in the folder you used last).
2. The newest file is at the top. (If it is not, click **Date modified** once.) Click it, then click **Open**.

You can also drag the PDF onto the box. Audit Pup reads the name on the Form 1040 and picks the **case** for you; if it is a different case than the one showing, it switches and Zeke tells you. The box becomes a gray bar showing your file after **Selected:** (to use another file, click **Choose a different PDF**).

![After choosing a PDF: one gray bar with the file name after Selected, the case and step boxes, and the gold Check Step A button](guide/chosen.png)

### 3. Check The Step

1. Check that the **step** is the one you just finished. Audit Pup opens on the first step you have not finished; to pick another, use the step box or tap a paw in your progress.
2. Click the gold button that names your step, for example **Check Step A**. (It is gray and says **Choose a PDF first** until you choose a PDF.)

### 4. Read The Results

When every check passes, the bar is green and Zeke says so.

![A step that passes: Zeke in a green ring says All checks passed, the score reads 8 out of 8, and an Approved snapshot shows a green check](guide/done.png)

When something needs fixing, the bar is red and Zion says how many checks need another look. The big number is the **score**: checks passed out of all the checks for the step. 30/32 means 30 lines match the answer key and 2 need another look.

![A step that needs fixing: Zion in a red ring says 1 check needs another look, with a score of 30 out of 32](guide/needs-fixing.png)

Each line that needs another look says **Check**. Click **Show a hint** to see the answer key value and where to look in the problem.

![A line marked Check: Medical and dental expenses on Schedule A line 1 shows $983, and the open hint shows the answer key value, $700, with where to look](guide/hint.png)

Fix it in TaxSlayer, make a new PDF, and check again. Start with the first line that needs another look on each form: later lines are often totals that fix themselves.

When a step is done, Audit Pup selects the **next step** and clears the old file, and Zeke names the next step. When you finish the last step of a case, Zeke congratulates you, or names any earlier step you have not checked yet.

### 5. Your Progress

The paw-print trail under the Check button shows each step's letter and status: **Done**, **Fix**, or **To finish** (nothing under the letter means not checked yet). The selected step has a gold ring. Tap a paw to select its step.

![The paw-print trail for the Kent case: Step A is Done with a green check, Step B is selected with a gold ring, and the other steps are not checked yet](guide/progress.png)

Each case keeps its own progress, saved **only in Chrome on this Chromebook**: it does not follow you to another computer, and clearing your browsing history erases it. The link above the trail, for example "Start Kent Over", erases that case's progress only, after you confirm.

## What You See In The Results

* The score and the bar stay in view while you scroll. The bar is **red** when something needs fixing, **yellow** while items are left or a warning is showing, and **green** when the step is done. The pup next to the score matches the bar.

| Status | What it means |
| --- | --- |
| **Correct** | Matches the answer key. Your amount is shown. |
| **Check** | Does not match. Your amount is shown. |
| **Changed** | On a no-change step, this line moved since the earlier step. |
| **Form missing** | A form the answer key checks is not in your PDF. |
| **Unread** | Audit Pup could not find this line. Compare it by hand. |
| **To do** | An item you still need to finish yourself. |
| **Confirmed** | An item you checked off yourself. |

* **Lines that should be blank:** lines with nothing on them yet at your step are checked together in one row at the end. If any has an amount or a check mark, the row lists it, and its hint shows **blank or $0**.
* **Notes Audit Pup checks for you:** some answer key notes, such as an Identity Protection PIN, a Preparer Note, the address on a W-2, the Capital Loss Carryover Worksheet, or estimated tax vouchers, are read from your PDF and show **Correct** or **Check**.
* **The last step of each case:** it finishes the return in TaxSlayer's E-File section, so Audit Pup also reads how the refund is paid or the balance due is paid (federal and California, from the return summary on page 1 of your PDF) and whether the Global Carry Forward consent was accepted and signed with the taxpayer's PIN, and on a joint return the spouse's PIN too (from the consent pages). Each shows **Correct** or **Check**, and the hint says where the problem gives the answer.
* **Notes from earlier steps:** notes that must stay in the return, such as your filing status, are checked again at later steps in one row, which names any that are missing.
* **Worksheet entries:** some steps ask you to type values from a worksheet and pick the option you chose.
* **Items you confirm yourself:** a TS Note is not printed in the PDF, so check its box once you have added it. Click **See an example note** for a sample.
* **No-change steps:** some steps should show **no change** from an earlier step, which the step box names.
* **Did you pick the right step?** If your PDF matches a different step (often the PDF from the step before), a yellow box names it. Make a new PDF, or click the button to check against the step it matches.
* **Your reward:** when every check passes, a random dog photo appears in an **Approved!** snapshot. Tap it for another dog. Without internet you see a green check mark.

## Turning In Your Five Cases

When you finish the last step of all five cases, turn in each case's full return to an instructor. This uses a different printout, the Quality Review. Do these steps for each of the five cases:

1. In TaxSlayer, go to the Submission Page. At the bottom, under Print Tax Documents, choose **QUALITY REVIEW** and click **PRINT**.

![The bottom of TaxSlayer's Submission Page: Print Tax Documents, with QUALITY REVIEW chosen in the list and the PRINT button, both marked in gold](guide/ts-print.png)

2. The PDF opens in a new Chrome tab. Click the **Download** arrow at the top right.
3. In the Save window, name the file with your initials, a space, and the case name, for example `JD Kent`, then click **Save**. (If no Save window opens, find the file in **Downloads** in the Files app, right-click it, and choose **Rename**.)

When you have all five (for example `JD Baylor`, `JD Graham`, `JD Kent`, `JD Parks`, and `JD Quinn`, if your name were John Doe), send them to an instructor the way your class asks.

## Handy Chromebook Keys

| To do this | Press |
| --- | --- |
| Make text bigger or smaller | **Ctrl +** or **Ctrl -** (reset with **Ctrl 0**) |
| Switch between TaxSlayer and Audit Pup | **Ctrl + Tab** |
| Reload the page | **Ctrl + R** |

The **Theme** button switches between light and dark. The **Version** button shows what changed in each version, with a **New** tag the first time you open a new version.

## If Something Goes Wrong

* **"That file is not a PDF"**: download the PDF from TaxSlayer again and choose it.
* **"Could not read that PDF"**: make sure you picked the PDF from TaxSlayer for this step, then try again.
* **"This is the same file you checked for Step B"** (or another step): you are reusing an older PDF. Make a new PDF after finishing the step.
* **"Please update Audit Pup before you check a PDF"**: a newer version is out. Click **Update**; the page reloads with your progress kept. Then choose your PDF again.
* **"This copy of Audit Pup is out of date"**: click **Open the Audit Pup website** and use the website.
* **"Audit Pup did not finish loading"**: reload the page with **Ctrl + R**.
* **"Audit Pup did not start"**: open the link at the top of this guide in Chrome.
* **"This browser is not saving progress"**: use a normal Chrome window, signed in to your own account.
* **No dog photo**: the photo needs internet. Checking still works without it.

## Getting Help

Tell an instructor, or Carter Wells, who looks after Audit Pup: jcwells74@yahoo.com. Include the version (on the **Version** button), the case and step, what you expected and what Audit Pup showed, and a screenshot (**Ctrl + Show windows**). The practice cases use made-up data, so the PDF is safe to send too.

**Most important to report:** any line Audit Pup marks **Correct** when you know it is wrong.

Good to know: Audit Pup checks only the lines and notes on the answer key, and TaxSlayer does not print TS Notes, so those rely on you.
