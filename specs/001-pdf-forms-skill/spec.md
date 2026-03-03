# Feature Specification: PDF Intelligent Forms JavaScript Skill

**Feature Branch**: `001-pdf-forms-skill`
**Created**: 2026-03-02
**Status**: Complete
**Input**: User description: "Criar uma skill poderosa e reutilizável para manipular formulários inteligentes PDF usando JavaScript, baseada no Acrobat DC JS API Reference, com pesquisa de melhores práticas atualizadas. Deve ser portável para qualquer projeto que use formulários PDF."

## Clarifications

### Session 2026-03-02

- Q: What should be the default formatting locale for number/date formatting scripts? → A: ISO/International (no currency symbol, yyyy-mm-dd, period decimal separator — sepStyle=2) as the default, with locale overridable per invocation.
- Q: In which language should the skill's non-code output be written (comments, reports, explanations)? → A: English — all comments, audit reports, best practices explanations, and educational content in English for maximum cross-project portability.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Smart Field Validation Setup (Priority: P1)

A developer working on any PDF form project invokes the skill to set up intelligent field validation. They describe which fields need validation (e.g., "email field must validate format", "date field must be after today", "quantity must be between 1 and 100"). The skill generates complete, tested Acrobat JavaScript validation scripts using the correct event types (Keystroke for real-time filtering, Validate for commit-time checking), proper error messaging via `app.alert`, and visual feedback using color-coded field states. All generated scripts are pure Acrobat JavaScript with no external dependencies.

**Why this priority**: Field validation is the most fundamental need in any intelligent PDF form. Without validation, forms collect garbage data. This is the core value proposition that delivers immediate, standalone value.

**Independent Test**: Can be fully tested by creating a PDF form with text, date, and numeric fields, applying the generated validation scripts in Acrobat Pro's JavaScript editor, and verifying that invalid input is rejected with appropriate user feedback while valid input is accepted — in both Acrobat Pro DC and Adobe Reader DC.

**Acceptance Scenarios**:

1. **Given** a PDF form with a text field, **When** a developer requests email validation, **Then** the skill generates a Keystroke event script that filters invalid characters in real-time AND a Validate event script that checks full format on commit with regex pattern, AND applies red border visual feedback on failure
2. **Given** a PDF form with numeric fields, **When** a developer requests range validation (e.g., 1-100), **Then** the skill generates scripts using `AFRange_Validate` or equivalent custom pattern with appropriate error messaging and visual error states
3. **Given** a PDF form with date fields, **When** a developer requests date validation with constraints (e.g., "must be future date"), **Then** the skill generates scripts using `util.scand`/`util.printd` with null-return handling for invalid dates, date comparison logic, and clear error feedback
4. **Given** a form with required fields, **When** a user attempts to submit with empty required fields, **Then** a form-level validation script iterates required fields, highlights missing ones with visual feedback, and presents a summary alert listing all incomplete fields

---

### User Story 2 - Auto-Calculation Scripts (Priority: P1)

A developer needs calculated fields (totals, subtotals, tax, percentages, averages) in a PDF form. They describe the relationships between fields (e.g., "Total = sum of all line item amounts", "Tax = Total x rate", "Grand Total = Total + Tax"). The skill generates Calculate event scripts that properly read source field values, handle type coercion (string to number), use `AFSimple_Calculate` where appropriate, manage `calcOrderIndex` for chained calculations, and gracefully handle empty/NaN values.

**Why this priority**: Calculations are the second most requested feature in intelligent forms, directly enabling business-critical workflows like invoices, order forms, and financial documents. Combined with validation (P1), this delivers a fully functional smart form.

**Independent Test**: Can be fully tested by creating a form with source fields and calculated fields, entering numeric values, and verifying that calculated fields update correctly when source values change — including edge cases like empty fields, non-numeric input, and zero-division scenarios.

**Acceptance Scenarios**:

1. **Given** a form with line item fields, **When** a developer requests a sum total, **Then** the skill generates Calculate event scripts using `AFSimple_Calculate("SUM", ...)` for simple sums or manual summation with `Number()` coercion for complex formulas
2. **Given** dependent calculations (subtotal -> tax -> grand total), **When** a developer describes the chain, **Then** the skill generates scripts with explicit `calcOrderIndex` values ensuring correct execution order and documents the order in comment headers
3. **Given** a form with optional numeric fields, **When** some fields are empty or contain non-numeric text, **Then** calculated fields treat empty/NaN values as zero without displaying "NaN" or producing errors
4. **Given** a division calculation, **When** the divisor field is zero or empty, **Then** the calculation script handles the zero-division case gracefully by displaying zero or a meaningful default

---

### User Story 3 - Dynamic Form Behavior (Priority: P2)

A developer needs sections of a form to show/hide based on user selections, dropdowns to cascade (selecting a category populates a subcategory dropdown), and field properties to change dynamically (readonly, required, colors). The skill generates the complete event-driven logic using the correct events (Mouse Up for buttons/checkboxes, Keystroke with `willCommit` for dropdowns) and proper `display` property constants with `this.delay` for batch updates.

**Why this priority**: Dynamic behavior transforms a static form into an intelligent, adaptive experience. It reduces form complexity for users, improves completion rates, and is the feature that distinguishes "smart" forms from basic ones.

**Independent Test**: Can be tested by creating a form with checkboxes/dropdowns that control visibility of field groups, toggling selections, and verifying that dependent sections appear/disappear correctly, cascading dropdowns repopulate properly, and batch updates use `this.delay` to prevent UI flicker.

**Acceptance Scenarios**:

