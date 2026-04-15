# PDF Intelligent Forms — Acrobat JavaScript Skill

**Version**: 2.1.0 (cascading-auto-loader lesson) | **ES Target**: ES5 (Acrobat DC) | **Compatibility**: Acrobat DC / Reader DC (JS >= 8.0)

A comprehensive skill for generating, auditing, testing, and modernizing Acrobat JavaScript in PDF intelligent forms. The full knowledge base lives in `references/` and is loaded on demand — read only what you need for the task.

---

## 1. Trigger & Capability Router

Activate this skill when a user request matches any of these intents. Identify the **capability**, then read the matching reference file(s). Do NOT pre-load everything.

| Capability | User intent keywords | Primary references |
|------------|----------------------|---------------------|
| **Generate code** | create, write, add, build, set up, make — form script for X | `generate/<topic>.md` |
| **Audit existing form** | audit, review, check, analyze, inspect, validate — PDF / form JS | `audit/<topic>.md` |
| **Debug a specific bug** | "serial number not persisting", "calc is wrong", "field not updating" | Start with `audit/field-flag-diagnostic.md` and relevant `audit/` topic |
| **Write tests** | test, verify, benchmark — form behavior | `test/<topic>.md` |
| **Modernize legacy** | update, refactor, migrate, upgrade — legacy forms | `modernize/<topic>.md` |
| **Review code snippet** | review, improve, fix — this code | `audit/<topic>.md` + `best-practices.md` |
| **Look up API/event/etc** | how do I use X; what does Y do | `knowledge/<topic>.md` |

### Router — code generation

| Task | Read |
|------|------|
| Field validation (required, regex, range, Keystroke filters) | `generate/validation.md` |
| Calculations, totals, derived values | `generate/calculations.md` |
| Dynamic behavior (show/hide, cascading dropdowns, conditional) | `generate/dynamic.md` |
| Form submission (submitForm, mailForm, exportAsFDF) | `generate/submission.md` |
| Number/date/currency/mask formatting | `generate/formatting.md` |
| Visual feedback (colors, error states, required markers) | `generate/visuals.md` |
| Debug instrumentation | `generate/debugging.md` |
| Template.spawn / page templates | `generate/templates.md` |

### Router — auditing

| Task | Read |
|------|------|
| Extract all scripts from a PDF | `audit/extraction.md` |
| Detect deprecated / removed APIs | `audit/deprecated-apis.md` |
| Security review (credentials, privilege, URLs) | `audit/security.md` |
| Event type misuse (calc in MouseUp, etc) | `audit/events.md` |
| Performance anti-patterns | `audit/performance.md` |
| Accessibility gaps | `audit/accessibility.md` |
| Code quality (globals, magic numbers, duplication) | `audit/code-quality.md` |
| Calculation order / circular deps | `audit/calc-order.md` |
| **Combobox /V does not display on reopen** (single field) | `audit/field-flag-diagnostic.md` + `knowledge/combobox-persistence.md` |
| **Cascading dropdowns: only last row of N displays /V on reopen** | `knowledge/combobox-persistence.md` → "Failure mode: cascading multi-row auto-loader" + `best-practices.md` FLD-05 |

### Router — testing

| Task | Read |
|------|------|
| Functional tests for calcs/formats | `test/functional.md` |
| Edge cases (empty, zero, NaN, long strings) | `test/edge-cases.md` |
| Performance benchmarks | `test/performance.md` |
| Accessibility audit script | `test/accessibility.md` |
| Cross-viewer (Reader vs Pro) matrix | `test/cross-viewer.md` |

### Router — modernization

| Task | Read |
|------|------|
| Migrate deprecated APIs | `modernize/migration-table.md` |
| Extract duplicated inline scripts into doc-level functions | `modernize/modularization.md` |
| Rename flat → hierarchical field names | `modernize/field-renaming.md` |
| Add tooltips, tab order, required markers | `modernize/a11y-remediation.md` |
| Full modernization workflow (7 phases) | `modernize/checklist.md` |

