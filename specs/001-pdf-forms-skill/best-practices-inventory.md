# Best Practices Inventory: PDF Intelligent Forms

**Feature**: 001-pdf-forms-skill | **Date**: 2026-03-02
**Purpose**: Definitive list of all 69 best practice items for T025 implementation.
Each item in the skill file (Section 7) requires: title, rationale, good example, bad example (where applicable), source reference.

## SEC — Security (10 items)

- **SEC-01**: No hardcoded credentials in document-level scripts
- **SEC-02**: trustedFunction defined only in folder-level scripts
- **SEC-03**: Paired beginPriv/endPriv in every trusted function
- **SEC-04**: NotAllowedError try/catch on all restricted methods
- **SEC-05**: No eval() on dynamic or user-provided data
- **SEC-06**: URL validation before launchURL/submitForm
- **SEC-07**: Safe path validation for file system operations
- **SEC-08**: Privilege level documented in every script header
- **SEC-09**: No embedded API keys or tokens in document scripts
- **SEC-10**: Certificate validation before signature operations

## PERF — Performance (10 items)

- **PERF-01**: Cache field references — no repeated getField in loops
- **PERF-02**: Use this.delay = true/false for batch updates (5+ fields)
- **PERF-03**: Use AFSimple_Calculate for simple aggregations (SUM/PRD/AVG/MIN/MAX)
- **PERF-04**: Master calculation pattern for forms with 50+ calculated fields
- **PERF-05**: Avoid numFields/getNthFieldName iteration inside Calculate events
- **PERF-06**: Use this.calculate = false/true to suspend recalc during bulk value changes
- **PERF-07**: Avoid app.setTimeOut polling loops — use event-driven patterns
- **PERF-08**: Minimize total Calculate event count — consolidate where possible
- **PERF-09**: Use hierarchical field names for single-call bulk display operations
- **PERF-10**: Prefer console.println over debugger breakpoints (performance impact)

## A11Y — Accessibility (12 items)

- **A11Y-01**: Set userName (tooltip) on every form field
- **A11Y-02**: Never convey information by color alone
- **A11Y-03**: Required fields indicated by both color AND text indicator
- **A11Y-04**: Error states include both visual feedback AND app.alert
- **A11Y-05**: Set document language via info object
- **A11Y-06**: Set document title via info object
- **A11Y-07**: Configure structured tab order (setPageTabOrder)
- **A11Y-08**: Radio button groups have meaningful export values
- **A11Y-09**: Checkbox fields have descriptive export values
- **A11Y-10**: Color contrast meets WCAG AA (4.5:1 for text)
- **A11Y-11**: Dynamic visibility changes preserve reading order
- **A11Y-12**: Form submission feedback accessible to screen readers

## CODE — Code Quality (8 items)

- **CODE-01**: Declare all variables with var/const/let (no global pollution)
- **CODE-02**: Use display named constants (display.visible, display.hidden) not magic numbers
- **CODE-03**: Use color.equal() for color comparison, never == operator
- **CODE-04**: Extract duplicated inline logic into document-level functions
- **CODE-05**: Use descriptive function and variable names (PascalCase for functions)
- **CODE-06**: Include comment header on every document-level script
- **CODE-07**: Use === for strict value comparison where appropriate
- **CODE-08**: Use resetForm with explicit field array, never without arguments

## NAME — Field Naming (7 items)

- **NAME-01**: Use hierarchical dot notation (Section.Subsection.Field)
- **NAME-02**: Avoid spaces in field names (use dots for hierarchy)
- **NAME-03**: Avoid special characters that conflict with JS syntax
- **NAME-04**: Use consistent naming conventions across entire form
- **NAME-05**: Group related fields under common parent (Order.Line.0.Qty)
- **NAME-06**: Use zero-based numeric indices for repeating row sets
- **NAME-07**: Account for P<n> prefix in spawned template page fields

## EVT — Event Architecture (7 items)

- **EVT-01**: Place calculations only in Calculate events, never MouseUp
- **EVT-02**: Place validation only in Validate events, never Calculate
- **EVT-03**: Never use app.alert inside Calculate events (fires on every change)
- **EVT-04**: Never set other field values inside Calculate events (cascade)
- **EVT-05**: Use MouseUp for triggered actions (submit, navigate, toggle visibility)
- **EVT-06**: Check event.willCommit in Keystroke events (fires per-key AND on commit)
- **EVT-07**: Use Format event for display-only transformations (not underlying value)

## ERR — Error Handling (7 items)

- **ERR-01**: Null-check every this.getField() call before property access
- **ERR-02**: Use Number() coercion for all numeric field values (field.value is string)
- **ERR-03**: Handle NaN and empty string as zero in calculations
- **ERR-04**: Protect against zero-division with explicit check
- **ERR-05**: Use try/catch with error logging on all privileged operations
- **ERR-06**: Use try/finally to guarantee this.delay restoration on error
- **ERR-07**: Log errors with e.message, e.fileName, and e.lineNumber

## COMPAT — Cross-Viewer Compatibility (8 items)

- **COMPAT-01**: Check app.viewerType before Acrobat Pro-only features
- **COMPAT-02**: Check app.viewerVersion before version-specific APIs
- **COMPAT-03**: Use submitForm/mailForm for Reader-compatible data submission
- **COMPAT-04**: Provide app.alert fallback when Pro-only feature unavailable
- **COMPAT-05**: Use typeof checks for optional API availability
- **COMPAT-06**: Target ES5 for Acrobat DC, ES3 opt-in for Acrobat XI
- **COMPAT-07**: Document browser PDF viewer limitations (no JS execution)
- **COMPAT-08**: Test all scripts in both Acrobat Pro DC and Adobe Reader DC

---

## Summary

| Category | Prefix | Count |
|----------|--------|-------|
| Security | SEC | 10 |
| Performance | PERF | 10 |
| Accessibility | A11Y | 12 |
| Code Quality | CODE | 8 |
| Field Naming | NAME | 7 |
| Event Architecture | EVT | 7 |
| Error Handling | ERR | 7 |
| Cross-Viewer Compat | COMPAT | 8 |
| **Total** | | **69** |
