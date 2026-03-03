# PDF Intelligent Forms — Project Context

## Project Type
Claude Code Skill (knowledge base + instruction set + code generation patterns)

## Technology Stack
<!-- AUTO-GENERATED: Do not edit between markers -->
<!-- BEGIN:TECH_STACK -->
- **Language**: Acrobat JavaScript (ECMAScript 5) for generated output; Markdown for skill definition
- **Framework**: None — self-contained Claude Code skill with no external dependencies
- **Storage**: N/A — stateless skill, no database or file persistence
- **Testing**: Acrobat Pro DC JavaScript Console (Ctrl+J); custom assertEqual framework
- **Target Platform**: Claude Code (host) → Acrobat DC / Reader DC (runtime)
<!-- END:TECH_STACK -->

## Deliverable
- **Skill File**: `.claude/commands/pdf-forms.md` (v1.0.0 — ~10,800 lines, fully self-contained)

## Key References
- Constitution: `.specify/memory/constitution.md` (8 principles, API quick guide)
- Feature Spec: `specs/001-pdf-forms-skill/spec.md` (12 stories, 57 FRs)
- Implementation Plan: `specs/001-pdf-forms-skill/plan.md`
- Research: `specs/001-pdf-forms-skill/research.md`

## Core Rules
1. AcroForms ONLY — never XFA/LiveCycle
2. ES5 for Acrobat DC, ES3 opt-in for legacy
3. No arrow functions (unreliable `this` in Acrobat context)
4. All generated code: null-checks, try/catch, educational comments, display constants
5. ISO/International default locale (overridable)
6. English for all output (comments, reports, explanations)
7. Reader-compatible for non-privileged operations
