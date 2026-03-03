# Tasks: PDF Intelligent Forms JavaScript Skill

**Input**: Design documents from `/specs/001-pdf-forms-skill/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/skill-interface.md, quickstart.md

**Tests**: Not explicitly requested in the spec. Test tasks are omitted. The skill itself generates test scripts for PDF forms (US11) — those are content tasks, not project-level test tasks.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. The single deliverable file is `.claude/commands/pdf-forms.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different sections, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- All paths are relative to repository root

## Path Conventions

- **Single deliverable**: `.claude/commands/pdf-forms.md` (the skill file)
- All content tasks write to specific sections within this single file
- Tasks are ordered so each builds on previous sections without conflict

---

## Phase 1: Setup

**Purpose**: Create project structure and skill file skeleton

- [x] T001 Create `.claude/commands/` directory at repository root
- [x] T002 Create skill file skeleton with all 8 major section headers, version metadata, and placeholder structure in `.claude/commands/pdf-forms.md` — include Section 1 (Header & Invocation), Section 2 (Knowledge Base with 7 subsections), Section 3 (Code Generation Patterns with 7 subsections), Section 4 (Audit Engine with 8 subsections), Section 5 (Test Generation with 5 subsections), Section 6 (Modernization Patterns with 5 subsections), Section 7 (Best Practices Checklist with 8 categories), Section 8 (Rules & Constraints)

---

## Phase 2: Foundational (Core Knowledge Base)

**Purpose**: Write the knowledge base sections that ALL capabilities depend on. No code generation, audit, or test content can be written until these reference sections exist.

**CRITICAL**: No user story work can begin until this phase is complete — all code patterns, audit rules, and test templates reference this knowledge base.

- [x] T003 Write Section 1 — Header & Invocation in `.claude/commands/pdf-forms.md`: skill name ("PDF Intelligent Forms"), version (1.0.0), description, trigger patterns for 5 capabilities (generate, audit, test, modernize, review) per contracts/skill-interface.md, capability router logic, output quality standards (11 items from contracts), error handling table
- [x] T004 [P] Write Section 2.1 — Acrobat JS API Reference in `.claude/commands/pdf-forms.md`: all core objects from constitution (Doc/this, App, Event, Field, util, color, console, global, identity, Bookmark, Annotation, OCG, security, search, spell, Report, SOAP/Net.HTTP, Sound, TTS, Thermometer, Template, FDF, Data, Collection) with key members, access patterns, and privilege requirements per data-model.md AcrobatObject entity
- [x] T005 [P] Write Section 2.2 — Event Architecture in `.claude/commands/pdf-forms.md`: complete event processing order (11 steps from constitution), event-to-purpose mapping table (Calculate/Validate/Format/Keystroke/MouseUp/Focus/Blur/PageOpen/PageClose/DocOpen/WillSave/DidSave/WillPrint/DidPrint/WillClose), available `event.*` properties per event type, anti-patterns table (what NOT to put in each event) per data-model.md EventType entity
- [x] T006 [P] Write Section 2.3 — Security Model in `.claude/commands/pdf-forms.md`: 6-level privilege hierarchy from constitution, security-restricted methods list (marked "S" in API), `app.trustedFunction` pattern with beginPriv/endPriv, folder-level script installation path (`%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts`), JavaScript blacklist framework, `NotAllowedError` handling pattern, certified document trust per data-model.md SecurityContext entity
- [x] T007 [P] Write Section 2.4 — Field Type Reference in `.claude/commands/pdf-forms.md`: 7 field types (text, checkbox, radiobutton, combobox, listbox, button, signature) with type string, key properties, key methods, validation patterns, formatting patterns, and accessibility notes per data-model.md FieldType entity and constitution field type table
- [x] T008 [P] Write Section 2.5 — Formatting Utilities in `.claude/commands/pdf-forms.md`: complete AF* function reference (AFNumber_Format/Keystroke, AFDate_FormatEx/KeystrokeEx, AFSpecial_Format/Keystroke, AFPercent_Format/Keystroke, AFRange_Validate, AFSimple_Calculate), util.printf/printd/scand/printx with format string reference, ISO/International default locale (sepStyle=2, yyyy-mm-dd), locale override patterns for Brazilian/US/European
- [x] T009 [P] Write Section 2.6 — Color System in `.claude/commands/pdf-forms.md`: 4 color space formats (Transparent, Grayscale, RGB, CMYK), all predefined constants (color.transparent through color.ltGray), custom named color pattern, `color.equal()` and `color.convert()` usage, visual state definitions (error, required, readonly, focus, success) with exact color arrays per data-model.md VisualState entity
- [x] T010 [P] Write Section 2.7 — Platform Constraints in `.claude/commands/pdf-forms.md`: ES5 feature availability table (safe vs unsafe from research.md R10), 32KB script size limit, Reader restrictions table (addField/removeField/saveAs/exportAsFDF/signatureSign), `app.viewerType`/`app.viewerVersion` check patterns, `app.setTimeOut` string argument requirement, single-threaded execution model, browser PDF viewer limitations
- [x] T011 Write Section 8 — Rules & Constraints in `.claude/commands/pdf-forms.md`: 8 constitutional principles enforcement rules, generated code quality standards (null-checks, type coercion, error handling, display constants, color safety, Reader compat, educational comments, privilege docs, performance patterns, accessibility), output format specifications (comment header template, placement instructions format, English language requirement, ISO locale default)

