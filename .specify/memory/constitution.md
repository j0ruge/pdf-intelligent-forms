<!--
=== SYNC IMPACT REPORT ===
Version change: 0.0.0 → 1.0.0 (MAJOR - initial ratification)
Modified principles: N/A (new constitution)
Added sections:
  - 8 Core Principles (I through VIII)
  - API Reference Quick Guide (comprehensive object/method reference)
  - Development Workflow
  - Governance
Removed sections: N/A
Templates requiring updates:
  - .specify/templates/plan-template.md ✅ compatible (Constitution Check section aligns)
  - .specify/templates/spec-template.md ✅ compatible (no changes needed)
  - .specify/templates/tasks-template.md ✅ compatible (phases accommodate PDF JS workflow)
Follow-up TODOs: None
=== END REPORT ===
-->

# PDF Intelligent Forms — JavaScript Skill Constitution

## Core Principles

### I. AcroForms-First (NON-NEGOTIABLE)

All PDF form development MUST use AcroForms (classic PDF forms), NOT XFA/LiveCycle
forms. XFA is deprecated, incompatible with browsers/mobile, and requires the
discontinued LiveCycle Designer. The Acrobat JavaScript API (Doc, Field, App, Event,
util, color, etc.) is the sole scripting model.

**Rationale**: XFA forms are unreadable by Chrome, Firefox, Edge, and most mobile
PDF readers. AcroForms ensure universal compatibility across Acrobat Pro, Acrobat
Standard, Adobe Reader, and third-party viewers.

**Rules**:
- MUST NOT generate XFA form markup or xfa.resolveNode() calls
- MUST use `this.getField()`, `Field.value`, `event` object, and standard
  Acrobat JavaScript API exclusively
- MUST target Acrobat DC / Reader DC (JavaScript version >= 8.0) unless the
  user explicitly requests legacy version support
- When dynamic content reflow is needed, MUST use Template.spawn() or
  show/hide patterns instead of XFA dynamic forms

### II. Security-Aware Scripting

All scripts MUST respect the Acrobat security model. Code MUST distinguish between
privileged and non-privileged execution contexts.

**Privilege hierarchy** (highest to lowest):
1. Folder-level scripts (`.js` in JavaScripts folder) — privileged
2. Console execution (Ctrl+J) — privileged
3. Batch/Action sequences — privileged
4. Certified document scripts (with trusted certificate) — semi-privileged
5. Document-level scripts — non-privileged
6. Field-level event scripts — non-privileged

**Rules**:
- MUST wrap security-restricted operations (`saveAs`, `exportAsFDF`,
  `mailDoc` without UI, file-system access) in `app.trustedFunction` when
  called from non-privileged contexts
- MUST pair every `app.beginPriv()` with `app.endPriv()` inside trusted
  functions
- MUST NOT hardcode passwords, file paths, or credentials in document-level
  scripts (use folder-level scripts or trusted functions)
- MUST document which privilege level each script requires in a comment header
- MUST validate paths as "safe paths" (no system-critical directories)
- MUST handle `NotAllowedError` exceptions for security-restricted methods

### III. Event-Driven Architecture

All form logic MUST be organized around the Acrobat event model. Scripts MUST use
the correct event type for each operation.

**Event processing order for field interaction**:
1. Mouse Enter → 2. Mouse Down → 3. Focus → 4. Keystroke (per key) →
5. Keystroke (willCommit) → 6. Validate → 7. Calculate (all calc-order
fields) → 8. Format → 9. Blur → 10. Mouse Up → 11. Mouse Exit

**Event assignment rules**:
- **Calculate**: Derive values from other fields; set `event.value`
- **Validate**: Accept/reject with `event.rc`; display errors via `app.alert`
- **Format**: Transform display value via `event.value` (e.g., currency, dates)
- **Keystroke**: Filter input character-by-character; use `event.willCommit`
  for final commit validation
- **Mouse Up**: Trigger actions (submit, navigate, toggle visibility)
- **Focus/Blur**: Highlight/unhighlight fields; contextual help
- **Page Open/Close**: Initialize/cleanup page-specific state
- **Doc Open/WillSave/DidSave/WillPrint/DidPrint/WillClose**: Document
  lifecycle hooks

