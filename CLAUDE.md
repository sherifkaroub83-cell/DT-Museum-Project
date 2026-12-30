# CLAUDE.md

Instructions for Claude when it works in this repository.

## The project

MBA group project, course DTB902, Project 7: Digital Transformation of an Art Museum. Four students write a consulting plan for a case museum and show a prototype. Final presentation: Session 10.

Team: Sherif Karoub (lead), Omar Hassan, Ahmed Zaian, Abdallah Mahmoud. See `project/ROLES.md`.

## Read first

1. `PROJECT_PROGRESS.md`: status, open actions and decisions so far
2. `project/ASSEMBLY.md`: which document feeds which, and the master numbers
3. The document that you will change, and its source documents

## Where things are

| Path | Content |
|---|---|
| `prototype/open-in-browser/` | Two demos, each one HTML file |
| `prototype/source-code/` | App code: React, TypeScript, Tailwind and Express |
| `prototype/build-kit/` | Prompts used in Google AI Studio (a record; do not edit) |
| `deliverables/phase-*/` | Documents 0.1 to 4.2, as an editable file and a PDF |
| `documentation/` | Project charter (0.4), action plan (0.3) and course notes |
| `images/` | Figures used in `README.md` |
| `project/` | Roles, instructions and assembly method |

Sherif also keeps the project in a folder on his computer. If a file differs there, ask which one is newer. Do not guess.

## Rules that always apply

**This repository is public.** Never commit:

- passwords, API keys, tokens, or a real `firebase-applet-config.json`
- private emails, phone numbers, survey links or single survey answers
- the lecturer's slides, guides, briefs or templates
- photos of artworks or artists without permission
- the speaker guide, which is for the team only

Search for these before every commit. If you find one, stop and tell the user.

**Be honest about evidence.**

- Give a source for each outside fact. Look up prices and product facts again before you use them.
- Call an assumption an assumption. Never present an estimate as a quote.
- Invented data must say that it is invented.
- Do not fill in names, signatures, dates or approvals. Only the team can change a document to "Approved".
- The n8n workflows are designed, not built. Do not say that they work until they have been tested.
- "Digital change has no clear owner" is our conclusion, not a fact from the brief.

**Do not do these without a clear request:** publish the app, turn on GitHub Pages, change who can see the repository, add paid services, or delete documents.

## Writing style

- Simple English, short sentences and common words. The readers are not native speakers.
- Conclusion first. Prefer a table or a few bullets to long text.
- Write "EGP 3 million", "month 10" and "Gate 3" in the same way everywhere.
- In chat, keep reports short: what changed, what to check, and one next step.

## How to change a document

1. Change the source document first, then the documents that use it. The table "If you change this, also check that" in `project/ASSEMBLY.md` shows them.
2. Keep the layout, fonts and colours of the file. Edit it; do not rebuild it from nothing.
3. Money: change the **Inputs** sheet of `3.2-Budget-Model.xlsx`, recalculate, and check that every check on the cover says OK. Never type a result over a formula.
4. Search all documents for the old number.
5. Export a new PDF next to the file, with the same name, and look at the pages.
6. Update `PROJECT_PROGRESS.md`: date and time (Riyadh), tracker, open actions, and one line at the top of the activity log. **Do this after every action.**
7. If a number, picture or status in `README.md` changed, update it too.

Limits: the report (4.1) has 40 pages, the maximum. The deck (4.2) has 20 slides, the maximum, and the talk must stay under 20 minutes. Each speaker has one continuous block: Omar 1–6, Ahmed 7–11, Sherif 12–15, Abdallah 16–20.

### File names

`number-Title-With-Hyphens.ext`, for example `3.3-Risk-Register.docx`. Do not rename files, because other pages link to them.

### Useful commands

```bash
# Read a Word file
pandoc -t markdown deliverables/phase-3-implementation-planning/3.3-Risk-Register.docx

# Make a PDF
soffice --headless --convert-to pdf --outdir OUTPUT_FOLDER FILE
```

## How to change the prototype

```bash
cd prototype/source-code
cp firebase-applet-config.example.json firebase-applet-config.json   # ignored by Git
npm install --legacy-peer-deps
npm run dev
npx vitest run      # all 118 tests must pass
npx tsc --noEmit
```

- Check prices, places and hunt answers on the server, in Cairo time. Never trust the browser.
- Keep staff emails, hunt answers and server code out of the browser (`server/privatePaths.ts`).
- Every visitor text needs English and Arabic (`shared/translations.ts`), and Arabic must read from right to left.
- Visitors choose their own age group. Never fill it in for them, because the youth result depends on it.
- The app needs no database. Data starts again when the server restarts.
- `museum-app.html` was built separately from the source code. If you change the code, tell the user that this demo does not change by itself.

## Git

- Commit only when the user asks, with a short message that says what changed.
- Get the latest version before you start, because four people may change files.
- Never force-push or rewrite history.
- Show the user what will be public before you push something new.