1. **Given** a form with a checkbox, **When** a developer requests conditional visibility based on checkbox state, **Then** the skill generates a Mouse Up event script that uses `isBoxChecked()` and sets `display` property using named constants (`display.visible`, `display.hidden`) on target field groups
2. **Given** a form with parent-child dropdowns, **When** a developer describes the cascading relationship (e.g., Country -> State -> City), **Then** the skill generates a document-level data structure mapping parent values to child options AND Keystroke event scripts (with `willCommit` check) that repopulate child dropdowns using `setItems()` and reset dependent selections
3. **Given** a form with 5+ fields to update simultaneously, **When** visibility or properties change, **Then** the skill wraps all updates in `this.delay = true/false` with a `try/finally` block to guarantee `this.delay` is restored even if errors occur
4. **Given** a form using hierarchical field names (e.g., `Section2.Name`, `Section2.Address`), **When** an entire section needs to toggle visibility, **Then** the skill uses the parent field name (`this.getField("Section2").display = display.hidden`) for a single-call bulk operation

---

### User Story 4 - Form Data Submission & Export (Priority: P2)

A developer needs to submit form data to a server, email the form, or export data as FDF/XFDF. The skill generates the appropriate submission scripts considering the security context (Reader vs Acrobat Pro), handles privileged operations with `app.trustedFunction` when needed, and provides fallback patterns for Reader-compatible workflows. Pre-submission validation ensures all required fields are completed.

**Why this priority**: Data collection is the ultimate purpose of most forms. Without submission/export capabilities, form data stays trapped in the PDF. This story completes the data lifecycle from entry to delivery.

**Independent Test**: Can be tested by creating a submit button that sends form data via `submitForm` to a test endpoint, and verifying the correct `cSubmitAs` format is used, required field validation runs before submission, and Reader compatibility is maintained.

**Acceptance Scenarios**:

1. **Given** a form in Adobe Reader, **When** a developer requests form submission, **Then** the skill generates `this.submitForm()` (with URL parameter and `cSubmitAs` format) or `this.mailForm()` scripts that work without extended rights
2. **Given** a form needing FDF/XFDF export in Acrobat Pro, **When** a developer requests data export, **Then** the skill generates scripts wrapped in `app.trustedFunction` with paired `beginPriv()`/`endPriv()` calls, placed in a folder-level script file with clear installation instructions
3. **Given** any submission workflow, **When** the submit action is triggered, **Then** required field validation runs first — empty required fields are highlighted with visual feedback (light red background) and submission is blocked with a summary `app.alert` listing all incomplete fields
4. **Given** a form that must work in both Reader and Acrobat Pro, **When** the skill generates export scripts, **Then** it includes `app.viewerType` checks and provides a Reader-compatible fallback (e.g., `mailForm` instead of `exportAsFDF`)

---

### User Story 5 - Visual Feedback & UX Patterns (Priority: P3)

A developer wants consistent visual feedback across the form: required fields highlighted, error states clearly indicated, read-only fields visually distinct, and focus states visible. The skill provides a unified color scheme using the Acrobat `color` object and generates reusable document-level functions for applying visual states. Visual feedback is paired with accessible text alternatives (tooltips, alerts) so information is not conveyed by color alone.

**Why this priority**: Visual consistency improves form usability and professional appearance. While not functionally critical compared to validation and calculation, it significantly impacts user experience and form completion rates.

**Independent Test**: Can be tested by creating a form, triggering different states (empty required field, validation error, read-only, focused), and verifying that visual feedback is consistent, uses proper color constants, and that tooltips/alerts accompany color changes for accessibility.

**Acceptance Scenarios**:

1. **Given** a form with required fields, **When** fields are empty on validation, **Then** the skill applies a light red background (`["RGB", 1, 0.9, 0.9]`) AND updates the tooltip to include "(required - please complete)" — restoring normal appearance when filled
2. **Given** a form needing a visual feedback system, **When** a developer requests it, **Then** the skill generates a document-level script with named color constants (`color.errorBg`, `color.requiredBg`, `color.readonlyBg`, `color.focusBg`, `color.successText`) and state-application functions reusable across all fields
3. **Given** fields transitioning between states, **When** a field goes from error to valid, **Then** color changes use proper color-space arrays and the skill uses `color.equal()` for comparisons rather than the `==` operator
4. **Given** a form targeting accessibility compliance, **When** visual states change, **Then** error states include both color AND text-based indicators (tooltip updates, `app.alert` for critical errors) so screen reader users receive equivalent information

---

### User Story 6 - Cross-Project Portability (Priority: P2)

A developer working on a different project wants to use this skill to manage PDF forms. The skill operates as a self-contained, project-agnostic toolset that requires no project-specific configuration. It carries its own knowledge base (API patterns, best practices, security rules, updated API information) and can be applied to any PDF form project regardless of the project's tech stack, directory structure, or existing tooling.

**Why this priority**: Reusability across projects multiplies the skill's value. A skill locked to one project provides linear value; a portable skill provides exponential value across an organization.

**Independent Test**: Can be tested by installing the skill in a fresh project with no existing PDF form infrastructure and successfully generating form scripts for all supported patterns (validation, calculation, visibility, submission) without errors or missing dependencies.

**Acceptance Scenarios**:

