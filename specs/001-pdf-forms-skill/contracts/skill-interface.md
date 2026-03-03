# Skill Interface Contract: PDF Intelligent Forms

**Feature**: 001-pdf-forms-skill | **Date**: 2026-03-02

## Overview

This document defines how developers interact with the PDF Forms skill. The skill is invoked through natural language within Claude Code. There are no CLI commands, APIs, or programmatic interfaces — the "contract" is the set of capabilities the skill responds to and the format of its output.

## Invocation Patterns

The skill activates when a developer's request matches any of these intent patterns within a project that has the skill installed (`.claude/commands/pdf-forms.md`).

### Capability: Generate

**Trigger intents**: Developer asks to create, generate, write, add, or build form scripts.

| Intent Example | Capability Activated |
|----------------|---------------------|
| "Add email validation to the Name field" | Generate → Validation (Keystroke + Validate) |
| "Create a calculation for the total field" | Generate → Calculation (Calculate event) |
| "Make Section2 show/hide based on the checkbox" | Generate → Dynamic Behavior (visibility) |
| "Set up cascading dropdowns for Country/State/City" | Generate → Dynamic Behavior (cascading) |
| "Add a submit button that emails the form" | Generate → Submission (mailForm) |
| "Format the Phone field as (999) 999-9999" | Generate → Formatting (AFSpecial or printx) |
| "Set up visual feedback for required fields" | Generate → Visual Theme (color system) |
| "Add currency formatting to all price fields" | Generate → Formatting (AFNumber) |
| "Create a date field with dd/mm/yyyy format" | Generate → Formatting (AFDate) |
| "Add a template spawn for dynamic rows" | Generate → Template (spawn pattern) |

**Required input from developer**: Field name(s), desired behavior description.
**Optional input**: Target viewer (DC or legacy), locale override, specific event type override.

**Output format**:
```
// ================================================
// Purpose: [what this script does]
// Event: [Calculate | Validate | Keystroke | Format | MouseUp | ...]
// Placement: [which field's which event tab to assign this to]
// Privilege: [Non-privileged | Document-level | Folder-level]
// Dependencies: [other scripts this requires, or "None"]
// ================================================

[Generated Acrobat JavaScript with educational comments]
```

---

### Capability: Audit

**Trigger intents**: Developer asks to review, audit, check, analyze, inspect, or validate existing form scripts.

| Intent Example | Audit Scope |
|----------------|-------------|
| "Audit this form's JavaScript" | Full audit (all 7 categories) |
| "Check this form for security issues" | Security-focused audit |
| "Are there any performance problems?" | Performance-focused audit |
| "Check accessibility of this form" | Accessibility-focused audit |
| "Is the calculation order correct?" | Calculation order audit |
| "Find deprecated APIs in this form" | Deprecated API scan |
| "Review the code quality of these scripts" | Code quality audit |

**Required input from developer**: Access to the PDF form (opened in Acrobat Pro).
**Optional input**: Specific audit focus (security, performance, etc.), specific field names to audit.

**Output format**:
```javascript
// === PDF Form Audit Script ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
// Results appear in the console below

[Console-runnable audit script]
```

Followed by interpretation guidance:
```
=== AUDIT REPORT ===
Category: [Security | Performance | Accessibility | ...]
Findings: [N] issues found

[SEVERITY] [RULE-ID]: [Description]
  Location: [field/event or document-level script name]
  Impact: [what problem this causes]
  Fix: [specific remediation steps]
```

---

### Capability: Test

**Trigger intents**: Developer asks to test, verify, benchmark, or validate form behavior.

| Intent Example | Test Type |
|----------------|-----------|
| "Generate tests for my calculation scripts" | Functional tests (assertEqual) |
| "Test edge cases for the numeric fields" | Edge case tests (empty, zero, boundary) |
| "Benchmark the calculation performance" | Performance benchmark |
| "Check accessibility of all form fields" | Accessibility audit script |
| "Test if this works in Reader" | Cross-viewer compatibility guidance |

**Required input from developer**: Description of what to test, field names involved.
**Optional input**: Expected values for specific test cases, performance targets.

**Output format**:
```javascript
// === PDF Form Test Suite ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute

[Console-runnable test script with assertEqual framework]

// === END TEST SUITE ===
// Expected output: PASS/FAIL report in console
```

---

### Capability: Modernize

**Trigger intents**: Developer asks to update, modernize, refactor, migrate, or upgrade existing form scripts.

| Intent Example | Modernization Scope |
|----------------|---------------------|
| "Update this form to Acrobat DC standards" | Full modernization plan |
| "Replace deprecated APIs in these scripts" | Deprecated API migration |
| "Refactor these inline scripts into functions" | Script modularization |
| "Rename fields to hierarchical naming" | Field renaming migration |
| "Add accessibility to this legacy form" | Accessibility remediation |

**Required input from developer**: Existing scripts or form structure to modernize.
**Optional input**: Target Acrobat version, backward compatibility requirements, specific modernization focus.

**Output format**:
```
=== MODERNIZATION PLAN ===

Step 1: [Change description]
  Before: [existing code/pattern]
  After: [modernized code/pattern]
  Risk: [what could break]
  Verify: [how to confirm the change works]

Step 2: ...
```

Plus console-runnable migration scripts where applicable (e.g., bulk field rename).

---

### Capability: Review

**Trigger intents**: Developer shares existing code and asks for feedback, review, or improvement suggestions.

| Intent Example | Review Scope |
|----------------|--------------|
| "Review this calculation script" | Code quality + best practices review |
| "Is this the right event for this logic?" | Event architecture review |
| "Can you improve this validation code?" | Optimization + best practices |

**Required input from developer**: Existing Acrobat JavaScript code.

**Output format**:
```
=== CODE REVIEW ===

Finding 1: [RULE-ID] [Description]
  Line: [approximate location in provided code]
  Issue: [what's wrong and why]
  Fix: [corrected code]

[...additional findings...]

Corrected version:
[Complete corrected script with educational comments]
```

## Output Quality Standards

Every output from the skill MUST:

1. **Be valid Acrobat JavaScript** (ES5 for DC, ES3 for legacy opt-in)
2. **Include placement instructions** (which event to assign the script to)
3. **Include educational comments** explaining WHY each pattern is used
4. **Include null-checks** for every `this.getField()` call
5. **Include error handling** (`try/catch`) for complex operations
6. **Use named constants** (`display.visible` not `0`, `color.red` not `["RGB",1,0,0]`)
7. **Use hierarchical field naming** in recommendations and examples
8. **Document privilege level** in the script header
9. **Be Reader-compatible** for non-privileged operations (or include `app.viewerType` check)
10. **Use ISO/International locale by default** (overridable per request)
11. **Be in English** (comments, reports, explanations)

## Error Handling

| Situation | Skill Behavior |
|-----------|---------------|
| Developer requests XFA pattern | Refuse, explain AcroForms-only policy, offer AcroForms equivalent |
| Developer requests ES6+ syntax | Explain ES5 limitation, generate ES5-compatible alternative |
| Developer places logic in wrong event | Explain correct event, generate for correct event, cite event processing order |
| Developer targets Reader with privileged op | Explain Reader restriction, offer fallback (mailForm, submitForm), suggest Reader Extension |
| Developer references deprecated API | Flag deprecation, provide modern replacement, cite removal version |
| Developer's field names have spaces | Warn about naming issues, suggest hierarchical alternative, generate code that works with quoted names |
