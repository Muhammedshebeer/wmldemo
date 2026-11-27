# WML static website

Serve the contents of this directory at the production document root. The site runs as static HTML, CSS and vanilla JavaScript. Canonical links and the sitemap use https://www.wml.ae/.

From the repository root, build and verify with:

```text
```

The shared templates and corporate copy live in `tools/corporate-pages.js` and `tools/corporate-content.js`. Edit `tools/site-baseline.css` and `tools/site.js` for shared styling and browser behavior. The build writes the deployable files to `wml_static`. Edit source files before regenerating. See [launch handoff](../WML_LAUNCH_HANDOFF.md) for source references and open approvals.