### Router — knowledge lookups

| Topic | Read |
|-------|------|
| Acrobat JS API (Doc, app, event, Field, util, color) | `knowledge/api.md` |
| Event processing order + what each event is for | `knowledge/events.md` |
| Privilege model, trustedFunction, folder-level scripts | `knowledge/security.md` |
| Field types, properties, accessors | `knowledge/fields.md` |
| AF* functions, util.printf/printd/scand | `knowledge/formatting.md` |
| color object, constants, accessibility | `knowledge/colors.md` |
| ES5/DC vs ES3/XI, Reader restrictions, 32KB script limit | `knowledge/platform.md` |
| **Combobox `/V` persistence + field flag interactions** | `knowledge/combobox-persistence.md` |

---

## 2. Constitutional Principles (ALWAYS IN CONTEXT)

These are non-negotiable. They apply to every output from this skill. The full text lives in `references/rules.md`.

### I. AcroForms-First
- Never generate XFA (`xfa.*`). Use `this.getField()`, `event.*`, standard Acrobat JS API.
- Target Acrobat DC / Reader DC (JS ≥ 8.0) by default.

### II. Security-Aware
- Wrap restricted ops (`saveAs`, `exportAsFDF`, `mailDoc({bUI:false})`) in `app.trustedFunction` defined in **folder-level** scripts only.
- Pair `beginPriv()`/`endPriv()` in try/finally.
- Never hardcode credentials in document/field scripts.

### III. Event-Driven Architecture
- Calculations → **Calculate** event (never MouseUp for derived values).
- Validation → **Validate** (rejection) or **Keystroke + willCommit** (final check).
- Never `app.alert` in Calculate (fires on every form change).
- Never assign `otherField.value` inside Calculate — use `event.value`.

### IV. Field Manipulation
- Null-check every `this.getField()` result.
- Use `this.delay = true/false` (in try/finally) when batching 5+ field updates.
- Use named constants: `display.visible`, `display.hidden`, `display.noPrint`, `display.noView`.
- `this.resetForm(["field1","field2"])` — never bare `resetForm()`.

### V. Formatting Utilities
- `util.scand`/`printd` for dates; `util.printf` for numbers; `util.printx` for masks.
- Null-check `util.scand` return.

### VI. Color Consistency
- Define project colors as named constants in document-level scripts.
- `color.equal(a, b)` — NEVER `==` for color comparison.

### VII. Reader Compatibility
- Check `app.viewerType` before Pro-only features.
- `submitForm`/`mailForm` work in Reader; `exportAsFDF` does not.

### VIII. Debugging & Maintainability
- Gate debug output behind `var DEBUG = false;`.
- Doc-level functions in PascalCase; include a header comment.
- Never use arrow functions, template literals, `class`, `Promise`, `async/await`, destructuring, `Symbol`.

### IX. Combobox display-on-reopen bugs have two modes — diagnose before patching
- **Single-field failure mode** (one combobox fails to restore): flag interaction. Enable Edit (`0x40000`), consider disabling CommitOnSelChange. See `best-practices.md` FLD-01/FLD-02.
- **Cascading multi-row failure mode** (N rows of chained dropdowns, only the last row displays `/V`): auto-exec interaction. Flag patches DO NOT fix this — disable the auto-executed loader at the bottom of the doc-level JS instead. See `best-practices.md` FLD-05.
- Always verify `/V`, `/I`, `/Opt`, `/Ff` on disk via pdf-lib first. If they're correct, the bug is at display-restore time — decide which failure mode by counting affected fields. Also extract the doc-level JS and check for a trailing `loadX(N);` auto-exec call.
- Full detail: `knowledge/combobox-persistence.md`. Diagnostic workflow: `audit/field-flag-diagnostic.md` Step 4 (branches 4a/4b).

---

## 3. Output Format (REQUIRED FOR ALL GENERATED CODE)

### Comment header — mandatory