1. **Given** a new project with no PDF form setup, **When** a developer installs and invokes the skill, **Then** the skill generates complete, functional Acrobat JavaScript scripts without requiring any project-specific dependencies, Node.js modules, or build tools
2. **Given** any project structure, **When** the skill generates scripts, **Then** all output is self-contained Acrobat JavaScript ready to paste directly into Acrobat Pro's JavaScript editor — no transpilation, bundling, or post-processing required
3. **Given** a project targeting Acrobat DC (default), **When** the developer needs legacy compatibility, **Then** the skill adjusts API usage to avoid version-specific features (e.g., ES5 array methods for DC-only, ES3-compatible code for Acrobat XI compatibility) and documents the version requirement
4. **Given** a developer unfamiliar with Acrobat JavaScript, **When** they use the skill, **Then** every generated script includes a comment header explaining its purpose, event type, placement instructions (which event to assign it to), privilege level, and any dependencies on other scripts

---

### User Story 7 - Debugging & Development Utilities (Priority: P3)

A developer needs to debug form scripts, inspect field properties at runtime, audit calculation order, and troubleshoot event flow issues. The skill provides debugging utilities including field inspection functions, calculation order auditing, event tracing, and console-based logging with a DEBUG flag pattern that can be easily toggled for production deployment.

**Why this priority**: Debugging Acrobat JavaScript is notoriously difficult due to limited tooling (the built-in debugger is unstable and performance-impacting). Good debugging patterns save significant development time but are not end-user facing.

**Independent Test**: Can be tested by adding debugging utilities to a form, running inspection functions from the Acrobat JavaScript console (Ctrl+J), and verifying that field properties, calculation order, and event flow information is correctly reported.

**Acceptance Scenarios**:

1. **Given** a form with complex scripts, **When** a developer requests debugging setup, **Then** the skill generates a document-level script with `InspectField(name)` function, `ListAllFields()` dump, and a `var DEBUG = false;` flag gating all `console.println` output
2. **Given** a form with calculation errors, **When** a developer needs to audit calculation order, **Then** the skill generates a `AuditCalcOrder()` utility that lists all fields with Calculate events and their `calcOrderIndex` values, sorted by execution order
3. **Given** a form ready for production, **When** the developer sets `DEBUG = false`, **Then** all console output is silenced without requiring script removal or modification beyond the flag change
4. **Given** a developer using Adobe Reader (no console shortcut), **When** they need console access, **Then** the skill provides a folder-level script pattern that adds a "Console Window" menu item via `app.addMenuItem`

---

### User Story 8 - Formatting & Data Utilities (Priority: P2)

A developer needs consistent data formatting across form fields: currency display, date formatting, phone/SSN masks, percentage display, and custom number formats. The skill generates Format and Keystroke event scripts using built-in Acrobat utilities (`util.printf`, `util.printd`, `util.scand`, `util.printx`, AF* functions) rather than custom string manipulation, ensuring locale-awareness and standard behavior.

**Why this priority**: Proper formatting is essential for professional forms and data consistency. Using built-in utilities ensures correct behavior across locales and reduces bugs from custom formatting code.

**Independent Test**: Can be tested by creating fields with various format types (currency, date, phone, percentage), entering values, and verifying that display formatting is correct, keystroke filtering allows only valid input, and underlying values are preserved correctly.

**Acceptance Scenarios**:

1. **Given** a currency field, **When** a developer requests currency formatting, **Then** the skill generates `AFNumber_Format` and `AFNumber_Keystroke` scripts with configurable decimal places, separator style, negative style, and currency symbol
2. **Given** a date field, **When** a developer specifies a date format (e.g., "dd/mm/yyyy"), **Then** the skill generates `AFDate_FormatEx` and `AFDate_KeystrokeEx` scripts with the specified format string
3. **Given** a phone or SSN field, **When** a developer requests mask formatting, **Then** the skill generates `AFSpecial_Format`/`AFSpecial_Keystroke` scripts (for standard masks) or custom `util.printx` patterns (for non-standard masks)
4. **Given** a field requiring custom formatting not covered by AF* functions, **When** a developer describes the format, **Then** the skill generates a custom Format event script using `util.printf`/`util.printx` that modifies only `event.value` (display) without altering the underlying field value

---

### User Story 9 - Audit Existing PDF Automation (Priority: P1)

A developer has an existing PDF form with JavaScript automation already embedded — possibly created by a previous developer, a vendor, or years ago. They need to assess the quality, security, and correctness of the existing scripts before modifying or extending the form. The skill analyzes the existing scripts and produces a comprehensive audit report identifying anti-patterns, security vulnerabilities, performance problems, deprecated API usage, accessibility gaps, event type misuse, calculation order issues, and code quality problems — with specific findings and actionable fix recommendations for each issue.

**Why this priority**: Organizations inherit PDF forms with unknown automation quality. Before investing in new features, developers need to understand what exists and what risks are present. Auditing is a prerequisite for safe modification of existing forms and prevents propagating bad patterns. This directly addresses the user requirement of "validar PDFs que já existem automação."

**Independent Test**: Can be fully tested by taking a PDF form with known issues (deprecated APIs, hardcoded credentials, calculations in MouseUp events, missing null-checks, flat field names) and verifying that the skill's audit identifies each issue with specific location, severity, and fix recommendation.

**Acceptance Scenarios**:

1. **Given** a PDF form with embedded JavaScript, **When** a developer requests an audit, **Then** the skill generates console-runnable audit scripts that extract and catalog ALL scripts (document-level, field-level per event type, document actions) and produce a structured report
2. **Given** a form with deprecated API calls (e.g., ADBC, Doc.nocache, legacySearch), **When** the audit runs, **Then** each deprecated usage is flagged with the specific field/script location, the Acrobat version where it was removed, and the recommended modern replacement
3. **Given** a form with security risks (hardcoded passwords, missing try/catch on privileged calls, eval() usage, unvalidated URLs), **When** the audit runs, **Then** each risk is flagged with severity level (Critical/High/Medium/Low), specific location, and remediation steps
4. **Given** a form with event type misuse (calculations in MouseUp, app.alert in Calculate, validation in Calculate), **When** the audit runs, **Then** each misuse is identified with the field name, current event type, recommended event type, and explanation of why the current placement is wrong
5. **Given** a form with performance problems (repeated getField in loops, missing this.delay, excessive Calculate scripts), **When** the audit runs, **Then** each problem is flagged with estimated performance impact and the recommended optimization pattern

