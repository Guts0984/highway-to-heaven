---
name: project-docs
description: How this project's documentation is written. Load before creating or editing anything in docs/, including plans, decisions and ADRs.
---

# Docs

- Write for people: short, plain words, no filler. Explain a technical word the first time it appears.
- Draw diagrams as plain text with arrows in a `text` block, not Mermaid: the owner reads the files unrendered. A few steps, plain words, best as a real example. See `docs/architecture.md`.
- Tables only when every cell is a few words, otherwise short lists.
- Each file has one job. No question codes, no nested folders, no half-finished series.
- Use the words from `docs/ubiquitous-language.md`. Update the docs when a feature changes them.
- Architecture decisions become ADRs in `docs/adr/`.
