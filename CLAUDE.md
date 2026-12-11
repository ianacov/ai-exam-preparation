# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Study material for a university Artificial Intelligence exam (Greek-language course). It's a single static page built with Vite (vanilla JS, no framework). There are no tests or linter.

```bash
npm install
npm run dev      # dev server at http://localhost:5173/
npm run build    # static output in dist/, with base /ai-exam-preparation/
npm run preview  # serve dist/ at http://localhost:4173/ai-exam-preparation/
```

Deployment: the public repo is github.com/ianacov/ai-exam-preparation. Every push to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it to GitHub Pages at https://ianacov.github.io/ai-exam-preparation/. Because of that sub-path, `vite.config.js` sets `base: '/ai-exam-preparation/'` for builds only. Links in code must use `import.meta.env.BASE_URL`, never a hard-coded `/`.

- `index.html`: the "theory map" page, with markup, inline CSS and the `<dialog>` popup.
- `main.js`: clicking a topic chip, or a section title, opens the dialog listing that topic's (or section's) past questions. It does `import data from './exam-topics.json'`, so Vite bundles the data. The page needs Vite (`dev` or `build`); opening `index.html` directly from disk won't work.
- `exam-topics.json`: past exam questions (2003–2026) grouped by syllabus chapter.
- `docs/`: the exam PDFs, plus some extra `.docx`/`.pdf` files that the JSON doesn't use. `vite.config.js` sets `publicDir: 'docs'`, so each file is served at `<base><name>` and copied into `dist/` on build. In the popup, each question's whole row (`a.q-link`) links to `<base><αρχείο>` in a new tab. Every `αρχείο` value must match a file name in `docs/`. Avoid `#` in file names: Vite's static server doesn't serve `%23` URLs. Restart `npm run dev` after changing `vite.config.js`.

- `report-worker/worker.js`: Cloudflare Worker behind the "Αναφορά" button (top right). `main.js` POSTs `{text, page}` to `REPORT_URL`; the Worker checks the Origin against its allow-list and forwards the text to Telegram using the `BOT_TOKEN` and `CHAT_ID` secrets. It is deployed separately (not by the Pages workflow). Never put the bot token in the page.

All content (UI text, JSON keys, and values) is in **Greek**. Keep new content in Greek and preserve UTF-8.

## How the HTML and the JSON relate

Both follow the same syllabus structure: 5 numbered sections (1 Εισαγωγή, 2 Αναζήτηση, 3 Ικανοποίηση περιορισμών, 4 Παιχνίδια με αντιπαλότητα, 5 Λογική). Each chip (`<button class="chip">`) in `index.html` matches one entry in `exam-topics.json` → `κεφάλαια[]`, with the same text in `κεφάλαιο`. In `main.js`, the popup finds a chip's questions by matching its text (with ★ removed) to `κεφάλαιο`. It finds a section's questions by matching `"<.num>. <.sec-name>"` to `ενότητα`. The popup's breadcrumb comes from the chip's card and its `.group-label`. If you rename, add, or remove a topic, update both files or the popup will say the topic isn't in the JSON.

- A ★ chip (`class="chip star"`) means "often on exams". It's chosen by hand, roughly where the JSON has many questions (`πλήθος`). The popup shows a "Συχνά σε εξετάσεις" badge for these chips.
- The design comes from the "Web Design" page of the user's Design canvas (artboards «Σχεδιάγραμμα θεωρίας: desktop» and «Αναδυόμενο παράθυρο»). It's dark-only, uses JetBrains Mono from Google Fonts, and has rows of cards in a `1fr 2fr` grid: 1|2, 3|4, then 5 full width. Below 960px everything goes to one column.
- Colors are CSS custom properties in `:root`. Section badge colors are `.n1`–`.n5`.
- Each popup row has a "solved" checkbox. Marks are stored per browser in `localStorage["ai-exam-solved"]` as a JSON array of `"<αρχείο>|<θέμα>|<ερώτημα>"` keys. A question listed under several chapters shares one mark. Changing any of those three fields (or renaming a PDF) silently drops that question's saved marks for every user.
- Popup questions are sorted newest first, by year and then month. `questionTitle()` turns `ερώτημα` into labels like "Θέμα 1γ" or "Θέμα 1, α και β".

## exam-topics.json schema

Top level: `τίτλος`, `πηγή`, `πεδία` (field descriptions), `κεφάλαια` (36 chapters).

Each chapter has `id` (Greeklish slug, e.g. `a-star`, `csp-montelopoiisi`), `ενότητα` (e.g. `"2. Αναζήτηση"`), `κεφάλαιο`, `θέματα[]`, and `πλήθος`.

Each question has `έτος`, `μήνας` (Greek month name), `θέμα` (number), `ερώτημα` (sub-question letter or `"ενιαίο"`), `περιγραφή`, and `αρχείο` (source PDF name in `docs/`, e.g. `2008jun.pdf`).

Rules to keep:
- `πλήθος` must equal `θέματα.length`. It is stored, not computed, so update it whenever you change `θέματα`.
- `έτος` and `μήνας` may be `null` for practice problems that aren't tied to an exam session (e.g. the `ΠρόβλημαΣάκου*.pdf` entries under `genetikoi-algorithmoi`).

Quick consistency check:
```bash
node -e "const d=require('./exam-topics.json');for(const c of d['κεφάλαια'])if(c['πλήθος']!==c['θέματα'].length)console.log('mismatch',c.id)"
```
