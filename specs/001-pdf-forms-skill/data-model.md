# Data Model: PDF Intelligent Forms JavaScript Skill

**Feature**: 001-pdf-forms-skill | **Date**: 2026-03-02

## Overview

This data model describes the knowledge structure embedded in the skill file, NOT a database schema. The skill is a stateless knowledge base — it carries structured information that Claude uses to generate, audit, test, and modernize Acrobat JavaScript. Each entity below represents a section of the skill file's internal knowledge.

## Entities

### 1. AcrobatObject

Represents a core object in the Acrobat JavaScript API.

| Attribute | Type | Description |
|-----------|------|-------------|
| name | string | Object name (e.g., `Doc`, `Field`, `App`, `Event`, `util`, `color`) |
| description | string | Purpose and usage context |
| accessPattern | string | How to obtain a reference (e.g., `this` for Doc, `this.getField()` for Field) |
| keyMembers | list[MemberRef] | Properties and methods with brief descriptions |
| privilegeLevel | enum | Which contexts can access this object (all, privileged-only, console-only) |
| readerSupport | enum | full, partial, none |

**Relationships**: Referenced by → CodePattern, AuditRule

---

### 2. EventType

Represents an Acrobat form event with its correct usage.

| Attribute | Type | Description |
|-----------|------|-------------|
| name | string | Event name (e.g., `Calculate`, `Validate`, `Keystroke`, `Format`, `MouseUp`) |
| purpose | string | What logic belongs in this event |
| antiPurpose | string | What logic should NOT be placed here (and why) |
| availableProperties | list[string] | Which `event.*` properties are available (value, rc, change, willCommit, etc.) |
| firingCondition | string | When this event fires (e.g., "on every field change across entire form" for Calculate) |
| processingOrder | integer | Position in the event processing sequence (1-11) |
| scope | enum | field-level, widget-level, page-level, document-level |

**Relationships**: Referenced by → CodePattern (determines which event to assign generated code), AuditRule (detects misuse)

---

### 3. FieldType

Represents a PDF form field type with its specific properties and methods.

| Attribute | Type | Description |
|-----------|------|-------------|
| typeName | string | Acrobat type string (e.g., `"text"`, `"checkbox"`, `"radiobutton"`, `"combobox"`) |
| keyProperties | list[PropertyRef] | Type-specific properties (e.g., `charLimit`, `multiline` for text) |
| keyMethods | list[MethodRef] | Type-specific methods (e.g., `isBoxChecked()`, `checkThisBox()` for checkbox) |
| validationPatterns | list[PatternRef] | Common validation patterns for this type |
| formattingPatterns | list[PatternRef] | Common formatting patterns for this type |
| accessibilityNotes | string | Type-specific accessibility requirements (e.g., radio groups need shared name) |

**Relationships**: Referenced by → CodePattern, AuditRule

---

### 4. CodePattern

Represents a reusable code generation template.

| Attribute | Type | Description |
|-----------|------|-------------|
| id | string | Pattern identifier (e.g., `validate-email`, `calc-sum`, `cascade-dropdown`) |
| category | enum | validation, calculation, dynamic, submission, formatting, visual, template, debug |
| targetEvent | EventType | Which event this code belongs in |
| privilegeLevel | enum | non-privileged, document-level, folder-level |
| parameters | list[Parameter] | Configurable values (field names, validation rules, format strings, etc.) |
| codeTemplate | string | Acrobat JavaScript with parameter placeholders |
| educationalComments | list[string] | WHY-focused comments explaining each pattern choice |
| antiPatternWarnings | list[string] | Related pitfalls to avoid |
| readerCompatible | boolean | Whether this pattern works in Adobe Reader without extended rights |
| esVersion | enum | es3 (XI compatible), es5 (DC only) |

**Relationships**: Uses → EventType, FieldType, AcrobatObject. Referenced by → TestPattern

---

### 5. AuditRule

Represents a detection rule for the audit engine.

| Attribute | Type | Description |
|-----------|------|-------------|
| id | string | Rule identifier (e.g., `SEC-02`, `PERF-03`, `EVT-01`) |
| category | enum | security, performance, accessibility, codeQuality, eventArchitecture, deprecatedAPI, calculationOrder |
| severity | enum | Critical, High, Medium, Low |
| pattern | string | What to search for in existing scripts (regex or structural pattern) |
| description | string | What this rule detects |
| impact | string | Why this is a problem |
| fix | string | How to resolve the issue |
| correctPattern | CodePattern | Reference to the correct code pattern to use instead |

**Relationships**: Uses → EventType, AcrobatObject. Maps to → BestPracticeItem

---

### 6. BestPracticeItem

Represents one item in the 69+ best practices checklist.

