---
type: Decision
title: "0006 Storage behind one interface"
description: "Browser storage now; the PHP and MariaDB API can replace it later."
status: stable
tags: [persistence, php, architecture]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
x-gebete-decided: "2026-12-02"
---

# Context

Settings should be kept between visits now; learning progress will need a server later, on the PHP and MariaDB webspace.

# Decision

All persistence goes through the `Store` interface in `src/lib/storage/store.ts` (asynchronous `get` with a validation function, and `set`). Today `LocalStore` keeps JSON in the browser's localStorage. A future `ApiStore` will call PHP endpoints (an `api/` folder using PDO and MariaDB) with the same JSON shapes; only the line that creates the store changes.

# Consequences

- State classes never touch localStorage or fetch directly.
- Stored values are always validated when read, so old or foreign data cannot break the app.
- A runtime schema library (such as zod) is worth adding once the PHP API exists, so both sides share one definition.

# Alternatives considered

- IndexedDB: not needed for a few settings.
- Writing the PHP API now: nothing needs it yet.

# Record

Proposed by Claude Code in the architecture the project owner approved on 2026-12-02; written down by Claude Code.