**Checkpoint**: Knowledge base complete. All 7 reference subsections + rules are populated. Code generation, audit, test, and modernization sections can now be written.

---

## Phase 3: User Story 1 — Smart Field Validation (P1) + User Story 2 — Auto-Calculations (P1) MVP

**Goal**: Deliver the two highest-priority code generation capabilities — field validation and auto-calculations. Together these enable a developer to build a fully functional intelligent form with validated input and calculated outputs.

**Independent Test**: Create a PDF form with text/date/numeric fields and calculated totals. Apply generated validation and calculation scripts. Verify: (a) invalid input is rejected with visual feedback, (b) calculations update correctly including NaN/empty/zero handling, (c) calcOrderIndex chains work, (d) all scripts include educational comments and null-checks.

### Implementation

- [x] T012 [US1] Write Section 3.1 — Field Validation patterns in `.claude/commands/pdf-forms.md`: Keystroke event template (per-key filtering with `event.change` and `event.rc`), Keystroke willCommit template (commit-time validation), Validate event template (accept/reject with `event.rc` and `app.alert`), visual error feedback pattern (fillColor + strokeColor + userName update), form-level validation pattern (iterate required fields, highlight missing, summary alert), regex patterns for common formats (email, phone, postal code, SSN, custom)
- [x] T013 [P] [US2] Write Section 3.2 — Calculation patterns in `.claude/commands/pdf-forms.md`: Calculate event template (read source fields, Number() coercion, set event.value), AFSimple_Calculate usage (SUM/PRD/AVG/MIN/MAX), chained calculation pattern with explicit calcOrderIndex, NaN/empty handling (treat as zero), zero-division protection, master calculation pattern for 50+ fields (single hub field), safeNum() document-level helper function, this.calculate = false/true pattern for suspending recalculation during bulk value changes
- [x] T014 [US1] Add validation-specific educational comments to Section 3.1 in `.claude/commands/pdf-forms.md`: WHY Keystroke fires per-key AND on commit (willCommit), WHY Validate is separate from Keystroke, WHY visual feedback uses both color AND text (accessibility), WHY form-level validation runs before submission not during Calculate, WHY AFRange_Validate is preferred over custom range checks
- [x] T015 [P] [US2] Add calculation-specific educational comments to Section 3.2 in `.claude/commands/pdf-forms.md`: WHY Number() coercion is mandatory (field.value is always string), WHY event.value not field.value in Calculate, WHY calcOrderIndex matters for chained calcs, WHY master calculation pattern for large forms (performance), WHY AFSimple_Calculate preferred for simple sums
- [x] T016 [US1] Add common anti-pattern warnings to Section 3.1 in `.claude/commands/pdf-forms.md`: placing validation in Calculate event, using app.alert in Calculate event, forgetting event.willCommit check in Keystroke, not handling null from getField, relying on color alone for error feedback
- [x] T017 [P] [US2] Add common anti-pattern warnings to Section 3.2 in `.claude/commands/pdf-forms.md`: placing calculations in MouseUp, setting other field values inside Calculate (cascade), forgetting Number() coercion, not handling NaN/empty, using == instead of === for value comparison

