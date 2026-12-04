# glprl.github.io

My personal site, built with [Jekyll](https://jekyllrb.com/) and hosted on GitHub Pages.

## Editing

| What | Where |
| --- | --- |
| Name, role, tagline, about text, contact links, Formspree ID | `_config.yml` |
| Experience, education, certifications, CV project text | `_data/cv.yml` |
| Skills (site and CV) | `_data/skills.yml` |
| Featured project (CBRBRKR) | `_data/featured.yml` |
| Terminal commands | `assets/js/main.js` (bottom) |
| security.txt | `.well-known/security.txt` |
| Pinned projects (custom descriptions) | `_data/projects.yml` |
| Styles | `assets/css/style.css` |
| Behaviour (GitHub API, animations) | `assets/js/main.js` |

Projects, stats and the language breakdown load live from the GitHub API in the visitor's browser.

## Run locally

```bash
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000.

## Regenerate the CV PDF and link-preview image

`assets/docs/Gal_Pearl_CV.pdf` and `assets/og.png` are rendered from the `/cv/`
and `/og-card/` pages. After changing `_data/cv.yml`, `_data/skills.yml` or the
name/role/tagline, run the site locally and then:

```bash
npm i -D playwright && npx playwright install chromium
node tools/render.js http://localhost:4000
```

Open tasks are in `TODO.md`.
