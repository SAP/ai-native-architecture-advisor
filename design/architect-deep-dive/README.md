# Architect Deep-Dive — design reference (for frontend integration)

**Status:** Design validated in a throwaway spike (Dec 2026). This folder preserves the approved design so it is **not lost**. It is the basis for a frontend PR that folds these sections into the real brief renderer (`skills/ai-native-architecture-advisor/assets/ai-native-solution-brief.html`).

**Do not ship `deep-report.spike.mjs` as-is** — it is a standalone wrapper that appends HTML below the published brief, used only to prototype the look. The PR must re-implement these sections *inside* the real template, driven by real data (see "Data needed" below).

## Files
- `deep-report.spike.mjs` — the spike renderer. Source of truth for **markup + CSS + layout** of all five sections. Reads a `<slug>-solution-brief.md`, wraps the real published HTML, appends the deep sections.
- `example-fsm-deep-report.html` — a rendered example (FSM predictive-maintenance brief) showing the approved look of every section.

## The five sections (approved designs)

All share one visual language: SAP-neutral palette (bg `#F5F6F7`, surface `#FFF`, text `#1D2939`/`#667085`, border `#E5E7EB`), icon tiles, label columns with vertical rules, `TO SOURCE` amber badges for ungrounded data, thin section dividers between sections. No sticky navbar (removed).

1. **Build vs. Reuse** — three-layer IA: **Reuse** (green) / **Build** (blue) / **Experience** (purple). Reuse entries: name + REUSE/EXTEND badge + SAP reference + Discovery Center link + ROLE / TO ADOPT (numbered steps) / EXTENSION status chip (green Not required / amber Conditional / blue Required). Build entries: Key capabilities + Expected output. Experience: Joule etc. — classified OUT of Build. Net-new count excludes reused released APIs.
2. **Validation Checklist** — header + "BEFORE DETAILED DESIGN" badge + completion summary (count + circular progress ring). Five two-column category rows (UX / Process / Foundation / Platform / Cross-cutting), each: icon tile + title + subtitle | **interactive checkboxes** (localStorage persistence, live count/ring/per-category, "all addressed" banner). Polished sentence-case task text, hang-indent wrapping.
3. **Integration & Landscape** — stacked per-component cards, **net-new only** (reused agents excluded even when authored `type:"custom"` with a Reuse status). Identity left | Calls / Auth / Runtime / Boundary rows. Agent "calls" the MCP server; MCP server "exposes" tools — directionally distinct. `TO SOURCE` on auth flow + runtime.
4. **Component Responsibilities** — governance-principle banner. Stacked cards, **both reused + custom**. Identity (icon + name + REUSE/CUSTOM badge + autonomy pill Reason/Propose/Act-within-limits) | Inputs / **Deterministic Boundary** (amber) / **Human Checkpoint** (green). Emphasizes the agent-reasons / human-commits boundary.
5. **Progression Detail** — three-stage horizontal track per layer: **Today** (neutral/Current) → **Recommended** (blue/★) → **North Star** (green/◆), with → arrows, "What it adds" / "What enables it" per stage, and a per-layer **Gap Analysis** strip. Step numbers + captions come from the SAME `progression` data as the overview — never regenerated. Layers with no progression data are omitted (no invented ladders).

## Hard design rules carried from the spike
- **Never invent data.** Ungrounded fields render a `TO SOURCE` amber badge, not a fabricated value.
- **Progression reuses the overview's numbers/captions** — a second, contradictory roadmap is forbidden.
- **Section order:** Build vs Reuse → Validation → Integration → Responsibilities → Progression, thin divider + ~48px spacing between each.
- Responsive: two-column blocks collapse to stacked on narrow screens; dividers become horizontal.

## Data needed to make these grounded (the gap to close)

Today the spike carries much of the depth as **sample placeholder data** (keyed per component/step). To ship real value, the brief data model (`architecture_diagram` JSON + brief prose, authored by the advisor skill) needs these fields. Listed per section:

### Build vs. Reuse
- Per reused tile: `role` (one line), `adopt` (ordered steps), `extend` `{status: none|conditional|required, text}`. (Discovery Center link + reuse/extend status already exist.)
- Per build tile: `capabilities` (list), `output` (one line).
- Per tile: `icon` key (don't infer from name in prod).

### Validation Checklist
- Already grounded (open-items / To-confirm / needs-validation). **Only gap:** fuller source wording — several open-items are terse ("Confirm released APIs vs. build") because the brief's `Open items:` line is compact. Author fuller, self-contained sentences in the brief.
- Optional: per-item `source` ref (layer/component) for traceability.

### Integration & Landscape (per net-new component)
- `mcp` (tools consumed, or — for an MCP server — tools exposed), `apis` (specific released OData/REST services), `auth` `{flow, status}`, `runtime` `{value, status}`, `boundary` (read/propose/approval-gated-write text). Direction verb per component.

### Component Responsibilities (per agent/assistant)
- `inputs` (what it consumes), `boundary` (what it must NOT do autonomously), `checkpoint` (human role + action), `autonomy` (reason|propose|act-within-limits). Component-specific, not a shared default.

### Progression Detail (per layer, per shown step)
- `adds` (capability gained), `enables` (prerequisite/trigger), and per-layer `gap` `{rec, ns}`. Step numbers/captions already exist in `progression`.

**Principle for all of the above:** add the field to the data model + have the advisor skill populate it from grounded sources; where genuinely unknown, leave it empty so the renderer shows `TO SOURCE` rather than guessing.