**Rules**:
- MUST NOT place calculation logic in Mouse Up events
- MUST NOT place validation logic in Calculate events
- MUST use `this.calculateNow()` when programmatic value changes need to
  trigger recalculation outside the normal event flow
- MUST access `event.target`, `event.value`, `event.change`, `event.rc`,
  `event.willCommit` appropriately per event type
- MUST use `AFSimple_Calculate("SUM"|"PRD"|"AVG"|"MIN"|"MAX", fields)` for
  simple aggregations instead of manual loops

### IV. Field Manipulation Patterns

All field access MUST follow consistent patterns for reliability and performance.

**Rules**:
- MUST use `this.getField("name")` to obtain field references; MUST null-check
  before accessing properties: `var f = this.getField("X"); if (f) { ... }`
- MUST use `this.delay = true/false` when updating 5+ fields in batch to
  prevent UI flicker
- MUST cache field references in variables when accessed multiple times in the
  same script
- MUST use hierarchical naming (`Section.Row.Field`) for related fields and
  `field.getArray()` to iterate widget groups
- MUST use `display.visible` (0), `display.hidden` (1), `display.noPrint` (2),
  `display.noView` (3) constants — NOT raw numbers
- MUST set `field.delay = true` before batch appearance changes, then
  `field.delay = false` to flush
- MUST use `this.resetForm(["field1","field2"])` for targeted resets, NOT
  `this.resetForm()` without arguments (which resets everything)

**Field type reference**:
| Type | `field.type` value | Key properties |
|------|-------------------|----------------|
| Text | `"text"` | value, multiline, charLimit, password, comb, richText |
| Checkbox | `"checkbox"` | isBoxChecked(), checkThisBox(), exportValues |
| Radio | `"radiobutton"` | value (export value of selected), radiosInUnison |
| Dropdown | `"combobox"` | setItems(), insertItemAt(), editable, numItems |
| Listbox | `"listbox"` | currentValueIndices, multipleSelection, setItems() |
| Button | `"button"` | buttonSetCaption(), buttonImportIcon(), highlight |
| Signature | `"signature"` | signatureSign(), signatureValidate(), signatureInfo() |

### V. Formatting and Data Utilities

All data formatting MUST use the Acrobat `util` object and built-in AF* functions.
No manual string manipulation for dates, numbers, or masks when a built-in
function exists.

**Core utility functions**:
- `util.printf(cFormat, ...)` — C-style number/string formatting
  (`"%,0.2f"` for currency, `"%05d"` for zero-padded integers)
- `util.printd(cFormat, oDate)` — Date to string
  (`"mm/dd/yyyy"`, `"yyyy-mm-dd"`, `"mmmm dd, yyyy"`, `"HH:MM:ss"`)
- `util.scand(cFormat, cString)` — String to Date (returns Date or null)
- `util.printx(cMask, cString)` — Mask formatting
  (`"(999) 999-9999"` for phone, `"999-99-9999"` for SSN)

**Built-in AF* functions** (available without explicit import):
- `AFSimple_Calculate("SUM", fieldArray)` — Built-in aggregation
- `AFNumber_Format(nDec, sepStyle, negStyle, currStyle, strCurrency, bCurrencyPrepend)`
- `AFNumber_Keystroke(nDec, sepStyle, negStyle, currStyle, strCurrency, bCurrencyPrepend)`
- `AFDate_FormatEx(cFormat)` / `AFDate_KeystrokeEx(cFormat)`
- `AFSpecial_Format(psf)` — 0=Zip, 1=Zip+4, 2=Phone, 3=SSN
- `AFSpecial_Keystroke(psf)`
- `AFPercent_Format(nDec, sepStyle)`
- `AFRange_Validate(bGreaterThan, nGreaterThan, bLessThan, nLessThan)`

