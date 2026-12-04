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
