---
type: Product Direction
title: "A learning app for German Catholic prayers"
description: "The intended direction: help non-native speakers learn the German wording of Catholic prayers."
status: draft
tags: [product, learning]
generated:
  by: claude-code/claude-opus-5-5
  at: "2026-12-02"
---

# Goal

Non-native speakers learn the German versions of Catholic prayers: hear them spoken calmly, read along, and repeat them.

# Ideas discussed (not decided)

1. Read along: the word being spoken is underlined (built).
2. Repeat after me: play a phrase, then leave a pause as long as the phrase for the learner to say it.
3. Tap a word: hear it alone, see its stress and a short meaning.
4. Translation line under each phrase, from official church translations supplied or approved by the owner, not machine translation.
5. Fill the gap: hide some words and let the learner fill them in.

Checking the learner's own pronunciation needs speech recognition and is a much larger step.

# Constraints known so far

- Hosting is a PHP and MariaDB webspace; no Node.js on the server ([decision 0001](/decisions/0001-static-site-on-php-webspace.md)).
- Learning progress will need persistence later ([decision 0006](/decisions/0006-storage-interface.md)).
- The Rosary mysteries may come back later ([decision 0010](/decisions/0010-single-prayers-only.md)).