---

### User Story 10 - Best Practices Enforcement & Education (Priority: P1)

When generating any script, the skill proactively follows and explains best practices. It does not merely produce working code — it produces exemplary code that teaches the developer WHY each pattern is used. The skill warns about common pitfalls, uses correct patterns by default (null checks, try/catch, proper event types, display constants, field caching), and includes educational comments. When reviewing existing code, the skill identifies violations of best practices with specific references to the relevant principle and provides corrected alternatives.

**Why this priority**: The skill's value extends beyond code generation — it serves as an embedded expert that elevates the developer's understanding of Acrobat JavaScript. Best practices enforcement prevents bugs before they happen and builds institutional knowledge that persists even without the skill.

**Independent Test**: Can be tested by requesting any script generation and verifying that the output includes: (a) educational comments explaining each pattern choice, (b) all relevant best practices applied by default (null checks, error handling, proper event types, display constants), (c) warnings about related anti-patterns the developer should avoid.

**Acceptance Scenarios**:

1. **Given** any script generation request, **When** the skill produces code, **Then** every generated script includes inline comments explaining WHY specific patterns are used (e.g., "// Using Number() because field.value is always a string in Acrobat JS", "// try/finally ensures this.delay is restored even on error")
2. **Given** a developer describing logic that belongs in the wrong event type (e.g., "calculate total in the button click"), **When** the skill processes the request, **Then** it explains why that event type is incorrect, which event type is correct, and generates the script for the correct event — with a comment explaining the event processing order
3. **Given** any script involving field access, **When** the skill generates code, **Then** every `this.getField()` call includes a null-check, every numeric field value uses `Number()` coercion, every batch update uses `this.delay`, and every privileged operation uses `try/catch` — without the developer having to request these explicitly
4. **Given** existing code with anti-patterns (magic numbers for display, `==` for color comparison, global variable pollution, copy-pasted logic), **When** a developer shares the code for review, **Then** the skill identifies each anti-pattern, explains the problem it causes, and provides the corrected version using the best practice pattern

---

### User Story 11 - Quality Assurance & Testing (Priority: P2)

A developer needs to systematically test a PDF form to ensure all scripts work correctly, calculations produce accurate results, validations catch all invalid input, and the form works across viewers. The skill generates automated test scripts runnable in the Acrobat JavaScript console, covering functional testing (calculations, validations, formatting), edge case testing (empty values, boundary values, invalid input), performance benchmarking, accessibility checking, and cross-viewer compatibility verification.

**Why this priority**: PDF forms are notoriously difficult to test due to limited tooling. Without systematic testing, bugs are found by end users in production. Automated console-based tests provide repeatable verification that saves hours of manual testing.

**Independent Test**: Can be tested by generating test scripts for a form with known calculations and validations, running them in the Acrobat console, and verifying that the tests correctly identify both passing and failing conditions with clear output.

**Acceptance Scenarios**:

1. **Given** a form with calculated fields, **When** a developer requests test generation, **Then** the skill generates a console-runnable test script with `assertEqual` assertions that programmatically sets input values, triggers `calculateNow()`, and verifies calculated results against expected values
2. **Given** a form with validation rules, **When** tests are generated, **Then** the test script covers both valid inputs (should be accepted) and invalid inputs (should be rejected), reporting pass/fail status for each test case
3. **Given** a form with 50+ fields, **When** a developer requests performance benchmarking, **Then** the skill generates a benchmark script that measures average calculation cycle time, reports total field count, and compares against performance targets (<50ms for <50 fields, <200ms for 50-200 fields)
4. **Given** any form, **When** a developer requests an accessibility check, **Then** the skill generates a console-runnable audit that checks every field for: missing tooltips (`userName`), missing export values on checkboxes, tab order configuration, and required field indicators — producing a categorized report of issues

---

### User Story 12 - Legacy Form Modernization (Priority: P3)

A developer has a legacy PDF form (Acrobat 9/X/XI era) with outdated patterns, deprecated API calls, monolithic inline scripts, flat field names, and missing accessibility features. They want to modernize it to current Acrobat DC standards. The skill produces a modernization plan identifying all changes needed, generates updated scripts using modern patterns, provides field renaming maps from flat to hierarchical naming, and adds missing accessibility features — all while maintaining backward compatibility where the developer specifies it.

**Why this priority**: Many organizations have PDF forms that were created years ago and still serve business-critical functions. Modernization extends their lifespan, improves maintainability, enhances security, and brings accessibility compliance — but must be done carefully to avoid breaking existing workflows.

**Independent Test**: Can be tested by taking a legacy form with known outdated patterns (flat field names, ADBC calls, inline duplicated scripts, no tooltips) and verifying that the skill produces a complete modernization plan with before/after comparisons for each change.

**Acceptance Scenarios**:

