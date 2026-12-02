---
type: Decision
title: "0001 Static site on the PHP webspace"
description: "The app is built into static files; no Node.js runs on the server."
status: stable
tags: [hosting, build]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

The only hosting available is a webspace with PHP and MariaDB. A Node.js server cannot be deployed. All speech is made in the browser anyway, so no server code is needed today.

# Decision

Use SvelteKit with `@sveltejs/adapter-static`. Every page is prerendered (`prerender = true`, `trailingSlash = 'always'`, so `/gebet/ave-maria/` becomes `gebet/ave-maria/index.html`). Node.js is used only on the developer's machine to build. The whole `build/` folder, including `.htaccess`, is uploaded.

# Consequences

- Any feature that needs a server (saving progress, accounts) goes through a separate PHP API ([0006](/decisions/0006-storage-interface.md)).
- Pages must not depend on request data at build time.
- The site is served from the domain root by default; for a subfolder, build with `BASE_PATH` (for example `/prayers` on GitHub Pages, [0013](/decisions/0013-github-pages.md)).

# Alternatives considered

- A Node.js server (adapter-node): not possible on the webspace.
- A single-page app with a fallback page: worse first load and search visibility, and not needed since every page is known at build time.

# Record

Decided by the project owner on 2026-12-02; written down by Claude Code.
