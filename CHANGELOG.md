# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.4.5] - 2026-12-03

### Fixed

- Build vs. Reuse no longer miscategorises SAP-provided infrastructure as net-new engineering. An MCP entry (e.g. an Integration Suite MCP Gateway) with no reuse status was being swept into the "Build — net-new" column and then asked for `capabilities`/`output` it has no business having — showing a spurious "To confirm". A component now counts as net-new only when it is genuinely custom (custom-typed, or an agent/MCP whose status marks it proposed/custom). Integration & Landscape badges such a component **SAP** rather than **Custom**.

## [0.4.4] - 2026-12-03

Deep-dive fields now ground more fully, ask before defaulting to a placeholder, and the placeholder reads as an action.

### Changed

- Reworked the deep-dive authoring guidance (SKILL.md, both builds) into an explicit per-section checklist so none are silently skipped: every agent/assistant (reused *and* custom) gets the full responsibility set, every custom agent reaching business systems gets `calls`/`auth`/`runtime`, every MCP server its fields, and every layer `progression` its `adds`/`enables`/`gap`.
- Clarified in the output contract that `boundary`, `checkpoint` and `autonomy` are **always derivable** from the North Star deterministic-control rules (they are reasoned, not looked up) and must be authored for every agent — only `inputs` may legitimately be deferred when a reused agent's consumed data is not in the bundled sources.
- Added an `Enables (prerequisite)` column to the Process, User Experience and Foundation layer-card ladders, giving the advisor concrete source material to ground each `progression.adds`/`enables` instead of leaving them empty.
- **Ask before deferring.** The advisor now asks the material, askable landscape unknowns (target runtime Cloud Foundry vs. Kyma, identity/authentication approach, which systems/APIs are available) in one batch before producing the brief — even when the brief was requested directly — instead of defaulting them to a placeholder. A field is only left open after the user answers "unknown" or declines.
- **Clearer placeholder.** Renamed the ungrounded-field marker from `TO SOURCE` to **`To confirm`**, and the runtime/auth placeholders now name the specific decision (e.g. "confirm the target runtime (Cloud Foundry or Kyma)") so the architect sees an action, not a tool gap.

## [0.4.3] - 2026-12-03

### Fixed

- JWD SKILL.md: removed a stale preamble note that still said "no file output, no Node.js publisher" — it contradicted the v0.4.2 publish step and could lead the model to skip HTML output. The note now describes the hybrid cards + HTML-publish workflow. Also clarified that `<this-skill-folder>` in the publish command resolves from the Skill Resources section of the system context.

## [0.4.2] - 2026-12-03

Joule Work Desktop build now publishes the shareable HTML brief.

### Changed

- The Joule Work Desktop (JWD) skill now produces the same self-contained HTML brief as the Claude Code / Codex build, in addition to its native `render_ui` cards. It authors the `architecture_diagram` block (with the deep-dive fields), writes the Markdown brief, and runs a bundled publisher. The JWD skill folder now carries its own `scripts/publish-brief.mjs` + `assets/` (template, `marked.umd.js`), so it resolves standalone when side-loaded — no sibling folder or repo clone needed. `allowed-tools` gains `write_file` and `execute`; the earlier "no files / no HTML / no `architecture_diagram`" rules are removed.
- Synced the JWD references to the current contract: added the deep-dive field spec and the tightened per-layer progression rule to its output contract, and the archived-reference-architecture flags (RAG, BDC) to its ref-arch index.

## [0.4.1] - 2026-12-01

Consistent per-layer capability progression.

### Fixed

- The advisor sometimes authored a structured `progression` object for one layer but only prose for another, so some layers showed the progression stepper and others showed plain text. SKILL.md and the output contract now instruct authoring a structured `progression` for every layer that has a maturity ladder, require `today` whenever a current state is known, and require `captions` to cover exactly the shown steps (a misaligned caption set drops the stepper to plain text). Guidance/authoring change only — no renderer change.

## [0.4.0] - 2026-12-01

Architect deep-dive sections in the brief.

### Added