1. **Given** a form with deprecated API calls, **When** a developer requests modernization, **Then** the skill identifies each deprecated API, provides the Acrobat version where it was deprecated/removed, and generates the modern replacement code with migration instructions
2. **Given** a form with duplicated inline scripts across 20+ fields, **When** modernization is requested, **Then** the skill generates refactored document-level functions that replace the duplicated logic, plus simplified field-level scripts that call the shared functions (e.g., one-line Calculate events calling a document-level function)
3. **Given** a form with flat field names (e.g., `txtItem1Qty`, `txtItem1Price`, `txtItem2Qty`), **When** modernization is requested, **Then** the skill produces a field renaming map (old -> new hierarchical names), a console-runnable bulk rename script, and updated script references that use the new names
4. **Given** a legacy form without accessibility features, **When** modernization is requested, **Then** the skill generates scripts to bulk-add tooltips (deriving text from field names), set tab order, mark required fields with visual AND text indicators, and produce a pre/post accessibility compliance checklist

---

### Edge Cases

- What happens when a field name contains special characters, spaces, or reserved dots that conflict with hierarchical naming?
- How does the skill handle forms with 200+ fields where calculation cascade causes multi-second delays?
- What happens when validation scripts and calculation scripts interact in unexpected order (e.g., validate fires before calculate completes)?
- How does the skill handle forms opened in non-Adobe readers (Chrome, Firefox built-in PDF viewers) that do not execute JavaScript?
- What happens when `this.getField()` returns null because a field was renamed, deleted, or does not exist?
- How does the skill handle forms requiring both privileged and non-privileged operations in the same workflow?
- What happens when a form uses spawned template pages and field names get the `P<n>.` prefix?
- How does the skill handle the 32KB limit on individual script size for very complex calculation logic?
- What happens when `this.delay` is left `true` due to an unhandled error (pages stop rendering)?
- How does the skill handle `app.setTimeOut` requiring string arguments instead of function references?
- How does the audit handle obfuscated JavaScript (hex-encoded names like `/J#61vaScript`) used by malicious PDFs?
- What happens when auditing a form where `field.getScript()` is not available for certain event types?
- How does the audit handle forms with circular calculation dependencies (Field A depends on Field B which depends on Field A)?
- How does the skill handle forms created with LiveCycle Designer that contain both XFA and AcroForms layers?
- What happens when a bulk field rename script encounters fields referenced in spawned template pages?
- How does the test framework handle validation events that trigger `app.alert` blocking dialogs during automated test runs?
- How does the skill assess performance impact when the form uses `app.setTimeOut` loops for polling instead of event-driven patterns?

## Requirements *(mandatory)*

### Functional Requirements

**Core Script Generation**

- **FR-001**: Skill MUST generate Acrobat JavaScript code exclusively using the AcroForms API — no XFA markup, no `xfa.resolveNode()` calls, no LiveCycle dependencies, and no external JavaScript libraries
- **FR-002**: Skill MUST produce scripts organized by correct event type: Calculate for derived values, Validate for acceptance/rejection, Keystroke for real-time input filtering, Format for display transformation, Mouse Up for triggered actions
- **FR-003**: Skill MUST generate all scripts compatible with ECMAScript 5 (ES5) as supported by Acrobat DC — `forEach`, `map`, `filter`, `const`, `let` are allowed; `Promise`, `async/await`, template literals, `class`, destructuring, and `Symbol` are NOT allowed
- **FR-004**: Skill MUST target Acrobat DC / Reader DC (JavaScript version >= 8.0) by default, with the ability to target Acrobat XI (ES3-only) when the developer specifies legacy compatibility

**Field Validation**

- **FR-005**: Skill MUST generate field validation scripts that include real-time keystroke filtering (Keystroke event), commit-time validation (Validate event with `event.rc`), and visual error feedback (color-coded field states plus text-based indicators)
- **FR-006**: Skill MUST generate form-level validation scripts that iterate required fields, identify incomplete ones, apply visual highlighting, and present a summary `app.alert` before allowing submission
- **FR-007**: Skill MUST generate regex-based validation patterns for common formats: email, phone, postal code, SSN, and custom patterns specified by the developer

**Calculations**

- **FR-008**: Skill MUST generate calculation scripts with proper type coercion (`Number()` conversion), NaN/empty handling (treat as zero), and zero-division protection
- **FR-009**: Skill MUST use `AFSimple_Calculate` for simple aggregations (SUM, PRD, AVG, MIN, MAX) and custom Calculate event scripts for complex formulas
- **FR-010**: Skill MUST manage `calcOrderIndex` explicitly for chained calculations, documenting the execution order in comment headers

**Dynamic Behavior**

- **FR-011**: Skill MUST generate dynamic visibility scripts using `display` property named constants (`display.visible`, `display.hidden`, `display.noPrint`, `display.noView`) and hierarchical field names for bulk operations
- **FR-012**: Skill MUST generate cascading dropdown patterns with document-level data structures and proper `setItems()`/`clearItems()` usage, requiring "Commit selected value immediately" on parent fields
- **FR-013**: Skill MUST wrap batch field updates (5+ fields) in `this.delay = true/false` with `try/finally` blocks to guarantee rendering restoration

**Data Operations**

- **FR-014**: Skill MUST generate form submission scripts compatible with Adobe Reader (using `submitForm`/`mailForm`) without requiring extended rights
- **FR-015**: Skill MUST wrap privileged operations (`saveAs`, `exportAsFDF`, `mailDoc` without UI) in `app.trustedFunction` with paired `beginPriv()`/`endPriv()` calls, placed in folder-level script files with installation path documentation
- **FR-016**: Skill MUST include `app.viewerType` checks before Acrobat Pro-only features and provide Reader-compatible fallbacks with `app.alert` notification

**Formatting**