| Attribute | Type | Description |
|-----------|------|-------------|
| id | string | Coded identifier (e.g., `SEC-01`, `PERF-05`, `A11Y-03`) |
| category | enum | Security, Performance, Accessibility, CodeQuality, FieldNaming, EventArchitecture, ErrorHandling, CrossViewerCompat |
| title | string | Short description of the practice |
| rationale | string | Why this practice matters |
| goodExample | string | Code showing the correct pattern |
| badExample | string | Code showing the anti-pattern (optional) |
| source | string | Authoritative reference (Adobe SDK, WCAG, etc.) |

**Relationships**: Referenced by → AuditRule (for detection), CodePattern (for enforcement)

---

### 7. DeprecatedAPI

Represents a deprecated or removed Acrobat JavaScript API.

| Attribute | Type | Description |
|-----------|------|-------------|
| name | string | API name (e.g., `ADBC`, `Doc.nocache`, `legacySearch`) |
| removedVersion | string | Acrobat version where removed/deprecated |
| replacement | string | Modern replacement (or "N/A — feature eliminated") |
| migrationCode | string | Example code showing old → new pattern |
| detectionPattern | string | String/regex to search for in existing scripts |

**Relationships**: Referenced by → AuditRule (detection), ModernizationStep (migration)

---

### 8. TestPattern

Represents a test generation template.

| Attribute | Type | Description |
|-----------|------|-------------|
| id | string | Test pattern identifier (e.g., `test-calc-sum`, `test-boundary-numeric`) |
| category | enum | functional, edgeCase, performance, accessibility, compatibility |
| targetPattern | CodePattern | Which code pattern this tests |
| setupSteps | list[string] | Field value assignments before test |
| assertions | list[Assertion] | Expected outcomes to verify |
| teardownSteps | list[string] | Cleanup after test (optional) |

**Relationships**: Tests → CodePattern

---

### 9. VisualState

Represents a visual feedback state in the color theme system.

| Attribute | Type | Description |
|-----------|------|-------------|
| name | string | State name (e.g., `error`, `required`, `readonly`, `focus`, `success`) |
| fillColor | colorArray | Background color (e.g., `["RGB", 1, 0.9, 0.9]` for error) |
| strokeColor | colorArray | Border color (e.g., `color.red` for error) |
| textColor | colorArray | Text color (optional override) |
| tooltipSuffix | string | Text appended to field tooltip (e.g., `"(required - please complete)"`) |
| alertMessage | string | Optional `app.alert` message template for this state |

**Relationships**: Used by → CodePattern (visual feedback generation)

---

### 10. SecurityContext

Represents a privilege level in the Acrobat security model.

| Attribute | Type | Description |
|-----------|------|-------------|
| level | string | Context name (e.g., `folder-level`, `console`, `batch`, `certified`, `document-level`, `field-level`) |
| rank | integer | Privilege rank (1=highest, 6=lowest) |
| isPrivileged | boolean | Whether security-restricted methods are available |
| scriptLocation | string | Where scripts at this level are stored/defined |
| restrictions | list[string] | What CANNOT be done at this level |
| escalationPattern | string | How to escalate (e.g., "wrap in app.trustedFunction in folder-level script") |

**Relationships**: Referenced by → CodePattern (determines wrapping needs), AuditRule (detects privilege misuse)

## Entity Relationship Diagram

```
AcrobatObject ──────┐
                    ├──► CodePattern ◄── EventType
FieldType ──────────┘        │
                             │
                    ┌────────┼────────┐
                    │        │        │
                    ▼        ▼        ▼
              AuditRule  TestPattern  VisualState
                 │
                 ▼
          BestPracticeItem

DeprecatedAPI ──► AuditRule (detection)

SecurityContext ──► CodePattern (privilege wrapping)
                ──► AuditRule (privilege misuse detection)
```

## State Transitions

### Form Field Lifecycle (Event Processing Order)

```
[User interacts with field]
    │
    ▼
MouseEnter (1) ──► MouseDown (2) ──► Focus (3)
    │
    ▼
Keystroke [per-key] (4) ──► Keystroke [willCommit] (5)
    │
    ▼
Validate (6) ──[event.rc=false?]──► REJECTED (stay in field)
    │ [event.rc=true]
    ▼
Calculate [ALL calc-order fields] (7)
    │
    ▼
Format (8) ──► Blur (9) ──► MouseUp (10) ──► MouseExit (11)
```

### Audit Report Generation Flow

```
[Developer requests audit]
    │
    ▼
Extract Scripts ──► Scan for Patterns ──► Categorize Findings
    │                                          │
    ▼                                          ▼
Document-level ──┐                    Security (Critical/High/Med/Low)
Field-level ─────┤                    Performance
Doc Actions ─────┘                    Accessibility
                                      Event Misuse
                                      Deprecated APIs
                                      Code Quality
                                      Calc Order
                                              │
                                              ▼
                                     Generate Report
                                     (location + severity + fix)
```
