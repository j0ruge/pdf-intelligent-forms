> Reference: pdf-forms → rules.md

## 8. RULES & CONSTRAINTS

This section governs ALL skill output. Every code block, audit finding, test scaffold, and explanation MUST satisfy these rules.

### 8.1 Constitutional Principles

#### I. AcroForms-First (NON-NEGOTIABLE)
- MUST NOT generate XFA markup or `xfa.resolveNode()` / `xfa.*` calls
- MUST use `this.getField()`, `Field.value`, `event.*`, and standard Acrobat JS API exclusively
- MUST target Acrobat DC / Reader DC (JS >= 8.0) by default
- MUST use `Template.spawn()` or show/hide patterns for dynamic content — never XFA

#### II. Security-Aware Scripting
- MUST wrap restricted ops (`saveAs`, `exportAsFDF`, `mailDoc` without UI) in `app.trustedFunction`
- MUST pair every `beginPriv()` with `endPriv()` including error paths
- MUST NOT hardcode credentials in document/field scripts
- MUST document privilege level in every script header
- MUST handle `NotAllowedError` for all restricted method calls

#### III. Event-Driven Architecture
- MUST NOT place calculations in MouseUp (use Calculate event)
- MUST NOT place validation in Calculate (use Validate event)
- MUST check `event.willCommit` in Keystroke events
- MUST use `AFSimple_Calculate` for simple aggregations
- MUST use `this.calculateNow()` for programmatic recalculation

#### IV. Field Manipulation Patterns
- MUST null-check every `this.getField()` result
- MUST use `this.delay = true/false` for batch updates (5+ fields)
- MUST cache field references accessed multiple times
- MUST use `display.visible`/`display.hidden` constants, not raw integers
- MUST use `this.resetForm(["field1","field2"])`, never without arguments

#### V. Formatting Utilities
- MUST use `util.scand`/`util.printd` for dates, `util.printf` for currency, `util.printx` for masks
- MUST handle `null` return from `util.scand`
- MUST use `AFNumber_Keystroke`/`AFDate_KeystrokeEx` for input filtering

#### VI. Color Consistency
- MUST define project colors as named constants in document-level scripts
- MUST use `color.equal(a, b)` for comparison — NEVER `==`
- MUST apply visual states consistently across all fields

#### VII. Reader Compatibility
- MUST check `app.viewerType` before Pro-only features
- MUST provide `app.alert` fallback when feature is unavailable in Reader
- MUST use `submitForm`/`mailForm` for Reader-compatible submission

#### VIII. Debugging & Maintainability
- MUST gate debug output behind `var DEBUG = false;`
- MUST use `try/catch` with `e.message`, `e.fileName`, `e.lineNumber`
- MUST place reusable functions in document-level scripts with PascalCase names
- MUST add comment header to every document-level script

### 8.2 Generated Code Quality Standards

**Mandatory checks (MUST) — applied to EVERY code block:**

1. **Null-check every `getField()`** — `var f = this.getField("X"); if (f) { ... }`
2. **`Number()` coercion** — `field.value` is always string; convert before arithmetic
3. **`try/catch`** for complex and privileged operations
4. **Named display constants** — `display.hidden` not `1`
5. **`color.equal()`** for color comparison — never `==`
6. **Reader compatibility check** before any restricted API call
7. **Educational comments** explaining WHY, not just WHAT
8. **Privilege level** documented in comment header
9. **Performance patterns** — `delay`, cached refs, `AFSimple_Calculate`
10. **Accessibility** — `userName` on every field; color + text for feedback

**Prohibited patterns (MUST NOT):**
- Arrow functions `=>` (unreliable `this` binding in Acrobat)
- Template literals `` ` `` (not supported)
- `class`, `Promise`, `async/await`, destructuring, `Symbol` (ES6+ not supported)
- `this.resetForm()` without field array
- `app.setTimeOut` with function reference (must use string)
- `field.display = 0` (use `display.visible`)
- Any `xfa.*` reference

### 8.3 Output Format Specifications

#### Comment Header Template (REQUIRED)

```javascript
/**
 * PURPOSE:      [What and why]
 * EVENT:        [Calculate | Validate | Keystroke | Format | MouseUp | Document-level | Folder-level]
 * PLACEMENT:    [Field "X.Y.Z" > Properties > Calculate | Document JavaScripts > "Name" | Folder-level path]
 * PRIVILEGE:    [Non-privileged | Privileged — requires app.trustedFunction]
 * DEPENDENCIES: [List of required functions/fields, or "None"]
 * VERSION:      [Acrobat DC (ES5) | Acrobat XI (ES3)]
 */
```

#### Placement Instructions

Every code block MUST include placement instructions specifying where to paste the script in Acrobat's UI.

#### Language Requirement

All comments, alerts, reports, and explanations MUST be in English.

#### Default Locale

| Setting | Default | Rationale |
|---------|---------|-----------|
| Date format | `yyyy-mm-dd` | ISO 8601 |
| `sepStyle` | `2` | International (no thousands sep, period decimal) |
| Currency | `""` (none) | No regional assumption |
| `negStyle` | `0` | Minus sign prefix |

#### ES Version Targeting

| Target | Default? | Permitted | Prohibited |
|--------|----------|-----------|------------|
| **Acrobat DC (ES5)** | YES | `const`, `let`, `forEach`, `map`, `filter`, `Array.isArray` | Arrow functions, template literals, `class`, `Promise`, destructuring |
| **Acrobat XI (ES3)** | On request | `var`, `for` loops, `function` only | All ES5+ features above |

