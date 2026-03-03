# Implementation Plan: PDF Intelligent Forms JavaScript Skill

**Branch**: `001-pdf-forms-skill` | **Date**: 2026-03-02 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-pdf-forms-skill/spec.md`

## Summary

Build a comprehensive, portable Claude Code skill for generating, auditing, testing, and modernizing Acrobat JavaScript in PDF forms. The skill is a self-contained markdown file (`.claude/commands/pdf-forms.md`) that carries a complete knowledge base covering the Acrobat DC JavaScript API, 69+ best practices across 8 categories, event-driven architecture patterns, security model, and code generation templates. Targets Acrobat DC / Reader DC with ECMAScript 5. Deliverable is a single portable file installable in any project.

## Technical Context

**Language/Version**: Acrobat JavaScript (ECMAScript 5) for all generated output; Markdown for the skill definition file itself
**Primary Dependencies**: None — self-contained Claude Code skill with no external libraries, npm packages, or build tools
**Storage**: N/A — skill operates through Claude Code; no database, no file system persistence beyond the skill file
**Testing**: Acrobat Pro DC JavaScript Console (Ctrl+J) for manual verification; console-based automated test scripts (assertEqual framework) for generated output validation
**Target Platform**: Claude Code (skill host) → generates scripts for Acrobat DC / Reader DC (JavaScript version >= 8.0)
**Project Type**: Claude Code Skill (knowledge base + instruction set + code generation patterns)
**Performance Goals**: Generated scripts must achieve <50ms calculation cycle for <50 fields, <200ms for 50-200 fields, and use performance patterns (delay, calculate toggle, smart routing) for 200+ fields
**Constraints**: ES5 only (no Promise/async/class/destructuring), 32KB per-script size limit, AcroForms only (no XFA), single-threaded Acrobat engine, `app.setTimeOut` requires string arguments
**Scale/Scope**: Single skill definition file covering 12 user stories, 57 functional requirements, 69+ best practice items, audit patterns for 7 categories, test generation templates, and modernization workflows

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | Status | Evidence |
|---|-----------|--------|----------|
| I | AcroForms-First (NON-NEGOTIABLE) | **PASS** | FR-001: exclusively AcroForms API, no XFA. Skill never generates `xfa.resolveNode()` |
| II | Security-Aware Scripting | **PASS** | FR-022/023/024: privilege level documentation, `NotAllowedError` handling, no hardcoded credentials. FR-038: audit detects security risks |
| III | Event-Driven Architecture | **PASS** | FR-002: scripts organized by correct event type. FR-039: audit detects event misuse. FR-045: proactive redirection to correct events |
| IV | Field Manipulation Patterns | **PASS** | FR-025: null-check all getField calls. FR-027: hierarchical dot notation. FR-033: cache field references. FR-013: delay for batch updates |
| V | Formatting and Data Utilities | **PASS** | FR-017/018: built-in AF* functions, util.printf/printd/scand/printx. ISO/International default locale |
| VI | Color and Visual Consistency | **PASS** | FR-019: named color constants in document-level script. Uses `color.equal()` for comparison, proper color-space arrays |
| VII | Reader Compatibility | **PASS** | FR-014/016: Reader-compatible submission, `app.viewerType` checks, graceful fallbacks. FR-052: cross-viewer test guidance |
| VIII | Debugging and Maintainability | **PASS** | FR-034/035: InspectField, ListAllFields, AuditCalcOrder, DEBUG flag. FR-026: comment headers on all scripts |

**Gate Result**: ALL 8 PRINCIPLES PASS. No violations. Proceed to Phase 0.

## Project Structure

### Documentation (this feature)

```text
specs/001-pdf-forms-skill/
├── plan.md              # This file
├── spec.md              # Feature specification (12 stories, 57 FRs)
├── research.md          # Phase 0: technology decisions and research findings
├── data-model.md        # Phase 1: entity model for the skill's knowledge structure
├── quickstart.md        # Phase 1: developer quickstart for installing and using the skill
├── contracts/
│   └── skill-interface.md  # Phase 1: skill invocation patterns and expected outputs
├── checklists/
│   └── requirements.md  # Specification quality checklist
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
.claude/
└── commands/
    └── pdf-forms.md     # THE DELIVERABLE: comprehensive Claude Code skill file
