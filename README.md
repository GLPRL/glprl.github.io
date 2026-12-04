# glprl.github.io

My personal site, built with [Jekyll](https://jekyllrb.com/) and hosted on GitHub Pages.

## Editing

| What | Where |
| --- | --- |
| Name, role, tagline, about text, contact links | `_config.yml` |
| Skills | `_data/skills.yml` |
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
