# Research: PDF Intelligent Forms JavaScript Skill

**Feature**: 001-pdf-forms-skill | **Date**: 2026-03-02

## Research Tasks & Findings

### R1: Skill File Architecture — Single vs Multiple Files

**Decision**: Single monolithic skill file (`.claude/commands/pdf-forms.md`)

**Rationale**: Claude Code skills are markdown files loaded entirely into context when invoked. A single file maximizes portability (FR-029: copy one file to any project) and eliminates dependency management between files. Claude Code handles large context windows natively, so file size is not a practical limitation. The skill file structure uses clear markdown headings as a table of contents, enabling Claude to navigate to relevant sections based on the developer's request.

**Alternatives considered**:
- Multiple sub-skill files (`pdf-validate.md`, `pdf-audit.md`, `pdf-test.md`, `pdf-modernize.md`): Rejected because it requires copying 4+ files for portability and introduces risk of partial installation.
- Main skill + external knowledge base: Rejected because it creates a dependency on a second file that may not be present in the target project.

---

### R2: Acrobat JavaScript ECMAScript Version Support

**Decision**: Target ES5 for Acrobat DC (default), ES3 opt-in for Acrobat XI legacy

**Rationale**: Research confirmed that Acrobat DC supports ECMAScript 5 including `Array.forEach()`, `Array.map()`, `Array.filter()`, `const`, `let`, and default function parameters. However, ES6+ features (`Promise`, `async/await`, template literals, `class`, destructuring, `Symbol`) are NOT supported. Acrobat XI and earlier only support ES3.

**Implications for generated code**:
- DC-targeted code CAN use: `forEach`, `map`, `filter`, `const`, `let`, `Array.isArray()`
- DC-targeted code CANNOT use: arrow functions (unreliable `this` binding in Acrobat context), template literals, `class`, `Promise`, destructuring
- Legacy-targeted code (ES3 opt-in) must avoid: `forEach`, `map`, `filter`, `const`, `let` — use `for` loops and `var` exclusively