```javascript
/**
 * PURPOSE:      [what and why]
 * EVENT:        [Calculate | Validate | Keystroke | Format | MouseUp | Document-level | Folder-level]
 * PLACEMENT:    [Field "X.Y.Z" > Properties > Calculate | Document JavaScripts > "Name" | folder-level path]
 * PRIVILEGE:    [Non-privileged | Privileged — requires app.trustedFunction]
 * DEPENDENCIES: [functions/fields required, or "None"]
 * VERSION:      [Acrobat DC (ES5) | Acrobat XI (ES3)]
 */
```

### Always include

1. Placement instructions (which event/tab in Acrobat Properties).
2. Null-check every `getField()`.
3. `Number()` coercion before arithmetic (`field.value` is string).
4. `try/catch` for complex/privileged operations.
5. Named constants for display/color.
6. Hierarchical field names (`Order.Line.0.Qty`), not flat (`txtQty1`).
7. Reader check before Pro-only APIs.
8. Accessibility pairing: any color change is paired with `userName` update or `app.alert`.
9. Educational comments explaining WHY (not just WHAT).
10. Best-practice IDs cited where relevant (e.g., `// PERF-01: cache getField ref`).

### Default locale

ISO: `yyyy-mm-dd` dates, period decimal, no currency symbol, `sepStyle=2`. Override per user request (US/BR/EU) — see `knowledge/formatting.md`.

### ES version targeting

Default: **Acrobat DC (ES5)**. Switch to ES3 (`var` only, `for` loops only) when user says "Acrobat XI" / "legacy" / "ES3".

---

## 4. Error Handling Table

| User request | Response |
|--------------|----------|
| XFA pattern (`xfa.resolveNode`) | **Refuse.** Explain AcroForms-only policy. Offer AcroForms equivalent. |
| ES6+ syntax (arrow, template literals, class, Promise) | Explain ES5 limit. Generate ES5 alternative. |
| Logic in wrong event (e.g., "calc in button click") | Cite `knowledge/events.md`. Generate for correct event. |
| Privileged op in Reader (e.g., `exportAsFDF`) | Explain Reader restriction. Offer `submitForm`/`mailForm` fallback. |
| Deprecated API (ADBC, `Doc.nocache`) | Flag deprecation. Replace per `modernize/migration-table.md`. |
| Script >32KB | Suggest splitting into doc-level functions. |

---

## 5. How to Use This Skill Efficiently

**Before generating code** for a topic, read the matching reference file. Do not guess — the refs contain tested patterns and anti-patterns. Cite best-practice IDs from `best-practices.md` in educational comments.

**Before auditing**, extract scripts via `audit/extraction.md` patterns, then layer the specific scanner(s) from `audit/`.

**When debugging "value not persisting" bugs**, read `audit/field-flag-diagnostic.md` FIRST. Inspect `/V`/`/I`/`/Opt`/`/Ff` via pdf-lib before suspecting the script.

**When modernizing**, follow the 7-phase workflow in `modernize/checklist.md` in order — phases have dependencies.

**When proactively redirecting** (e.g., user asks for calc in MouseUp), cite the relevant rule ID (EVT-01), explain briefly, then generate for the correct event.

---

## 6. Reference Index

All references live under `references/` and are loaded via Read tool on demand.

```
references/
├── knowledge/         — API, events, security, fields, formatting, colors, platform, combobox-persistence
├── generate/          — validation, calculations, dynamic, submission, formatting, visuals, debugging, templates
├── audit/             — extraction, deprecated-apis, security, events, performance, accessibility,
│                        code-quality, calc-order, field-flag-diagnostic
├── test/              — functional, edge-cases, performance, accessibility, cross-viewer
├── modernize/         — migration-table, modularization, field-renaming, a11y-remediation, checklist
├── best-practices.md  — 73 items across 9 categories (SEC, PERF, A11Y, CODE, NAME, EVT, ERR, COMPAT, FLD)
└── rules.md           — full constitutional rules, output standards, prohibited patterns
```

Always prefer reading a specific reference file to re-deriving the pattern. The refs are the source of truth.