- **FR-017**: Skill MUST use built-in AF* functions (`AFNumber_Format`, `AFDate_FormatEx`, `AFSpecial_Format`, `AFPercent_Format`, `AFRange_Validate`) when they cover the use case, generating custom `util.printf`/`util.printx` scripts only for non-standard formats. Default formatting locale MUST be ISO/International (no currency symbol, `yyyy-mm-dd` date format, period decimal separator — sepStyle=2), overridable per invocation when the developer specifies a different locale (e.g., Brazilian R$/dd-mm-yyyy, US $/mm-dd-yyyy)
- **FR-018**: Skill MUST generate paired Format + Keystroke event scripts for all formatted fields, ensuring input filtering matches the expected display format and the configured locale

**Visual & Accessibility**

- **FR-019**: Skill MUST provide a consistent visual feedback system using the Acrobat `color` object with named constants defined in a document-level script (error, required, readonly, focus, success states)
- **FR-020**: Skill MUST set `userName` (tooltip) on every form field for screen reader accessibility, including "(required)" indicator for mandatory fields
- **FR-021**: Skill MUST generate `app.alert` or tooltip text alongside any color-based feedback so information is not conveyed by color alone

**Security**

- **FR-022**: Skill MUST document the required privilege level for every generated script in a comment header (folder-level, document-level, field-level)
- **FR-023**: Skill MUST handle `NotAllowedError` exceptions with `try/catch` around all security-restricted method calls
- **FR-024**: Skill MUST NOT generate scripts that hardcode passwords, file paths, or credentials in document-level scripts

**Quality & Maintainability**

- **FR-025**: Skill MUST generate null-check patterns for all `this.getField()` calls: `var f = this.getField("X"); if (f) { ... }`
- **FR-026**: Skill MUST include comment headers on all generated scripts identifying: purpose, event type/placement, privilege level, dependencies, and field naming expectations
- **FR-027**: Skill MUST use hierarchical dot notation for all field naming recommendations (e.g., `Order.Line1.Qty`)
- **FR-028**: Skill MUST generate error handling with `try/catch` blocks for complex operations, logging to `console.println` with error message, file name, and line number

**Portability**

- **FR-029**: Skill MUST be self-contained and project-agnostic, operating as a Claude Code skill file that can be installed in any project by copying the skill definition
- **FR-030**: Skill MUST generate scripts that are pure Acrobat JavaScript — no Node.js, npm, build tools, or transpilation required; ready to paste into Acrobat Pro's JavaScript editor
- **FR-031**: Skill MUST carry its own comprehensive knowledge base including API patterns, security model, event architecture, performance patterns, and accessibility requirements — not depending on external documentation files

**Performance**

- **FR-032**: Skill MUST generate performance-optimized scripts for forms with many fields, using `this.delay` for batch rendering, `this.calculate = false/true` for bulk value changes, and smart calculation routing for large forms (50+ calculated fields)
- **FR-033**: Skill MUST cache field references in variables when accessed multiple times in the same script, avoiding repeated `this.getField()` calls in loops

**Debugging**

- **FR-034**: Skill MUST provide debugging utility scripts: `InspectField(name)` for runtime property inspection, `ListAllFields()` for field dump, `AuditCalcOrder()` for calculation order audit
- **FR-035**: Skill MUST use a `var DEBUG = false;` flag pattern to gate all `console.println` debug output, togglable without script removal

**Page Templates**

- **FR-058**: Skill MUST generate Template.spawn patterns for dynamic page generation including hidden template pages, `bRename=true` for field name uniquification, P<n> prefix handling for spawned field references, row count tracking, and dynamic row add/remove button logic — enabling dynamic content without XFA

**Existing Form Audit**

- **FR-036**: Skill MUST generate console-runnable audit scripts that extract and catalog ALL JavaScript from an existing PDF: document-level scripts, field-level scripts (per event type: Calculate, Validate, Format, Keystroke, MouseUp, MouseDown, MouseEnter, MouseExit, OnFocus, OnBlur), and document action scripts (Doc Open, WillSave, DidSave, WillPrint, DidPrint, WillClose)
- **FR-037**: Skill MUST detect deprecated API usage in existing scripts by scanning for known removed/deprecated APIs (ADBC, Doc.nocache, legacySearch, colorOverride, submitForm with cPassword, thesaurus/soundex) and report each occurrence with field/script location, removal version, and modern replacement
- **FR-038**: Skill MUST detect security risks in existing scripts including: hardcoded credentials (password, passwd, apikey, token patterns), eval() on dynamic data, trustedFunction defined in document-level scripts (should be folder-level only), missing beginPriv/endPriv pairs, unvalidated URLs in launchURL/submitForm, and missing try/catch on privileged operations — each flagged with severity level (Critical/High/Medium/Low)
- **FR-039**: Skill MUST detect event type misuse including: calculations in MouseUp events, validation logic in Calculate events, app.alert() in Calculate events, setting other field values inside Calculate events (causing cascading recalculation), format logic in Keystroke events, and submitForm in Calculate events — reporting the field name, current event, correct event, and explanation
- **FR-040**: Skill MUST detect performance anti-patterns including: repeated `this.getField()` calls in loops without caching, missing `this.delay` in batch updates (5+ fields), excessive Calculate scripts when a master calculation pattern would be appropriate, `this.numFields`/`getNthFieldName` iteration in Calculate events, and `app.setTimeOut` polling loops
- **FR-041**: Skill MUST detect accessibility gaps including: fields missing `userName` (tooltip), fields where required status is indicated by color alone without text, missing document language, missing document title, unstructured tab order, and radio button groups with missing export values
- **FR-042**: Skill MUST detect code quality issues including: global variable pollution (variables declared without `var`), duplicated inline logic across multiple fields, magic numbers for display constants (using 0/1/2/3 instead of display.visible/hidden/noPrint/noView), `==` used for color comparison instead of `color.equal()`, and `this.resetForm()` without field array argument
- **FR-043**: Skill MUST assess calculation order by analyzing field dependencies and identifying cases where dependent fields calculate before their source fields, circular dependencies, and missing `calcOrderIndex` management