**Source**: [JavaScript Compatibility — pdfscripting.com](https://www.pdfscripting.com/public/JavaScript-Compatibility.cfm), [Changes Across Versions — Adobe SDK](https://opensource.adobe.com/dc-acrobat-sdk-docs/library/jsapiref/JS_API_AcroJSChanges.html)

---

### R3: Default Formatting Locale

**Decision**: ISO/International (no currency symbol, `yyyy-mm-dd`, period decimal separator — sepStyle=2)

**Rationale**: Clarified during `/speckit.clarify` session. ISO format is universally understood, avoids bias toward any regional format, and maximizes portability. Developers override to their locale (Brazilian R$/dd-mm-yyyy, US $/mm-dd-yyyy, European €/dd.mm.yyyy) when invoking the skill.

**AFNumber_Format sepStyle mapping**:
- 0: `1,234.56` (US — comma thousands, period decimal)
- 1: `1.234,56` (Brazil/Europe — period thousands, comma decimal)
- 2: `1234.56` (International — no thousands separator, period decimal) ← DEFAULT
- 3: `1234,56` (no thousands separator, comma decimal)

---

### R4: Output Language

**Decision**: English for all non-code output

**Rationale**: Clarified during `/speckit.clarify` session. English is the industry standard for code comments and technical documentation. Maximizes cross-project portability for international teams. Acrobat JavaScript API documentation is in English. Generated code comments, audit reports, best practices explanations, and modernization plans are all in English.

---

### R5: Audit Script Architecture

**Decision**: Console-runnable scripts generated on demand by the skill

**Rationale**: The Acrobat JavaScript Console (Ctrl+J) is a privileged execution context, meaning audit scripts can access `field.getScript()` to extract field-level scripts and inspect all document properties. Generating audit scripts on demand (rather than embedding a static script) allows the skill to customize the audit based on the developer's specific concerns (security-focused, performance-focused, accessibility-focused, or comprehensive).

**Key audit methods available in Console**:
- `field.getScript(eventName)` — extracts script text for a given event type
- `this.numFields` / `this.getNthFieldName(i)` — iterate all fields
- `this.getField(name)` — access field properties (type, display, required, userName, etc.)
- `this.info` — document metadata (Title, Author, etc.)
- `this.documentFileName` — file identification

**Limitation**: `getScript()` may not work for all event types (some widget-level events). Audit scripts handle this with `try/catch` and note which events could not be inspected.

---

### R6: Test Framework for Acrobat JavaScript

**Decision**: Custom lightweight assertEqual framework for Acrobat Console

**Rationale**: No testing framework exists for Acrobat JavaScript. The Acrobat Console is the only execution environment. A custom framework must:
1. Use `console.println()` for output (the only output mechanism)
2. Programmatically set field values via `this.getField(name).value = x`
3. Trigger recalculation via `this.calculateNow()`
4. Compare actual vs expected values
5. Handle the fact that validation events cannot be triggered programmatically (only calculations and format results can be verified)

**Framework pattern**:
```javascript
var _testResults = { pass: 0, fail: 0, errors: [] };

function assertEqual(name, actual, expected) {
    if (actual === expected) {
        _testResults.pass++;
        console.println("  PASS: " + name);
    } else {
        _testResults.fail++;
        _testResults.errors.push(name);
        console.println("  FAIL: " + name + " (expected: " + expected + ", got: " + actual + ")");
    }
}

function assertNotEqual(name, actual, unexpected) {
    if (actual !== unexpected) {
        _testResults.pass++;
    } else {
        _testResults.fail++;
        _testResults.errors.push(name);
        console.println("  FAIL: " + name + " (should not be: " + unexpected + ")");
    }
}

function printSummary() {
    console.println("=== TEST RESULTS ===");
    console.println("Pass: " + _testResults.pass + " | Fail: " + _testResults.fail);
    if (_testResults.errors.length > 0) {
        console.println("Failed tests: " + _testResults.errors.join(", "));
    }
}
```

**Limitation**: Cannot simulate user keystrokes or mouse events. Tests can only verify:
- Calculation results (set inputs → calculateNow → check outputs)
- Field properties (display, readonly, required, fillColor, etc.)
- Format results (set value → check valueAsString)
- Field existence (getField returns non-null)

---

### R7: Best Practices Organization

**Decision**: 8 categories with coded IDs, 69+ items total

**Rationale**: Research consolidated best practices from multiple authoritative sources (Adobe SDK, pdfscripting.com, AcrobatUsers, Adobe Community Forums, WCAG/PDF/UA standards). Coded IDs (SEC-01, PERF-01, etc.) enable precise citation in audit reports ("Violation: SEC-02 — trustedFunction defined in document-level script") and code review comments.

**Category breakdown**:
| Category | ID Prefix | Count | Source |
|----------|-----------|-------|--------|
| Security | SEC | 10 | Adobe Security Guide, CIS advisories |
| Performance | PERF | 10 | Adobe Community, pdfscripting.com |
| Accessibility | A11Y | 12 | WebAIM, WCAG, PDF/UA, Deque |
| Code Quality | CODE | 8 | pdfscripting.com, AcrobatUsers |
| Field Naming | NAME | 7 | AcrobatUsers, Adobe SDK |
| Event Architecture | EVT | 7 | Adobe SDK, pdfscripting.com |
| Error Handling | ERR | 7 | AcrobatUsers, Adobe SDK |
| Cross-Viewer Compat | COMPAT | 8 | pdfscripting.com, Adobe SDK |
| **Total** | | **69** | |

---

### R8: Deprecated API Migration Paths

**Decision**: Maintain a comprehensive deprecated-to-modern mapping table in the skill

**Rationale**: Research identified all APIs deprecated or removed since Acrobat 7.0 through DC. The skill's audit engine (Section 4.2) and modernization patterns (Section 6.1) need this table to detect issues and suggest replacements.

**Key migrations**:
| Deprecated/Removed | Version | Modern Replacement |
|--------------------|---------|-------------------|
| `ADBC` object | Removed in X | `this.submitForm()` with server-side processing, or `Net.HTTP.request()` |
| `Doc.nocache` | Removed in 8.0 | Remove entirely (undefined) |
| `submitForm()` with `cPassword` | Removed in 8.0 | HTTPS-based submission without embedded password |
| `thesaurus` / `soundex` (search) | Removed in X | N/A — feature eliminated |
| `legacySearch` | Deprecated in X | Always returns `false` — remove references |
| `PrintParams.colorOverride` | Removed in XI | N/A — use printer settings |
| Menu event as privileged | Deprecated in 7.0 | `app.trustedFunction()` in folder-level scripts |
| User JS folder (old path) | Relocated in 10.1.1 | `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts` |
| `global` storage files | Changed in DC | Key-value pairs in `JSCache` directory |

---

### R9: Accessibility Compliance Standards

**Decision**: Target WCAG 2.1 AA and PDF/UA (ISO 14289-1) as recommended standards

**Rationale**: WCAG 2.1 AA is the most widely adopted accessibility standard globally. PDF/UA is the ISO standard specifically for PDF accessibility. The skill recommends these standards and generates accessibility-compliant patterns, but does not enforce a specific compliance level (developers choose their target). The accessibility audit (FR-051) checks against common WCAG/PDF/UA requirements.

**Key tools recommended**:
- PAC (PDF Accessibility Checker) — free, checks PDF/UA compliance
- Acrobat Pro DC Accessibility Checker — built-in
- NVDA screen reader — free, for manual testing
- WebAIM Contrast Checker — color contrast validation

---

### R10: Arrow Functions in Acrobat DC

**Decision**: DO NOT use arrow functions in generated code, despite ES5+ availability

**Rationale**: While research initially suggested arrow functions are available in Acrobat DC, the `this` binding behavior of arrow functions is incompatible with the Acrobat JavaScript model. In Acrobat JS, `this` refers to the current `Doc` object in document/field scripts. Arrow functions capture `this` from the enclosing lexical scope, which may not be the Doc object in all contexts. To avoid subtle bugs, all generated code uses traditional `function` declarations/expressions.

**Safe ES5 features to use in DC**:
- `Array.forEach()`, `Array.map()`, `Array.filter()`, `Array.some()`, `Array.every()`
- `const` and `let` declarations
- `Array.isArray()`
- Default function parameters

**Unsafe / Avoid in DC**:
- Arrow functions (unreliable `this` in Acrobat context)
- Template literals (not supported)
- `class` syntax (not supported)
- `Promise`, `async/await` (not supported)
- Destructuring (not supported)
- `Symbol` (not supported)