```

**Structure Decision**: Single-file skill architecture. The entire knowledge base, code generation patterns, audit logic, test templates, and best practices checklist are contained in one markdown file (`.claude/commands/pdf-forms.md`). This maximizes portability (FR-029: copy one file to any project) while Claude Code handles the large context natively. No source code directory is needed beyond the skill file — this project's "source code" IS the skill definition.

## Complexity Tracking

No constitution violations detected. No complexity justifications needed.

## Phase 0: Research

See [research.md](./research.md) for complete findings.

### Research Summary

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Skill file format | Single `.claude/commands/pdf-forms.md` | Maximum portability (1 file copy), Claude Code handles large context |
| ECMAScript target | ES5 for Acrobat DC, ES3 opt-in for legacy | Acrobat DC supports ES5 (`forEach`, `const`, `let`); XI is ES3-only |
| Default locale | ISO/International (yyyy-mm-dd, period decimal, no currency symbol) | Clarified in spec — maximizes portability, overridable per invocation |
| Output language | English | Clarified in spec — industry standard for code comments, maximum portability |
| Knowledge base structure | Embedded sections in skill file | Self-contained; no external file dependencies |
| Audit approach | Console-runnable scripts generated on demand | Acrobat Console is privileged context; scripts extract/analyze all JS |
| Test framework | Custom assertEqual pattern for Acrobat Console | No testing framework exists for Acrobat JS; lightweight custom pattern |
| Best practices organization | 8 categories, 69+ items, coded IDs (SEC-01, PERF-01, etc.) | Enables precise citation in audit reports and code reviews |

## Phase 1: Design

See [data-model.md](./data-model.md), [contracts/skill-interface.md](./contracts/skill-interface.md), and [quickstart.md](./quickstart.md).

### Skill File Architecture

The skill file (`.claude/commands/pdf-forms.md`) is organized into these major sections:

```
pdf-forms.md
├── 1. HEADER & INVOCATION
│   ├── Skill metadata (name, version, description)
│   ├── Trigger patterns (when to activate)
│   └── Capability router (generate | audit | test | modernize | review)
│
├── 2. KNOWLEDGE BASE
│   ├── 2.1 Acrobat JS API Reference (objects, methods, properties)
│   ├── 2.2 Event Architecture (processing order, event-to-purpose mapping)
│   ├── 2.3 Security Model (privilege hierarchy, trusted functions)
│   ├── 2.4 Field Type Reference (text, checkbox, radio, combo, list, button, signature)
│   ├── 2.5 Formatting Utilities (AF* functions, util.*, mask patterns)
│   ├── 2.6 Color System (color spaces, named constants, visual state patterns)
│   └── 2.7 Platform Constraints (ES5 limits, 32KB cap, Reader restrictions, single-thread)
│
├── 3. CODE GENERATION PATTERNS
│   ├── 3.1 Field Validation (Keystroke + Validate + visual feedback)
│   ├── 3.2 Calculations (Calculate event, AFSimple_Calculate, chaining, NaN handling)
│   ├── 3.3 Dynamic Behavior (visibility, cascading dropdowns, batch delay)
│   ├── 3.4 Form Submission (submitForm, mailForm, FDF export, trusted functions)
│   ├── 3.5 Formatting (AFNumber, AFDate, AFSpecial, AFPercent, custom util.printx)
│   ├── 3.6 Visual Feedback (color theme, state functions, accessibility pairing)
│   └── 3.7 Page Templates (Template.spawn, dynamic rows, OCG layers)
│
├── 4. AUDIT ENGINE
│   ├── 4.1 Script Extraction (document-level, field-level per event, document actions)
│   ├── 4.2 Deprecated API Detection (ADBC, nocache, legacySearch, etc.)
│   ├── 4.3 Security Risk Scanner (credentials, eval, trustedFunction misuse, URLs)
│   ├── 4.4 Event Type Misuse Detector (calculations in MouseUp, alerts in Calculate)
│   ├── 4.5 Performance Anti-Pattern Detector (getField loops, missing delay, calc cascade)
│   ├── 4.6 Accessibility Gap Detector (tooltips, tab order, color-only feedback)
│   ├── 4.7 Code Quality Analyzer (global vars, magic numbers, duplicated logic)
│   └── 4.8 Calculation Order Auditor (dependencies, circular refs, calcOrderIndex)
│
├── 5. TEST GENERATION
│   ├── 5.1 Functional Tests (assertEqual framework, calculation verification)
│   ├── 5.2 Edge Case Tests (empty, zero, boundary, NaN, special chars)
│   ├── 5.3 Performance Benchmarks (calc cycle timing, field count reporting)
│   ├── 5.4 Accessibility Audit (tooltip check, export values, tab order, required indicators)
│   └── 5.5 Cross-Viewer Compatibility Matrix (Pro vs Reader vs Extended)
│
├── 6. MODERNIZATION PATTERNS
│   ├── 6.1 Deprecated API Migration Table (old → new with code examples)
│   ├── 6.2 Script Modularization (inline → document-level functions)
│   ├── 6.3 Field Renaming (flat → hierarchical, bulk rename script, reference update)
│   ├── 6.4 Accessibility Remediation (bulk tooltips, tab order, metadata)
│   └── 6.5 Modernization Checklist (phased migration with before/after)
│
├── 7. BEST PRACTICES CHECKLIST (69+ items)
│   ├── SEC-01 through SEC-10 (Security)
│   ├── PERF-01 through PERF-10 (Performance)
│   ├── A11Y-01 through A11Y-12 (Accessibility)
│   ├── CODE-01 through CODE-08 (Code Quality)
│   ├── NAME-01 through NAME-07 (Field Naming)
│   ├── EVT-01 through EVT-07 (Event Architecture)
│   ├── ERR-01 through ERR-07 (Error Handling)
│   └── COMPAT-01 through COMPAT-08 (Cross-Viewer Compatibility)
│
└── 8. RULES & CONSTRAINTS
    ├── Constitutional principles enforcement
    ├── Generated code quality standards
    └── Output format specifications