**Checkpoint**: Core code generation (validation + calculations) complete. A developer can generate validated, calculated form scripts. This is the MVP.

---

## Phase 4: User Story 9 — Audit Existing Automation (P1) + User Story 10 — Best Practices (P1)

**Goal**: Deliver the audit engine and best practices checklist. This enables reviewing existing PDF forms for issues and enforces quality standards on all generated code.

**Independent Test**: Take a PDF form with known issues (deprecated APIs, hardcoded credentials, calculations in MouseUp, missing null-checks, flat field names, no tooltips). Generate and run audit scripts. Verify all issues are detected with correct location, severity, and fix recommendation.

### Implementation

- [x] T018 [US9] Write Section 4.1 — Script Extraction in `.claude/commands/pdf-forms.md`: console-runnable script template that extracts ALL JavaScript from a PDF — document-level scripts, field-level scripts per event type (Calculate, Validate, Format, Keystroke, MouseUp, MouseDown, MouseEnter, MouseExit, OnFocus, OnBlur using `field.getScript()`), document action scripts (Doc Open, WillSave, DidSave, WillPrint, DidPrint, WillClose), output as structured categorized report with field name, event type, and script content
- [x] T019 [P] [US9] Write Section 4.2 — Deprecated API Detection in `.claude/commands/pdf-forms.md`: detection patterns for all deprecated/removed APIs from research.md R8 (ADBC, Doc.nocache, legacySearch, colorOverride, submitForm with cPassword, thesaurus/soundex, old JS folder path), report format with field/script location, removal version, and modern replacement code
- [x] T020 [P] [US9] Write Section 4.3 — Security Risk Scanner in `.claude/commands/pdf-forms.md`: detection patterns for hardcoded credentials (password/passwd/apikey/token regex), eval() usage, trustedFunction in document-level scripts, missing beginPriv/endPriv pairs, unvalidated URLs in launchURL/submitForm, missing try/catch on privileged ops, severity classification (Critical/High/Medium/Low) per data-model.md AuditRule entity
- [x] T021 [P] [US9] Write Section 4.4 — Event Type Misuse Detector in `.claude/commands/pdf-forms.md`: detection patterns for calculations in MouseUp, validation in Calculate, app.alert in Calculate, field value assignment in Calculate (cascade), format logic in Keystroke, submitForm in Calculate, report with field name, current event, correct event, and explanation
- [x] T022 [P] [US9] Write Section 4.5 — Performance Anti-Pattern Detector in `.claude/commands/pdf-forms.md`: detection patterns for repeated getField in loops without caching, missing this.delay in 5+ field updates, excessive Calculate scripts (recommend master pattern), numFields/getNthFieldName in Calculate events, app.setTimeOut polling loops, estimated performance impact notes
- [x] T023 [P] [US9] Write Section 4.6 — Accessibility Gap Detector in `.claude/commands/pdf-forms.md`: checks for missing userName (tooltip) on every field, required fields indicated by color alone, missing document language, missing document title, unstructured tab order, radio groups with missing export values
- [x] T024 [P] [US9] Write Sections 4.7 and 4.8 — Code Quality Analyzer + Calculation Order Auditor in `.claude/commands/pdf-forms.md`: code quality checks (global vars without var, duplicated inline logic, magic numbers for display, == for color comparison, resetForm without args), calc order audit (dependency analysis, circular dependency detection, calcOrderIndex gaps)
- [x] T025 [US10] Write Section 7 — Best Practices Checklist in `.claude/commands/pdf-forms.md`: all 69+ items organized by 8 categories with coded IDs — SEC-01 through SEC-10 (Security), PERF-01 through PERF-10 (Performance), A11Y-01 through A11Y-12 (Accessibility), CODE-01 through CODE-08 (Code Quality), NAME-01 through NAME-07 (Field Naming), EVT-01 through EVT-07 (Event Architecture), ERR-01 through ERR-07 (Error Handling), COMPAT-01 through COMPAT-08 (Cross-Viewer Compatibility) — each with title, rationale, good example, bad example (where applicable), and source reference
- [x] T026 [US10] Add best practices enforcement logic to Section 1 capability router in `.claude/commands/pdf-forms.md`: instructions that when generating ANY code, the skill must (a) include educational comments citing relevant best practice IDs, (b) proactively redirect wrong event types per EVT-01 through EVT-07, (c) apply SEC/PERF/CODE/NAME patterns by default, (d) when reviewing existing code cite specific rule violations with corrected alternatives