**Best Practices Enforcement**

- **FR-044**: Skill MUST include educational comments in English in every generated script explaining WHY each pattern is used — not just WHAT the code does — covering: event type selection rationale, type coercion necessity, null-check importance, delay pattern purpose, and security context requirements. All non-code output (comments, audit reports, best practices explanations, modernization plans) MUST be in English for cross-project portability
- **FR-045**: Skill MUST proactively redirect developers when they request logic in the wrong event type (e.g., calculations in MouseUp) — explaining the correct event type, the event processing order, and generating the script for the correct event
- **FR-046**: Skill MUST maintain a comprehensive best practices knowledge base organized by category: Security (10 items), Performance (10 items), Accessibility (12 items), Code Quality (8 items), Field Naming (7 items), Event Architecture (7 items), Error Handling (7 items), Cross-Viewer Compatibility (8 items) — totaling 69+ checklist items
- **FR-047**: When reviewing existing code, Skill MUST identify anti-pattern violations against the best practices checklist, cite the specific best practice rule being violated, explain the concrete problem it causes, and provide the corrected code

**Quality Assurance & Testing**

- **FR-048**: Skill MUST generate console-runnable automated test scripts with an `assertEqual(testName, actual, expected)` assertion framework that programmatically sets field values, triggers `calculateNow()`, and verifies results — producing a clear PASS/FAIL report
- **FR-049**: Skill MUST generate edge case test scripts covering: empty values in all fields, zero values in numeric fields, boundary values (min/max of valid ranges), non-numeric text in numeric fields, extremely long strings, and special characters in text fields
- **FR-050**: Skill MUST generate performance benchmark scripts that measure average calculation cycle time over multiple iterations, report total field count, and compare against defined targets (<50ms for <50 fields, <200ms for 50-200 fields, flagging >500ms as critical)
- **FR-051**: Skill MUST generate accessibility audit scripts that check every field for: missing `userName` (tooltip), missing export values on checkboxes/radios, required field indicator presence, and color-contrast concerns — producing a categorized issue report
- **FR-052**: Skill MUST generate cross-viewer compatibility test guidance documenting which features work in Acrobat Pro DC, Reader DC, Reader DC with Extended Rights, and identifying operations that will fail in Reader without rights

**Legacy Form Modernization**

- **FR-053**: Skill MUST identify all deprecated API calls in legacy forms and generate migration scripts with modern replacements, preserving equivalent functionality (e.g., ADBC to server-side processing via submitForm, menu-based privileges to app.trustedFunction)
- **FR-054**: Skill MUST generate refactoring scripts that extract duplicated inline logic from multiple fields into shared document-level functions, replacing field-level scripts with single-line calls to the shared functions
- **FR-055**: Skill MUST generate field renaming maps from flat naming to hierarchical dot notation (e.g., `txtItem1Qty` -> `Item.0.Qty`) with a console-runnable bulk rename script and a reference of all script updates required after renaming
- **FR-056**: Skill MUST generate accessibility remediation scripts that bulk-add tooltips (deriving text from field names), set tab order, mark required fields with visual AND text indicators, and set document metadata (title, language)
- **FR-057**: Skill MUST provide a modernization checklist that covers: deprecated API replacement, script modularization, field naming migration, accessibility addition, calculation order verification, and full regression testing — with before/after comparison for each change

### Key Entities

