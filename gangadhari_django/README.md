# Gangadhari Gaming World — Django site

This is the original static site (Three.js hero, sagas, trailers, comics,
about, contact) ported into a Django project. It's still a single page —
Django just serves it as a template and manages all the assets through the
static files system instead of relative folder paths.

## Project layout

    manage.py
    config/                  — project settings, root urls.py, wsgi/asgi
    core/                    — the one app that renders the site
      views.py               — index(request) renders core/index.html
      urls.py                — maps "/" -> index
      templates/core/
        index.html           — the page, using {% static %} for every asset
      static/core/
        css/style.css
        js/main.js            — nav, scroll reveals, comic lightbox
        js/scene.js            — the Three.js hero (gada model)
        js/vendor/three/...    — Three.js + OBJLoader, vendored locally
        assets/images/         — logo, chapter posters, comic pages
        assets/videos/         — trailers / title videos
        assets/downloads/      — kesari-nandana.apk, astra-purusha.apk
        assets/models/gada.obj — the hero 3D model

## What changed vs. the original static export

- Every asset reference (`<link>`, `<img>`, `<video>`/`<source>`, download
  `<a>` links, the Three.js import map) now goes through Django's
  `{% static %}` tag instead of a plain relative path.
- `main.js` and `scene.js` are plain (non-template) JS files, so they can't
  use `{% static %}` directly. Instead, `index.html` sets
  `window.STATIC_BASE = "{% static 'core/' %}"` before they load, and both
  files prefix their runtime asset paths (`assets/images/comics/...`,
  `assets/models/gada.obj`) with that base.
- Nothing else about the front end changed — same HTML structure, same CSS,
  same JS behavior (scroll reveals, comic lightbox, the shrinking 3D gada).

## Run it locally

    python3 -m venv venv
    source venv/bin/activate        # venv\Scripts\activate on Windows
    pip install -r requirements.txt
    python manage.py migrate
    python manage.py runserver

Visit http://127.0.0.1:8000/

## Deploying

    python manage.py collectstatic

This gathers everything from `core/static/` into `STATIC_ROOT`
(`staticfiles/`) for your web server / CDN to serve. Before deploying:

- Set `DEBUG = False` in `config/settings.py`.
- Set a real `SECRET_KEY` (e.g. from an environment variable).
- Set `ALLOWED_HOSTS` to your actual domain(s).
- Because the videos and APKs are large, in production it's worth serving
  `STATIC_URL` from a CDN/object storage (e.g. S3 + CloudFront, or your
  host's static file handling) rather than through Django/Gunicorn directly,
  and pointing a proper `Content-Disposition`/mime setup at the `.apk`
  downloads if your host doesn't serve them by default.

## Extending this later

Right now everything is static HTML/CSS/JS rendered through one Django
view — there's no database content yet. If you want to manage games,
trailers, or comic pages from the Django admin instead of hardcoding them
in the template, the natural next step is to add models (e.g. `Saga`,
`Chapter`, `Trailer`, `ComicPage`) in `core/models.py`, register them in
`core/admin.py`, and loop over querysets in the template instead of the
current hardcoded markup. Happy to build that out if you want it.