**Checkpoint**: Audit engine + best practices complete. The skill can now audit existing forms and enforce quality standards on generated code.

---

## Phase 5: User Story 3 — Dynamic Behavior (P2) + User Story 4 — Submission (P2) + User Story 8 — Formatting (P2)

**Goal**: Extend code generation with dynamic form behavior (visibility, cascading dropdowns), form submission/export, and data formatting patterns. Completes the full range of code generation capabilities.

**Independent Test**: Create a form with conditional sections, cascading dropdowns, a submit button, and formatted fields (currency, date, phone). Apply generated scripts. Verify: visibility toggling works, dropdowns cascade correctly, submission validates before sending, formatting displays correctly.

### Implementation

- [x] T027 [US3] Write Section 3.3 — Dynamic Behavior patterns in `.claude/commands/pdf-forms.md`: conditional visibility template (checkbox/radio/dropdown → display property with named constants), hierarchical bulk visibility (parent field name), cascading dropdown template (document-level data structure, willCommit check, setItems/clearItems, dependent reset), batch delay pattern (this.delay = true/false with try/finally), dynamic property changes (readonly, required, fillColor) based on conditions
- [x] T028 [P] [US4] Write Section 3.4 — Form Submission patterns in `.claude/commands/pdf-forms.md`: submitForm template (cURL, cSubmitAs: "XFDF"/"FDF"/"PDF"/"HTML"), mailForm template (Reader-compatible), mailDoc template (with UI parameter for Reader), FDF/XFDF export template (trustedFunction wrapper with beginPriv/endPriv in folder-level script), pre-submission validation (iterate required fields, highlight, summary alert, block if invalid), viewerType check and Reader fallback pattern
- [x] T029 [P] [US8] Write Section 3.5 — Formatting patterns in `.claude/commands/pdf-forms.md`: AFNumber_Format/Keystroke template (configurable nDec, sepStyle=2 default, negStyle, currStyle, strCurrency, bCurrencyPrepend), AFDate_FormatEx/KeystrokeEx template (cFormat with yyyy-mm-dd default), AFSpecial_Format/Keystroke template (psf 0-3 for Zip/Zip4/Phone/SSN), AFPercent_Format/Keystroke template, custom util.printx mask template (phone, SSN, custom patterns), custom Format event template using util.printf, locale override instructions (how to change sepStyle and date format)
- [x] T030 [US3] Add educational comments and anti-pattern warnings to Section 3.3 in `.claude/commands/pdf-forms.md`: WHY MouseUp for checkbox actions (not Calculate), WHY willCommit check for dropdown cascading, WHY try/finally for delay restoration, WHY hierarchical naming enables bulk operations, anti-patterns (display=1 instead of display.hidden, missing delay for batch updates)
- [x] T031 [P] [US4] Add educational comments and anti-pattern warnings to Section 3.4 in `.claude/commands/pdf-forms.md`: WHY submitForm/mailForm works in Reader without rights, WHY exportAsFDF needs trustedFunction, WHY validation before submission, WHY viewerType check before Pro-only features, anti-patterns (submitForm in Calculate, hardcoded URLs in document scripts)
- [x] T032 [P] [US8] Add educational comments and anti-pattern warnings to Section 3.5 in `.claude/commands/pdf-forms.md`: WHY built-in AF* preferred over custom formatting, WHY Format event changes display only (not underlying value), WHY paired Format+Keystroke needed, WHY util.scand returns null for invalid dates, anti-patterns (manual string formatting for dates/currency, Format logic in Keystroke event)

