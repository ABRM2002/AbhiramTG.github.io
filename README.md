# Abhiram T.G · Portfolio

SOC and DFIR analyst portfolio. Static HTML, modern CSS and vanilla ES modules. No framework, no tracker, no analytics, no client-side keys.

Live: https://abrm2002.github.io/AbhiramTG.github.io/

## Structure

```
index.html                 home page
work/*.html                project write-ups
404.html                   not-found page
assets/css/                source stylesheets + site.css (the bundle the pages load)
assets/js/                 ES modules (main.js is the entry point)
assets/vendor/             GSAP 3 + ScrollTrigger, Lenis (self-hosted)
assets/fonts/              IBM Plex Sans, Plex Mono and Cinzel (self-hosted WOFF2)
assets/img/                images, icons and the Open Graph card
assets/detections/         experimental lab detection rules (Sigma, Suricata)
.well-known/security.txt   RFC 9116 contact file (see the limits below)
```

## Run locally

The site uses ES modules and fonts, so it must be served over HTTP (opening `index.html` from disk will not run the scripts).
To test it at the same sub-path as GitHub Pages, serve the folder that contains this repository:

```bash
python -m http.server 8080
# open http://localhost:8080/<repository-folder>/
```

All asset and page links are relative. The absolute base URL appears in `assets/css/tokens.css` (`--base-url`), the canonical and Open Graph tags, the JSON-LD block and `sitemap.xml`; change them together when the domain changes.

## Stylesheets

The source files in `assets/css/` (`tokens`, `fonts`, `base`, `components`, `case`, `polish`, `main`, `deck`) are bundled, in that order, into `site.css`, the single file the pages load.

## Security notes

The site sets a strict Content Security Policy through a `<meta http-equiv>` tag:
`default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self' data:; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'`.

- No inline scripts, no inline styles, no `eval`, no third-party requests. Every font and library is self-hosted.
- External links use `rel="noopener noreferrer"`. Referrer policy is `strict-origin-when-cross-origin`.

What a `<meta>` tag cannot do, and what needs a proxy such as Cloudflare in front of a custom domain:

- `frame-ancestors` (clickjacking protection) is ignored in a meta CSP. Use the `Content-Security-Policy` response header or `X-Frame-Options`.
- HSTS (`Strict-Transport-Security`), `X-Content-Type-Options`, `Permissions-Policy` and CSP reporting are response headers.
- `/.well-known/security.txt` is only valid at the root of a domain (RFC 9116). On a GitHub Pages project site the file lives under a sub-path, so security tools will not find it. It becomes effective if the site moves to a root or custom domain.

## Quality checks

Browser checks at 1440px, 1100px and 390px cover console errors, broken paths, horizontal overflow, the projects, the investigation cards and the no-JS view. Lighthouse, axe-core and HTML validation should be run again before a release.

## Third-party components

- GSAP and ScrollTrigger: GreenSock standard license
- Lenis: MIT license
- IBM Plex Sans, IBM Plex Mono and Cinzel: SIL Open Font License 1.1

(c) 2026 Abhiram T.G. Content and design are not licensed for reuse.