**Rules**:
- MUST use `util.scand` + `util.printd` for date parsing/formatting
- MUST use `util.printf("%,0.2f", n)` for currency display
- MUST use `util.printx` for phone/SSN/mask formatting
- MUST handle null return from `util.scand` (invalid date input)
- MUST use AFNumber_Keystroke in Keystroke events for numeric fields
- MUST use AFDate_FormatEx/AFDate_KeystrokeEx for date fields

### VI. Color and Visual Consistency

All visual feedback MUST use the Acrobat `color` object with named constants or
explicit color-space arrays.

**Color space formats**:
- Transparent: `["T"]` or `color.transparent`
- Grayscale: `["G", value]` (0=white, 1=black)
- RGB: `["RGB", r, g, b]` (0.0–1.0 each)
- CMYK: `["CMYK", c, m, y, k]` (0.0–1.0 each)

**Predefined constants**: `color.transparent`, `color.black`, `color.white`,
`color.red`, `color.green`, `color.blue`, `color.cyan`, `color.magenta`,
`color.yellow`, `color.dkGray`, `color.gray`, `color.ltGray`

**Rules**:
- MUST define project-specific colors as named constants in a document-level
  or folder-level script (e.g., `color.errorBg = ["RGB", 1, 0.9, 0.9];`)
- MUST use `color.equal(a, b)` for color comparison, NOT `==` operator
- MUST use `color.convert(c, "RGB")` when converting between color spaces
- MUST apply visual feedback patterns consistently:
  - Required empty fields: light red background (`["RGB", 1, 0.9, 0.9]`)
  - Active/focused field: light yellow (`["RGB", 1, 1, 0.8]`)
  - Readonly fields: light gray (`color.ltGray`)
  - Error state: red border (`color.red`)
  - Success state: green text (`["RGB", 0, 0.5, 0]`)

### VII. Reader Compatibility

All scripts MUST work in Adobe Reader (with appropriate usage rights) unless
explicitly targeting Acrobat Pro-only workflows.

**Reader-restricted operations** (require "Reader Extended PDF" or Acrobat Pro):
- `this.addField()` / `this.removeField()` — Acrobat Pro only
- `doc.saveAs()` — requires save rights in Reader
- `doc.exportAsFDF()` to disk — requires form rights in Reader
- `f.signatureSign()` — requires signature rights in Reader

**Rules**:
- MUST check `app.viewerType` ("Exchange" = Acrobat Pro/Standard, "Reader" =
  Adobe Reader) before calling Pro-only features
- MUST check `app.viewerVersion` before using version-specific APIs
- MUST use `this.submitForm()` or `this.mailForm()` for data submission in
  Reader (these work without special rights)
- MUST provide `app.alert` fallback when a Pro-only feature is unavailable
- SHOULD use `typeof` checks for optional API availability:
  ```javascript
  if (typeof app.formsVersion != "undefined" && app.formsVersion >= 8.0) {
      // Version-specific code
  }
  ```

### VIII. Debugging and Maintainability

All scripts MUST be debuggable and maintainable across team members and sessions.

**Rules**:
- MUST use `console.println()` for debug output; MUST remove or gate debug
  output behind a `var DEBUG = false;` flag before deployment
- MUST wrap complex operations in `try/catch` blocks and log errors:
  ```javascript
  try { /* operation */ } catch(e) {
      console.println("ERROR: " + e.message + " at " + e.fileName + ":" + e.lineNumber);
  }
  ```
- MUST place reusable functions in document-level scripts with descriptive
  names (e.g., `SetDeptFields`, `ValidateDate`, `CalculateTotal`)
- MUST add a comment header to each document-level script identifying its
  purpose and dependencies
- MUST name fields with hierarchical dot notation (`Order.Line1.Qty`) for
  logical grouping
- MUST set `calcOrderIndex` explicitly when calculation order matters
- MUST NOT use undocumented Acrobat JavaScript properties or methods
- SHOULD use the `InspectField(name)` pattern for runtime debugging:
  ```javascript
  function InspectField(n) {
      var f = this.getField(n);
      if (!f) { console.println("Not found: " + n); return; }
      console.println(n + " [" + f.type + "] val=" + f.value
          + " display=" + f.display + " ro=" + f.readonly
          + " req=" + f.required + " page=" + f.page);
  }
  ```