**Checkpoint**: Full code generation capability complete (7 pattern categories). The skill can generate scripts for validation, calculations, dynamic behavior, submission, formatting, and all include educational comments.

---

## Phase 6: User Story 6 — Cross-Project Portability (P2) + User Story 11 — QA & Testing (P2)

**Goal**: Ensure the skill is truly portable (works in any project without configuration) and add test generation capability for PDF forms.

**Independent Test**: (a) Copy pdf-forms.md to a fresh project's `.claude/commands/` — invoke and verify it generates valid scripts without errors. (b) Generate test scripts for a form with calculations — run in Acrobat console — verify PASS/FAIL output is correct.

### Implementation

- [x] T033 [US6] Review and finalize Section 1 — Header & Invocation in `.claude/commands/pdf-forms.md`: verify trigger patterns cover all 5 capabilities, verify capability router handles ambiguous requests, verify output quality standards are complete (11 items), add version targeting instructions (DC default, XI legacy opt-in, ES5 vs ES3), add installation instructions ("copy this file to .claude/commands/ in any project"), verify skill is fully self-contained (no references to external files outside the skill)
- [x] T034 [US11] Write Section 5.1 — Functional Test Generation in `.claude/commands/pdf-forms.md`: assertEqual/assertNotEqual framework template from research.md R6, test generation pattern for calculation verification (set inputs → calculateNow → check outputs), test generation pattern for format results (set value → check valueAsString), printSummary function template, test naming convention, console execution instructions
- [x] T035 [P] [US11] Write Section 5.2 — Edge Case Test Generation in `.claude/commands/pdf-forms.md`: empty value test template (all fields → ""), zero value test template (numeric fields → "0"), boundary value test template (min/max of valid ranges), non-numeric input test template (numeric fields → "abc"), long string test template, special character test template
- [x] T036 [P] [US11] Write Section 5.3 — Performance Benchmark in `.claude/commands/pdf-forms.md`: calculation cycle timing template (Date.getTime before/after calculateNow, multiple iterations, average), field count reporting, performance target comparison (<50ms for <50 fields, <200ms for 50-200, flag >500ms), stress test template (set all fields to empty, then zero, then values)
- [x] T037 [P] [US11] Write Sections 5.4 and 5.5 — Accessibility Audit + Cross-Viewer Compatibility in `.claude/commands/pdf-forms.md`: accessibility audit script template (check userName on all fields, export values on checkboxes/radios, required indicators, document language, document title), compatibility matrix table (Pro DC vs Reader DC vs Reader Extended vs XI — which features work where), viewerType test guidance

**Checkpoint**: Portability verified and test generation complete. The skill can be installed in any project and generates automated test scripts.

---

## Phase 7: User Story 5 — Visual Feedback (P3) + User Story 7 — Debugging (P3)

**Goal**: Add visual theme system (consistent color feedback across forms) and debugging utilities (field inspection, calc order audit, DEBUG flag).

**Independent Test**: (a) Apply visual theme to a form — verify required/error/readonly/focus/success states display correctly with both color AND text. (b) Add debug utilities — run InspectField and AuditCalcOrder from console — verify correct output.

### Implementation