```

### Constitution Re-Check (Post-Design)

| # | Principle | Status | Design Alignment |
|---|-----------|--------|-----------------|
| I | AcroForms-First | **PASS** | All code gen patterns use `this.getField()`, `Field.*`, `event.*` exclusively. Audit flags `xfa.resolveNode()` |
| II | Security-Aware | **PASS** | Section 2.3 embeds full privilege hierarchy. Section 4.3 scans for security risks. All generated privileged ops wrapped in trustedFunction |
| III | Event-Driven | **PASS** | Section 2.2 embeds event processing order. Section 3.* routes logic to correct events. Section 4.4 detects misuse |
| IV | Field Patterns | **PASS** | Section 2.4 embeds field type reference. All generated code null-checks getField, caches references, uses hierarchical naming |
| V | Formatting Utilities | **PASS** | Section 2.5 + 3.5 embed complete AF* function reference. ISO default locale, overridable |
| VI | Color Consistency | **PASS** | Section 2.6 + 3.6 embed color system. Named constants, `color.equal()`, visual state theme |
| VII | Reader Compatibility | **PASS** | Section 2.7 embeds Reader restrictions. All generated code includes viewerType checks and fallbacks |
| VIII | Debugging | **PASS** | Section 3.* always generates DEBUG-gated logging. Section 5.* provides debugging utilities |

**Post-Design Gate**: ALL PRINCIPLES PASS. Design is constitution-compliant.