- **Skill Definition**: The Claude Code skill configuration file containing trigger conditions, comprehensive knowledge base (API patterns, security model, event architecture, performance patterns, accessibility rules), and script generation patterns. Installable in any project.
- **Script Template**: A reusable Acrobat JavaScript code pattern parameterized by field names, validation rules, calculation formulas, and business logic. Organized by event type (Calculate, Validate, Format, Keystroke, Mouse Up) and purpose.
- **Field Schema**: The logical description of a form's fields including hierarchical names, types (text, checkbox, radio, combobox, listbox, button, signature), validation rules, calculation dependencies, visibility conditions, and display formatting.
- **Visual Theme**: A document-level script defining named color constants and state-application functions (error, required, readonly, focus, success) applied consistently across all form fields.
- **Security Context**: The privilege level at which a script executes (folder-level, document-level, field-level), determining which API methods are available and whether `app.trustedFunction` wrapping is required.
- **Event Map**: The mapping of form logic to correct Acrobat event types following the event processing order (Mouse Enter -> Mouse Down -> Focus -> Keystroke -> Validate -> Calculate -> Format -> Blur -> Mouse Up -> Mouse Exit).
- **Audit Report**: A structured analysis of an existing PDF form's JavaScript automation, organized by category (security, performance, accessibility, code quality, event architecture, deprecated APIs) with severity levels, specific locations, and actionable fix recommendations.
- **Best Practices Checklist**: A comprehensive collection of 69+ checklist items across 8 categories (Security, Performance, Accessibility, Code Quality, Field Naming, Event Architecture, Error Handling, Cross-Viewer Compatibility) used for both audit validation and script generation guidance.
- **Test Suite**: A collection of console-runnable Acrobat JavaScript scripts that automate functional testing (assertions), edge case testing (boundary values), performance benchmarking (timing), and accessibility auditing (field property checks) for a PDF form.
- **Modernization Plan**: A structured migration roadmap for legacy PDF forms, covering deprecated API replacement, script modularization, field renaming, accessibility remediation, and regression testing — with before/after comparisons for each change.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A developer can generate a complete validation script for any standard field type (text, date, number, email, phone, SSN) within 2 minutes of describing their requirements to the skill
- **SC-002**: 100% of generated scripts execute without errors in the Acrobat DC JavaScript console on first run, for all standard patterns covered by the skill
- **SC-003**: Every generated script includes proper null-checks, type coercion, error handling, and comment headers without the developer having to request these explicitly
- **SC-004**: The skill can be installed in a new project within 5 minutes by copying the skill definition file, with no additional configuration or dependency installation required
- **SC-005**: Generated form scripts work identically in both Acrobat Pro DC and Adobe Reader DC for all non-privileged operations; privileged operations include clear instructions for folder-level script setup
- **SC-006**: Forms using generated scripts with 200+ fields maintain responsive interaction (no multi-second delays) when the skill's performance patterns (delay, calculate toggle, smart routing) are applied
- **SC-007**: A developer unfamiliar with Acrobat JavaScript can create a fully functional intelligent form (validation + calculation + dynamic visibility + submission) by following the skill's generated output and placement instructions, without consulting external Acrobat JavaScript documentation
- **SC-008**: All generated scripts comply with the 8 constitutional principles (AcroForms-First, Security-Aware, Event-Driven, Field Patterns, Formatting Utilities, Color Consistency, Reader Compatibility, Debugging) as defined in the project constitution
- **SC-009**: Every form field in generated scripts has a `userName` (tooltip) set for screen reader accessibility, and no information is conveyed by color alone
- **SC-010**: The skill's knowledge base reflects current Acrobat DC capabilities (ES5 support, relocated privileged JS folder, ADBC removal, blacklist framework, new signature methods) beyond the 2015 API reference
- **SC-011**: The audit capability identifies 100% of known deprecated APIs (ADBC, Doc.nocache, legacySearch, colorOverride, submitForm with cPassword) in existing form scripts, with zero false negatives for these specific patterns
- **SC-012**: The audit produces actionable findings with specific field/script locations for every identified issue — no generic warnings without pointing to the exact code location
- **SC-013**: A developer can run a complete form audit (security + performance + accessibility + code quality + event architecture) on an existing PDF form within 10 minutes using the skill's generated console scripts
- **SC-014**: Generated test scripts achieve 90%+ coverage of a form's calculation and validation logic, measured by the number of calculated/validated fields that have corresponding test assertions
- **SC-015**: The best practices knowledge base covers 69+ checklist items across 8 categories, with each item being independently verifiable against a generated or existing script
- **SC-016**: Legacy form modernization produces a complete before/after comparison for every recommended change, enabling the developer to review and approve each modification individually before applying it

## Assumptions

- Target runtime is Acrobat DC / Reader DC with JavaScript version >= 8.0; Acrobat XI compatibility is available as an opt-in mode
- The Acrobat DC JavaScript engine supports ECMAScript 5 (ES5) — `forEach`, `map`, `filter`, `const`, `let` are available; ES6+ features (Promise, async/await, template literals, class, destructuring) are NOT supported
- Forms use AcroForms exclusively; XFA forms are explicitly out of scope per the project constitution
- The skill user has access to Acrobat Pro DC for form authoring (field creation, script editing) but generated scripts must also run in Reader DC with appropriate usage rights
- PDF forms are created/edited in Acrobat Pro's form editing mode; the skill generates JavaScript code to be pasted into event handlers, document-level scripts, or folder-level script files
- The skill operates as a Claude Code skill definition (portable text file) and does not require a runtime server, database, or external services
- Browser-based PDF viewers (Chrome, Firefox, Edge) do not execute Acrobat JavaScript; the skill targets native Adobe applications and documents this limitation clearly
- The user JavaScript folder for privileged/folder-level scripts is at the updated DC path: `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts` (not the pre-v10.1.1 legacy path)
- `app.setTimeOut` requires string arguments (not function references), unlike browser `setTimeout`
- Acrobat has a 32KB limit on individual script/object size; very complex logic must be split across multiple functions
- The `global` object persistence is limited to booleans, numbers, and strings; complex data must be serialized
- The ADBC (database connectivity) object has been removed from Acrobat DC; any database-related patterns are out of scope
- Default formatting locale is ISO/International (yyyy-mm-dd, period decimal, no currency symbol); developers can override to any locale (Brazilian, US, European, etc.) per invocation
- All skill output language (code comments, audit reports, best practices explanations, educational content, modernization plans) is in English for maximum cross-project portability and industry alignment
- Audit scripts are designed to run in the Acrobat JavaScript Console (Ctrl+J) which is a privileged context; auditing is an Acrobat Pro-only activity (Reader does not expose the console)
- `field.getScript(eventName)` is available for extracting field-level scripts programmatically; some event types may not support this method and will be handled with try/catch
- Legacy forms may contain mixed XFA+AcroForms layers; the audit flags XFA usage but modernization targets AcroForms-only output
- Automated test scripts set field values and call `calculateNow()` programmatically; they cannot simulate actual user keystroke/mouse events but can verify calculation and format results
- Performance benchmarks use `new Date().getTime()` for timing (millisecond precision), which is the best available timing mechanism in Acrobat JavaScript (no `performance.now()`)
- External analysis tools (PDFiD, pdf-parser, peepdf, QPDF) are recommended for deep forensic analysis but are not required; the skill's primary audit operates entirely within the Acrobat console
