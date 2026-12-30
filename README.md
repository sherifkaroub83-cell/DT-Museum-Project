# Digital Transformation of an Art Museum

A 24-month plan and a working prototype for a museum that wants more young visitors and full control of its art.

**Course:** DTB902, Digital Transformation Strategy and Planning (MBA), Project 7<br>
**Team:** Sherif Karoub (lead), Omar Hassan, Ahmed Zaian, Abdallah Mahmoud

[**See the prototype**](prototype/) · [**Read the report**](deliverables/phase-4-final-deliverables/4.1-Final-Consulting-Report.pdf) · [**See the slides**](deliverables/phase-4-final-deliverables/4.2-Final-Presentation.pdf) · [**Check the progress**](PROJECT_PROGRESS.md)

[![Home page of the museum app](prototype/screenshots/app-home.png)](prototype/)

## Contents

- [The problem](#the-problem)
- [Our answer](#our-answer)
- [The prototype](#the-prototype)
- [How the automation works](#how-the-automation-works)
- [The plan](#the-plan)
- [The money](#the-money)
- [The risks](#the-risks)
- [What is in this repository](#what-is-in-this-repository)
- [Status and limits](#status-and-limits)

## The problem

The museum has 15 galleries, 5,000 artworks, 80 employees and 100,000 visitors a year. It works in a traditional way:

| Today | Why it matters |
|---|---|
| Only 20% of visitors are under 30 | The museum is losing its next generation of visitors |
| Artworks are recorded by hand | A new collection takes two months to inventory, and a moved or damaged work may not be noticed |
| No e-tickets and no digital sales | The museum earns nothing online |
| No visitor data | Managers cannot see who comes, or why |
| No internet in the galleries | Digital services cannot start |

We think these problems share one cause: digital change has no clear owner and no targets. This is our conclusion. The case does not say it directly.

![Fishbone diagram of the root causes](images/root-causes.png)

We also asked young people. In 23 answers, opening hours and having no one to go with came before ticket price. This is a small sample, so it shows a direction, not a proof.

![Survey results: barriers, attractions and sources of ideas](images/survey.png)

## Our answer

The plan has two equal goals: **attract young visitors** and **take control of the collection**.

| Objective, by month 24 unless noted | From | To |
|---|---|---|
| Visitors under 30 | 20% | 26.5% (at least 25%; ambition 30%) |
| Tickets sold online | 0% | 40% |
| Time to inventory a new collection | Two months | Two weeks |
| Visitors who use the digital guide | 0% | 15%, with 75% good ratings |
| Employees who pass a digital skills check | Not measured | 90%, by month 10 |

We wrote [68 requirements](deliverables/phase-2-strategy-development/2.2a-Requirements-Baseline.pdf) and tested every product option against them. The rule for technology is simple: buy or share what every museum needs, and build very little.

| Need | Our choice |
|---|---|
| Online tickets | A small Arabic and English page with Paymob; pretix is the first alternative |
| Digital guide | Bloomberg Connects, a free shared app |
| Collection records | CatalogIt |
| Gallery internet | 20 TP-Link Omada access points |
| Connections between systems | n8n |

<details>
<summary><b>See the target architecture</b></summary>

![Target architecture in five layers, with security](images/architecture.png)

</details>

## The prototype

The app works in English and Arabic. You can book, play, take a virtual tour and check tickets as staff.

**Try it in one minute:** open [museum-app.html](prototype/open-in-browser/museum-app.html), press **Download raw file**, and double-click the file. You need no installation, internet or sign-in.

### For visitors

| Book a visit | Get a ticket with a QR code |
|---|---|
| ![Booking page](prototype/screenshots/app-booking.png) | ![Ticket with QR code](prototype/screenshots/app-ticket.png) |

| Virtual tour | Art hunt in teams |
|---|---|
| ![Virtual tour](prototype/screenshots/app-virtual-tour.png) | ![Art hunt](prototype/screenshots/app-art-hunt.png) |

| Evening events | 74 modern Egyptian artists |
|---|---|
| ![Events page](prototype/screenshots/app-events.png) | ![Artists page](prototype/screenshots/app-artists.png) |

### On a phone, in English and Arabic

<p>
<img src="prototype/screenshots/app-phone-english.png" width="300" alt="App home page on a phone, in English">
<img src="prototype/screenshots/app-phone-arabic.png" width="300" alt="App home page on a phone, in Arabic">
</p>

### For museum staff

| Live results | Ticket desk |
|---|---|
| ![Staff results page](prototype/screenshots/app-staff-results.png) | ![Staff ticket desk](prototype/screenshots/app-staff-desk.png) |

Payment and email are simulated. Visitors, prices and sales are invented. The [prototype page](prototype/) has more pictures, the source code and the setup steps.

## How the automation works

Today, staff count paper tickets and type the totals again. With the prototype, one booking creates the ticket, records the sale and updates the results.

![The ticket process today and with the prototype](images/before-and-after-process.png)

For the real museum, we designed three n8n workflows: payment to ticket, daily results, and a monthly check that each artwork is in its place. They are designed, but **not built yet**.

![Two of the three automation workflows](images/automation-workflows.png)

## The plan

There are three phases: quick wins (months 1–6), foundation (7–12) and scale (13–24). Four reviews check the results, and money is released only after the first three.

![24-month roadmap with four gates](images/roadmap.png)

By month 24, we want to move from level 1 or 2 to level 3 of 5 in digital maturity.

![Digital maturity heatmap: today, month 10 and month 24](images/maturity-heatmap.png)

Managers will read one results page a month. This example uses invented figures.

![Example of the monthly results page](images/results-page-example.png)

## The money

| | EGP |
|---|---|
| Total budget, with a 15% reserve | 3,000,000 |
| Cash result after five years, in our plan | −4.3 million |
| Return on investment over five years | −82% |
| Yearly gap from year 3 | 199,000, plus 268,000 if two evening events a month continue |

**The project does not pay for itself, and we say so.** The museum pays for public value: 33,400 more visits by young people over five years, and 5,000 artworks that are recorded and checked.

![Cash result over five years, and a normal year](images/business-case.png)

The formulas are in the [budget model](deliverables/phase-3-implementation-planning/3.2-Budget-Model.xlsx) (Excel).

## The risks

We follow 17 risks. The two highest are a late gallery network, and young people who do not come.

![Risk map: today and after our actions](images/risk-map.png)

## What is in this repository

| Place | What you find |
|---|---|
| [prototype/](prototype/) | Two demos, screenshots, source code and the prompts that built the app |
| [deliverables/](deliverables/) | The project documents, in five phases, as PDF and as files to edit |
| [documentation/](documentation/) | Project charter, action plan and course notes |
| [project/](project/) | [Roles](project/ROLES.md), [instructions](project/INSTRUCTIONS.md) and [assembly method](project/ASSEMBLY.md) |
| [images/](images/) | The figures on this page |
| [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) | What is done, what is open, and the activity log |
| [CLAUDE.md](CLAUDE.md) | Rules for Claude when it works on this project |

**New to the project?** Read the [slides](deliverables/phase-4-final-deliverables/4.2-Final-Presentation.pdf) first, then the summary on page 3 of the [report](deliverables/phase-4-final-deliverables/4.1-Final-Consulting-Report.pdf).

**In the team?** Start with the [open actions](PROJECT_PROGRESS.md#2-open-actions) and the [instructions](project/INSTRUCTIONS.md).

## Status and limits

Status on 30 December 2026:

| Part | Status |
|---|---|
| Documents | Complete at version 1.0 or later; not approved by the team yet |
| Prototype | Works; 118 of 118 tests passed |
| n8n workflows | Designed, not built |
| Survey | 23 of at least 30 answers |
| Rehearsals | None of three done |

What to remember when you read our work:

- The museum is a course case, not a real client. We assume that it is in Egypt.
- Prices come from websites or are our estimates. They are not quotes.
- Our staff numbers, visit estimates and the cost of an evening event are assumptions.
- The museum's names and signatures in the charter are empty, because nobody has approved it.