- [x] T038 [US5] Write Section 3.6 — Visual Feedback patterns in `.claude/commands/pdf-forms.md`: document-level color theme template (color.errorBg, color.requiredBg, color.readonlyBg, color.focusBg, color.successText with exact RGB arrays from constitution), applyFieldState(fieldName, state) function template, clearFieldState(fieldName) function template, form-level highlightRequired() function template, accessibility pairing (every color change paired with userName update or app.alert), color.equal() usage for state comparison
- [x] T039 [P] [US7] Write Section 3.7a — Debugging patterns in `.claude/commands/pdf-forms.md`: InspectField(name) function template (type, value, display, readonly, required, page, userName, fillColor, strokeColor), ListAllFields() dump template (iterate numFields, print name/type/value), AuditCalcOrder() template (list fields with Calculate events + calcOrderIndex sorted by order), DEBUG flag pattern (var DEBUG = false gating all console.println), event tracing template (log event.name, event.type, event.target.name in each event), console.show() menu item for Reader (folder-level app.addMenuItem)
- [x] T039b [P] Write Section 3.7b — Page Template patterns in `.claude/commands/pdf-forms.md`: Template.spawn pattern (hidden template page, bRename=true, P<n> prefix handling, row count tracking), dynamic row add/remove button scripts, spawned field value collection pattern for calculations across dynamic rows, OCG layer visibility toggle pattern (this.getOCGs → iterate → set state) per FR-058
- [x] T040 [US5] Add accessibility-specific instructions to Section 3.6 in `.claude/commands/pdf-forms.md`: every visual state change MUST pair color with text (userName suffix or app.alert), required fields get both light red background AND "(required)" tooltip suffix, error state gets both red border AND descriptive app.alert, never convey information by color alone, recommended color contrast ratios (4.5:1 for text per WCAG AA)
- [x] T041 [P] [US7] Add debugging best practices to Section 3.7 in `.claude/commands/pdf-forms.md`: prefer console.println over full debugger (performance impact warning), always remove/gate debug output before deployment, use try/finally to ensure this.delay restoration, include error details in catch blocks (e.message, e.fileName, e.lineNumber)

**Checkpoint**: Visual theme and debugging complete. Forms have consistent visual feedback with accessibility compliance and developers have debugging tools.

---

## Phase 8: User Story 12 — Legacy Form Modernization (P3)

**Goal**: Add modernization capability — update legacy forms to current Acrobat DC standards with deprecated API migration, script modularization, field renaming, and accessibility remediation.

**Independent Test**: Take a legacy form with flat names, ADBC calls, inline duplicated scripts, and no tooltips. Request modernization. Verify: deprecated APIs identified with replacements, refactoring plan generated, renaming map produced, accessibility remediation script generated.

### Implementation

- [x] T042 [US12] Write Section 6.1 — Deprecated API Migration Table in `.claude/commands/pdf-forms.md`: complete old → new mapping from research.md R8 (ADBC → submitForm/server-side, Doc.nocache → remove, submitForm cPassword → HTTPS, thesaurus/soundex → remove, legacySearch → remove, colorOverride → remove, menu privilege → trustedFunction, old JS folder → Privileged path, global storage → JSCache), each with before/after code examples
- [x] T043 [P] [US12] Write Section 6.2 — Script Modularization in `.claude/commands/pdf-forms.md`: pattern for identifying duplicated inline logic across fields, document-level function extraction template (safeNum, calcLineSubtotal, setFieldError, calcGrandTotal), field-level one-liner replacement template (event.value = calcLineSubtotal.call(this, "Item.0")), naming conventions for shared functions (descriptive PascalCase), comment header template for document-level scripts
- [x] T044 [P] [US12] Write Section 6.3 — Field Renaming in `.claude/commands/pdf-forms.md`: flat-to-hierarchical naming convention guide (txtItem1Qty → Item.0.Qty), console-runnable bulk rename script template (iterate renameMap, f.name = newName), script reference update guide (find all scripts referencing old names, replace with new), calculation order re-verification warning (renaming can reset calc order), template spawn field name handling (P<n> prefix awareness)
- [x] T045 [P] [US12] Write Sections 6.4 and 6.5 — Accessibility Remediation + Modernization Checklist in `.claude/commands/pdf-forms.md`: bulk tooltip generation script (derive from field name with CamelCase splitting), tab order configuration script (setPageTabOrder to "structure"), required field marking script (set required=true + fillColor + userName suffix), document metadata script (set info.Title, language), modernization checklist template (deprecated API replacement → script modularization → field renaming → accessibility → calc order → regression testing) with before/after comparison format

