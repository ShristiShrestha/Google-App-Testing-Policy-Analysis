# Google Play's Closed-Testing Requirement: How Developers React — dashboard

An interactive, accessible dashboard for this project's supplementary data (`data/Supplement Data.zip`).

Reddit threads about Google Play's 20-tester / 14-day closed-testing requirement for new personal developer accounts (screened by 3 judges, comments coded into 5 themes) and a developer survey coded by 3 judges.

**Local URL:** http://localhost:8604/ (fixed port, always reused)
**Published URL:** https://shristishrestha.github.io/Google-App-Testing-Policy-Analysis/ (see [DEPLOY.md](DEPLOY.md))

## Sections

| Section | What it shows |
|---|---|
| Overview | headline numbers, Reddit themes, survey opinions, and an about-the-dataset summary |
| Reddit posts | screened posts, judges' votes, themes per included post |
| Comment explorer | all 897 coded comments, filterable by theme and post |
| Developer survey | answers, code frequencies and demographics |
| Coding agreement | identical-code rate and pairwise Jaccard similarity between the 3 judges |
| Files | original Word / Excel files and the zip |

Every chart has a **Table** button (an accessible data table), a hover/focus tooltip and keyboard-focusable marks. The page follows the OS light/dark setting and has a manual toggle. Tables can be sorted, searched and filtered. Pages that hold both charts and a long list split them into sub-tabs, so the list is one click away instead of a long scroll.

## How it works

```
tosem-playstore-testing/
├── data/Supplement Data.zip      ← source of truth (unchanged)
├── .github/workflows/deploy-pages.yml
└── dashboard/
    ├── build_data.py             ← reads the zip → site/data/*.json + site/files/*
    ├── requirements.txt          ← same as the shared ../../requirements.txt
    └── site/                     ← static site published to GitHub Pages
        ├── index.html, app.js    ← this dashboard
        ├── assets/kit.css, kit.js← shared kit (copied from 0__dashboard-kit)
        ├── data/                 ← generated, git-ignored
        └── files/                ← generated, git-ignored (PDFs, images, zip)
```

No framework and no build step for the front end: plain HTML, CSS and JavaScript with hand-rolled SVG charts. `build_data.py` reads the zip in place (it never extracts it) with `openpyxl` and `python-docx`.

### Generated data

| File | Contents |
|---|---|
| `reddit.json` | screened posts with judge votes and theme counts |
| `comments.json` | every coded comment with its themes |
| `survey.json` | survey answers (with bracketed codes extracted) and the judges' coding |
| `meta.json` | counts and theme totals |

## Run locally

All dashboards share one virtual environment at the workspace root (`1__publication-dashboards/.venv`). From the workspace root:

```bash
./dashboards.sh setup                 # once: create .venv and install requirements
./dashboards.sh build tosem-playstore-testing
./dashboards.sh serve tosem-playstore-testing          # → http://localhost:8604/
```

Without the helper script (also from the workspace root):

```bash
.venv/bin/python tosem-playstore-testing/dashboard/build_data.py
.venv/bin/python 0__dashboard-kit/serve.py 8604 tosem-playstore-testing/dashboard/site
```

Re-run the build whenever `data/Supplement Data.zip` changes. The page has to be served over HTTP (it fetches JSON), so opening `index.html` as a file will not work.

## Data notes

- The third theme is headed ‘Ambivalence’ in most coded sheets, ‘Priase’ in one and ‘P’ in the summary sheet. The flagged comments support the policy, so the dashboard calls it **Praise**. Change `THEMES` in `build_data.py` if the paper uses another name.
- Theme totals are counted from the coded comments. They differ by 1 from the Subreddits summary for Frustration (307 vs 306) and Praise (43 vs 42).
- Survey codes are normalised for spelling (e.g. ‘Traget users’ → ‘Target users’, ‘discriminatory’ → ‘discrimination’).

## Editing

- Page content and charts: `site/app.js` (one render function per section).
- Title, subtitle, header links: `site/index.html`.
- Shared styles and chart code live in `0__dashboard-kit/` at the workspace root. Edit them there and run `0__dashboard-kit/sync-kit.sh` to copy them into every dashboard; don't edit `site/assets/` directly.
