# Sturdy Sipper website

Live at https://sturdysipper.github.io/store/ (GitHub Pages, served from `main`, root folder).

Plain HTML, CSS and JavaScript. No build step is needed to edit it.

## Pages
- `index.html` home
- `product.html` product page with the founders' reservation form (`#reserve`)
- `about.html` who we are
- `contact.html` contact form
- `privacy.html` plain-language privacy notes
- `404.html` page-not-found

## Where things live
- Styles: `assets/css/site.css` (brand colors at the top)
- Script: `assets/js/site.js`. Settings are in `CFG` at the top:
  - `FORM`: the Formspree form that receives reservations, contact messages and newsletter signups
  - `COUNTER` / `CKEY`: the free founders' batch counter
  - `CAP`: founders' batch size (40)
  - `SHOW_COUNT_FROM`: the page only shows "N of 40 reserved" once N reaches this number
- Images: `assets/img/`, 360 frames: `assets/spin/`, fonts: `assets/fonts/` (SIL Open Font License)

After changing CSS or JS, bump the `?v=` number in each page's `<link>` and `<script>` tags so phones load the new file.

Lifestyle photos are AI-generated concept images and are labeled on the site. Product images are 3D renders of the current prototype design.
