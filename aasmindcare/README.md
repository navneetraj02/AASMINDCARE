# AAS MIND CARE

Clinical psychology and mental wellness website for **Aas Mind Care**, led by **Dr. Sukhpreet Kaur** (Consultant Psychologist).

Built as a fast, zero-build static website using HTML, CSS, JavaScript, and Three.js (`brain.glb`), ready to host directly on Vercel.

## Features

- **Interactive 3D Brain Hero** — 360° draggable `brain.glb` model with studio reflections, glowing neural filaments, floating 3D neurons, scroll-linked zoom transitions, and transparent frosted glass badges.
- **Seamless Lavender & Glittering Ambient Background** — Lightweight 2D canvas adding subtle twinkling starlight glints, pearl bokeh dots, and drifting silk wave contours with reduced-motion support.
- **Services Horizontal Slideshow (`#services`)** — All 11 services in a liquid-glass marquee with neon hover/tap highlights, prev/next controls, and detail pop-up modals:
  1. Anxiety Treatment
  2. PTSD / Trauma Treatment
  3. Children & Play Therapy
  4. Corporate Psychology
  5. Couple Therapy
  6. Marriage Counselling
  7. Phobias
  8. Stress Management
  9. Teen Counselling
  10. Career Counselling
  11. Counselling in Consultant Psychology
  12. OCD Treatment
  13. Depression Counselling
  14. Addiction Treatment
  15. Remote Counselling in Clinical Psychology
- **Mental Health Self-Checks Modal** — Quick Mood Check, Anxiety (GAD-2), Low Mood (PHQ-2), and Burnout reflection tabs with clear non-diagnostic disclaimers.
- **Booking Calendar (`#book`)** — Interactive monthly calendar, time-slot picker, online/in-clinic session toggle, and confirmation request modal.
- **Career & Internships (`#career`)** — Internship application form (Full Name, Last Qualification, Duration of Internship, City, Mobile Number).
- **FAQ Accordion (`#faq`), Contact Form & Testimonials Marquee (`#contact`)**.
- **Mind Games & Reading Shelf (`games.html`)** — Library shelf layout with 6 calming games (including iridescent Soap Bubbles with burst-pop animation and optional Web Audio sound) and 6 illustrated mental health guides readable inside in-page pop-up modals.
- **SEO & Structured Data** — OpenGraph/Twitter link previews, JSON-LD `@graph` (`WebSite`, `MedicalBusiness`, `Person`, `OfferCatalog`, `FAQPage`), `robots.txt`, `sitemap.xml`, and 12 standalone service landing pages in `/services/` indexed via `sitemap.xml`.

## Project Structure

```text
.
├── index.html          # Main landing page
├── games.html          # Mind Games & Reading Shelf page
├── robots.txt          # Crawler rules
├── sitemap.xml         # Sitemap listing main, games, and /services/ pages
├── css/
│   └── styles.css      # Responsive styling & glassmorphism theme
├── js/
│   ├── brain3d.js      # Three.js GLB brain scene
│   ├── main.js         # UI interactions, modals, booking, services & scroll motion
│   └── sparkles.js     # Lightweight glittering ambient background canvas
├── services/           # 12 standalone SEO service landing pages
├── assets/             # Logo, favicon, brain.glb, transparent 3D PNGs & doctor portrait
└── vendor/             # Local MIT-licensed Three.js modules
```

## Run Locally

No build step or Node.js required. Serve with any static server:

```bash
ruby -run -ehttpd . -p 8765
```

Then open `http://localhost:8765`.

## Deploy on Vercel

1. Push this repository to GitHub (`https://github.com/navneetraj02/AASMINDCARE`).
2. Import the repository in **Vercel** (Framework Preset: **Other** / Static).
   - If the files sit inside a nested `aasmindcare/` folder on GitHub, set **Root Directory** to `aasmindcare` in **Settings → General**.
3. Update `aasmindcare@gmail.com`, the canonical domain (`https://aasmindcare.com/`), and sample testimonials with final live details.
4. Connect the **Booking**, **Career**, and **Contact** forms to a form backend (e.g., Formspree, EmailJS, or WhatsApp link) so submissions reach your inbox.
5. Submit `https://aasmindcare.com/sitemap.xml` in **Google Search Console**.

## Licensing

- 3D rendering powered by **Three.js** (MIT License).
- Typography uses **Plus Jakarta Sans** (SIL Open Font License).
- Site branding, logo, portrait, `brain.glb`, illustrations, and original copy belong to **Aas Mind Care**.
