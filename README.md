# KB Paints — static website

A redesign of [kbpaints.com](https://www.kbpaints.com/): five hand-written HTML pages,
one stylesheet, one script. No build step, no framework, no dependencies.

## Run it

Open `index.html` directly, or serve the folder:

```bash
python -m http.server 8000
# → http://localhost:8000
```

## Deploy

Upload the whole folder to any static host — Netlify, Vercel, GitHub Pages, Cloudflare
Pages, S3, or plain shared hosting. `index.html` is the entry point.

Before going live, update the domain in `robots.txt` and `sitemap.xml` if it is not
`www.kbpaints.com`.

## Structure

```
index.html          Home — hero, story, product families, shade studio, certification
products.html       Full catalogue, 20 products, filterable by family
about.html          Company story, journey, values, certification
career.html         Culture, why KB, where you might fit
contact.html        Contact details + enquiry form
assets/css/style.css   Design system + all page styles (28 numbered sections)
assets/js/main.js      Interaction layer (self-guarding modules)
assets/img/logo.png    Brand mark
assets/img/products/   20 product pack shots, foldered by family
robots.txt, sitemap.xml
```

## Design system

The palette is pulled from the brand mark — aubergine architecture, gold letterform,
CMYK paint splash. Everything is a custom property at the top of `style.css`:

| Token | Value | Used for |
| --- | --- | --- |
| `--plum-950` | `#0E040B` | Dark "stage" sections, hero, footer |
| `--plum-600` / `--plum-400` | `#5A1A4A` / `#9C3A85` | Gradients, icon tiles |
| `--gold-500` | `#C9A227` | Primary accent, CTAs, eyebrows |
| `--cyan` `--magenta` `--yellow` | `#00AEEF` `#EC008C` `#FFD200` | Per-family accents |
| `--ivory` / `--sand` | `#FAF7F3` / `#F1EBE3` | Light reading sections |
| `--ink` | `#140A11` | Headings |

Type is **Fraunces** (variable display serif, using its `SOFT` and `WONK` axes) over
**Inter**, both from Google Fonts with system-serif and system-sans fallbacks.

The page rhythm alternates dark full-bleed "stages" against ivory reading rooms.
Add `class="stage"` to a `<section>` and its headings, eyebrows and ghost buttons
recolour themselves for a dark background.

## Interaction

`main.js` is a set of IIFE modules that each bail out if their markup is not on the
page, so the same file ships everywhere:

- **Preloader** — lifts on `load`, with a 3.2s failsafe so a stalled asset never traps a visitor.
- **Header** — condenses past 40px, hides on scroll-down, returns on scroll-up.
- **Drawer** — circular clip-path reveal, closes on link click or `Esc`.
- **Reveals** — `IntersectionObserver` adds `.in` to `[data-rv]` and `.rv-lines`.
  Stagger with `data-d="1".."6"`; pick a direction with `data-rv="left|right|scale|fade"`.
- **Counters** — `data-count="25"` counts up once, when scrolled into view.
- **Pointer FX** — cursor glow and hero-blob parallax. Fine pointers only, and the
  rAF loop parks itself once it catches up rather than spinning forever.
- **Catalogue filter** — chips filter `.pcard[data-cat]` and self-populate their counts.
  Deep links work: `products.html#enamel` opens that family pre-filtered.
- **Shade studio** — swatches repaint the room SVG's `.room__wall`.
- **Enquiry form** — composes a prefilled `mailto:`; no backend, nothing stored.
  `contact.html?product=Premium%20Enamel` arrives pre-filled from a product card.

## Accessibility & resilience

- `prefers-reduced-motion` disables every animation and shows all revealed content.
- A `<noscript>` block in each page hides the preloader and unhides revealed content,
  so the site reads fine with JavaScript off.
- Swatch colours are inline as well as scripted, so the shade wall renders either way.
- Visible focus rings, `aria-pressed` on filter chips and swatches, `aria-current` on
  the active nav link, real labels on every form field, and a print stylesheet.

## Content notes

Company facts, product names, contact details and the quoted copy come from the
existing kbpaints.com. Two things were written fresh and are worth a review before
launch:

1. **"The KB Standard" (home) and the grade explainer (products)** — an expansion of
   the site's own line about quality "applied at every stage of manufacturing, from raw
   material sourcing to the finished product." Accurate in spirit; confirm the specifics.
2. **Shade Studio palette** — twelve demo colours with invented names. Swap the
   `data-hex` / `data-name` pairs in `index.html` for real fan-deck values.

Product pack shots are the originals from the current site and carry its disclaimer:
images are illustrative and may not exactly represent the product.