**Checkpoint**: Modernization capability complete. The skill can analyze legacy forms and generate complete modernization plans.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Final integration, validation, and documentation

- [x] T046 Review entire `.claude/commands/pdf-forms.md` for internal consistency: verify all section cross-references are valid, all entity names match data-model.md, all best practice IDs (SEC-XX, PERF-XX, etc.) are referenced consistently between Section 7 (checklist) and Section 4 (audit), all code examples use ES5 syntax (no arrow functions per research.md R10)
- [x] T047 [P] Validate skill file against constitution principles in `.claude/commands/pdf-forms.md`: verify Principle I (no XFA references), Principle II (all privileged ops wrapped), Principle III (event-to-purpose mapping correct), Principle IV (null-checks, delay, hierarchical naming), Principle V (AF* functions used), Principle VI (color.equal, named constants), Principle VII (viewerType checks, Reader fallbacks), Principle VIII (DEBUG flag, comment headers)
- [x] T048 [P] Verify portability of `.claude/commands/pdf-forms.md`: confirm file has no references to project-specific paths, no dependencies on constitution.md or other external files, no references to specs/ directory, all knowledge is self-contained within the skill file, installation instructions are present and clear
- [x] T049 Run quickstart.md validation against `.claude/commands/pdf-forms.md`: verify every quick example in quickstart.md is achievable by the skill's knowledge base, verify platform support table matches Section 2.7, verify capability table matches Section 1 router, verify output standards table matches Section 8 rules
- [x] T050 Final documentation sync: update CLAUDE.md with final skill version, update specs/001-pdf-forms-skill/spec.md status from "Draft" to "Complete", verify all spec artifacts (plan.md, research.md, data-model.md, contracts/, quickstart.md, tasks.md, checklists/) are consistent

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup (T001-T002) — BLOCKS all user stories
- **US1+US2 (Phase 3)**: Depends on Foundational (Phase 2) — MVP delivery
- **US9+US10 (Phase 4)**: Depends on Foundational (Phase 2) — can run in parallel with Phase 3
- **US3+US4+US8 (Phase 5)**: Depends on Foundational (Phase 2) — can run in parallel with Phase 3/4
- **US6+US11 (Phase 6)**: Depends on Phase 3 completion (needs code gen patterns to validate portability and generate tests against)
- **US5+US7 (Phase 7)**: Depends on Foundational (Phase 2) — can run in parallel with Phase 3-5
- **US12 (Phase 8)**: Depends on Phase 4 (needs audit engine and best practices for modernization rules)
- **Polish (Phase 9)**: Depends on ALL previous phases

### User Story Dependencies

```
Phase 2 (Foundational)
    │
    ├──► Phase 3 (US1+US2: Validation + Calculations) ──► Phase 6 (US6+US11: Portability + QA)
    │                                                           │
    ├──► Phase 4 (US9+US10: Audit + Best Practices) ──► Phase 8 (US12: Modernization)
    │                                                           │
    ├──► Phase 5 (US3+US4+US8: Dynamic + Submit + Format)      │
    │                                                           │
    ├──► Phase 7 (US5+US7: Visual + Debug)                     │
    │                                                           │
    └──────────────────────────────────────────────────► Phase 9 (Polish)
```

### Within Each Phase

- Tasks marked [P] can run in parallel (different skill file sections)
- Non-[P] tasks must complete sequentially
- Educational comment tasks (T014-T017, T030-T032, T040-T041) depend on their parent content task completing first

### Parallel Opportunities

- **Phase 2**: T004-T010 can all run in parallel (7 independent knowledge base sections)
- **Phase 3**: T012+T013 can run in parallel (validation vs calculation sections)
- **Phase 4**: T019-T024 can all run in parallel (6 independent audit subsections)
- **Phase 5**: T027+T028+T029 can run in parallel (3 independent code gen sections)
- **Phase 6**: T035+T036+T037 can run in parallel (3 independent test subsections)
- **Phase 7**: T038+T039+T039b can run in parallel (visual vs debugging vs page templates)
- **Phase 8**: T043+T044+T045 can run in parallel (3 independent modernization subsections)
- **Phase 9**: T047+T048 can run in parallel (validation vs portability check)
- **Cross-phase**: Phases 3, 4, 5, 7 can all start simultaneously after Phase 2

