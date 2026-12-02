---
type: Decision
title: "0013 Published on GitHub Pages"
description: "A GitHub Actions workflow checks, builds and publishes the site on every push to main."
status: stable
tags: [hosting, deployment]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

The site is static ([0001](/decisions/0001-static-site-on-php-webspace.md)), so any static host can serve it. The owner asked for it to be published on GitHub Pages from the repository `Falkenberg-Digital/prayers`. There, the site is served from a subfolder (`https://falkenberg-digital.github.io/prayers/`), not from the domain root.

# Decision

- `.github/workflows/pages.yml` runs on every push to `main` (and by hand). It checks out this repository and, next to it, tiny-voca-de at the commit pinned in `upstream.json`, downloads the model from the pinned release, runs all checks (`check`, `lint`, `test`, `docs:check`), builds and publishes. A failing check stops the publishing.
- The base path comes from `BASE_PATH` at build time (`vite.config.ts`). The workflow takes it from GitHub (`actions/configure-pages`), so it is `/prayers` now and empty with a custom domain. Local builds and the webspace keep the domain root.
- The webspace stays possible: the same build without `BASE_PATH` is uploaded there.

# Consequences

- GitHub Pages ignores `.htaccess`. It sets its own caching (about ten minutes for every file) and file types; the versioned folders of the runtime files ([0007](/decisions/0007-one-onnx-thread.md)) still make sure nobody mixes old and new files.
- The published site is public, so eSpeak NG (GPL-3.0) is distributed from it; its source is the public `espeak-ng` package.
- The free GitHub plan publishes Pages only from public repositories, so `Falkenberg-Digital/prayers` was made public: the code, the decision records and the prayer texts are visible to everyone. Before that, the commit author email was replaced with the owner's GitHub noreply address.
- Links must keep going through `resolve()` and `asset()`: a hard-coded `/...` would point outside the subfolder.

# Alternatives considered

- Building on a developer machine and uploading by hand: easy to forget, and nothing checks the build.
- Committing the model to this repository for the build: the release download with checksums gives the same files without 36 MB in every clone ([0012](/decisions/0012-own-repository-next-to-tiny-voca-de.md)).

# Record

Requested by the project owner on 2026-12-02, who chose to make the repository public (over a paid plan or a separate public repository for the built site). Workflow and base path set up by Claude Code; the first deployment to https://falkenberg-digital.github.io/prayers/ worked.
