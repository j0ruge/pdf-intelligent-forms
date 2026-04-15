# PDF Intelligent Forms — Claude Code Skill

A comprehensive [Claude Code](https://docs.anthropic.com/en/docs/claude-code) skill for generating, auditing, testing, and modernizing **Acrobat JavaScript** in PDF intelligent forms.

**Self-contained. Portable. Zero dependencies.**

Copy one file to any project and get an AI-powered PDF forms expert.

## Features

| Capability | What It Does |
|------------|-------------|
| **Generate** | Creates production-ready Acrobat JavaScript for validation, calculations, dynamic behavior, submission, formatting, visual feedback, and page templates |
| **Audit** | Scans existing PDF forms for security risks, deprecated APIs, event misuse, performance anti-patterns, accessibility gaps, and code quality issues |
| **Test** | Generates console-runnable test suites with assertEqual framework, edge case coverage, and performance benchmarks |
| **Modernize** | Migrates legacy forms to Acrobat DC standards — deprecated API replacement, script modularization, field renaming, accessibility remediation |
| **Review** | Reviews developer-provided code snippets against 73+ best practices across 9 categories |

### What Makes It Different

- **Complete knowledge base** — carries the full Acrobat DC JavaScript API reference, event architecture, security model, field types, formatting utilities, and color system inside the skill file itself
- **Educational by design** — every generated script includes WHY comments explaining each pattern choice, not just WHAT the code does
- **73 best practices** — coded IDs (SEC-01, PERF-01, A11Y-01, FLD-05, etc.) cited in generated code and audit reports for precise, actionable feedback
- **AcroForms only** — targets the standard, widely-supported AcroForms API. No XFA, no LiveCycle
- **Reader-compatible** — generated scripts include `app.viewerType` checks and graceful fallbacks for Adobe Reader

## Installation

```
your-project/
  .claude/
    commands/
      pdf-forms.md    <-- copy this file here
```

That's it. No dependencies, no configuration, no build tools.

The skill is now available in Claude Code for that project.

## Quick Start

### Generate a Validation Script

> "Add email validation to the Contact.Email field"

The skill generates Keystroke + Validate event scripts with visual error feedback, placement instructions, and educational comments.

### Generate Calculations

> "Calculate Invoice.GrandTotal as the sum of all Invoice.Line.N.Subtotal fields plus Invoice.Tax"

Produces a Calculate event script with `Number()` coercion, NaN/empty handling, `calcOrderIndex` recommendation, and `safeNum()` helper function.

### Audit an Existing Form

> "Audit the JavaScript in my current PDF form"

Generates a console-runnable script (paste into Acrobat Console via `Ctrl+J`) that scans all field-level and document-level scripts across 7 categories: Security, Performance, Accessibility, Event Architecture, Deprecated APIs, Code Quality, and Calculation Order.

### Modernize a Legacy Form

> "Modernize this Acrobat XI form to DC standards"

Produces a complete migration plan: deprecated API inventory with replacements, script modularization (inline duplication to shared functions), flat-to-hierarchical field renaming, accessibility remediation, and a phased checklist.

### Generate Tests

> "Generate tests for my invoice form's calculations"

Creates a console-runnable test suite with `assertEqual`/`assertNotEqual` framework, edge case tests (empty, zero, NaN, boundary values), and a PASS/FAIL summary.

## Generated Code Standards

Every output from this skill automatically includes:

- Null-checks on every `this.getField()` call
- `Number()` coercion for all numeric operations
- `try/catch` for complex and privileged operations
- Named constants (`display.visible`, `color.red` — never magic numbers)
- Hierarchical field naming (`Order.Line.0.Qty` not `txtItem1Qty`)
- Reader compatibility checks before Pro-only features
- Comment headers with Purpose, Event, Placement, Privilege, and Dependencies
- ISO/International locale by default (overridable per request)
- Accessibility pairing (color + text for every visual state change)
- `DEBUG` flag gating for all console output

## Best Practices Coverage

73 items across 9 categories, each with a coded ID for precise citation:

| Category | IDs | Count | Examples |
|----------|-----|-------|----------|
| Security | SEC-01 to SEC-10 | 10 | No hardcoded credentials, trustedFunction in folder-level only, HTTPS submissions |
| Performance | PERF-01 to PERF-10 | 10 | Cache getField refs, `this.delay` for batch updates, master calc pattern |
| Accessibility | A11Y-01 to A11Y-12 | 12 | Tooltips on every field, never color alone, Structure tab order |
| Code Quality | CODE-01 to CODE-08 | 8 | Declare all vars, named display constants, `color.equal()` |
| Field Naming | NAME-01 to NAME-07 | 7 | Hierarchical dot notation, descriptive names, no type prefixes |
| Event Architecture | EVT-01 to EVT-07 | 7 | Calculations in Calculate only, no alerts in Calculate |
| Error Handling | ERR-01 to ERR-07 | 7 | Null-check getField, try/finally for delay, handle NaN |
| Cross-Viewer | COMPAT-01 to COMPAT-08 | 8 | viewerType checks, submitForm for Reader, ES5 only |
| Field Flags | FLD-01 to FLD-05 | 5 | Single-field vs cascading-loader diagnosis, never auto-exec multi-row cascade loaders at open |

## Target Platforms

| Platform | Support Level |
|----------|--------------|
| Acrobat Pro DC | Full — all capabilities including script editing, console, audit |
| Adobe Reader DC | Runtime — generated non-privileged scripts work; no console access |
| Reader DC (Extended) | Runtime + save/export — with Reader Extension rights enabled |
| Acrobat XI | Legacy opt-in — ES3-only code generation when requested |
| Browser PDF viewers | Not supported — browsers do not execute Acrobat JavaScript |

## Skill Architecture (v2.1.0 — progressive disclosure)

The router file `.claude/commands/pdf-forms.md` (~220 lines) is always loaded. Topic references under `.claude/commands/references/` are loaded on demand:

```
.claude/commands/
├── pdf-forms.md                 — router + constitutional principles + output standards
└── references/
    ├── knowledge/               — API, events, security, fields, formatting, colors, platform, combobox-persistence
    ├── generate/                — validation, calculations, dynamic, submission, formatting, visuals, debugging, templates
    ├── audit/                   — extraction, deprecated-apis, security, events, performance, accessibility, code-quality, calc-order, field-flag-diagnostic
    ├── test/                    — functional, edge-cases, performance, accessibility, cross-viewer
    ├── modernize/               — migration-table, modularization, field-renaming, a11y-remediation, checklist
    ├── best-practices.md        — 73 items across 9 categories (SEC, PERF, A11Y, CODE, NAME, EVT, ERR, COMPAT, FLD)
    └── rules.md                 — full constitutional rules, output standards, prohibited patterns
```

## Project Structure

```
.
├── .claude/commands/
│   ├── pdf-forms.md              # Router (trigger, capability map, constitutional principles)
│   └── references/               # On-demand knowledge base (~40 topic files)
├── .specify/                     # Speckit framework (templates, scripts, constitution)
├── specs/001-pdf-forms-skill/    # Design artifacts
│   ├── spec.md                   #   Feature specification (12 stories, 57 FRs)
│   ├── plan.md                   #   Implementation plan
│   ├── research.md               #   Technology research (ES5, deprecated APIs, accessibility)
│   ├── data-model.md             #   Entity model (10 entities)
│   ├── contracts/
│   │   └── skill-interface.md    #   Invocation patterns and expected outputs
│   ├── quickstart.md             #   Developer quickstart guide
│   ├── tasks.md                  #   51 implementation tasks (all complete)
│   └── checklists/
│       └── requirements.md       #   Specification quality checklist
├── CLAUDE.md                     # Project context for Claude Code
└── README.md                     # This file
```

## Technical Details

- **Language**: Acrobat JavaScript (ECMAScript 5) for all generated output
- **Skill format**: Single Markdown file (Claude Code skill)
- **API target**: Acrobat DC / Reader DC (JavaScript version >= 8.0)
- **ES version**: ES5 by default (Acrobat DC), ES3 opt-in for Acrobat XI legacy
- **Key constraint**: No arrow functions (unreliable `this` binding in Acrobat context)

## Built With

- [Claude Code](https://docs.anthropic.com/en/docs/claude-code) — AI coding assistant by Anthropic
- [Speckit](https://github.com/speckit) — Specification-driven development framework
- [Adobe Acrobat DC JavaScript API Reference](https://opensource.adobe.com/dc-acrobat-sdk-docs/) — Official API documentation

## License

This project is provided as-is for educational and professional use. The skill file (`.claude/commands/pdf-forms.md`) may be freely copied and used in any project.

## Author

Built with Claude Code using specification-driven development (Speckit).