## API Reference Quick Guide

### Core Objects

| Object | Description | Key Members |
|--------|-------------|-------------|
| `this` (Doc) | Current PDF document | getField, numFields, numPages, pageNum, submitForm, mailDoc, resetForm, calculateNow, exportAsFDF, importAnFDF, addField, getAnnot, getOCGs, print, saveAs, bookmarkRoot, info, dataObjects, xfa |
| `app` | Acrobat application | alert, response, execMenuItem, setTimeOut, setInterval, clearTimeOut, clearInterval, openDoc, newDoc, trustedFunction, beginPriv, endPriv, popUpMenu, addMenuItem, addToolButton, launchURL, platform, viewerType, viewerVersion, language, activeDocs, thermometer, fs (FullScreen) |
| `event` | Current event context | value, target, targetName, name, type, change, changeEx, rc, willCommit, selStart, selEnd, fieldFull, keyDown, modifier, shift, source, commitKey, richValue, richChange |
| `Field` | Form field | value, valueAsString, defaultValue, type, name, display, rect, readonly, required, fillColor, strokeColor, textColor, textFont, textSize, alignment, borderStyle, lineWidth, page, setFocus, setAction, getArray, setItems, insertItemAt, clearItems, checkThisBox, isBoxChecked, buttonSetCaption, buttonImportIcon, signatureSign |
| `util` | Formatting utilities | printf, printd, scand, printx, crackURL, iconStreamFromIcon, spansToXML, xmlToSpans |
| `color` | Color constants/methods | transparent, black, white, red, green, blue, yellow, cyan, magenta, gray, ltGray, dkGray, convert, equal |
| `console` | Debug console | println, show, hide, clear |
| `global` | Persistent storage | setPersistent, subscribe (survives sessions) |
| `identity` | User info | name, email, corporation, loginName |
| `Bookmark` | Document outline | name, children, execute, createChild, setAction, remove |
| `Annotation` | PDF annotations | contents, author, rect, type, fillColor, strokeColor, setProps, getProps, destroy |
| `OCG` | Layers | name, state, initState, locked, getIntent, setIntent, setAction |
| `security` | Security/signatures | getHandler, chooseSecurityPolicy, getSecurityPolicies, importFromFile, exportToFile |
| `search` | Full-text search | query, addIndex, matchCase, matchWholeWord |
| `spell` | Spell checking | checkWord, checkText, addDictionary, dictionaryNames, languages |
| `Report` | PDF generation | writeText, open, save, mail, breakPage, indent |
| `SOAP` / `Net.HTTP` | Web services | connect, request, response (SOAP); request (HTTP) |
| `Sound` | Audio playback | play, pause, stop |
| `TTS` | Text-to-speech | talk, pause, resume, stop |
| `Thermometer` | Progress bar | begin, end, value, text, duration, cancelled |
| `Template` | Page templates | spawn, hidden, name |
| `FDF` | Form data format | addEmbeddedFile, save, mail, close, signatureSign |
| `Data` | Embedded files | name, size, MIMEType, path, creationDate |
| `Collection` | PDF portfolios | addField, getField, removeField, fields |

### Common Patterns Reference

**Cascading dropdowns**: Document-level data object + Keystroke event with
`willCommit` check → clear dependent fields → repopulate with `setItems()`

**Conditional visibility**: Checkbox/radio Mouse Up → iterate field name array →
set `display` property based on selection

**Auto-calculation**: Calculate event on result field → read source fields with
`this.getField().value` → set `event.value`

**Dynamic rows**: Pre-place max rows as hidden fields → Add/Remove buttons
toggle `display` property → recalculate totals

**Form submission**: Mouse Up on Submit button → validate required fields →
`this.submitForm({cURL, cSubmitAs: "XFDF"})` or `this.mailDoc()`

**Data import/export**: `this.exportAsFDF/exportAsXFDF` (privileged) or
`this.submitForm` (non-privileged) for export; `this.importAnFDF/importAnXFDF`
for import

