# Champion Watch Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans or superpowers:subagent-driven-development to implement task by task.

**Goal:** Put the eight approved gym badge jewels and functional Champion face in the existing game.

**Architecture:** Fit approved artwork to independent transparent tiles; render badge progress from the existing gym records. Use the existing Champion win and finish system and reuse the Index's party/modules controls.

**Tech Stack:** Static browser game, JavaScript/CSS, WebP, Node and Chromium tests.

**Scope:** No map, gym progression, roster, save-format, shop price, or module changes. Eight badges are eligibility, not a Championship win. Keep legacy finishes and phone drag behavior.

- [ ] Write tests for 0/7/8 badge output, valid Championship gating, and live utility content (not placeholder party/buff data).
- [ ] Prepare approved art and wire the Watch HUD, Gym records, finish picker and Champion utility face.
- [ ] Verify baseline vs branch tests, mobile HUD/tap, same-clock progression, and save reload; share isolated PR.
