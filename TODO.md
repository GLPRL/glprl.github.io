# TODO

- [ ] **Turn on the contact form (Formspree).** The form is built but hidden
      until a form ID is set.
  1. Sign up at https://formspree.io and create a form.
  2. Copy the form ID: the part after `/f/` in the endpoint, e.g.
     `https://formspree.io/f/xyzabcde` gives `xyzabcde`.
  3. Put it in `_config.yml`: `formspree_id: "xyzabcde"`.

  Formspree emails messages to the address on your Formspree account; that
  address never appears on the site.

- [ ] **Renew `.well-known/security.txt` before it expires** (`Expires:` line,
      currently 2027-12-04). Move the date forward a year and push.

- [ ] **Add a writing section (blog).** Short posts (500–1,000 words) on the
      site, listed on the homepage, each at its own address.
  - Setup: `_posts/` folder, a "writing" section on the homepage, a post
    layout in the site's style, a `posts` terminal command and an RSS feed.
  - New post: add `_posts/YYYY-MM-DD-title.md` (Markdown) and push.
  - Topic ideas:
    - Hardening IoT and medical devices at scale
    - Writing HLD/LLD security documents engineers actually implement
    - Threat-modeling agentic AI (MITRE ATLAS, OWASP LLM Top 10)
    - CBRBRKR design notes: self-hosted LLMs, signed agent cards, kill switch
    - Lessons from ICS incident investigations (kept generic)
