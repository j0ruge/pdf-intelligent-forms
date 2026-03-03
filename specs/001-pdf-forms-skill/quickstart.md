# Quickstart: PDF Intelligent Forms JavaScript Skill

**Feature**: 001-pdf-forms-skill | **Date**: 2026-03-02

## What Is This?

A Claude Code skill that generates, audits, tests, and modernizes Acrobat JavaScript for PDF intelligent forms. It carries a complete knowledge base covering the Acrobat DC JavaScript API, 69+ best practices, security model, event architecture, and code patterns — all in a single portable file.

## Installation (Any Project)

1. Copy the skill file to your project:
   ```
   .claude/commands/pdf-forms.md
   ```

2. That's it. No dependencies, no configuration, no build tools.

The skill is now available in Claude Code for this project.

## Prerequisites

- **Acrobat Pro DC** — for form authoring, script editing, and running console scripts
- **Adobe Reader DC** — for testing Reader compatibility (free)
- **Claude Code** — the AI coding assistant where this skill runs

## Quick Examples

### Generate a Validation Script

Ask Claude:
> "Add email validation to the Contact.Email field"

The skill generates:
- A **Keystroke** event script (filters invalid characters per-key)
- A **Validate** event script (checks full format on commit with `event.rc`)
- Visual feedback (red border on error, restored on valid)
- Placement instructions (which event tab to paste each script into)

### Generate a Calculation

Ask Claude:
> "Calculate Order.GrandTotal as the sum of all Order.Line.N.Subtotal fields plus Order.Tax"

The skill generates:
- A **Calculate** event script with proper `Number()` coercion
- NaN/empty handling (treats missing values as zero)
- `calcOrderIndex` recommendation for execution order
- Educational comments explaining each pattern

### Audit an Existing Form

Ask Claude:
> "Audit the JavaScript in my current PDF form"

The skill generates a console-runnable audit script. To use it:
1. Open the PDF in Acrobat Pro
2. Open the JavaScript Console (`Ctrl+J`)
3. Paste the audit script
4. Select all → `Ctrl+Enter`
5. Review the categorized findings (Security, Performance, Accessibility, Code Quality, Event Architecture, Deprecated APIs, Calculation Order)

### Generate Tests

Ask Claude:
> "Generate tests for my invoice form's calculations"

The skill generates a console-runnable test suite:
1. Paste into Acrobat Console
2. Execute
3. Review PASS/FAIL results

### Modernize a Legacy Form

Ask Claude:
> "Modernize this Acrobat XI form to DC standards"

The skill produces:
- Deprecated API inventory with modern replacements
- Refactored document-level functions (replaces inline duplication)
- Field renaming map (flat → hierarchical)
- Accessibility additions (tooltips, tab order, metadata)
- Step-by-step migration plan with before/after comparisons

## How the Skill Generates Code

Every generated script follows these standards automatically:

| Standard | What It Does |
|----------|-------------|
| **Null-checks** | Every `this.getField()` wrapped in `if (f) { ... }` |
| **Type coercion** | `Number(f.value)` for all numeric operations |
| **Error handling** | `try/catch` for complex operations, `try/finally` for delay restoration |
| **Event correctness** | Logic always placed in the architecturally correct event type |
| **Display constants** | `display.visible` instead of `0`, `display.hidden` instead of `1` |
| **Color safety** | `color.equal()` for comparison, named constants for visual states |
| **Reader compatibility** | `app.viewerType` checks before Pro-only features |
| **Educational comments** | WHY each pattern is used, not just WHAT it does |
| **Privilege documentation** | Comment header identifying required privilege level |
| **Performance patterns** | `this.delay` for batch updates, field caching in loops |
| **Accessibility** | `userName` (tooltip) on every field, text + color indicators |
| **ISO locale default** | `yyyy-mm-dd`, period decimal, no currency symbol (overridable) |

## Supported Capabilities

| Capability | User Stories | Functional Requirements |
|------------|-------------|------------------------|
| **Field Validation** | US-1 (P1) | FR-005, FR-006, FR-007 |
| **Auto-Calculations** | US-2 (P1) | FR-008, FR-009, FR-010 |
| **Dynamic Behavior** | US-3 (P2) | FR-011, FR-012, FR-013 |
| **Form Submission** | US-4 (P2) | FR-014, FR-015, FR-016 |
| **Visual Feedback** | US-5 (P3) | FR-019, FR-020, FR-021 |
| **Formatting** | US-8 (P2) | FR-017, FR-018 |
| **Audit Existing Forms** | US-9 (P1) | FR-036 through FR-043 |
| **Best Practices** | US-10 (P1) | FR-044 through FR-047 |
| **QA & Testing** | US-11 (P2) | FR-048 through FR-052 |
| **Legacy Modernization** | US-12 (P3) | FR-053 through FR-057 |
| **Debugging Utilities** | US-7 (P3) | FR-034, FR-035 |
| **Cross-Project Portability** | US-6 (P2) | FR-029, FR-030, FR-031 |

## Target Platforms

| Platform | Support Level |
|----------|--------------|
| **Acrobat Pro DC** | Full — all capabilities including script editing, console, audit |
| **Adobe Reader DC** | Runtime — generated non-privileged scripts work; no console access |
| **Reader DC (Extended)** | Runtime + save/export — with Reader Extension rights enabled |
| **Acrobat XI** | Legacy opt-in — ES3-only code generation when developer requests it |
| **Chrome/Firefox/Edge PDF** | Not supported — browsers do not execute Acrobat JavaScript |

## Portability

To use this skill in a different project:

1. Copy `.claude/commands/pdf-forms.md` to the new project's `.claude/commands/` directory
2. Done. The skill carries its own complete knowledge base — no other files needed.