- **Architect deep-dive** rendered below the brief: **Build vs. Reuse**, **Validation Checklist** (interactive — checkable items with live completion and a progress ring), **Integration & Landscape**, **Component Responsibilities**, and **Progression Detail**. Each is data-driven from the `architecture_diagram` block.
- Optional deep-dive fields on diagram components and `progression` (`role`, `inputs`, `boundary`, `checkpoint`, `autonomy`, `adopt`, `extend`, `capabilities`, `output`, `exposes`, `apis`, `calls`, `auth`, `runtime`, `icon`; per-step `adds`/`enables` and layer `gap`). All optional and backward-compatible — a brief without them renders exactly as before, and the advisor marks any field it cannot ground as `TO SOURCE` rather than fabricating it.
- `SKILL.md` and the output contract instruct the advisor to author these fields from the catalogues, service directory, layer cards and North Star control rules, applying the existing never-fabricate rule.
- `design/architect-deep-dive/` — design reference (spike source, rendered example, README + data spec) for the sections.

## [0.3.2] - 2026-12-01

Fix the Existing SAP & Partner Capabilities card strip not rendering.

### Fixed

- The brief renderer swept the closing horizontal rule and the "Validate before using" disclaimer blockquote into the body of the last tail section, so **Existing SAP & Partner Capabilities** (authored last per the output contract) failed the single-token body check and fell back to raw Markdown instead of its card strip. Section bodies now drop trailing `hr`/`blockquote` artifacts (`trimSectionBody`), so the section cards like Related Reference Architectures regardless of document order.

## [0.3.1] - 2026-11-30

Archived-status awareness for reference architectures.

### Added

- `archived` flag on reference-architecture index entries, with an `archivedNote` recording the point-in-time live-site check. Flagged **Retrieval Augmented Generation (RAG)** (`8063d2`) and **SAP Business Data Cloud powered by SAP AI Core** (`4f7406`), both confirmed archived on the SAP Architecture Center on 2026-11-30.

### Changed

- `SKILL.md` and the output contract now instruct the advisor to add a `**Consideration:**` caveat on any cited reference architecture flagged `archived`, pointing the architect to validate the current successor pattern. Provenance recorded in `SOURCES.md`.

## [0.3.0] - 2026-11-16

Reference refresh aligned to SAP TechEd 2026 (confirmed GA only), plus Joule Work Desktop support and distribution/contrib improvements.

### Added

- **Joule Work Desktop** as a supported host, with side-load install steps and a release-packaged skill zip.
- SAP TechEd 2026 confirmed-GA capabilities across the reference cards: **Agent Gateway** (GA), **SAP Agent Memory Service** (GA Q3 2026), expanded **SAP-RPT** model family (RPT-1.5/2.0/TS), **Joule Work** (phased GA), and **SAP Reltio** MDM within SAP Business Data Cloud.

### Changed

- **Joule Studio** reference updated to its TechEd 2026 GA capabilities (n8n integration noted as early-adopter, not GA).
- **SAP AI Agent Hub** entry tightened to its two confirmed-GA capabilities.
- Positioned SAP BTP within the **SAP Business AI Platform (BAIP)** framing.
- Reference-card snapshot dates note the 2026-11-16 TechEd refresh; `SOURCES.md` gained a dated TechEd 2026 source table.
- Joule skill download now served from a static GitHub Release asset (replaces an unreliable third-party zip service).
- Code of Conduct now carries the full SAP-canonical Contributor Covenant v2.1 text.
- README gained explicit **Requirements** and **Contributing** sections, and a footer **Contact** link.

### Note

- Capabilities announced at TechEd 2026 but not yet GA (e.g. SAP Enterprise AI Gateway) are intentionally excluded until GA.

## [0.2.0] - 2026-10-05

Beta. First public release on `github.com/SAP`.

### Added

- One shared skill for both Claude Code and Codex, with marketplace and standalone
  install paths.
- Self-contained bundled references: service directory, reference-architecture index,
  and commit-pinned North Star and AI Golden Path snapshots. The Advisor reads local
  files only and makes no runtime reference-service calls.
- Local Node.js publisher that renders a solution brief to a single self-contained
  HTML report with no remote fonts, scripts, or images.
- AI Native Solution Brief output: solution brief, reasoning log, and visual HTML
  proposal, saved to a `SAP AI Native Solutions/` collection in the workspace.
- `SOURCES.md` recording provenance, dates, and modifications for each bundled source.
- REUSE-compliant licensing: Apache-2.0 first-party with bundled marked (MIT) and
  SAP Architecture Center material annotated with provenance.

[Unreleased]: https://github.com/SAP/ai-native-architecture-advisor/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/SAP/ai-native-architecture-advisor/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/SAP/ai-native-architecture-advisor/releases/tag/v0.2.0