---

## Parallel Example: Phase 2 (Foundational)

```
# Launch all independent knowledge base sections together:
Task: T004 "Write Section 2.1 — Acrobat JS API Reference"
Task: T005 "Write Section 2.2 — Event Architecture"
Task: T006 "Write Section 2.3 — Security Model"
Task: T007 "Write Section 2.4 — Field Type Reference"
Task: T008 "Write Section 2.5 — Formatting Utilities"
Task: T009 "Write Section 2.6 — Color System"
Task: T010 "Write Section 2.7 — Platform Constraints"
```

## Parallel Example: Phase 4 (Audit Engine)

```
# Launch all independent audit subsections together:
Task: T019 "Write Section 4.2 — Deprecated API Detection"
Task: T020 "Write Section 4.3 — Security Risk Scanner"
Task: T021 "Write Section 4.4 — Event Type Misuse Detector"
Task: T022 "Write Section 4.5 — Performance Anti-Pattern Detector"
Task: T023 "Write Section 4.6 — Accessibility Gap Detector"
Task: T024 "Write Sections 4.7 + 4.8 — Code Quality + Calc Order"
```

---

## Implementation Strategy

### MVP First (Phase 1 + 2 + 3 Only)

1. Complete Phase 1: Setup (T001-T002)
2. Complete Phase 2: Foundational knowledge base (T003-T011)
3. Complete Phase 3: Validation + Calculations (T012-T017)
4. **STOP and VALIDATE**: Install skill in a fresh project, request validation and calculation scripts, verify output quality
5. The skill is already useful — developers can generate validated, calculated PDF forms

### Incremental Delivery

1. **MVP** (Phases 1-3): Validation + Calculations → Test → Demo
2. **+Audit** (Phase 4): Audit existing forms + Best practices → Test → Demo
3. **+Full Code Gen** (Phase 5): Dynamic + Submission + Formatting → Test → Demo
4. **+Portability+QA** (Phase 6): Cross-project portability + Test generation → Test → Demo
5. **+Polish** (Phases 7-8): Visual theme + Debugging + Modernization → Test → Demo
6. **Final** (Phase 9): Integration validation, documentation sync → Release

### Parallel Team Strategy

With multiple developers/agents working simultaneously after Phase 2:

- **Agent A**: Phase 3 (Validation + Calculations) → Phase 6 (Portability + QA)
- **Agent B**: Phase 4 (Audit + Best Practices) → Phase 8 (Modernization)
- **Agent C**: Phase 5 (Dynamic + Submission + Formatting)
- **Agent D**: Phase 7 (Visual + Debugging)
- **All**: Phase 9 (Polish)

---

## Summary

| Metric | Count |
|--------|-------|
| **Total tasks** | 51 |
| **Phase 1 (Setup)** | 2 |
| **Phase 2 (Foundational)** | 9 |
| **Phase 3 (US1+US2 MVP)** | 6 |
| **Phase 4 (US9+US10 Audit)** | 9 |
| **Phase 5 (US3+US4+US8)** | 6 |
| **Phase 6 (US6+US11)** | 5 |
| **Phase 7 (US5+US7)** | 5 |
| **Phase 8 (US12)** | 4 |
| **Phase 9 (Polish)** | 5 |
| **Parallelizable tasks** | 34 (67%) |
| **MVP scope** | Phases 1-3 (17 tasks) |

## Notes

- All tasks write to the SAME file (`.claude/commands/pdf-forms.md`) — [P] tasks target different sections within this file
- This project has no traditional source code, models, services, or endpoints — the deliverable IS the skill file
- Tests are not included as separate tasks because the spec did not request project-level testing; the skill GENERATES test scripts for PDF forms (US11) which is a content task
- Commit after each completed phase or logical group of tasks
- Stop at any checkpoint to validate the skill independently