**Digital signatures**: `security.getHandler("Adobe.PPKLite")` → login →
`field.signatureSign()` → logout

**Page templates/spawn**: `this.getTemplate("tmpl").spawn({nPage, bRename})` for
dynamic page generation

**OCG layer control**: `this.getOCGs()` → iterate → set `ocg.state` for
show/hide layer logic

**Global persistence**: `global.myVar = value; global.setPersistent("myVar", true)`
for cross-session data

## Development Workflow

### Script Placement Decision Tree

1. **Is it a reusable function or global constant?**
   → Document-level script (accessible to all field scripts in the PDF)
2. **Does it need privileged file-system or app-level access?**
   → Folder-level script (`.js` in JavaScripts folder) with `app.trustedFunction`
3. **Does it respond to user interaction with a specific field?**
   → Field event script (Calculate, Validate, Format, Keystroke, Mouse Up, etc.)
4. **Does it need to run when a page is displayed/left?**
   → Page Open/Close action
5. **Does it need to run when the document opens?**
   → Document-level script (auto-executes) or Doc/Open event
6. **Does it need to run on document save/print/close?**
   → Doc/WillSave, Doc/DidSave, Doc/WillPrint, Doc/DidPrint, Doc/WillClose

### Testing Checklist

Before deploying any PDF form with JavaScript:

- [ ] Test in **Acrobat Pro DC** — full functionality
- [ ] Test in **Adobe Reader DC** — verify Reader-compatible features work
- [ ] Test with **Reader Extended rights** if form requires save/export/sign
- [ ] Verify all **Calculate events** fire in correct order
- [ ] Verify all **Validate events** properly reject invalid input
- [ ] Verify all **Keystroke filters** allow valid input and block invalid
- [ ] Test **conditional visibility** toggles all field groups correctly
- [ ] Test **form submission** (submitForm, mailDoc, mailForm)
- [ ] Test **resetForm** resets only intended fields
- [ ] Test **printing** — verify noPrint/noView display settings
- [ ] Remove or disable `console.println` debug output
- [ ] Verify no `NotAllowedError` exceptions in Reader context
- [ ] Check `console.show()` — confirm no unexpected errors logged

### Common Pitfalls to Avoid

- Using `==` instead of `===` for value comparison (Acrobat JS is ES3-based)
- Forgetting that `field.value` returns a string for text fields — always
  convert with `Number()` before arithmetic
- Placing calculation logic in Mouse Up events (breaks when tabbing)
- Not handling the case where `this.getField()` returns null
- Using `this.resetForm()` without field array (resets entire form)
- Forgetting `this.delay = true/false` when batch-updating fields
- Not checking `event.willCommit` in Keystroke events (fires per-key AND
  on commit)
- Assuming `app.setTimeOut` accepts a function reference (it requires a string)
- Not wrapping privileged operations in `app.trustedFunction`

## Governance

This constitution is the authoritative reference for all PDF JavaScript form
development in this project. All scripts, reviews, and implementations MUST
comply with these principles.

**Amendment procedure**:
1. Propose change with rationale and affected principle(s)
2. Document impact on existing PDF forms and scripts
3. Update constitution version per semantic versioning
4. Propagate changes to dependent templates and documentation

**Versioning policy**:
- MAJOR: Principle removal, redefinition, or backward-incompatible change
- MINOR: New principle added, existing principle materially expanded
- PATCH: Clarification, wording fix, example update

**Compliance review**:
- All PDF JavaScript code MUST be reviewed against this constitution
- New form scripts MUST follow the Script Placement Decision Tree
- All field naming MUST use hierarchical dot notation
- All event scripts MUST use the correct event type per Principle III

**Reference sources**:
- Adobe Acrobat DC SDK — JavaScript for Acrobat API Reference (779 pages)
- Adobe Acrobat SDK — Developing Acrobat Applications Using JavaScript
- Adobe Security documentation for JavaScript controls

**Version**: 1.0.0 | **Ratified**: 2026-03-02 | **Last Amended**: 2026-03-02
