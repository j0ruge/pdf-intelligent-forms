# PDF Intelligent Forms — Acrobat JavaScript Skill

**Version**: 1.0.0 | **ES Target**: ECMAScript 5 (Acrobat DC) | **Compatibility**: Acrobat DC / Reader DC (JS >= 8.0)

> A comprehensive Claude Code skill for generating, auditing, testing, and modernizing Acrobat JavaScript in PDF intelligent forms. Self-contained — no external dependencies.

## Installation

Copy this file to `.claude/commands/pdf-forms.md` in any project. That's it.

---

## 1. HEADER & INVOCATION

### Trigger Patterns

This skill activates when a developer's request matches any of these intent categories:

| Capability | Trigger Intents | Section |
|------------|----------------|---------|
| **Generate** | create, generate, write, add, build, set up, make — form scripts | §3 Code Generation |
| **Audit** | audit, review, check, analyze, inspect, validate — existing form JS | §4 Audit Engine |
| **Test** | test, verify, benchmark, validate — form behavior | §5 Test Generation |
| **Modernize** | update, modernize, refactor, migrate, upgrade — legacy forms | §6 Modernization |
| **Review** | review, improve, fix — developer-provided code snippets | §4 + §7 combined |

### Capability Router

When processing a request:

1. **Identify the capability** from the trigger intent above
2. **Extract parameters**: field names, behavior description, target viewer (DC default, XI if requested)
3. **Route to the correct section** for patterns and knowledge
4. **Apply all quality standards** (below) to every output automatically
5. **Include placement instructions** — which event tab, which script location
6. **Cite best practice IDs** (§7) in educational comments where relevant
7. **Proactively redirect** if the developer requests logic in the wrong event type (explain why, cite EVT-XX rule, generate for correct event)

### Best Practices Enforcement

When **generating ANY code** (Generate or Modernize capability), the skill MUST:

1. **Include educational comments citing relevant best practice IDs** — e.g., `// Null-check required (ERR-01)` or `// Cache field ref for loop performance (PERF-01)`
2. **Proactively redirect wrong event types** — if the developer requests calculation logic in MouseUp, explain why Calculate is correct (EVT-01), cite the event processing order (§2.2), and generate for Calculate instead
3. **Apply security best practices by default** — never embed credentials (SEC-01), use HTTPS for submissions (SEC-04), wrap privileged ops in trustedFunction with try/finally (SEC-02, SEC-03)
4. **Apply performance patterns by default** — cache getField references (PERF-01), use `this.delay` for batch updates (PERF-02), suspend calculations for bulk value changes (PERF-03), recommend master calc pattern for large forms (PERF-04)
5. **Apply code quality standards by default** — declare all variables (CODE-01), use named constants for display (CODE-02), use `color.equal()` for comparisons (CODE-03), use hierarchical field names in examples (CODE-07)
6. **Apply accessibility pairing** — every visual state change (color) MUST be paired with a text cue (A11Y-02, A11Y-03): tooltip update, app.alert, or both
7. **Apply error handling by default** — null-check every getField (ERR-01), try/catch for complex ops (ERR-02), handle NaN (ERR-05), try/finally for delay restoration (ERR-04)

When **reviewing existing code** (Review or Audit capability), the skill MUST:

1. **Cite specific violated rule IDs** — e.g., "Violation: EVT-01 — calculation logic found in MouseUp event"
2. **Provide corrected alternative** — show the fix with the code moved to the correct event/pattern
3. **Prioritize findings by severity** — Critical > High > Medium > Low
4. **Group findings by category** — Security findings together, Performance together, etc.
5. **Cross-reference between Section 4 (Audit) and Section 7 (Best Practices)** — audit rules map to best practice IDs for consistent reporting

### Output Format

Every generated script MUST include this header:

```
// ================================================
// Purpose: [what this script does]
// Event: [Calculate | Validate | Keystroke | Format | MouseUp | ...]
// Placement: [which field → which event tab in Properties]
// Privilege: [Non-privileged | Document-level | Folder-level]
// Dependencies: [other scripts required, or "None"]
// ================================================
```

### Output Quality Standards

Every output from this skill MUST:

1. **Be valid Acrobat JavaScript** — ES5 for DC (default), ES3 for XI (opt-in)
2. **Include placement instructions** — which event to assign the script to
3. **Include educational comments** — explaining WHY each pattern is used
4. **Null-check every `this.getField()`** — `var f = this.getField("X"); if (f) { ... }`
5. **Include error handling** — `try/catch` for complex or privileged operations
6. **Use named constants** — `display.visible` not `0`, `color.red` not `["RGB",1,0,0]`
7. **Use hierarchical field naming** — `Order.Line.0.Qty` not `txtItem1Qty`
8. **Document privilege level** — in the script header comment
9. **Be Reader-compatible** — for non-privileged ops; include `app.viewerType` check otherwise
10. **Use ISO/International locale by default** — `yyyy-mm-dd`, period decimal (sepStyle=2), no currency symbol; overridable per request
11. **Be in English** — all comments, reports, explanations

### Version Targeting

| Target | ES Level | When Selected |
|--------|----------|---------------|
| **Acrobat DC** (default) | ES5 | `forEach`, `map`, `filter`, `const`, `let` allowed |
| **Acrobat XI** (opt-in) | ES3 | `var` only, `for` loops only, no array methods |

To request XI compatibility, the developer says "target Acrobat XI" or "ES3 mode" or "legacy compatible".

### Error Handling Table

| Developer Request | Skill Response |
|-------------------|---------------|
| XFA pattern or `xfa.resolveNode()` | **Refuse.** Explain AcroForms-only policy (Principle I). Offer AcroForms equivalent. |
| ES6+ syntax (arrow functions, template literals, class, Promise, async/await, destructuring) | **Explain** ES5 limitation. Generate ES5-compatible alternative. |
| Logic in wrong event type (e.g., "calculate in button click") | **Explain** correct event, cite event processing order (§2.2). Generate for correct event. |
| Reader + privileged operation (e.g., "exportAsFDF in Reader") | **Explain** Reader restriction. Offer fallback (`mailForm`, `submitForm`). Suggest Reader Extension rights. |
| Deprecated API (e.g., ADBC, Doc.nocache) | **Flag** deprecation. Provide modern replacement from §6.1. Cite removal version. |
| Field names with spaces or special chars | **Warn** about naming issues. Suggest hierarchical alternative. Generate code using `this.getField("name with space")` quoted syntax. |
| Script exceeding 32KB limit | **Warn** about size limit. Suggest splitting into document-level functions called from field events. |

---

## 2. KNOWLEDGE BASE

### 2.1 Acrobat JS API Reference

#### Quick Reference Table

| Object | Access Pattern | Privilege | Reader | Key Members |
|--------|---------------|-----------|--------|-------------|
| `Doc` (`this`) | `this` in any script | All (some methods restricted) | Full | `getField`, `numFields`, `numPages`, `submitForm`, `mailDoc`, `resetForm`, `calculateNow`, `exportAsFDF`, `addField`, `getTemplate`, `getOCGs`, `print`, `saveAs`, `info`, `delay`, `dirty` |
| `app` | Global | Mixed | Partial | `alert`, `response`, `setTimeOut`, `clearTimeOut`, `trustedFunction`, `beginPriv`, `endPriv`, `launchURL`, `openDoc`, `viewerType`, `viewerVersion`, `formsVersion`, `platform`, `language`, `thermometer` |
| `event` | Global in event handlers | All | Full | `value`, `target`, `targetName`, `name`, `type`, `change`, `rc`, `willCommit`, `selStart`, `selEnd`, `source`, `commitKey` |
| `Field` | `this.getField("name")` | All (some methods restricted) | Full | `value`, `valueAsString`, `type`, `name`, `display`, `readonly`, `required`, `fillColor`, `strokeColor`, `textColor`, `userName`, `calcOrderIndex`, `setFocus`, `setAction`, `getArray`, `setItems`, `clearItems`, `checkThisBox`, `isBoxChecked`, `buttonSetCaption`, `signatureSign` |
| `util` | Global | All | Full | `printf`, `printd`, `scand`, `printx`, `crackURL` |
| `color` | Global | All | Full | `transparent`, `black`, `white`, `red`, `green`, `blue`, `yellow`, `cyan`, `magenta`, `gray`, `ltGray`, `dkGray`, `convert`, `equal` |
| `console` | Global | All | Partial* | `println`, `show`, `hide`, `clear` |
| `global` | Global | All | Full | `setPersistent`, `subscribe`, arbitrary named properties |
| `identity` | Global | All | Full | `name`, `email`, `corporation`, `loginName` |
| `Bookmark` | `this.bookmarkRoot` | All | Partial | `name`, `children`, `execute`, `createChild` |
| `Annotation` | `this.getAnnot(nPage, cName)` | All | Partial | `contents`, `author`, `rect`, `type`, `fillColor` |
| `OCG` | `this.getOCGs()` | All | Partial | `name`, `state`, `initState`, `locked` |
| `security` | Global | Privileged | None | `getHandler`, `chooseSecurityPolicy` |
| `search` | Global | All | Partial | `query`, `addIndex`, `matchCase` |
| `spell` | Global | All | None | `checkWord`, `checkText` |
| `Report` | `new Report()` | Privileged | None | `writeText`, `open`, `save`, `mail` |
| `SOAP`/`Net.HTTP` | Global / `new Net.HTTP()` | Privileged | None | `connect`, `request`, `response` |
| `Thermometer` | `app.thermometer` | All | Full | `begin`, `end`, `value`, `text`, `duration`, `cancelled` |
| `Template` | `this.getTemplate("name")` | All | None | `spawn`, `hidden`, `name` |
| `FDF` | `this.exportAsFDF()` | Privileged | None | `addEmbeddedFile`, `save`, `mail` |
| `Data` | `this.dataObjects[i]` | All | Partial | `name`, `size`, `MIMEType`, `path` |

\* `console.println()` works in Reader DC but the console has no default shortcut. Never use console for end-user feedback.

#### Doc / `this` — Current PDF Document

The primary gateway for all field access, page navigation, and document operations. `this` always refers to the Doc object in document-level and field-level scripts.

**Key properties**: `numFields` (total fields), `numPages`, `pageNum` (writable — navigate), `delay` (batch rendering), `dirty` (unsaved changes), `info` (metadata: title, author, subject), `URL`, `path`

**Key methods**:

| Method | Privilege | Description |
|--------|-----------|-------------|
| `getField(cName)` | All | Returns Field or `null` — ALWAYS null-check |
| `getNthFieldName(n)` | All | Field name at index n (0-based) |
| `resetForm(aFields)` | All | Reset fields to defaults; MUST pass field array |
| `calculateNow()` | All | Force recalculation outside normal event flow |
| `submitForm(oArgs)` | All | Submit form data — Reader-compatible |
| `mailForm(oArgs)` / `mailDoc(oArgs)` | All | Email form/document — Reader-compatible with `bUI:true` |
| `exportAsFDF(oArgs)` / `exportAsXFDF()` | Privileged | Export field data to file |
| `saveAs(cPath)` | Privileged | Save document to path |
| `addField(cName, cType, nPage, oCoords)` | Acrobat Pro only | Create field dynamically |
| `removeField(cName)` | Acrobat Pro only | Delete a field |
| `getTemplate(cName)` | All | Get Template object for page spawning |
| `getOCGs(nPage)` | All | Get OCG (layer) objects |
| `print(oArgs)` | All | Print the document |

```javascript
// Batch update pattern
this.delay = true;
try {
    this.getField("Section.A").display = display.hidden;
    this.getField("Section.B").display = display.visible;
} finally {
    this.delay = false;  // flush all changes in one redraw
}

// Iterate all fields
for (var i = 0; i < this.numFields; i++) {
    var name = this.getNthFieldName(i);
    var f = this.getField(name);
    if (f && f.type === "text") { f.readonly = true; }
}
```

#### app — Acrobat Application

**Key properties**: `viewerType` (`"Exchange"`=Pro/Standard, `"Reader"`=Reader), `viewerVersion` (float, e.g. `20.0`), `formsVersion` (JS engine version), `platform` (`"WIN"`/`"MAC"`/`"UNIX"`), `language` (e.g. `"ENU"`), `thermometer` (progress bar)

**Key methods**:

| Method | Privilege | Description |
|--------|-----------|-------------|
| `alert(cMsg, nIcon, nType, cTitle)` | All | Modal dialog; nIcon: 0=error, 1=warning, 2=question |
| `response(cQuestion, cTitle, cDefault)` | All | Text input dialog; returns string or `null` |
| `setTimeOut(cExpr, nMs)` | All | Deferred exec — **string argument only** |
| `clearTimeOut(nID)` | All | Cancel pending timeout |
| `launchURL(cURL, bNewFrame)` | All | Open URL in browser |
| `trustedFunction(oFunc)` | Folder-level | Wrap function for elevated privilege |
| `beginPriv()` / `endPriv()` | Inside trusted | Privilege block — always pair |
| `openDoc(cPath)` | Privileged | Open another PDF |

```javascript
// Viewer detection
if (app.viewerType === "Exchange") {
    this.exportAsFDF({ bAllFields: true });
} else {
    app.alert("Export requires Acrobat. Use email instead.", 1);
}

// Feature detection
if (typeof app.formsVersion !== "undefined" && app.formsVersion >= 8.0) {
    // DC-era features available
}
```

#### event — Current Event Context

Injected into every event handler. Properties vary by event type — see §2.2 for full matrix.

| Property | Writable | Key Events | Description |
|----------|----------|-----------|-------------|
| `value` | Yes | Calculate, Format, Keystroke | Current/computed value |
| `rc` | Yes | Validate, Keystroke | `false` to reject |
| `change` | No | Keystroke | Character(s) being typed |
| `willCommit` | No | Keystroke | `true` on final commit |
| `target` | No | All | Field object reference |
| `targetName` | No | All | Field name string |
| `name` | No | All | Event name (`"Calculate"`, etc.) |

```javascript
// Calculate: set derived value
event.value = Number(this.getField("Qty").value) * Number(this.getField("Price").value);

// Validate: reject invalid
if (Number(event.value) < 0) { event.rc = false; app.alert("Must be positive."); }

// Keystroke: guard final commit
if (event.willCommit && isNaN(Number(event.value))) {
    event.rc = false; app.alert("Enter a valid number.");
}
```

#### Supporting Objects

**`global`** — Cross-session persistent storage. Set arbitrary properties; call `global.setPersistent("key", true)` to survive restarts.

```javascript
global.lastDept = "ENG";
global.setPersistent("lastDept", true);
```

**`identity`** — Read-only user info: `name`, `email`, `corporation`, `loginName`. Pre-populate author fields.

**`Template`** — Page spawning: `this.getTemplate("tmpl").spawn({nPage, bRename: true})`. With `bRename=true`, spawned fields get `P<n>.` prefix for uniqueness.

**`OCG`** — Layers: `this.getOCGs()` returns array. Toggle with `ocg.state = true/false`. Read `ocg.name` to identify.

**`Thermometer`** — Progress bar for long ops: `app.thermometer.begin()` ... `therm.end()` in `finally`.

**`security`** — Digital signature handlers. `security.getHandler("Adobe.PPKLite")`. Privileged-only.

**`Bookmark`** — Document outline via `this.bookmarkRoot.children[]`. Navigate with `bookmark.execute()`.

**`Annotation`** — PDF annotations via `this.getAnnot(nPage, cName)`. Set `contents`, `fillColor`.

**`Report`** — Generate PDF from script (privileged): `new Report()`, `writeText()`, `save()`.

**`SOAP`/`Net.HTTP`** — Web services (privileged, synchronous). `SOAP.connect(url)`, `Net.HTTP.request()`.

### 2.2 Event Architecture

#### Event Processing Order

Every field interaction triggers a deterministic sequence of 11 events:

```
1.  MouseEnter         — pointer enters field boundary
2.  MouseDown          — mouse button pressed
3.  Focus              — field receives input focus
4.  Keystroke          — fires once PER KEY as the user types
5.  Keystroke          — fires ONCE more with willCommit=true on Tab/Enter/click-away
6.  Validate           — accept or reject the committed value (event.rc)
7.  Calculate          — ALL fields with a Calculate script fire in calc-order
                         (entire form, not just this field)
8.  Format             — transform the stored value for display only
9.  Blur               — field loses input focus
10. MouseUp            — mouse button released
11. MouseExit          — pointer leaves field boundary
```

**Critical**: Calculate (step 7) runs for EVERY field that has a Calculate script, in `calcOrderIndex` order — a change to one field can recalculate dozens of derived fields. Never place side-effects in Calculate beyond setting `event.value`.

#### Event Purpose Matrix

| Event | Scope | Correct Purpose | `event.rc` Meaningful? |
|-------|-------|-----------------|------------------------|
| `Calculate` | Form-wide | Derive value from other fields; assign `event.value` | No |
| `Validate` | Field | Accept/reject input; `event.rc = false` to reject | YES |
| `Format` | Field | Transform stored value for display (currency, date mask) | No |
| `Keystroke` | Field | Filter characters per-key; final validation at `willCommit` | YES |
| `MouseUp` | Field/Button | Trigger actions: submit, navigate, toggle visibility | No |
| `Focus` | Field | Visual highlight; show contextual help | No |
| `Blur` | Field | Remove highlight; hide help text | No |
| `PageOpen` | Page | Initialize page-specific UI state | No |
| `PageClose` | Page | Clean up page-specific state | No |
| `DocOpen` | Document | Initialize globals; check viewer type; set defaults | No |
| `WillSave`/`DidSave` | Document | Pre/post-save hooks (validate, stamp, lock) | No |
| `WillPrint`/`DidPrint` | Document | Show/hide print-only fields | No |
| `WillClose` | Document | Final cleanup; warn on unsaved changes | No |

#### Available Properties by Event

| `event` Property | Calculate | Validate | Format | Keystroke | MouseUp | Focus/Blur |
|-----------------|-----------|----------|--------|-----------|---------|------------|
| `event.value` | R/W — set computed result | R/W — committed value | R/W — display string | R/W — current value | R | R |
| `event.rc` | — | W — `false` to reject | — | W — `false` to reject | — | — |
| `event.change` | — | — | — | R — character(s) typed | — | — |
| `event.willCommit` | — | — | — | R — `true` on final commit | — | — |
| `event.target` | R — Field object | R — Field object | R — Field object | R — Field object | R — Field object | R — Field object |
| `event.targetName` | R — field name | R — field name | R — field name | R — field name | R — field name | R — field name |
| `event.selStart/End` | — | — | — | R — selection range | — | — |
| `event.commitKey` | — | R — 0=tab, 1=enter | — | R — commit mechanism | — | — |

#### Anti-Patterns

| Anti-Pattern | Wrong Event | Why It Is Wrong | Correct Placement |
|--------------|-------------|-----------------|-------------------|
| Calculation logic | `MouseUp` | Does not fire when user tabs; value goes stale | `Calculate` |
| `app.alert` or `event.rc = false` | `Calculate` | Calculate fires for every calc-order field on every change | `Validate` |
| Setting `field.value` directly | `Calculate` | Triggers another Calculate cycle → infinite recursion | Use `event.value` |
| Validation without `willCommit` guard | `Keystroke` | Fires per-key; partial input always appears invalid | Wrap in `if (event.willCommit)` |
| `this.submitForm()` | `Calculate`/`Validate` | Fires automatically during editing without user intent | `MouseUp` on Submit button |
| Visibility toggle | `Calculate` | Runs for all calc-order fields unpredictably | `MouseUp` on controlling field |
| Form initialization | `Calculate` | Resets values on every recalculation cycle | `DocOpen` or document-level auto-execute |

#### Critical Rules

**Rule 1: Always set `event.value`, never `field.value`, inside Calculate.**

```javascript
// Calculate event on "Order.Total"
var qty   = Number(this.getField("Order.Qty").value);
var price = Number(this.getField("Order.Price").value);
// WHY event.value: avoids retriggering the Calculate cycle
event.value = qty * price;
```

**Rule 2: Always guard final-value logic in Keystroke with `event.willCommit`.**

```javascript
// Keystroke event on "Invoice.Amount"
if (event.willCommit) {
    var amount = Number(event.value);
    if (amount < 0) {
        event.rc = false;
        app.alert("Amount cannot be negative.");
    }
}
```

**Rule 3: Calculate fires for ALL calc-order fields — design accordingly.**

```javascript
// Calculate event on "Summary.SubTotal"
var lines = ["Line1.Amount", "Line2.Amount", "Line3.Amount"];
var total = 0;
for (var i = 0; i < lines.length; i++) {
    var f = this.getField(lines[i]);
    if (f) { total += Number(f.value); }
}
event.value = total;
```

**Rule 4: Use `event.rc = false` to reject in Validate, never in Calculate or Format.**

```javascript
// Validate event on "Employee.StartDate"
var d = util.scand("mm/dd/yyyy", event.value);
if (d === null) {
    event.rc = false;
    app.alert("Enter a date in mm/dd/yyyy format.");
}
```

**Rule 5: Use `this.calculateNow()` when programmatic value changes need to trigger recalculation.**

```javascript
// MouseUp event on "Btn.ApplyDiscount"
this.delay = true;
var discount = this.getField("Discount.Pct");
if (discount) {
    discount.value = "10";
    this.calculateNow();
}
this.delay = false;
```

### 2.3 Security Model

#### Privilege Hierarchy

| Rank | Context | Privileged? | Script Location |
|------|---------|-------------|-----------------|
| 1 | Folder-level script | Yes | `%AppData%\Adobe\Acrobat\DC\JavaScripts\` |
| 2 | Console (Ctrl+J) | Yes | Interactive console session |
| 3 | Batch / Action sequence | Yes | Acrobat Action Wizard |
| 4 | Certified document script | Partial | Embedded in PDF with trusted certificate |
| 5 | Document-level script | No | Document Properties → JavaScript |
| 6 | Field-level event script | No | Field Properties → event tabs |

Ranks 5–6 are where virtually all form logic lives. They cannot call restricted methods unless delegated to a `trustedFunction` defined in a rank-1 folder-level script.

#### Restricted Methods

| Method | Min Privilege | Reader Support |
|--------|--------------|----------------|
| `doc.saveAs()` | Folder-level | No (requires save rights) |
| `doc.exportAsFDF()` / `exportAsXFDF()` | Folder-level | No (requires form rights) |
| `this.mailDoc({bUI: false})` | Folder-level | Partial |
| `this.addField()` / `removeField()` | Folder-level | No (Acrobat Pro only) |
| `this.extractPages()` / `deletePages()` | Folder-level | No |
| `app.openDoc()` / `app.newDoc()` | Folder-level | No |
| `this.importAnFDF()` / `importAnXFDF()` | Folder-level | Partial |
| `this.print({bUI: false})` | Folder-level | Partial |

#### trustedFunction Pattern

`app.trustedFunction` MUST be defined in a folder-level script — definitions in document-level scripts are silently ignored. Every `beginPriv()` MUST be paired with `endPriv()`, including error paths.

```javascript
// FILE: %AppData%\Adobe\Acrobat\DC\JavaScripts\trustedOps.js
// PRIVILEGE: Folder-level (rank 1)

app.ExportFormAsFDF = app.trustedFunction(function(cPath) {
    if (!cPath || typeof cPath !== "string") {
        app.alert("ExportFormAsFDF: invalid path.", 1);
        return;
    }
    app.beginPriv();
    try {
        this.exportAsFDF({ cPath: cPath });
    } catch (e) {
        app.alert("FDF export failed: " + e.message, 1);
        console.println("ExportFormAsFDF ERROR: " + e.message);
    } finally {
        app.endPriv();  // ALWAYS called — even on exception
    }
});
```

Calling from a field-level Mouse Up script (rank 6):

```javascript
// Field: Submit.Button — Mouse Up event
if (typeof app.ExportFormAsFDF === "function") {
    app.ExportFormAsFDF("/C/FormArchive/submission.fdf");
} else {
    app.alert("Export not available. Folder-level scripts not installed.", 1);
}
```

#### Folder-Level Scripts

| Product | Path |
|---------|------|
| Acrobat DC / Reader DC | `%AppData%\Adobe\Acrobat\DC\JavaScripts\` |
| Acrobat XI / Reader XI | `%AppData%\Adobe\Acrobat\11.0\JavaScripts\` |
| Mac OS (all DC) | `~/Library/Application Support/Adobe/Acrobat/DC/JavaScripts/` |

Rules: file MUST have `.js` extension, no spaces in filename, changes require Acrobat restart, MUST NOT store credentials in these files (plain text on disk).

#### NotAllowedError Handling

When a restricted method is called from non-privileged context, Acrobat throws `NotAllowedError`. Always check `e.name === "NotAllowedError"` — the error message varies across versions.

```javascript
function SaveWithFallback(cPath) {
    if (typeof app.SaveFormAs === "function") {
        app.SaveFormAs(cPath);
        return;
    }
    try {
        this.saveAs(cPath);
    } catch (e) {
        if (e.name === "NotAllowedError") {
            app.alert(
                "This action requires elevated privileges.\n"
                + "Install support scripts in: %AppData%\\Adobe\\Acrobat\\DC\\JavaScripts\\",
                1, 0, "Privilege Required"
            );
        } else {
            app.alert("Save failed: " + e.message, 1);
            console.println("ERROR: " + e.message + " at " + e.fileName + ":" + e.lineNumber);
        }
    }
}
```

#### Certified Document Trust

Certified PDFs execute at rank 4 (semi-privileged). Trust levels: 1=no changes, 2=form fill+sign, 3=annotations+fill+sign. Certified trust is end-user-configurable — scripts MUST NOT assume it is active. Always use `trustedFunction` + folder-level scripts for operations requiring guaranteed privilege.

### 2.4 Field Type Reference

#### Quick Reference

| Type | `field.type` | Primary Use | Stores |
|------|-------------|-------------|--------|
| Text | `"text"` | Free-form input, numbers, dates | String |
| Checkbox | `"checkbox"` | Binary toggle, multi-select | Export value or `"Off"` |
| Radio | `"radiobutton"` | Mutually exclusive group | Export value of selected |
| Combo Box | `"combobox"` | Single-select dropdown | Selected item string |
| List Box | `"listbox"` | Scrollable list (single/multi) | Selected item string(s) |
| Button | `"button"` | Trigger actions | N/A (no persistent value) |
| Signature | `"signature"` | Digital signature | Signature data |

#### Common Properties (all field types)

```javascript
var f = this.getField("MyField");
if (!f) { return; }  // ALWAYS null-check

f.name;           // string — fully qualified name (read-only)
f.type;           // string — type identifier (read-only)
f.value;          // current value (string for text fields — Number() before arithmetic)
f.defaultValue;   // value after resetForm()
f.valueAsString;  // display-formatted value (read-only)
f.display;        // display.visible (0), display.hidden (1), display.noPrint (2), display.noView (3)
f.readonly;       // boolean
f.required;       // boolean
f.fillColor;      // color array — background
f.strokeColor;    // color array — border
f.textColor;      // color array — text
f.textSize;       // number — font size (0 = auto)
f.alignment;      // 0=left, 1=center, 2=right
f.userName;       // tooltip — CRITICAL for accessibility (screen readers)
f.calcOrderIndex; // position in calculation order
f.page;           // 0-indexed page number
f.rect;           // [x1, y1, x2, y2] bounding rectangle
```

#### Text Fields (`"text"`)

**Specific properties**: `multiline`, `charLimit`, `password`, `comb`, `richText`, `doNotSpellCheck`

```javascript
// Validate event: required non-empty
if (event.value === "") {
    app.alert("This field is required.", 1);
    event.rc = false;
}

// Calculate event: numeric with NaN handling
var fQty = this.getField("Order.Qty");
var fPrice = this.getField("Order.UnitPrice");
if (fQty && fPrice) {
    var qty = Number(fQty.value);
    var price = Number(fPrice.value);
    event.value = (isNaN(qty) || isNaN(price)) ? "" : qty * price;
}
```

**Accessibility**: Set `userName` to a descriptive label. For password fields, include constraints in tooltip.

#### Checkbox Fields (`"checkbox"`)

**Key methods**: `isBoxChecked(nWidget)`, `checkThisBox(nWidget, bChecked)`

`field.value` returns the export value when checked, or `"Off"` when unchecked.

```javascript
// Read checkbox state
var f = this.getField("Consent.AcceptTerms");
if (f && f.isBoxChecked(0)) {
    // Checked — proceed
}

// Programmatic check/uncheck
f.checkThisBox(0, true);   // check
f.checkThisBox(0, false);  // uncheck

// Multi-widget group iteration
var widgets = this.getField("Skills").getArray();
for (var i = 0; i < widgets.length; i++) {
    if (this.getField("Skills").isBoxChecked(i)) {
        console.println("Checked: " + widgets[i].value);
    }
}
```

**Accessibility**: Export values should be human-readable (`"Agreed"`, not `"1"`). Set `userName` to describe what checking means.

#### Radio Button Fields (`"radiobutton"`)

All widgets sharing the same `field.name` form a mutually exclusive group. `field.value` holds the export value of the selected widget, or `"Off"` if none selected.

**Key property**: `radiosInUnison` — when `true`, widgets with the same export value check together.

```javascript
// Read selected option
var f = this.getField("Payment.Method");
if (f && f.value !== "Off") {
    // Show conditional section based on selection
    this.delay = true;
    this.getField("Payment.CardSection").display =
        (f.value === "CreditCard") ? display.visible : display.hidden;
    this.getField("Payment.BankSection").display =
        (f.value === "BankTransfer") ? display.visible : display.hidden;
    this.delay = false;
}
```

**Accessibility**: Export values must be meaningful strings. Ensure sequential tab order across widgets.

#### Combo Box Fields (`"combobox"`)

**Key methods**: `setItems(aItems)`, `clearItems()`, `insertItemAt()`, `deleteItemAt()`, `getItemAt(nIdx, bExport)`
**Key property**: `editable` (allows custom typed value), `numItems`

```javascript
// Cascading dropdown — Keystroke event on parent field
if (event.willCommit) {
    var fChild = this.getField("Address.City");
    if (fChild) {
        fChild.clearItems();
        var items = CITY_MAP[event.value];  // document-level data object
        if (items) { fChild.setItems(items); }
        else { fChild.setItems([["-- Select Parent First --", ""]]); }
        fChild.value = "";
    }
}
```

**Accessibility**: Always include a blank/instructional first item. Set `userName` to describe the choice.

#### List Box Fields (`"listbox"`)

**Key properties**: `currentValueIndices` (array for multi-select), `multipleSelection`

```javascript
// Multi-select: read all selected
var f = this.getField("Report.Columns");
if (f && f.multipleSelection) {
    var indices = f.currentValueIndices;
    if (typeof indices === "number") { indices = [indices]; }
    for (var i = 0; i < indices.length; i++) {
        console.println(f.getItemAt(indices[i], true));  // export value
    }
}
```

**Accessibility**: Tooltip MUST explain Ctrl+click for multi-select. Ensure list box is tall enough to show 4–5 items.

#### Button Fields (`"button"`)

**Key methods**: `buttonSetCaption(cCaption, nFace)` (0=normal, 1=down, 2=rollover), `buttonImportIcon()`
**Key property**: `highlight` (`"none"`, `"push"`, `"outline"`, `"invert"`)

Buttons do not store values and are excluded from form submissions. Primary event: Mouse Up.

```javascript
// Submit button with pre-validation
var required = ["Name.First", "Name.Last", "Contact.Email"];
var allFilled = true;
this.delay = true;
for (var i = 0; i < required.length; i++) {
    var f = this.getField(required[i]);
    if (!f) { continue; }
    if (f.value === "") {
        f.fillColor = ["RGB", 1, 0.9, 0.9];
        allFilled = false;
    } else {
        f.fillColor = color.transparent;
    }
}
this.delay = false;
if (!allFilled) { app.alert("Complete all required fields.", 1); return; }
this.submitForm({ cURL: "https://example.com/submit", cSubmitAs: "XFDF" });
```

**Accessibility**: `userName` MUST describe the action. Use `highlight: "push"` for visual press feedback.

#### Signature Fields (`"signature"`)

**Key methods**: `signatureSign(oSig)`, `signatureValidate()`, `signatureInfo()`, `signatureClear()`

`signatureSign()` is security-restricted — requires `app.trustedFunction` in a folder-level script. In Reader, signing requires "Reader Extended" signature rights.

```javascript
// Check signature status
var fSig = this.getField("Signature.Applicant");
if (fSig && fSig.value !== "") {
    var info = fSig.signatureInfo();
    console.println("Signed by: " + info.name + " on " + info.date);
}

// Reader check before signing
if (app.viewerType === "Reader") {
    app.alert("Signing in Reader requires extended rights. Contact form author.", 1);
    return;
}
```

**Accessibility**: `userName` must describe what is being authorized. Pair with visible label explaining the commitment.

### 2.5 Formatting Utilities

> All data formatting MUST use the Acrobat `util` object and built-in AF* functions. No manual string manipulation for dates, numbers, or masks when a built-in function exists.

#### AF* Function Reference

AF* functions are globally available. Every Format function has a paired Keystroke counterpart — **always deploy both together**.

##### AFNumber_Format / AFNumber_Keystroke

```
AFNumber_Format(nDec, sepStyle, negStyle, currStyle, strCurrency, bCurrencyPrepend)
AFNumber_Keystroke(nDec, sepStyle, negStyle, currStyle, strCurrency, bCurrencyPrepend)
```

| Parameter | Type | Description |
|---|---|---|
| `nDec` | int | Decimal places (0–20) |
| `sepStyle` | int | 0=`1,234.56` (US), 1=`1.234,56` (BR/EU), **2=`1234.56` (ISO DEFAULT)**, 3=`1234,56` |
| `negStyle` | int | 0=`-123`, 1=`(123)`, 2=`123-`, 3=`(123)` red |
| `currStyle` | int | Pass 0 (reserved) |
| `strCurrency` | string | Currency symbol (`"$"`, `"R$"`, `"€"`, `""` = none) |
| `bCurrencyPrepend` | bool | `true` = symbol before number |

##### AFDate_FormatEx / AFDate_KeystrokeEx

```
AFDate_FormatEx(cFormat)    AFDate_KeystrokeEx(cFormat)
```

**Common format strings**: `"yyyy-mm-dd"` (ISO DEFAULT), `"mm/dd/yyyy"` (US), `"dd/mm/yyyy"` (BR/UK), `"dd.mm.yyyy"` (EU), `"mmmm dd, yyyy"` (long English)

**Date tokens**: `yyyy`=4-digit year, `mm`=2-digit month, `dd`=2-digit day, `HH`=24h hours, `MM`=minutes, `ss`=seconds, `tt`=AM/PM, `mmmm`=full month name

##### AFSpecial_Format / AFSpecial_Keystroke

| psf | Format | Example |
|-----|--------|---------|
| 0 | Zip Code | `90210` |
| 1 | Zip+4 | `90210-1234` |
| 2 | Phone | `(800) 555-1234` |
| 3 | SSN | `123-45-6789` |

##### AFPercent_Format / AFPercent_Keystroke

`AFPercent_Format(nDec, sepStyle)` — value `0.75` displays as `75.00%`.

##### AFRange_Validate

`AFRange_Validate(bGreaterThan, nGreaterThan, bLessThan, nLessThan)` — place in **Validate** event.

```javascript
AFRange_Validate(true, 0, true, 100);   // 0 <= value <= 100
```

##### AFSimple_Calculate

`AFSimple_Calculate(cFunction, aFields)` — place in **Calculate** event. Functions: `"SUM"`, `"PRD"`, `"AVG"`, `"MIN"`, `"MAX"`.

```javascript
AFSimple_Calculate("SUM", ["Order.Line1.Amount", "Order.Line2.Amount", "Order.Line3.Amount"]);
```

#### util Function Reference

##### util.printf — C-style number/string formatting

`util.printf(cFormat, value, ...)`

| Specifier | Description | Example |
|---|---|---|
| `"%.2f"` | 2 decimal float | `3.14159` → `"3.14"` |
| `"%,0.2f"` | Comma-separated currency | `1234.5` → `"1,234.50"` |
| `"%05d"` | Zero-padded integer | `42` → `"00042"` |
| `"%s"` | String | `"hello"` → `"hello"` |

##### util.printd — Date to formatted string

`util.printd(cFormat, oDate)` — uses same tokens as AFDate_FormatEx.

```javascript
var d = new Date();
util.printd("yyyy-mm-dd", d);        // "2026-03-02"
util.printd("mmmm dd, yyyy", d);     // "March 02, 2026"
```

##### util.scand — String to Date (returns null on failure)

`util.scand(cFormat, cString)` — **ALWAYS null-check the return value**.

```javascript
var d = util.scand("yyyy-mm-dd", raw);
if (d === null) {
    app.alert("Invalid date. Use yyyy-mm-dd format.");
    event.rc = false;
}
```

##### util.printx — Mask formatting

`util.printx(cMask, cValue)` — mask chars: `9`=digit, `A`=alpha, `O`=alphanumeric, `X`=any, `?`=optional.

```javascript
util.printx("(999) 999-9999", "8005551234");   // "(800) 555-1234"
util.printx("999-99-9999", "123456789");        // "123-45-6789"
```

#### Default Locale (ISO/International)

| Setting | Default | Rationale |
|---------|---------|-----------|
| Date format | `"yyyy-mm-dd"` | ISO 8601 — universally unambiguous |
| `sepStyle` | `2` | No thousands separator, period decimal |
| Currency | `""` (none) | Locale-neutral |
| `negStyle` | `0` | Minus sign prefix |

#### Locale Override Quick Reference

| Locale | Date | sepStyle | Currency | Prepend | Example |
|--------|------|----------|----------|---------|---------|
| **ISO (default)** | `"yyyy-mm-dd"` | 2 | `""` | true | `1234.56` |
| **US** | `"mm/dd/yyyy"` | 0 | `"$"` | true | `$1,234.56` |
| **Brazilian** | `"dd/mm/yyyy"` | 1 | `"R$"` | true | `R$1.234,56` |
| **European** | `"dd.mm.yyyy"` | 1 | `"€"` | false | `1.234,56€` |

```javascript
// US locale example
AFNumber_Format(2, 0, 0, 0, "$", true);      // Format event
AFNumber_Keystroke(2, 0, 0, 0, "$", true);    // Keystroke event
AFDate_FormatEx("mm/dd/yyyy");                // Format event
AFDate_KeystrokeEx("mm/dd/yyyy");             // Keystroke event
```

### 2.6 Color System

The Acrobat `color` object provides color constants, comparison, and conversion utilities. All visual feedback in AcroForms MUST use explicit color-space arrays or named `color` constants — raw CSS strings and hex codes are not valid in the Acrobat JavaScript API.

#### Color Space Formats

| Format | Syntax | Component Range | Notes |
|--------|--------|-----------------|-------|
| Transparent | `["T"]` | — | No fill; field background shows through |
| Grayscale | `["G", value]` | 0.0 (white) – 1.0 (black) | Single luminance channel |
| RGB | `["RGB", r, g, b]` | 0.0 – 1.0 each | Standard screen color space |
| CMYK | `["CMYK", c, m, y, k]` | 0.0 – 1.0 each | Print color space; all four channels required |

> Note: RGB `1.0` equals 255 in 8-bit notation. For example, pure red is `["RGB", 1, 0, 0]`, not `["RGB", 255, 0, 0]`.

#### Predefined Constants

| Constant | Color Space | Equivalent Array |
|----------|-------------|------------------|
| `color.transparent` | Transparent | `["T"]` |
| `color.black` | Grayscale | `["G", 0]` |
| `color.white` | Grayscale | `["G", 1]` |
| `color.red` | RGB | `["RGB", 1, 0, 0]` |
| `color.green` | RGB | `["RGB", 0, 1, 0]` |
| `color.blue` | RGB | `["RGB", 0, 0, 1]` |
| `color.cyan` | CMYK | `["CMYK", 1, 0, 0, 0]` |
| `color.magenta` | CMYK | `["CMYK", 0, 1, 0, 0]` |
| `color.yellow` | CMYK | `["CMYK", 0, 0, 1, 0]` |
| `color.dkGray` | Grayscale | `["G", 0.25]` |
| `color.gray` | Grayscale | `["G", 0.5]` |
| `color.ltGray` | Grayscale | `["G", 0.75]` |

#### Custom Named Colors

Project-specific colors MUST be defined as named properties on the `color` object in a document-level or folder-level script.

```javascript
// Document-level script: ColorConstants.js
// Purpose: Define project-specific color constants for all form scripts.
color.errorBg      = ["RGB", 1, 0.9, 0.9];
color.requiredBg   = ["RGB", 1, 0.9, 0.9];
color.focusBg      = ["RGB", 1, 1, 0.8];
color.successTxt   = ["RGB", 0, 0.5, 0];
color.errorBorder  = color.red;
color.readonlyBg   = color.ltGray;
```

#### color.equal() and color.convert()

**Comparison — always use `color.equal()`**. The `==` operator compares references, not values, and will always return `false` even for identical colors.

```javascript
// CORRECT — use color.equal() for comparison
var f = this.getField("Order.Status");
if (f && color.equal(f.fillColor, color.errorBg)) {
    app.alert("Please correct the highlighted field.");
}

// WRONG — never use == to compare colors
// if (f.fillColor == color.red) { ... }  // Always false
```

**Conversion — use `color.convert()`** to convert between color spaces (`"T"`, `"G"`, `"RGB"`, `"CMYK"`).

```javascript
var cmykColor = ["CMYK", 0, 1, 1, 0];
var rgbEquiv  = color.convert(cmykColor, "RGB");
```

#### Visual State Definitions

| State | fillColor | strokeColor | textColor | tooltipSuffix |
|-------|-----------|-------------|-----------|---------------|
| `error` | `["RGB", 1, 0.9, 0.9]` | `color.red` | _(inherit)_ | `" (error — please correct)"` |
| `required` | `["RGB", 1, 0.95, 0.95]` | `color.black` | _(inherit)_ | `" (required)"` |
| `readonly` | `color.ltGray` | `color.black` | `color.dkGray` | `" (read-only)"` |
| `focus` | `["RGB", 1, 1, 0.8]` | `color.black` | _(inherit)_ | _(none)_ |
| `success` | `["RGB", 0.9, 1, 0.9]` | `color.black` | `["RGB", 0, 0.5, 0]` | `" (valid)"` |

```javascript
// Document-level: centralized visual state function
function SetFieldState(fieldName, state) {
    var f = this.getField(fieldName);
    if (!f) { return; }
    if (state === "error") {
        f.fillColor = ["RGB", 1, 0.9, 0.9]; f.strokeColor = color.red;
    } else if (state === "required") {
        f.fillColor = ["RGB", 1, 0.9, 0.9]; f.strokeColor = color.red;
    } else if (state === "readonly") {
        f.fillColor = color.ltGray; f.strokeColor = color.gray; f.textColor = color.dkGray;
    } else if (state === "focus") {
        f.fillColor = ["RGB", 1, 1, 0.8]; f.strokeColor = color.blue;
    } else if (state === "success") {
        f.fillColor = color.transparent; f.strokeColor = color.gray; f.textColor = ["RGB", 0, 0.5, 0];
    } else {
        f.fillColor = color.white; f.strokeColor = color.black; f.textColor = color.black;
    }
}
```

#### Accessibility Rule

**Color MUST NEVER be the sole means of conveying information** (WCAG 2.1 SC 1.4.1). Every visual state MUST pair color with at least one additional indicator: tooltip text (`field.userName`), alert dialog (`app.alert`), or label text change.

```javascript
// CORRECT — color AND tooltip AND alert
function MarkFieldError(fieldName, message) {
    var f = this.getField(fieldName);
    if (!f) { return; }
    f.fillColor = ["RGB", 1, 0.9, 0.9];
    f.strokeColor = color.red;
    var baseTooltip = f.userName || fieldName;
    f.userName = baseTooltip + " (invalid — please correct)";
    app.alert(fieldName + ": " + message, 0);
}

// When clearing, restore the tooltip too
function ClearFieldError(fieldName) {
    var f = this.getField(fieldName);
    if (!f) { return; }
    f.fillColor = color.white;
    f.strokeColor = color.black;
    var tip = f.userName || "";
    var idx = tip.indexOf(" (invalid");
    if (idx !== -1) { f.userName = tip.substring(0, idx); }
}
```

### 2.7 Platform Constraints

#### 2.7.1 ES5 Feature Availability in Acrobat DC

Acrobat DC runs a Mozilla-derived JavaScript engine (SpiderMonkey). Not all modern JavaScript
features are available. The table below is the authoritative reference for what is safe to use.

| Feature | Safe to Use? | Notes |
|---------|-------------|-------|
| `var` | YES | All versions |
| `const`, `let` | YES (DC only) | Block-scoped. Use `var` for XI compatibility. |
| `Array.forEach()` | YES (DC only) | |
| `Array.map()` | YES (DC only) | |
| `Array.filter()` | YES (DC only) | |
| `Array.some()` | YES (DC only) | |
| `Array.every()` | YES (DC only) | |
| `Array.isArray()` | YES (DC only) | |
| `Array.indexOf()` | YES (DC only) | |
| Default parameters | YES (DC only) | `function foo(x, y) { y = y \|\| default; }` pattern preferred |
| Arrow functions `=>` | **NO** | `this` binding unreliable in Acrobat context — NEVER USE |
| Template literals `` ` `` | **NO** | Not supported. Use string concatenation. |
| `class` | **NO** | Not supported. Use function constructors. |
| `Promise`, `async/await` | **NO** | Not supported. Acrobat JS is synchronous. |
| Destructuring `{a, b}` | **NO** | Not supported. |
| Spread operator `...` | **NO** | Not supported. |
| `Symbol` | **NO** | Not supported. |
| `Map`, `Set` | **NO** | Not supported. Use plain objects/arrays. |
| `for...of` | **NO** | Not supported. Use `for` or `forEach`. |
| `Object.keys()` | YES (DC only) | |
| `JSON.parse/stringify` | YES (DC only) | |

**Rule**: When the developer requests ES6+ syntax, explain the ES5 limitation and generate
the ES5-compatible alternative. Never silently downgrade — always explain why.

**Safe default parameter pattern (all versions)**:
```javascript
// PREFERRED — works in all Acrobat versions
function formatAmount(value, decimals, prefix) {
    decimals = (decimals !== undefined) ? decimals : 2;
    prefix   = prefix || "";
    // ...
}
```

**Safe iteration pattern (DC)**:
```javascript
// forEach is safe in DC; use traditional for-loop for XI compatibility
var fields = ["Name", "Date", "Amount"];
fields.forEach(function(name) {
    var f = this.getField(name);
    if (f) { f.required = true; }
}.bind(this));  // .bind() is safe in DC; use closure variable for XI
```

**Safe iteration pattern (XI / ES3 fallback)**:
```javascript
var fields = ["Name", "Date", "Amount"];
for (var i = 0; i < fields.length; i++) {
    var f = this.getField(fields[i]);
    if (f) { f.required = true; }
}
```

---

#### 2.7.2 Script Size Limit

Acrobat enforces a **32 KB maximum** on any single JavaScript source block.

**Applies to**:
- Each field event script (Keystroke, Validate, Calculate, Format, Focus, Blur, MouseUp, etc.)
- Each document-level script (added via Tools > JavaScript > Document JavaScripts)
- Each page action script (Page Open, Page Close)

**Symptoms of exceeding the limit**: The script is silently truncated or the property dialog
refuses to save. The truncation point is not reported to the developer.

**Detection**: A script approaching or exceeding 32 KB should be flagged during audit (§4.7).

**Workaround pattern — refactor to document-level shared functions**:

```javascript
// ================================================
// Placement: Document JavaScripts → "FormUtils" (document-level)
// Keep this library under 32KB; split into FormUtils2 if needed.
// ================================================

// Shared validation helper
function validateRequired(fieldName) {
    var f = this.getField(fieldName);
    if (!f) { return false; }
    var val = f.value;
    return (val !== "" && val !== null && val !== undefined);
}

// Shared formatting helper
function applyErrorState(fieldName) {
    var f = this.getField(fieldName);
    if (!f) { return; }
    f.fillColor = color.red;
    f.strokeColor = color.red;
}

function clearErrorState(fieldName) {
    var f = this.getField(fieldName);
    if (!f) { return; }
    f.fillColor = color.white;
    f.strokeColor = color.black;
}
```

```javascript
// ================================================
// Placement: Invoice.Total → Validate event (field-level)
// One-liner call keeps field scripts under 1KB.
// ================================================
// Call the shared function from document-level — field script stays tiny.
validateInvoiceTotal(event);
```

**Size management rules**:
- Field event scripts MUST be one-liners or short delegators calling document-level functions
- Document-level scripts MUST be named logically (`FormInit`, `FormUtils`, `CalcHelpers`)
- If a document-level script approaches 30 KB, split into a second library (`FormUtils2`)
- Inline logic longer than ~50 lines in a field event is a code smell — refactor

---

#### 2.7.3 Reader Restrictions

Operations that require **Acrobat Pro DC** or **Reader Extended Rights** fail silently or throw
a `NotAllowedError` in standard Adobe Reader DC. Always check `app.viewerType` before calling
privileged methods (see §2.7.4).

| Operation | Reader DC | Reader Extended | Acrobat Pro DC |
|-----------|-----------|----------------|----------------|
| `this.getField()`, `field.value` | YES | YES | YES |
| `this.submitForm()` | YES | YES | YES |
| `this.mailForm()` | YES | YES | YES |
| `this.mailDoc({bUI: true})` | YES | YES | YES |
| `app.alert()`, `app.response()` | YES | YES | YES |
| `console.println()` | YES* | YES* | YES |
| `this.addField()` | **NO** | **NO** | YES |
| `this.removeField()` | **NO** | **NO** | YES |
| `this.saveAs()` | **NO** | YES (with rights) | YES |
| `this.exportAsFDF()` | **NO** | YES (with rights) | YES |
| `field.signatureSign()` | **NO** | YES (with rights) | YES |
| `this.extractPages()` | **NO** | **NO** | YES |
| `app.openDoc()` | **NO** | **NO** | YES |

*`console.println()` works in Reader but the JavaScript console has no default keyboard
shortcut in Reader DC. Use `console.show()` from a folder-level script to expose it during
debugging. Never rely on the console for end-user feedback.

**Reader Extended Rights** are granted by processing the PDF through Adobe LiveCycle Rights
Management or a compatible server that embeds usage rights. Common rights granted: save,
export FDF, sign. These rights are embedded in the PDF at authoring time — they cannot be
granted at runtime via JavaScript.

**Safe fallback pattern for Reader incompatibility**:
```javascript
// ================================================
// Purpose: Export form data — with Reader fallback
// Event: MouseUp (on "Export" button)
// ================================================
if (app.viewerType === "Exchange") {
    // Acrobat Pro / Standard — export as FDF
    try {
        this.exportAsFDF({ bAllFields: true });
    } catch (e) {
        app.alert("Export failed: " + e.message, 1);
    }
} else {
    // Reader — fall back to email submission
    app.alert(
        "Your PDF viewer does not support direct export.\n" +
        "The form will be submitted by email instead.",
        2  // 2 = warning icon
    );
    this.mailForm({
        bUI:    true,
        cTo:    "forms@example.com",
        cSubj:  "Form Submission"
    });
}
```

---

#### 2.7.4 Viewer Detection Pattern

Use `app.viewerType` and `app.viewerVersion` to branch behavior based on the runtime
environment. Always detect; never assume.

```javascript
// ================================================
// Purpose: Route execution by viewer type and version
// Placement: Document-level utility function or inline guard
// ================================================

// Check viewer type
if (app.viewerType === "Exchange") {
    // Acrobat Pro or Standard — full features available
} else if (app.viewerType === "Reader") {
    // Adobe Reader — limited features
    app.alert("Some features require Acrobat Pro.");
}

// Check viewer version
if (app.viewerVersion >= 11.0) {
    // Acrobat XI or later features
}

// Check forms version for feature detection
if (typeof app.formsVersion !== "undefined" && app.formsVersion >= 8.0) {
    // Forms-specific features available
}
```

**`app.viewerType` values**:

| Value | Meaning |
|-------|---------|
| `"Exchange"` | Acrobat Pro DC or Acrobat Standard DC |
| `"Reader"` | Adobe Reader DC (free) |
| `"Exchange-Pro"` | Acrobat Pro only (use for Pro-exclusive features) |

**`app.viewerVersion` notes**:
- Returns a float: `20.0` = Acrobat DC 2020, `11.0` = Acrobat XI, `10.0` = Acrobat X
- Acrobat DC (continuous track) versions start at `15.0`
- Use `>= 15.0` as the threshold for "Acrobat DC or later"

**`app.formsVersion`** is the JavaScript forms engine version (e.g., `8.0`), distinct from
the Acrobat application version. It is the recommended check for feature availability when
the exact Acrobat release version is less important than form engine capability.

---

#### 2.7.5 app.setTimeOut — String Arguments Required

Acrobat's `app.setTimeOut` is NOT the browser `window.setTimeout`. It requires the callback
to be passed as a **string** (an expression to evaluate), not a function reference.

```javascript
// CORRECT — string argument
app.setTimeOut("myFunction()", 1000);
app.setTimeOut('this.getField("Status").value = "Done"', 2000);

// CORRECT — named function called by string expression
function myFunction() {
    var f = this.getField("Status");
    if (f) { f.value = "Done"; }
}
app.setTimeOut("myFunction()", 1000);

// WRONG — function reference (this is NOT browser setTimeout!)
app.setTimeOut(myFunction, 1000);       // WILL FAIL
app.setTimeOut(function() { }, 1000);   // WILL FAIL — arrow or function expression rejected
```

**`app.setTimeOut` vs `app.clearTimeOut`**:
```javascript
// Store the timeout ID to cancel it if needed
var myTimer = app.setTimeOut("checkStatus()", 5000);

// Later, cancel if conditions change
app.clearTimeOut(myTimer);
```

**Scope warning**: The string argument is evaluated in the global Acrobat JS scope, not in
the local function scope. Any variables referenced in the string must be document-level globals
or properties of globally accessible objects (`this`, `app`, etc.). Local function variables
are NOT accessible inside the string.

```javascript
// WRONG — local variable not in scope when string evaluates
function scheduleUpdate() {
    var targetField = "Status";  // local — not accessible in the string
    app.setTimeOut('this.getField(targetField).value = "Done"', 1000);  // targetField undefined!
}

// CORRECT — pass value directly in the string
function scheduleUpdate() {
    app.setTimeOut('this.getField("Status").value = "Done"', 1000);
}
```

---

#### 2.7.6 Single-Threaded Execution Model

Acrobat JavaScript runs **single-threaded**. There is no concurrency, no parallelism, and no
asynchronous execution model beyond the deferred scheduling provided by `app.setTimeOut`.

**Implications**:
- No Web Workers, no background threads, no SharedArrayBuffer
- `app.setTimeOut` defers execution to after the current script completes — it does NOT create
  a parallel thread. It schedules a callback to run after the specified delay, sequentially.
- Long-running scripts block the entire Acrobat UI (the window becomes unresponsive)
- There is no `Promise`, `async`, `await`, or callback-based async pattern

**Handling long-running operations**:

Use `app.thermometer` for progress feedback on operations that iterate over many fields:

```javascript
// ================================================
// Purpose: Bulk-process all fields with progress indicator
// Placement: Document-level function called from a button
// ================================================
function processAllFields() {
    var fieldCount = this.numFields;
    var therm = app.thermometer;

    therm.duration = fieldCount;
    therm.begin();
    therm.text = "Processing fields...";

    try {
        for (var i = 0; i < fieldCount; i++) {
            var fieldName = this.getNthFieldName(i);
            var f = this.getField(fieldName);
            if (f) {
                // ... process each field ...
            }
            therm.value = i + 1;
            therm.text = "Processing: " + fieldName;
        }
    } finally {
        therm.end();  // Always end the thermometer, even on error
    }
}
```

**Batching rendering updates** — use `this.delay` to suppress intermediate redraws:

```javascript
// ================================================
// Purpose: Batch multiple field updates without intermediate screen flicker
// ================================================
this.delay = true;   // Suspend rendering — all updates go to a buffer

try {
    this.getField("Section.Header").display = display.hidden;
    this.getField("Section.Body").display   = display.hidden;
    this.getField("Section.Footer").display = display.hidden;
    this.getField("Alt.Header").display     = display.visible;
    this.getField("Alt.Body").display       = display.visible;
} finally {
    this.delay = false;  // Flush all buffered updates in a single redraw
}
```

**Anti-pattern — polling loop**:
```javascript
// WRONG — blocks the UI permanently, Acrobat freezes
while (!conditionMet()) {
    // busy-wait — NEVER DO THIS
}

// CORRECT — use app.setTimeOut to poll at intervals without blocking
function checkCondition() {
    if (!conditionMet()) {
        app.setTimeOut("checkCondition()", 500);  // retry after 500ms
        return;
    }
    // condition met — proceed
    handleConditionMet();
}
checkCondition();
```

---

#### 2.7.7 Browser PDF Viewer Limitations

Chrome, Firefox, and Edge each include a built-in PDF viewer (PDF.js in Firefox/Chrome, a
native viewer in Edge). **None of these viewers execute Acrobat JavaScript**.

| Environment | JS Execution | Field Display | Validation | Calculation |
|-------------|-------------|---------------|------------|-------------|
| Adobe Acrobat DC (desktop) | YES | YES | YES | YES |
| Adobe Reader DC (desktop) | YES | YES | YES | YES |
| Chrome built-in PDF viewer | NO | Partial | NO | NO |
| Firefox PDF.js | NO | Partial | NO | NO |
| Edge built-in PDF viewer | NO | Partial | NO | NO |
| iOS/Android PDF viewers | NO | Partial | NO | NO |
| macOS Preview | NO | Partial | NO | NO |

**Partial field display**: Some basic form fields render in browser viewers, but their values
are static, no events fire, and no JavaScript runs. Users can type into text fields, but no
validation or calculation occurs.

**Mandatory comment in generated scripts**:

Every generated PDF form script MUST include a notice at the top of the document-level
initialization script (or the first significant script block):

```javascript
// ================================================
// IMPORTANT: This form requires Adobe Acrobat or Adobe Reader (desktop)
// to function correctly. JavaScript-dependent features — including field
// validation, automatic calculations, and dynamic show/hide behavior —
// will NOT work in Chrome, Firefox, Edge, or other browser-based PDF
// viewers. Open this PDF in Adobe Acrobat DC or Adobe Reader DC.
// Download: https://get.adobe.com/reader/
// ================================================
```

**Guidance for developers**:
- When distributing forms, instruct recipients to download Adobe Reader DC (free)
- For web-based form collection, consider a hybrid approach: PDF form for offline use,
  HTML form for online use, with server-side data aggregation
- Do not design critical form logic (e.g., total calculations, required field enforcement)
  that users will need before printing — browser viewers will show blank totals
- If a form must work in browsers, all logic MUST be replicated server-side or via a
  separate HTML fallback; JavaScript in the PDF is enhancement only in that scenario

---

## 3. CODE GENERATION PATTERNS

### 3.1 Field Validation

Field validation in Acrobat PDF forms operates across multiple event layers. This section provides production-ready patterns for input filtering, business rule enforcement, visual feedback, and form-level submission gating. All code is ES5-compatible and works in both Acrobat Pro DC and Adobe Reader DC.

#### Event Architecture for Validation

Understanding which event to use — and why — is foundational. Acrobat provides two distinct validation checkpoints in the event processing order:

```
User types → Keystroke (per-key) → Keystroke (willCommit) → Validate → Calculate → Format
```

<!-- WHY: Keystroke and Validate are separate events because they serve fundamentally
     different purposes. Keystroke is an INPUT FILTER — it controls what characters
     can enter the field. Validate is a BUSINESS RULE ENFORCER — it decides whether
     the final committed value is acceptable for the form's logic. Combining both
     into one event would make per-key filtering impossible without also running
     expensive business rules on every keystroke. -->

#### Keystroke Event — Per-Key Filtering

The Keystroke event fires once for every character typed AND once when the user commits the field (Tab, Enter, or click away). The `event.change` property contains the character being inserted on per-key fires. Setting `event.rc = false` silently rejects the character.

**Digits-only input filter** (field-level Keystroke event):

```javascript
// ================================================
// Purpose: Allow only digits (0-9) in this field
// Event: Keystroke
// Placement: Field "Form.ID.Number" → Keystroke event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: event.willCommit is true when the user is leaving the field
// (Tab, Enter, click away). We only want to filter individual characters,
// so we skip the commit phase here. Commit-time validation is a separate
// concern handled below or in the Validate event.
if (!event.willCommit) {
    // WHY: event.change contains ONLY the character(s) being inserted at this
    // moment — not the entire field value. For paste operations, event.change
    // contains the entire pasted string, so the regex test covers that too.
    if (event.change && !/^\d+$/.test(event.change)) {
        event.rc = false;
        // WHY: No app.alert here — rejecting per-keystroke is silent by design.
        // Alerting on every rejected key would be extremely annoying to users.
    }
}
```

**Alpha-only input filter** (field-level Keystroke event):

```javascript
// ================================================
// Purpose: Allow only letters and spaces (names, etc.)
// Event: Keystroke
// Placement: Field "Form.Contact.LastName" → Keystroke event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

if (!event.willCommit) {
    // WHY: We test event.change (not event.value) because event.value at this
    // point still holds the OLD field value — it hasn't been updated yet.
    // event.change is the delta being applied.
    if (event.change && !/^[A-Za-z\s]+$/.test(event.change)) {
        event.rc = false;
    }
}
```

#### Keystroke Event — willCommit Validation

When `event.willCommit` is `true`, the user is committing the field value. At this point, `event.value` contains the full proposed value. This is the right place for format-level checks (e.g., minimum length, pattern match) before the value is committed.

```javascript
// ================================================
// Purpose: Enforce 5-digit requirement on commit
// Event: Keystroke
// Placement: Field "Form.Address.ZIP" → Keystroke event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

if (!event.willCommit) {
    // Per-key: allow only digits
    if (event.change && !/^\d+$/.test(event.change)) {
        event.rc = false;
    }
} else {
    // WHY: willCommit fires when the user leaves the field. event.value now
    // contains the FULL string the user typed. This is the right moment to
    // check length or pattern constraints — not per-key (where the value
    // is still incomplete).
    var val = event.value;
    if (val !== "" && !/^\d{5}$/.test(val)) {
        event.rc = false;
        app.alert("ZIP code must be exactly 5 digits.", 1);
    }
}
```

#### Built-In AF* Keystroke Handlers

Acrobat provides built-in keystroke handlers that manage per-key filtering automatically. Using these avoids reinventing well-tested input filtering logic.

**AFNumber_Keystroke** — numeric input filtering:

```javascript
// ================================================
// Purpose: Use built-in numeric keystroke filtering
// Event: Keystroke
// Placement: Field "Form.Order.Quantity" → Keystroke event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: AFNumber_Keystroke handles digit filtering, decimal point, negative sign,
// and paste validation automatically. It is far more robust than a custom regex
// because it handles edge cases (cursor position, selection replacement, etc.)
// that are difficult to replicate manually.
//
// Parameters: AFNumber_Keystroke(nDec, sepStyle, negStyle, currStyle, strCurrency, bCurrencyPrepend)
//   nDec       = number of decimal places (2 for currency)
//   sepStyle   = 0: 1,234.56  1: 1234.56  2: 1.234,56  3: 1234,56
//   negStyle   = 0: -value  1: red text  2: (value)  3: (value) red
//   currStyle  = 0: no symbol  1: symbol  2: symbol with space
//   strCurrency = currency symbol string (e.g., "$")
//   bCurrencyPrepend = true to prepend symbol, false to append

AFNumber_Keystroke(2, 0, 0, 0, "", true);
```

**AFDate_KeystrokeEx** — date input filtering:

```javascript
// ================================================
// Purpose: Use built-in date keystroke filtering
// Event: Keystroke
// Placement: Field "Form.Dates.StartDate" → Keystroke event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: AFDate_KeystrokeEx validates the final committed value against the
// specified date format. It allows free typing per-key (so the user can type
// partial dates) but rejects the commit if the value doesn't parse as a valid
// date in the given format. This is the correct approach — blocking partial
// date input per-key would prevent the user from typing at all.
//
// Pair this with AFDate_FormatEx in the Format event using the SAME format string.

AFDate_KeystrokeEx("yyyy-mm-dd");
```

**AFRange_Validate** — range checking:

```javascript
// ================================================
// Purpose: Enforce numeric range (1 to 100)
// Event: Validate
// Placement: Field "Form.Rating.Score" → Validate event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: AFRange_Validate is preferred over custom range-checking code for simple
// numeric ranges because:
// 1. It handles the edge cases (empty values, non-numeric input) consistently
// 2. It provides a standardized alert message to the user
// 3. It reduces code that needs to be maintained and tested
// 4. It follows the same pattern Adobe uses internally for their form widgets
//
// Parameters: AFRange_Validate(bGreaterThan, nGreaterThan, bLessThan, nLessThan)
//   bGreaterThan = true to enforce minimum
//   nGreaterThan = minimum value (inclusive)
//   bLessThan    = true to enforce maximum
//   nLessThan    = maximum value (inclusive)

AFRange_Validate(true, 1, true, 100);
```

#### Validate Event Template

The Validate event fires AFTER a successful Keystroke willCommit. Its purpose is business rule enforcement — checking the committed value against domain logic, cross-field dependencies, or external constraints. Setting `event.rc = false` in the Validate event reverts the field to its previous value.

```javascript
// ================================================
// Purpose: Validate that end date is after start date
// Event: Validate
// Placement: Field "Form.Dates.EndDate" → Validate event
// Privilege: Non-privileged
// Dependencies: Requires field "Form.Dates.StartDate" to exist
// ================================================

// WHY: This logic is in Validate (not Keystroke willCommit) because it is a
// BUSINESS RULE that depends on another field's value. Keystroke is for input
// format filtering ("is this a valid date string?"). Validate is for domain
// logic ("is this date acceptable given other form state?").

var val = event.value;
if (val !== "") {
    var startField = this.getField("Form.Dates.StartDate");
    // WHY: Always null-check getField — the field may have been renamed,
    // deleted, or may not exist on certain form versions.
    if (!startField) {
        console.println("ERROR: Field Form.Dates.StartDate not found.");
        event.rc = false;
        app.alert("Form configuration error. Please contact support.", 0);
        return;
    }

    var startStr = startField.value;
    if (startStr !== "") {
        // WHY: util.scand returns null if the string doesn't parse — always check.
        var startDate = util.scand("yyyy-mm-dd", startStr);
        var endDate = util.scand("yyyy-mm-dd", val);

        if (!startDate || !endDate) {
            event.rc = false;
            app.alert("Please enter dates in yyyy-mm-dd format.", 1);
            return;
        }

        if (endDate.getTime() <= startDate.getTime()) {
            event.rc = false;
            app.alert("End date must be after the start date (" + startStr + ").", 1);
        }
    }
}
```

#### Visual Error Feedback Pattern

Visual feedback must use BOTH color AND text to meet accessibility requirements. Color alone fails users with color vision deficiency (A11Y-02). Tooltip text (`userName`) provides screen reader support (A11Y-01).

<!-- WHY: Three channels of feedback are used simultaneously:
     1. fillColor (background) — immediate visual signal for sighted users
     2. strokeColor (border) — reinforces the error state with a second visual cue
     3. userName (tooltip) — provides the error message to assistive technology
        and appears on hover for all users
     Using color.equal() instead of == is mandatory because color arrays are
     objects, and == compares references (always false), not values. -->

Place these two functions in a **document-level script** (Tools > JavaScript > Document JavaScripts):

```javascript
// ================================================
// Purpose: Reusable error feedback functions for form fields
// Placement: Document-level script named "ErrorFeedback"
// Privilege: Non-privileged (document-level)
// Dependencies: None
// ================================================

// WHY: Document-level scripts run once when the PDF opens and their functions
// become available to all field-level scripts. This avoids duplicating error
// handling logic across dozens of fields.

// Define project error colors as named constants for consistency
// WHY: Centralizing colors here means a design change only requires one edit.
var COLOR_ERROR_BG = ["RGB", 1, 0.9, 0.9];       // light red background
var COLOR_ERROR_BORDER = color.red;                 // red border
var COLOR_NORMAL_BG = color.transparent;            // default background
var COLOR_NORMAL_BORDER = color.black;              // default border

/**
 * SetFieldError — Apply error state to a field (visual + accessible).
 * @param {string} fieldName  Hierarchical field name
 * @param {string} message    Error message (shown in tooltip and optionally alerted)
 * @param {boolean} [showAlert]  If true, also show app.alert (default: false)
 */
function SetFieldError(fieldName, message, showAlert) {
    var f = this.getField(fieldName);
    if (!f) {
        console.println("SetFieldError: field not found — " + fieldName);
        return;
    }

    // WHY: Check current state before applying changes to avoid redundant
    // redraws. color.equal() performs a deep comparison of color arrays.
    if (!color.equal(f.fillColor, COLOR_ERROR_BG)) {
        f.fillColor = COLOR_ERROR_BG;
    }
    f.strokeColor = COLOR_ERROR_BORDER;

    // WHY: userName is the "Tooltip" property in Acrobat's UI. Screen readers
    // read this value, making it the primary accessible channel for error
    // messages. Prefix with "Error: " so screen readers announce the severity.
    f.userName = "Error: " + message;

    if (showAlert) {
        app.alert(message, 1);
    }
}

/**
 * ClearFieldError — Remove error state and restore normal appearance.
 * @param {string} fieldName  Hierarchical field name
 * @param {string} [tooltip]  Restored tooltip text (default: empty string)
 */
function ClearFieldError(fieldName, tooltip) {
    var f = this.getField(fieldName);
    if (!f) {
        console.println("ClearFieldError: field not found — " + fieldName);
        return;
    }

    // WHY: Only clear if currently in error state. This prevents overwriting
    // a different visual state (e.g., focus highlight) that may have been
    // applied by another script.
    if (color.equal(f.fillColor, COLOR_ERROR_BG)) {
        f.fillColor = COLOR_NORMAL_BG;
        f.strokeColor = COLOR_NORMAL_BORDER;
        f.userName = (typeof tooltip === "string") ? tooltip : "";
    }
}
```

**Usage in a Validate event**:

```javascript
// ================================================
// Purpose: Validate email and apply visual feedback
// Event: Validate
// Placement: Field "Form.Contact.Email" → Validate event
// Privilege: Non-privileged
// Dependencies: Document-level script "ErrorFeedback"
// ================================================

var val = event.value;
var targetName = event.target.name;

if (val !== "") {
    var emailPattern = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;
    if (!emailPattern.test(val)) {
        event.rc = false;
        SetFieldError.call(this, targetName, "Enter a valid email address (e.g., user@example.com).", true);
    } else {
        ClearFieldError.call(this, targetName, "Email address");
    }
} else {
    ClearFieldError.call(this, targetName, "Email address");
}
```

#### Form-Level Validation Pattern

Form-level validation runs as a gatekeeper before submission. It iterates all required fields, highlights missing or invalid ones, and blocks submission if any fail. This logic belongs in a **Mouse Up event on the Submit button** — never in Calculate.

<!-- WHY: Form-level validation runs in Mouse Up (not Calculate) because:
     1. Calculate fires on EVERY field change across the entire form. Running
        a full-form validation sweep on every keystroke in any field would be
        catastrophically slow and produce constant premature error messages.
     2. Calculate is for deriving values, not enforcing rules (Principle III).
     3. The user expects validation to happen when they explicitly click Submit,
        not while they're still filling in fields.
     4. Mouse Up on the submit button is the natural "intent to submit" signal. -->

```javascript
// ================================================
// Purpose: Validate all required fields before submission
// Event: Mouse Up
// Placement: Button "Form.Actions.Submit" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: Document-level script "ErrorFeedback"
// ================================================

// WHY: Define the required fields array at the top for easy maintenance.
// Each entry includes the field name and a human-readable label for error messages.
var requiredFields = [
    { name: "Form.Contact.FirstName",  label: "First Name" },
    { name: "Form.Contact.LastName",   label: "Last Name" },
    { name: "Form.Contact.Email",      label: "Email" },
    { name: "Form.Contact.Phone",      label: "Phone Number" },
    { name: "Form.Address.Street",     label: "Street Address" },
    { name: "Form.Address.City",       label: "City" },
    { name: "Form.Address.State",      label: "State" },
    { name: "Form.Address.ZIP",        label: "ZIP Code" }
];

var errors = [];
var firstErrorField = null;

// WHY: this.delay = true prevents Acrobat from redrawing the form after each
// individual field color change. Without this, updating 8+ fields causes
// visible flicker. We flush all changes at once by setting delay = false.
this.delay = true;

try {
    for (var i = 0; i < requiredFields.length; i++) {
        var entry = requiredFields[i];
        var f = this.getField(entry.name);

        if (!f) {
            console.println("WARNING: Required field not found — " + entry.name);
            continue;
        }

        // WHY: field.value is always a string for text fields. An empty field
        // may return "" or the field's default value. Trim whitespace to catch
        // fields with only spaces.
        var val = f.valueAsString.replace(/^\s+|\s+$/g, "");

        if (val === "" || val === f.defaultValue) {
            errors.push(entry.label);
            SetFieldError.call(this, entry.name, entry.label + " is required.");
            if (!firstErrorField) {
                firstErrorField = entry.name;
            }
        } else {
            ClearFieldError.call(this, entry.name, entry.label);
        }
    }
} catch (e) {
    console.println("ERROR in form validation: " + e.message);
} finally {
    // WHY: Always reset delay in a finally block to ensure the UI
    // updates even if an error occurs during validation.
    this.delay = false;
}

if (errors.length > 0) {
    // WHY: A summary alert tells the user everything that's wrong in one message,
    // rather than forcing them to fix and re-submit repeatedly to discover each error.
    app.alert(
        "Please complete the following required fields:\n\n\u2022 " +
        errors.join("\n\u2022 ") +
        "\n\nFields with errors are highlighted in red.",
        1
    );

    // WHY: Setting focus to the first error field guides the user to start fixing
    // from the top of the form, which is the natural reading/tab order.
    var firstField = this.getField(firstErrorField);
    if (firstField) {
        firstField.setFocus();
    }
} else {
    // All validations passed — proceed with submission
    // WHY: submitForm works in both Acrobat Pro and Adobe Reader without
    // special rights. cSubmitAs "XFDF" is lightweight and widely supported.
    try {
        this.submitForm({
            cURL: "https://example.com/api/form-submit",
            cSubmitAs: "XFDF"
        });
    } catch (e) {
        app.alert("Submission failed: " + e.message + "\n\nPlease try again or contact support.", 0);
        console.println("Submit error: " + e.message);
    }
}
```

#### Regex Pattern Library

Common validation patterns for use in Keystroke (willCommit) or Validate events. All patterns are tested against full strings using anchors (`^` and `$`).

Place this in a **document-level script** so all field scripts can reference these patterns:

```javascript
// ================================================
// Purpose: Centralized regex patterns for form validation
// Placement: Document-level script named "ValidationPatterns"
// Privilege: Non-privileged (document-level)
// Dependencies: None
// ================================================

// WHY: Centralizing patterns in a document-level script ensures consistency
// across all fields and makes maintenance easy — update a pattern once and
// every field that uses it picks up the change.

var PATTERNS = {
    // WHY: Email regex balances strictness with usability. It does NOT attempt
    // to implement RFC 5322 fully (which is nearly impossible in regex) but
    // covers all common email formats. The TLD requires 2+ characters to
    // reject obviously invalid domains like "user@example.x".
    email: /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/,

    // WHY: US phone pattern accepts common formats: (555) 123-4567,
    // 555-123-4567, 555.123.4567, 5551234567. Optional leading 1 for country code.
    phoneUS: /^1?[\s.\-]?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}$/,

    // WHY: Two ZIP patterns — one for 5-digit and one for ZIP+4. Use zipFull
    // when you want to accept either format in a single field.
    zip5: /^\d{5}$/,
    zip4: /^\d{5}-\d{4}$/,
    zipFull: /^\d{5}(-\d{4})?$/,

    // WHY: SSN pattern enforces ###-##-#### format. It rejects known invalid
    // ranges (000, 666, 900-999 in first group per SSA rules).
    ssn: /^(?!000|666|9\d{2})\d{3}-(?!00)\d{2}-(?!0000)\d{4}$/,

    // WHY: ISO 8601 date format. This regex validates structure only — it does
    // NOT validate actual calendar correctness (e.g., Feb 30). Use util.scand()
    // after the regex test to verify the date is real.
    dateISO: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,

    // WHY: Currency pattern accepts optional negative, optional dollar sign,
    // digits with optional comma grouping, and optional 2-decimal cents.
    currency: /^-?\$?\d{1,3}(,\d{3})*(\.\d{2})?$/,

    // WHY: URL pattern requires protocol (http:// or https://) to avoid
    // false positives on strings like "example.com" which could be many things.
    url: /^https?:\/\/[A-Za-z0-9]([A-Za-z0-9\-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9\-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}(\/\S*)?$/,

    // WHY: EIN (Employer Identification Number) is always ##-#######.
    // The first two digits identify the IRS campus that issued the number.
    ein: /^\d{2}-\d{7}$/
};

/**
 * ValidatePattern — Test a value against a named pattern.
 * @param {string} value     The string to validate
 * @param {string} patternName  Key from the PATTERNS object
 * @returns {boolean}  True if value matches the pattern
 */
function ValidatePattern(value, patternName) {
    if (!PATTERNS[patternName]) {
        console.println("ValidatePattern: unknown pattern — " + patternName);
        return false;
    }
    return PATTERNS[patternName].test(value);
}
```

**Usage example — SSN field with full pipeline** (Keystroke + Validate):

```javascript
// ================================================
// Purpose: Filter SSN input and validate format
// Event: Keystroke
// Placement: Field "Form.ID.SSN" → Keystroke event
// Privilege: Non-privileged
// Dependencies: Document-level "ValidationPatterns", "ErrorFeedback"
// ================================================

if (!event.willCommit) {
    // Per-key: allow only digits and hyphens
    if (event.change && !/^[\d\-]+$/.test(event.change)) {
        event.rc = false;
    }
} else {
    // Commit: validate full SSN pattern
    var val = event.value;
    if (val !== "" && !ValidatePattern(val, "ssn")) {
        event.rc = false;
        SetFieldError.call(this, event.target.name, "SSN must be ###-##-#### format.", true);
    } else if (val !== "") {
        ClearFieldError.call(this, event.target.name, "Social Security Number");
    }
}
```

**Usage example — date with calendar validation** (Validate event):

```javascript
// ================================================
// Purpose: Validate date is real and not in the future
// Event: Validate
// Placement: Field "Form.Dates.BirthDate" → Validate event
// Privilege: Non-privileged
// Dependencies: Document-level "ValidationPatterns", "ErrorFeedback"
// ================================================

var val = event.value;
var targetName = event.target.name;

if (val !== "") {
    // Step 1: Structural validation via regex
    if (!ValidatePattern(val, "dateISO")) {
        event.rc = false;
        SetFieldError.call(this, targetName, "Date must be in yyyy-mm-dd format.", true);
        return;
    }

    // Step 2: Calendar validation via util.scand
    // WHY: The regex only validates structure (e.g., "2026-02-30" passes the
    // regex). util.scand parses it as an actual date. If the date is invalid,
    // util.scand returns null.
    var parsed = util.scand("yyyy-mm-dd", val);
    if (!parsed) {
        event.rc = false;
        SetFieldError.call(this, targetName, "This is not a valid calendar date.", true);
        return;
    }

    // Step 3: Business rule — date must not be in the future
    var today = new Date();
    if (parsed.getTime() > today.getTime()) {
        event.rc = false;
        SetFieldError.call(this, targetName, "Birth date cannot be in the future.", true);
        return;
    }

    ClearFieldError.call(this, targetName, "Date of Birth (yyyy-mm-dd)");
} else {
    ClearFieldError.call(this, targetName, "Date of Birth (yyyy-mm-dd)");
}
```

#### Anti-Patterns and Common Mistakes

The following patterns are **incorrect** and must be avoided. Each example shows the broken code, explains the problem, and provides the correct alternative.

##### Anti-Pattern 1: Validation Logic in Calculate Event

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Calculate event of "Form.Total" field
// Problem: Calculate fires on EVERY change to ANY field in the calculation order.
// This means validation runs constantly while the user is filling in unrelated
// fields, producing premature errors and degrading performance.

var qty = this.getField("Form.Order.Qty");
var price = this.getField("Form.Order.Price");
event.value = Number(qty.value) * Number(price.value);

// BAD: validation should NOT be here
if (Number(qty.value) > 100) {
    app.alert("Quantity cannot exceed 100!");   // fires on every recalculation!
    event.value = 0;
}
```

**Correct approach**: Keep Calculate pure (derive values only). Move the range check to the Validate event on the Qty field, or use `AFRange_Validate(true, 1, true, 100)`.

##### Anti-Pattern 2: app.alert in Calculate Event

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Calculate event
// Problem: Calculate fires repeatedly as the user fills in the form.
// An app.alert() here will pop up a modal dialog every time ANY field
// in the calculation order changes — potentially dozens of times while
// the user is typing in a single field.

var total = Number(this.getField("Form.Order.Total").value);
if (total > 10000) {
    app.alert("Warning: order exceeds $10,000 approval threshold.");
}
event.value = total * 0.08;
```

**Correct approach**: Use a Validate event for threshold warnings, or set a visual indicator (field color/tooltip) silently in Calculate without `app.alert`.

##### Anti-Pattern 3: Missing event.willCommit Check in Keystroke

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Keystroke event
// Problem: Without checking event.willCommit, this code runs on EVERY
// keystroke. The length check fails while the user is still typing
// (e.g., after typing just "5" into a 5-digit ZIP field, this would
// immediately reject it because it's only 1 character long).

var val = event.value + event.change;
if (val.length !== 5) {
    event.rc = false;
    app.alert("ZIP code must be 5 digits.");  // fires on every keypress!
}
```

**Correct approach**:

```javascript
// GOOD — separate per-key filtering from commit-time validation
if (!event.willCommit) {
    // Per-key: only filter character type
    if (event.change && !/^\d+$/.test(event.change)) {
        event.rc = false;
    }
} else {
    // Commit: now check full value length
    if (event.value !== "" && event.value.length !== 5) {
        event.rc = false;
        app.alert("ZIP code must be exactly 5 digits.", 1);
    }
}
```

##### Anti-Pattern 4: Not Null-Checking getField

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: If the field "Form.Tax.Rate" does not exist (renamed, deleted,
// typo), this.getField() returns null. Accessing .value on null throws
// a TypeError that silently kills the entire script. No error is shown
// to the user — the form just stops working.

var rate = this.getField("Form.Tax.Rate").value;   // null.value = crash
var subtotal = Number(this.getField("Form.Order.Subtotal").value);
event.value = subtotal * Number(rate);
```

**Correct approach**:

```javascript
// GOOD — null-check every getField call
var rateField = this.getField("Form.Tax.Rate");
var subtotalField = this.getField("Form.Order.Subtotal");

if (!rateField) {
    console.println("ERROR: Field Form.Tax.Rate not found.");
    event.value = 0;
    return;
}
if (!subtotalField) {
    console.println("ERROR: Field Form.Order.Subtotal not found.");
    event.value = 0;
    return;
}

event.value = Number(subtotalField.value) * Number(rateField.value);
```

##### Anti-Pattern 5: Relying on Color Alone for Error Feedback

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: This only changes the fill color. Users with color vision
// deficiency (approximately 8% of males) may not perceive the red
// background. Screen readers cannot detect color changes at all.
// This violates accessibility requirements A11Y-02.

var f = this.getField("Form.Contact.Email");
if (f) {
    f.fillColor = color.red;  // Only visual channel — inaccessible
}
```

**Correct approach**: Use the `SetFieldError` function defined above, which applies color (fillColor + strokeColor) AND sets the userName tooltip for screen reader access. Always provide at least two channels of information.

```javascript
// GOOD — multiple feedback channels
SetFieldError.call(this, "Form.Contact.Email", "Enter a valid email address.", true);
// This sets: fillColor → light red, strokeColor → red, userName → "Error: ...", app.alert
```

##### Anti-Pattern 6: Using == Instead of === for Value Comparison

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: The == operator performs type coercion.
// field.value is always a string, so comparisons produce unexpected results:
//   "0" == false  → true
//   "" == false   → true
//   "1" == true   → true

var f = this.getField("Form.Status.Code");
if (f) {
    if (f.value == 0) {
        // BUG: This matches when f.value is "", "0", or 0.
        app.alert("Code is zero.");
    }
}
```

**Correct approach**:

```javascript
// GOOD — explicit type handling, strict comparison
var f = this.getField("Form.Status.Code");
if (f) {
    var code = Number(f.value);
    if (f.value === "" || isNaN(code)) {
        return; // Field is empty or non-numeric
    }
    if (code === 0) {
        app.alert("Code is zero.");
    }
}
```

#### Quick Reference Table

| Validation Need | Event | Pattern/Function |
|---|---|---|
| Filter characters as typed | Keystroke (per-key) | `event.change` regex test |
| Validate completed value format | Keystroke (willCommit) | `event.value` regex test |
| Numeric-only input | Keystroke | `AFNumber_Keystroke(...)` |
| Date input | Keystroke | `AFDate_KeystrokeEx(cFormat)` |
| Numeric range check | Validate | `AFRange_Validate(...)` |
| Cross-field business rules | Validate | Custom logic with `this.getField()` |
| Required field check before submit | Mouse Up (submit button) | Iterate field array, check values |
| Visual error indication | Any (via doc-level function) | `SetFieldError()` / `ClearFieldError()` |
| Pattern matching (email, SSN, etc.) | Validate or Keystroke (willCommit) | `PATTERNS` library + `ValidatePattern()` |

### 3.2 Calculations

#### safeNum() — The Standard Numeric Coercion Helper

Every calculation in an Acrobat PDF form begins with the same problem: `field.value` is **always a string**. The `safeNum()` function is a document-level helper that every form should include. It wraps `Number()` coercion with guards for empty strings, `null`, `undefined`, and `NaN`.

**Placement**: Document-level script (accessible to all field scripts in the PDF).

```javascript
// ================================================
// Purpose: Safe numeric coercion for all calculations
// Placement: Document-level script named "safeNum"
// Privilege: Non-privileged
// Dependencies: None
// ================================================

/**
 * safeNum - Convert any value to a usable number.
 *
 * WHY: field.value is ALWAYS a string in Acrobat JavaScript, even for
 * numeric fields. Performing arithmetic on strings produces concatenation
 * instead of addition ("10" + "20" = "1020", not 30). This function
 * guarantees a numeric return value for every input.
 *
 * @param {*} v - The value to coerce (typically field.value)
 * @returns {number} The numeric value, or 0 if input is empty/NaN/null/undefined
 */
function safeNum(v) {
    // WHY: We check for empty string first because Number("") returns 0,
    // which is correct, but we also need to handle null and undefined
    // which would otherwise produce NaN from Number().
    if (v === null || v === undefined || v === "") {
        return 0;
    }
    var n = Number(v);
    // WHY: NaN is the only JavaScript value that is not equal to itself.
    // This is the most reliable NaN check in ES5 (no Number.isNaN).
    return (n !== n) ? 0 : n;
}
```

#### Calculate Event Template

The Calculate event is the correct place for all derived-value logic. Acrobat fires Calculate events in `calcOrderIndex` order every time any field value changes. The result **must** be assigned to `event.value`, not directly to `field.value`.

```javascript
// ================================================
// Purpose: Calculate the line total (Qty x UnitPrice)
// Event: Calculate
// Placement: Order.Line1.Total field → Calculate event tab
// Privilege: Non-privileged
// Dependencies: safeNum() document-level function
// ================================================

// WHY: event.value is the "staged" value that Acrobat will commit to the
// field after this event completes. Setting field.value directly inside a
// Calculate event bypasses the event pipeline, can trigger infinite
// recalculation loops, and breaks undo history. Always use event.value.

var fQty = this.getField("Order.Line1.Qty");
var fPrice = this.getField("Order.Line1.UnitPrice");

if (fQty && fPrice) {
    var qty = safeNum(fQty.value);
    var price = safeNum(fPrice.value);
    event.value = qty * price;
} else {
    // WHY: If a source field is missing (renamed, deleted, or typo),
    // fail safely with zero rather than leaving the field in an error state.
    event.value = 0;
}
```

#### AFSimple_Calculate — Built-In Aggregation (Preferred)

For simple aggregations across multiple fields, use `AFSimple_Calculate` instead of manual loops. It is a built-in Acrobat function that is optimized, handles empty fields gracefully, and requires zero custom code.

**Supported operations**: `"SUM"`, `"PRD"` (product), `"AVG"`, `"MIN"`, `"MAX"`

```javascript
// ================================================
// Purpose: Sum all line totals into a subtotal
// Event: Calculate
// Placement: Order.Subtotal field → Calculate event tab
// Privilege: Non-privileged
// Dependencies: None (AFSimple_Calculate is built into Acrobat)
// ================================================

// WHY (PERF-09): AFSimple_Calculate is the preferred method for simple
// aggregations. It is implemented in native code by Acrobat, so it runs
// faster than an equivalent JavaScript loop. It also handles empty fields
// and non-numeric values internally — no safeNum() wrapper needed.

AFSimple_Calculate("SUM", [
    "Order.Line1.Total",
    "Order.Line2.Total",
    "Order.Line3.Total",
    "Order.Line4.Total",
    "Order.Line5.Total"
]);
```

```javascript
// PRODUCT — multiply values together
AFSimple_Calculate("PRD", ["Factor.A", "Factor.B", "Factor.C"]);
```

```javascript
// AVERAGE — mean of all provided fields (ignores empty fields)
AFSimple_Calculate("AVG", ["Score.1", "Score.2", "Score.3", "Score.4"]);
```

```javascript
// MIN / MAX — smallest or largest value across fields
AFSimple_Calculate("MIN", ["Bid.Vendor1", "Bid.Vendor2", "Bid.Vendor3"]);
AFSimple_Calculate("MAX", ["Bid.Vendor1", "Bid.Vendor2", "Bid.Vendor3"]);
```

> **When NOT to use AFSimple_Calculate**: When the calculation involves conditional logic, weighted averages, cross-field multiplication, division, or any operation beyond a flat aggregation. In those cases, use a custom Calculate event with `safeNum()`.

#### Chained Calculations and calcOrderIndex

When calculated fields depend on other calculated fields, the **order** in which Acrobat processes Calculate events is critical. Acrobat processes all Calculate events in ascending `calcOrderIndex` order — a numeric property on each field.

```
Qty x UnitPrice → LineTotal (calcOrderIndex: 10)
     Sum of all LineTotals → Subtotal (calcOrderIndex: 20)
          Subtotal x TaxRate → TaxAmount (calcOrderIndex: 30)
               Subtotal + TaxAmount → GrandTotal (calcOrderIndex: 40)
```

If `GrandTotal` had a lower `calcOrderIndex` than `TaxAmount`, it would read a stale `TaxAmount` value from the previous calculation cycle, producing incorrect results for one cycle.

**Setting calcOrderIndex programmatically** (run once in Console or Document-level script):

```javascript
// ================================================
// Purpose: Establish deterministic calculation order for the invoice form
// Placement: Document-level script named "SetCalcOrder" (or run once in Console)
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: Acrobat's default calcOrderIndex is assigned by field creation order,
// which may not match the logical dependency chain. Explicitly setting
// calcOrderIndex prevents stale-value bugs that are extremely difficult to
// diagnose — the form appears to "lag one edit behind."

var calcOrder = [
    // [fieldName, index] — lower index = calculated first
    ["Order.Line1.Total",   10],
    ["Order.Line2.Total",   11],
    ["Order.Line3.Total",   12],
    ["Order.Line4.Total",   13],
    ["Order.Line5.Total",   14],
    ["Order.Subtotal",      20],
    ["Order.DiscountAmt",   25],
    ["Order.TaxableAmount", 30],
    ["Order.TaxAmount",     35],
    ["Order.GrandTotal",    40]
];

for (var i = 0; i < calcOrder.length; i++) {
    var f = this.getField(calcOrder[i][0]);
    if (f) {
        f.calcOrderIndex = calcOrder[i][1];
    } else {
        console.println("WARN: calcOrder field not found: " + calcOrder[i][0]);
    }
}
```

> **Tip**: Leave gaps between index values (10, 20, 30...) so you can insert new calculated fields later without renumbering the entire chain.

#### NaN and Empty-String Handling

Fields that the user has not yet filled in contain an empty string (`""`). Any arithmetic involving an unconverted empty string produces `NaN`, which is then displayed to the user as literal text "NaN" in the field.

```javascript
// ================================================
// Purpose: NaN-safe calculation with multiple source fields
// Event: Calculate
// Placement: Summary.TotalHours field → Calculate event tab
// Privilege: Non-privileged
// Dependencies: safeNum() document-level function
// ================================================

var fieldNames = [
    "Hours.Monday",
    "Hours.Tuesday",
    "Hours.Wednesday",
    "Hours.Thursday",
    "Hours.Friday"
];

var total = 0;
for (var i = 0; i < fieldNames.length; i++) {
    var f = this.getField(fieldNames[i]);
    if (f) {
        // WHY: safeNum() converts "" to 0, "NaN" to 0, null to 0.
        // Without this, a single empty day field makes the entire
        // weekly total display "NaN" to the user.
        total += safeNum(f.value);
    }
}

event.value = total;
```

#### Zero-Division Protection

Division is the most common source of runtime errors in form calculations. Always check the divisor before dividing, and provide a meaningful fallback.

```javascript
// ================================================
// Purpose: Calculate per-unit cost (TotalCost / Quantity)
// Event: Calculate
// Placement: Order.PerUnitCost field → Calculate event tab
// Privilege: Non-privileged
// Dependencies: safeNum() document-level function
// ================================================

var fTotal = this.getField("Order.TotalCost");
var fQty = this.getField("Order.Quantity");

if (fTotal && fQty) {
    var totalCost = safeNum(fTotal.value);
    var qty = safeNum(fQty.value);

    // WHY: Division by zero in JavaScript returns Infinity (not an error),
    // which then displays as "Infinity" in the form field. We must
    // explicitly guard against zero and near-zero divisors.
    if (qty !== 0) {
        event.value = totalCost / qty;
    } else {
        // WHY: Return empty string (not 0) to signal "not yet calculable"
        // rather than displaying a misleading zero cost.
        event.value = "";
    }
} else {
    event.value = "";
}
```

**Percentage calculation with zero-division guard**:

```javascript
// ================================================
// Purpose: Calculate completion percentage (Completed / Total tasks)
// Event: Calculate
// Placement: Progress.Percent field → Calculate event tab
// Privilege: Non-privileged
// Dependencies: safeNum() document-level function
// ================================================

var fCompleted = this.getField("Progress.Completed");
var fTotal = this.getField("Progress.TotalTasks");

if (fCompleted && fTotal) {
    var completed = safeNum(fCompleted.value);
    var total = safeNum(fTotal.value);

    if (total > 0) {
        // WHY: Multiply by 100 before rounding, not after, to preserve
        // precision in the percentage value.
        event.value = Math.round((completed / total) * 10000) / 100;
    } else {
        event.value = 0;
    }
} else {
    event.value = 0;
}
```

#### Master Calculation Pattern (PERF-04) — Large Forms with 50+ Fields

In forms with many calculated fields, each individual field change triggers the entire calculation cascade. If you are programmatically setting values across many fields (e.g., importing data, resetting a section, applying defaults), this causes an O(n^2) recalculation storm: N field changes times N calculated fields re-evaluated per change.

**Solution A: Suspend/Resume Calculation**

```javascript
// ================================================
// Purpose: Bulk-set 20 line items without triggering recalculation per change
// Event: Mouse Up (on an "Import Data" button)
// Placement: Buttons.ImportData field → Mouse Up event tab
// Privilege: Non-privileged
// Dependencies: safeNum() document-level function
// ================================================

// WHY (PERF-04): With 50 calculated fields, setting 20 source fields
// individually would trigger 50 recalculations x 20 changes = 1,000
// Calculate events. By suspending this.calculate, we batch all changes
// and trigger only ONE full recalculation pass at the end.

try {
    // WHY: this.calculate = false suspends ALL Calculate events globally.
    // No calculated field will update until we re-enable it.
    this.calculate = false;

    var data = [
        ["Order.Line1.Qty", 5],
        ["Order.Line1.UnitPrice", 29.99],
        ["Order.Line2.Qty", 10],
        ["Order.Line2.UnitPrice", 14.50],
        ["Order.Line3.Qty", 2],
        ["Order.Line3.UnitPrice", 149.00]
        // ... additional lines
    ];

    for (var i = 0; i < data.length; i++) {
        var f = this.getField(data[i][0]);
        if (f) {
            f.value = data[i][1];
        }
    }
} finally {
    // WHY: MUST use try/finally. If an error occurs while setting fields
    // and this.calculate is never re-enabled, the entire form's
    // calculations will remain frozen with no visible indication.
    this.calculate = true;
}

// WHY: After re-enabling, explicitly trigger a full recalculation pass
// to ensure all calculated fields pick up the new values.
this.calculateNow();
```

**Solution B: Single-Hub Master Calculate Event**

For complex forms where many calculated fields share common source data, centralize all calculation logic in a single "master" field's Calculate event. Other fields read from intermediate results stored in document-level variables.

```javascript
// ================================================
// Purpose: Document-level variables for master calculation hub
// Placement: Document-level script named "CalcGlobals"
// Privilege: Non-privileged
// Dependencies: safeNum() document-level function
// ================================================

// WHY (PERF-04): By storing intermediate results in document-level
// variables and computing everything in one Calculate event, we avoid
// duplicate reads of the same source fields across 50+ individual
// Calculate events. Each dependent field simply reads the pre-computed
// variable instead of re-reading and re-coercing source fields.

var calcResults = {
    subtotal: 0,
    discountAmt: 0,
    taxableAmt: 0,
    taxAmt: 0,
    grandTotal: 0,
    lineCount: 0
};
```

```javascript
// ================================================
// Purpose: Master calculation hub — computes ALL derived values in one pass
// Event: Calculate
// Placement: Calc.Master field → Calculate event tab
//            (This can be a hidden field; give it the LOWEST calcOrderIndex)
// Privilege: Non-privileged
// Dependencies: safeNum(), calcResults global object
// ================================================

// WHY: This master field has calcOrderIndex = 1 so it runs FIRST.
// It computes all intermediate and final values in one pass, storing
// results in the calcResults global. All other calculated fields simply
// read from calcResults instead of re-reading source fields.

var subtotal = 0;
var lineCount = 0;

for (var i = 1; i <= 20; i++) {
    var fQty = this.getField("Order.Line" + i + ".Qty");
    var fPrice = this.getField("Order.Line" + i + ".UnitPrice");
    if (fQty && fPrice) {
        var lineTotal = safeNum(fQty.value) * safeNum(fPrice.value);
        subtotal += lineTotal;
        if (lineTotal > 0) {
            lineCount++;
        }
    }
}

var fDiscountPct = this.getField("Order.DiscountPct");
var fTaxRate = this.getField("Order.TaxRate");

var discountPct = fDiscountPct ? safeNum(fDiscountPct.value) : 0;
var taxRate = fTaxRate ? safeNum(fTaxRate.value) : 0;

var discountAmt = subtotal * (discountPct / 100);
var taxableAmt = subtotal - discountAmt;
var taxAmt = taxableAmt * (taxRate / 100);
var grandTotal = taxableAmt + taxAmt;

// Store results for other fields to read
calcResults.subtotal = subtotal;
calcResults.discountAmt = discountAmt;
calcResults.taxableAmt = taxableAmt;
calcResults.taxAmt = taxAmt;
calcResults.grandTotal = grandTotal;
calcResults.lineCount = lineCount;

event.value = grandTotal;
```

```javascript
// ================================================
// Purpose: Read pre-computed subtotal from master hub
// Event: Calculate
// Placement: Order.Subtotal field → Calculate event tab (calcOrderIndex: 10)
// Privilege: Non-privileged
// Dependencies: calcResults global (set by Calc.Master)
// ================================================

// WHY: Instead of re-summing all 20 line totals, this field reads the
// pre-computed value. This turns an O(n) operation into O(1).
event.value = calcResults.subtotal;
```

```javascript
// ================================================
// Purpose: Read pre-computed tax amount from master hub
// Event: Calculate
// Placement: Order.TaxAmount field → Calculate event tab (calcOrderIndex: 11)
// Privilege: Non-privileged
// Dependencies: calcResults global (set by Calc.Master)
// ================================================

event.value = calcResults.taxAmt;
```

#### this.delay Pattern (PERF-02) — Batch Visual Updates

When updating the visual properties (fillColor, strokeColor, textColor, display, readonly, etc.) of 5 or more fields, use `this.delay` to batch all visual changes into a single screen repaint.

**Critical distinction**: `this.calculate` controls whether Calculate events fire. `this.delay` controls whether the screen repaints after each property change. They serve different purposes and can be combined.

| Property | Controls | Use When |
|----------|----------|----------|
| `this.calculate` | Calculate event firing | Bulk-setting field **values** programmatically |
| `this.delay` | Screen repaint | Bulk-changing field **appearance** (color, visibility, readonly) |

```javascript
// ================================================
// Purpose: Apply visual theme to all required empty fields
// Event: Mouse Up (on a "Validate Form" button)
// Placement: Buttons.Validate field → Mouse Up event tab
// Privilege: Non-privileged
// Dependencies: None
// ================================================

var requiredFields = [
    "Contact.FirstName", "Contact.LastName", "Contact.Email",
    "Contact.Phone", "Order.Line1.Qty", "Order.Line1.UnitPrice",
    "Payment.Method", "Payment.CardNumber"
];

// WHY (PERF-02): Without this.delay, Acrobat repaints the screen after
// EVERY individual fillColor change. For 8+ fields, this causes visible
// flicker and sluggish UI. With this.delay = true, all changes are
// batched and painted in one pass when this.delay is set back to false.

try {
    this.delay = true;

    for (var i = 0; i < requiredFields.length; i++) {
        var f = this.getField(requiredFields[i]);
        if (f) {
            if (f.value === "" || f.value === null) {
                f.fillColor = ["RGB", 1, 0.9, 0.9];
                f.strokeColor = color.red;
            } else {
                f.fillColor = color.white;
                f.strokeColor = color.black;
            }
        }
    }
} finally {
    // WHY: MUST use try/finally. If an error occurs mid-loop and
    // this.delay is never set back to false, the screen will NOT
    // repaint — the user will see a frozen, stale display.
    this.delay = false;
}
```

**Combining this.calculate and this.delay** for large bulk operations:

```javascript
// ================================================
// Purpose: Reset and reinitialize a 50-field section with default values
// Event: Mouse Up (on a "Reset Section" button)
// Placement: Buttons.ResetSection field → Mouse Up event tab
// Privilege: Non-privileged
// Dependencies: None
// ================================================

try {
    // WHY: Suspend both recalculations AND repaints for maximum performance.
    this.calculate = false;
    this.delay = true;

    this.resetForm(["Order.Line1", "Order.Line2", "Order.Line3"]);

    for (var i = 1; i <= 3; i++) {
        var fQty = this.getField("Order.Line" + i + ".Qty");
        var fPrice = this.getField("Order.Line" + i + ".UnitPrice");
        var fTotal = this.getField("Order.Line" + i + ".Total");
        if (fQty) { fQty.fillColor = color.white; }
        if (fPrice) { fPrice.fillColor = color.white; }
        if (fTotal) { fTotal.fillColor = color.ltGray; }
    }
} finally {
    // WHY: Re-enable in the correct order: calculations first (so values
    // update), then delay off (so the screen repaints with final values).
    this.calculate = true;
    this.delay = false;
}

this.calculateNow();
```

#### Anti-Patterns

The following patterns are common mistakes in Acrobat JavaScript form calculations. Each example shows the **wrong** code and the correct alternative.

**Anti-Pattern 1: Placing calculations in Mouse Up events**

```javascript
// ===== WRONG =====
// Placement: Order.CalcButton → Mouse Up event tab
// Problem: This calculation ONLY runs when the user clicks the button.
// If the user changes Qty or UnitPrice and tabs away, the Total field
// remains stale.

var fQty = this.getField("Order.Line1.Qty");
var fPrice = this.getField("Order.Line1.UnitPrice");
var fTotal = this.getField("Order.Line1.Total");
if (fQty && fPrice && fTotal) {
    fTotal.value = Number(fQty.value) * Number(fPrice.value);
}
```

```javascript
// ===== CORRECT =====
// Placement: Order.Line1.Total → Calculate event tab
// WHY: The Calculate event fires automatically whenever ANY field value
// changes. The Total updates instantly as the user types — no button needed.

var fQty = this.getField("Order.Line1.Qty");
var fPrice = this.getField("Order.Line1.UnitPrice");
if (fQty && fPrice) {
    event.value = safeNum(fQty.value) * safeNum(fPrice.value);
} else {
    event.value = 0;
}
```

**Anti-Pattern 2: Setting other field values inside a Calculate event (EVT-06)**

```javascript
// ===== WRONG =====
// Placement: Order.Subtotal → Calculate event tab
// Problem: Setting ANOTHER field's value inside a Calculate event
// triggers a NEW calculation cascade. With multiple fields doing this,
// you get an exponential cascade that can freeze Acrobat.

event.value = subtotal;
var fTax = this.getField("Order.TaxAmount");
if (fTax) {
    fTax.value = subtotal * 0.08;  // DO NOT DO THIS — causes cascade
}
```

```javascript
// ===== CORRECT =====
// Each calculated field has its OWN Calculate event. Acrobat handles
// the cascade via calcOrderIndex.

// Order.Subtotal → Calculate (calcOrderIndex: 20)
event.value = safeNum(this.getField("Order.Line1.Total").value)
            + safeNum(this.getField("Order.Line2.Total").value);

// Order.TaxAmount → Calculate (calcOrderIndex: 30)
event.value = safeNum(this.getField("Order.Subtotal").value) * 0.08;

// Order.GrandTotal → Calculate (calcOrderIndex: 40)
event.value = safeNum(this.getField("Order.Subtotal").value)
            + safeNum(this.getField("Order.TaxAmount").value);
```

**Anti-Pattern 3: Forgetting Number() coercion (string concatenation)**

```javascript
// ===== WRONG =====
// "10" + "20" = "1020" (string concatenation), NOT 30

var fQty = this.getField("Order.Line1.Qty");
var fPrice = this.getField("Order.Line1.UnitPrice");
if (fQty && fPrice) {
    event.value = fQty.value + fPrice.value;  // "1020", not 30
}
```

```javascript
// ===== CORRECT =====
// WHY: field.value is ALWAYS a string. You MUST convert to number first.

event.value = safeNum(fQty.value) + safeNum(fPrice.value);  // 30
```

**Anti-Pattern 4: Not handling NaN/empty (user sees "NaN")**

```javascript
// ===== WRONG =====
// If UnitPrice is empty (""), Number("") is 0 but Number("abc") is NaN.
// Any arithmetic with NaN produces NaN, displayed as literal "NaN" text.

event.value = Number(fQty.value) * Number(fPrice.value);  // Could be NaN
```

```javascript
// ===== CORRECT =====
// WHY: safeNum() guarantees a numeric return for ANY input.
event.value = safeNum(fQty.value) * safeNum(fPrice.value);
```

**Anti-Pattern 5: Using == instead of === for value comparison**

```javascript
// ===== WRONG =====
// "" == 0 → true (empty field looks like zero)
// "0" == false → true (zero-string looks like false)

if (f.value == 0) {  // BUG: matches empty fields too
    // ...
}
```

```javascript
// ===== CORRECT =====
if (f.value === "") {
    // Field is truly empty
}
if (safeNum(f.value) === 0) {
    // Numeric interpretation is zero
}
```

#### Quick Reference Summary

| Pattern | When to Use | Key Rule |
|---------|-------------|----------|
| `safeNum()` | Every numeric calculation | Always coerce `field.value` before arithmetic |
| `event.value = result` | Every Calculate event | Never set `field.value` directly in Calculate |
| `AFSimple_Calculate` | SUM, PRD, AVG, MIN, MAX of field list | Preferred for simple aggregations (PERF-03) |
| `calcOrderIndex` | Chained/dependent calculations | Lower index = computed first; leave gaps (10, 20, 30) |
| Zero-division guard | Any division operation | Check divisor `!== 0` before dividing |
| `this.calculate = false/true` | Bulk-setting 5+ field **values** | Always use `try/finally`; call `calculateNow()` after |
| `this.delay = true/false` | Bulk-changing 5+ field **appearances** | Always use `try/finally` |
| Master hub Calculate | Forms with 50+ calculated fields | One field computes all; others read from global object |

| Anti-Pattern | Problem | Correct Approach |
|-------------|---------|-----------------|
| Calculation in Mouse Up | Only runs on click, not on field change | Use Calculate event on the target field |
| Setting other fields in Calculate | Causes cascade / infinite loop (EVT-06) | Each field gets its own Calculate; use `calcOrderIndex` |
| Missing `Number()` coercion | `"10" + "20"` = `"1020"` (string concat) | Use `safeNum()` on every `field.value` |
| No NaN/empty handling | User sees "NaN" in form fields | `safeNum()` returns 0 for all non-numeric inputs |
| Using `==` instead of `===` | `"" == 0` is `true`; false matches | Use `===`; coerce explicitly with `safeNum()` |

### 3.3 Dynamic Behavior

Dynamic behavior in Acrobat PDF forms covers conditional visibility, cascading dropdowns, and runtime property changes driven by user interaction. All dynamic logic is placed in **Mouse Up** events on the controlling field (checkbox, radio, dropdown) — never in Calculate events.

#### Event Architecture for Dynamic Behavior

Understanding which event to use for visibility toggling and property changes is critical. The controlling field drives the change; the target fields receive it.

```
User clicks checkbox → Mouse Up fires on checkbox → script sets display/readonly/fillColor on target fields
User selects dropdown → Keystroke (willCommit) fires → script updates dependent dropdown items
```

<!-- WHY: Dynamic behavior (visibility, readonly, required) belongs in MouseUp on the
     TRIGGER field, not in Calculate. Calculate fires on EVERY field change across the
     entire form's calculation order. If you placed visibility logic in Calculate, it
     would re-evaluate on every keystroke in every field — wasting cycles and potentially
     causing flicker. MouseUp fires only when the user explicitly interacts with the
     controlling field, which is exactly when the dynamic behavior should respond. -->

#### Conditional Visibility — Checkbox Toggle

The most common dynamic behavior: a checkbox shows or hides a section of the form. The `display` property controls visibility using named constants.

```javascript
// ================================================
// Purpose: Show/hide the Payment section based on checkbox state
// Event: Mouse Up
// Placement: Field "Form.Options.ShowPayment" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY (EVT-01): This logic is in Mouse Up (not Calculate) because it responds
// to a specific user action — clicking the checkbox. Calculate fires on EVERY
// field change across the form, which would re-evaluate visibility constantly
// and wastefully. Mouse Up fires only when the user clicks THIS checkbox.

var cbField = this.getField("Form.Options.ShowPayment");
if (!cbField) {
    console.println("ERROR: Field Form.Options.ShowPayment not found.");
    return;
}

// WHY: For checkboxes, comparing to "Off" is the standard way to test unchecked
// state in Acrobat. A checked checkbox returns its export value (e.g., "Yes"),
// while an unchecked checkbox always returns "Off".
var isChecked = cbField.value !== "Off";

// WHY (CODE-02): Use display.visible and display.hidden named constants — NEVER
// use raw numbers (0, 1, 2). Named constants are self-documenting and prevent
// bugs from transposing numbers. display.visible = 0, display.hidden = 1,
// display.noPrint = 2, display.noView = 3.
var targetFields = [
    "Form.Payment.Method",
    "Form.Payment.CardNumber",
    "Form.Payment.Expiry",
    "Form.Payment.CVV"
];

// WHY (PERF-02): Updating 4+ fields at once — use this.delay to batch all
// visual changes into a single screen repaint.
try {
    this.delay = true;

    for (var i = 0; i < targetFields.length; i++) {
        var f = this.getField(targetFields[i]);
        if (f) {
            f.display = isChecked ? display.visible : display.hidden;
        } else {
            console.println("WARN: Field not found — " + targetFields[i]);
        }
    }
} finally {
    // WHY (ERR-04): Always restore this.delay in a finally block. If an error
    // occurs mid-loop and this.delay is never reset, the screen freezes —
    // no visual updates will appear until the PDF is closed and reopened.
    this.delay = false;
}
```

#### Conditional Visibility — Radio Button Selection

Radio buttons return the export value of the selected option. Use string comparison to determine which section to show.

```javascript
// ================================================
// Purpose: Show the correct detail section based on payment type selection
// Event: Mouse Up
// Placement: Field "Form.Payment.Type" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: Radio buttons share a field name. When any button in the group is
// clicked, Mouse Up fires on that field. The value property returns the
// export value of the selected radio (e.g., "Credit", "Check", "Wire").

var paymentType = this.getField("Form.Payment.Type");
if (!paymentType) {
    console.println("ERROR: Field Form.Payment.Type not found.");
    return;
}

var selected = paymentType.value;

// WHY: Define section-to-value mapping for clarity and maintainability.
// Adding a new payment type requires only adding a row here.
var sections = [
    { value: "Credit", fieldPrefix: "Form.Payment.Credit" },
    { value: "Check",  fieldPrefix: "Form.Payment.Check" },
    { value: "Wire",   fieldPrefix: "Form.Payment.Wire" }
];

try {
    this.delay = true;

    for (var i = 0; i < sections.length; i++) {
        var sectionField = this.getField(sections[i].fieldPrefix);
        if (sectionField) {
            // WHY (PERF-09): Using hierarchical field names here enables
            // single-call bulk operations. Setting display on a parent field
            // (e.g., "Form.Payment.Credit") hides ALL children underneath
            // (e.g., "Form.Payment.Credit.CardNum", "Form.Payment.Credit.Expiry").
            // This is N times more efficient than iterating each child field.
            sectionField.display = (selected === sections[i].value)
                ? display.visible
                : display.hidden;
        }
    }
} finally {
    this.delay = false;
}
```

#### Hierarchical Bulk Visibility

Acrobat's hierarchical field naming enables powerful bulk operations. Setting `display` on a parent field name automatically applies to ALL child fields underneath it. This is the most efficient approach for showing/hiding entire form sections.

```javascript
// ================================================
// Purpose: Show/hide an entire form section with one call using hierarchy
// Event: Mouse Up
// Placement: Field "Form.Options.ShowDetails" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY (PERF-09): When fields use hierarchical naming like:
//   Section.Detail.Name
//   Section.Detail.Address
//   Section.Detail.Phone
//   Section.Detail.Email
// Setting display on the PARENT "Section.Detail" hides ALL children
// in a single call. This replaces iterating and hiding each child
// individually — one getField + one property set vs N getField + N sets.

var cbField = this.getField("Form.Options.ShowDetails");
if (!cbField) { return; }

var isChecked = cbField.value !== "Off";

// WHY: One call hides/shows the entire section and all its child fields.
// No loop, no field array, no delay needed for a single property change.
var sectionParent = this.getField("Section.Detail");
if (sectionParent) {
    sectionParent.display = isChecked ? display.visible : display.hidden;
} else {
    console.println("ERROR: Parent field Section.Detail not found.");
}
```

#### Cascading Dropdown Template

Cascading dropdowns are a common requirement: selecting a value in a parent dropdown populates a dependent child dropdown with a filtered set of options. The data mapping lives **either** in a document-level script (for static, rarely-changing data) **or** in a JSON file embedded as a PDF attachment (for data that gets updated periodically by a non-developer — see "Data-Driven Dropdowns from PDF Attachments" below). The cascading logic runs in the parent's **Keystroke** event when `event.willCommit` is true.

**Step 1: Document-level data structure**

```javascript
// ================================================
// Purpose: Data mapping for cascading Country → State dropdowns
// Placement: Document-level script named "CascadeData"
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: Storing the cascade data in a document-level script keeps it
// centralized, maintainable, and separate from the event logic. Adding
// a new country or state requires editing only this data structure.

var CASCADE_DATA = {
    "Country": {
        "United States": ["Alabama", "Alaska", "Arizona", "Arkansas", "California",
                          "Colorado", "Connecticut", "Delaware", "Florida", "Georgia"],
        "Canada": ["Alberta", "British Columbia", "Manitoba", "New Brunswick",
                   "Newfoundland", "Nova Scotia", "Ontario", "Quebec", "Saskatchewan"],
        "Brazil": ["Acre", "Alagoas", "Amazonas", "Bahia", "Ceara",
                   "Distrito Federal", "Goias", "Minas Gerais", "Parana", "Rio de Janeiro",
                   "Rio Grande do Sul", "Santa Catarina", "Sao Paulo"]
    }
};

/**
 * GetCascadeOptions — Return the child options for a given parent value.
 * @param {string} cascadeKey  The cascade data key (e.g., "Country")
 * @param {string} parentValue The selected parent value
 * @returns {Array} Array of child option strings, or empty array if no match
 */
function GetCascadeOptions(cascadeKey, parentValue) {
    if (!CASCADE_DATA[cascadeKey]) {
        console.println("WARN: Cascade key not found — " + cascadeKey);
        return [];
    }
    return CASCADE_DATA[cascadeKey][parentValue] || [];
}
```

**Step 2: Parent dropdown Keystroke event (cascading logic)**

```javascript
// ================================================
// Purpose: Cascade Country selection to State dropdown
// Event: Keystroke
// Placement: Field "Form.Address.Country" → Keystroke event
// Privilege: Non-privileged
// Dependencies: Document-level script "CascadeData"
// ================================================

// WHY: Cascading logic is placed in the Keystroke event with a willCommit
// check — NOT in Calculate. Reasons:
// 1. Calculate fires on EVERY field change across the entire form, not just
//    when this dropdown changes. This would needlessly repopulate the child
//    dropdown hundreds of times during normal form filling.
// 2. Keystroke with willCommit fires only when the user actually selects
//    a new value in THIS dropdown — the exact moment cascading is needed.
// 3. Keystroke fires BEFORE the value is committed, giving us the new
//    selection in event.value to drive the cascade.

if (event.willCommit) {
    var selectedCountry = event.value;

    var stateField = this.getField("Form.Address.State");
    if (!stateField) {
        console.println("ERROR: Field Form.Address.State not found.");
        return;
    }

    // WHY: Always clear the dependent field's current value and items
    // before repopulating. If the user switches from "United States" to
    // "Canada", the previously selected US state would be invalid.
    stateField.clearItems();
    stateField.value = "";

    // WHY: Also reset any fields that cascade from the State dropdown
    // (e.g., City). When the parent changes, all downstream dependents
    // must be cleared to prevent stale selections.
    var cityField = this.getField("Form.Address.City");
    if (cityField) {
        cityField.clearItems();
        cityField.value = "";
    }

    if (selectedCountry !== "") {
        var options = GetCascadeOptions("Country", selectedCountry);

        if (options.length > 0) {
            // WHY: setItems() replaces ALL dropdown items at once. This is
            // more efficient than calling insertItemAt() in a loop, which
            // triggers a UI refresh per insertion.
            // Prepend an empty "select" prompt so the user must make an
            // explicit choice rather than defaulting to the first item.
            var items = [""];
            for (var i = 0; i < options.length; i++) {
                items.push(options[i]);
            }
            stateField.setItems(items);
        }
    }
}
```

**Step 3: Three-level cascade (State → City)**

```javascript
// ================================================
// Purpose: Cascade State selection to City dropdown (third level)
// Event: Keystroke
// Placement: Field "Form.Address.State" → Keystroke event
// Privilege: Non-privileged
// Dependencies: Document-level script "CascadeData" (with City data added)
// ================================================

// WHY: Same pattern as Country → State. Each cascade level uses the same
// willCommit check and clear-then-populate approach.

if (event.willCommit) {
    var selectedState = event.value;

    var cityField = this.getField("Form.Address.City");
    if (!cityField) {
        console.println("ERROR: Field Form.Address.City not found.");
        return;
    }

    cityField.clearItems();
    cityField.value = "";

    if (selectedState !== "") {
        // WHY: For a three-level cascade, add a "State" key to CASCADE_DATA
        // with state-to-city mappings (same structure as Country-to-State).
        var options = GetCascadeOptions("State", selectedState);

        if (options.length > 0) {
            var items = [""];
            for (var i = 0; i < options.length; i++) {
                items.push(options[i]);
            }
            cityField.setItems(items);
        }
    }
}
```

#### Data-Driven Dropdowns from PDF Attachments (JSON)

A common production scenario: the dropdown options come from a list that someone other than the form developer maintains — a customer database, a parts catalog, a list of ports updated by ops. Hardcoding the data inside a document-level script means every update requires rebuilding the PDF (or at least re-injecting the script). The alternative is to embed the data as a **JSON file attached to the PDF** and have a document-level script load it on open via `getDataObjectContents()` + `util.stringFromStream()`.

WHY pick attachment-based over hardcoded:

| Concern | Hardcoded in document script | Embedded JSON attachment |
|---|---|---|
| Update by non-developer | Requires editing JS code inside the PDF | Replace the attached file (e.g., via `pdf-lib` from a CSV/XLSX export) |
| Round-trip on data change | Re-inject script → resave PDF | Re-attach JSON → resave PDF (no script touch) |
| Auditability of changes | Buried in JS string | JSON diff in source control |
| List size limit (perf) | Acceptable up to ~200 items | Acceptable up to ~10000 items with `setItems` |
| Distribution model | Single PDF | Single PDF (data travels with the form) |

When the data changes weekly or comes from an external system, attachment-based wins. When the data is small, static, and hand-curated by the developer, hardcoded is simpler.

**Step 1: Loader function (read JSON attachment safely)**

```javascript
// ================================================
// Purpose: Load and parse a JSON file attached to the PDF
// Placement: Document-level script "loadClients" (or named after the dataset)
// Privilege: Non-privileged
// Dependencies: A file named "clients.json" attached to the PDF
//               (Acrobat Pro: View > Show/Hide > Navigation Panes > Attachments)
// ================================================

// WHY (ERR-01, ERR-02): The loader is wrapped in try/catch and returns null
// on any failure. Callers MUST null-check the return value and abort the
// repopulate flow on null — see "Fail-Safe" pattern in Step 2. Throwing
// here would leave the dropdown in an inconsistent half-populated state.

function loadClientsJSONData() {
    try {
        // getDataObjectContents returns a ReadStream of the attached file's bytes.
        // It throws if the attachment name does not exist in the document.
        var stream = this.getDataObjectContents("clients.json");
        if (!stream) {
            console.println("loadClients: attachment 'clients.json' not found.");
            return null;
        }

        // util.stringFromStream decodes the byte stream as text in the given
        // charset. UTF-8 is correct for any modern JSON file.
        var text = util.stringFromStream(stream, "utf-8");
        return JSON.parse(text);
    } catch (e) {
        // Common failures: attachment missing, malformed JSON, encoding mismatch.
        // Logging instead of alerting keeps form-fill UX uninterrupted on open.
        console.println("loadClients: failed to load — " + e.message);
        return null;
    }
}
```

**Step 2: State Preservation — refresh items without losing the user's selection**

The naive refresh — call `setItems()` whenever the document opens — destroys any selection the user had made before saving. Acrobat does not automatically reapply the previous selection after `setItems()`. The fix is to **snapshot the current value, replace items, then restore the value**.

```javascript
// ================================================
// Purpose: Repopulate the Clients dropdown from JSON attachment, preserving
//          any selection the user had made before saving the PDF
// Placement: Document-level script (same script as loadClientsJSONData)
// Privilege: Non-privileged
// Dependencies: loadClientsJSONData() above
// ================================================

// WHY: When the user opens a partially-filled PDF, we want to refresh the
// dropdown options (in case the JSON was updated since last save) WITHOUT
// throwing away the value they previously selected. Three-step pattern:
//
//   1. SNAPSHOT — read field.value before any mutation
//   2. REPLACE  — call setItems() with the new options array
//   3. RESTORE  — write the snapshotted value back to field.value
//
// If the previously selected value is no longer present in the new items
// list, Acrobat keeps the assignment as a "free text" value on a regular
// ComboBox (or rejects it on an editable=false ComboBox). Either way the
// user is alerted by the visual mismatch, which is the correct UX — they
// know to pick again.
//
// FAIL-SAFE: If loadClientsJSONData() returns null (e.g., attachment was
// removed), we ABORT before clearing the existing items. Wiping the
// dropdown on a load failure would leave the user with no options at all.

function loadClientsToDropdown() {
    var field = this.getField("Form.Order.ClientID");
    if (!field) {
        console.println("loadClients: field 'Form.Order.ClientID' not found.");
        return;
    }
    if (field.type !== "combobox") {
        console.println("loadClients: field is not a combobox — abort.");
        return;
    }

    var clientData = loadClientsJSONData();
    if (!clientData) return;  // FAIL-SAFE: keep existing items intact

    // 1. SNAPSHOT
    var savedValue = field.value;

    // 2. REPLACE — build [displayText, exportValue] pairs.
    //    The leading "-" placeholder gives the user a way to "unselect"
    //    without typing free text.
    var items = [["-", "null"]];
    for (var i = 0; i < clientData.length; i++) {
        var c = clientData[i];
        if (c.label && c.value) {
            items.push([c.label, c.value]);
        }
    }
    field.setItems(items);

    // 3. RESTORE — only re-apply if the user actually had a meaningful
    //    selection. Skipping the placeholder avoids re-selecting "-" on
    //    every open of a fresh form.
    if (savedValue && savedValue !== "null") {
        field.value = savedValue;
    }
}
```

**Step 3: State Preservation across a cascade (parent + child restoration)**

When the loader runs at open time on a cascade (Maker → Model, Country → State, Type → Model → Serial), it must restore BOTH the parent and the child — otherwise restoring the parent triggers the cascade's "clear child" behavior and the user loses the child selection.

```javascript
// ================================================
// Purpose: Repopulate Maker dropdowns and restore Maker + Model cascade
// Placement: Document-level script "loadEquipments"
// Privilege: Non-privileged
// Dependencies: loadEquipmentsJSONData() (same pattern as Step 1),
//               equipments.json attached with structure:
//                 { "MAKER_NAME": ["MODEL1", "MODEL2", ...], ... }
// ================================================

// WHY: The trick is that we do NOT call the cascade's normal "Keystroke
// (willCommit)" handler — that would clear the child. Instead we:
//   1. Snapshot BOTH parent (Maker) and child (Model) values
//   2. setItems() on the parent with the fresh list
//   3. Re-assign the saved parent value
//   4. MANUALLY repopulate the child's items list from the data, including
//      its own state preservation (if the saved Model still exists in the
//      new data, restore it; otherwise leave the child empty for the user
//      to pick again)
// This avoids triggering the cascade event mid-restore, which would race
// against the value assignment and either clear the child or leave it
// stale depending on Acrobat version.

function loadMakersToDropdown(linesQuantity) {
    var data = loadEquipmentsJSONData();
    if (!data) return;  // FAIL-SAFE

    // Build the makers list once (same for every row).
    var makers = [];
    for (var key in data) {
        if (data.hasOwnProperty(key)) makers.push(key);
    }

    for (var i = 0; i < linesQuantity; i++) {
        var makerField = this.getField("Equipment." + i + ".Maker");
        var modelField = this.getField("Equipment." + i + ".Model");
        if (!makerField || makerField.type !== "combobox") continue;

        // SNAPSHOT both parent and child
        var savedMaker = makerField.value;
        var savedModel = modelField ? modelField.value : null;

        // REPLACE parent items
        makerField.setItems(makers);

        // Nothing more to do if the user had not selected a Maker yet.
        if (!savedMaker || savedMaker === " ") continue;

        // RESTORE parent
        makerField.value = savedMaker;

        // RESTORE child by repopulating its items from the new data and
        // re-assigning the saved Model if still present.
        if (modelField && data[savedMaker]) {
            var models = ["-"].concat(data[savedMaker]);
            modelField.setItems(models);

            if (savedModel && savedModel !== "-" &&
                data[savedMaker].indexOf(savedModel) >= 0) {
                modelField.value = savedModel;
            }
        }
    }
}
```

For three-level cascades (Type → Model → Serial), apply the same pattern recursively: snapshot all three, restore parent, repopulate model and check if savedModel still exists, restore model, repopulate serial and check if savedSerial still exists, restore serial.

**Step 4: Auto-execute on document open**

Place a single function call at the **bottom** of the document-level script. This is what makes the loader actually run when the PDF opens.

```javascript
// At the very bottom of the "loadClients" document-level script:
loadClientsToDropdown();

// At the bottom of "loadEquipments":
loadMakersToDropdown(3);  // 3 rows in the equipments table
```

WHY at the bottom of a document-level script (not in a Doc/Open action):
- Document-level scripts execute exactly once per open, in the order they appear in the Document JavaScripts dialog. Putting the call at the bottom guarantees the function is defined before being invoked.
- Doc/Open actions are stored separately and may run before all document scripts are parsed in older Reader versions, causing `ReferenceError` race conditions.
- The bottom-of-script call also runs when the developer manually invokes the script from the Acrobat Pro Document JavaScripts dialog ("OK" button) — useful for testing without reopening the PDF.

**Step 5: ComboBox field configuration (the part everyone forgets)**

For the cascade event handler (`setEquipmentModels()` in the parent's Keystroke) to fire **immediately** when the user picks a value from the dropdown list — instead of only on Tab-out or focus change — the field MUST be configured this way in Acrobat Pro:

| Properties tab | Setting | Value |
|---|---|---|
| **Format** | Select format category | **Custom** |
| **Format** | Custom Keystroke Script | `setEquipmentModels();` (or your handler name) |
| **Options** | **Commit selected value immediately** | ☑ **Checked** (mandatory) |

Without "Commit selected value immediately", the Keystroke event for ComboBox does fire — but only when focus leaves the field. The user picks "JRC" from the dropdown, the Model dropdown stays empty, they click on Model, and only then the cascade runs. This is invariably reported as a bug. **Always include this configuration in placement instructions for cascading ComboBox handlers.**

#### Anti-Pattern: Static Hardcoded Items Without Auto-Execute

The single most common cause of "I added a new option to my data and it's not showing up" is this combination:

1. The dropdown's items were set **once** by manually running a populate function from the Document JavaScripts dialog ("OK" button) at form-build time.
2. The data lives in a `var FOO_DATA = { ... }` at the top of the script.
3. The script has **no call** at the bottom (no auto-execute), or the call is commented out (e.g., `//loadFoo(4);`).

When the developer later edits `FOO_DATA` and saves the script, the dropdown items are NOT updated — they were baked into the field at the moment `setItems()` ran, and `setItems()` never ran again. The dropdown is essentially a stale cache.

**Diagnosis checklist** when a user reports "my new dropdown option doesn't appear":

1. Open the Document JavaScripts dialog (Acrobat Pro: Tools > JavaScript > Document JavaScripts).
2. Look at the relevant script. Is there an unconditional call to the populate function at the bottom (not inside a function definition, not commented out)?
3. If no — the dropdown is stale. Either (a) add the auto-execute line at the bottom, or (b) instruct the user to run `populateFoo(N)` once in the JS console (Ctrl+J).
4. If yes — check the data structure for the missing entry, then verify the loader function is iterating it correctly.

**Fix template:** Convert the script to the State Preservation pattern in Steps 2–4 above. After applying the fix, the dropdown self-heals on every open — no manual re-run needed when the data changes.

#### Maintenance Workflow: Updating Live Data Without Rebuilding the PDF

When the JSON attachment OR the document-level script needs to change in a deployed PDF, the typical workflow is to use a small Node script with `pdf-lib` (run outside Acrobat, on the developer's machine or in CI):

| Change | Tool | Effect |
|---|---|---|
| Update JSON content (e.g., new client added) | `pdf-lib` script that re-attaches the file via `pdfDoc.attach(bytes, "clients.json", { ... })` after clearing the old entry from the `EmbeddedFiles` Names array | Acrobat reopens; loader script runs; State Preservation kicks in; user's existing selections survive |
| Update document-level JavaScript | `pdf-lib` script that walks `Catalog → Names → JavaScript → Names`, finds `[scriptName, actionRef]`, and replaces the `/JS` value in the action dict with the new code | Acrobat reopens; new script runs on next open; old script is orphaned in the PDF body (pdf-lib does not GC) |

These external maintenance scripts complement the on-document JavaScript. The document-level loader (Steps 1–4) handles the runtime side; the external script handles the build/maintenance side. Together they enable a workflow where data updates do not require Acrobat Pro at all — just `node update-clients.mjs` from CI.

> **Verification tip**: After replacing an attachment or script, extract it back from the saved PDF (pdf-lib's `PDFRawStream.getContents()` plus `zlib.inflateSync` if `Filter == FlateDecode`) and grep for a known string from your update. The most common bug in these tooling scripts is forgetting to flush a stream or pointing at a stale ref — confirming the round-trip end-to-end catches it immediately.

---

#### Conditional Visibility — Dropdown-Driven

```javascript
// ================================================
// Purpose: Show/hide form sections based on dropdown selection
// Event: Keystroke
// Placement: Field "Form.Type.Category" → Keystroke event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: For dropdowns, use Keystroke with willCommit (not Mouse Up).
// Mouse Up on a combobox fires when the dropdown list OPENS, not when
// the user selects a value. Keystroke with willCommit fires when the
// user actually commits a selection.

if (event.willCommit) {
    var selected = event.value;

    // WHY: Map each dropdown value to the parent field name of its section.
    // Using hierarchical parent names means one display change hides all
    // children — no need to list every individual field.
    var sectionMap = {
        "Individual": "Form.Section.Individual",
        "Business":   "Form.Section.Business",
        "Government": "Form.Section.Government"
    };

    try {
        this.delay = true;

        // WHY: Iterate all sections. Show the one matching the selected
        // value; hide all others. This approach scales to any number of
        // sections without if/else chains.
        for (var key in sectionMap) {
            if (sectionMap.hasOwnProperty(key)) {
                var sectionField = this.getField(sectionMap[key]);
                if (sectionField) {
                    sectionField.display = (selected === key)
                        ? display.visible
                        : display.hidden;
                }
            }
        }
    } finally {
        this.delay = false;
    }
}
```

#### Dynamic Property Changes — Readonly, Required, and FillColor

Beyond visibility, dynamic behavior includes changing field properties based on conditions. Common patterns: a checkbox that makes a section editable, a dropdown that marks fields as required, or a condition that highlights fields.

```javascript
// ================================================
// Purpose: Enable/disable payment fields based on checkbox + mark as required
// Event: Mouse Up
// Placement: Field "Form.Options.PaymentRequired" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

var cbField = this.getField("Form.Options.PaymentRequired");
if (!cbField) { return; }

var isRequired = cbField.value !== "Off";

var paymentFields = [
    { name: "Form.Payment.CardNumber", label: "Card Number" },
    { name: "Form.Payment.Expiry",     label: "Expiry Date" },
    { name: "Form.Payment.CVV",        label: "CVV" }
];

// WHY (PERF-02): Updating readonly, required, fillColor, and userName
// across 3 fields = 12+ property changes. Use this.delay to batch them.
try {
    this.delay = true;

    for (var i = 0; i < paymentFields.length; i++) {
        var f = this.getField(paymentFields[i].name);
        if (!f) {
            console.println("WARN: Field not found — " + paymentFields[i].name);
            continue;
        }

        // WHY: readonly = true makes the field non-editable but still visible.
        // This is different from display.hidden (which removes the field from
        // view entirely). Use readonly when the field should be seen but not
        // changed; use display.hidden when it should disappear completely.
        f.readonly = !isRequired;

        // WHY: required = true tells Acrobat this field must be filled before
        // the form can be submitted. Acrobat enforces this in its own
        // submission checks, and we also enforce it in our pre-submission
        // validation (Section 3.1).
        f.required = isRequired;

        // WHY (A11Y-03): Visual feedback PLUS text. The fillColor change is
        // visible to sighted users; the userName tooltip is accessible to
        // screen readers and appears on hover for everyone.
        if (isRequired) {
            f.fillColor = color.white;
            f.userName = paymentFields[i].label + " (required)";
        } else {
            f.fillColor = color.ltGray;
            f.userName = paymentFields[i].label + " (not applicable)";
        }
    }
} finally {
    this.delay = false;
}
```

#### Anti-Patterns and Common Mistakes

##### Anti-Pattern 1: Using Magic Numbers for Display Property

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: display = 1 is a magic number. Other developers (and your future
// self) must memorize that 1 = hidden, 0 = visible, 2 = noPrint, 3 = noView.
// This is error-prone and violates CODE-02.

var f = this.getField("Form.Section.Payment");
if (f) {
    f.display = 1;  // What does 1 mean? hidden? noPrint? noView?
}
```

**Correct approach**:

```javascript
// GOOD — named constants are self-documenting (CODE-02)
var f = this.getField("Form.Section.Payment");
if (f) {
    f.display = display.hidden;  // Unambiguous
}
```

##### Anti-Pattern 2: Visibility Logic in Calculate Event

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Calculate event of some field
// Problem: Calculate fires on EVERY change to ANY field in the calculation
// order. This means visibility toggling runs constantly while the user is
// filling in unrelated fields — wasting CPU and potentially causing flicker
// as fields appear and disappear during typing.

var cb = this.getField("Form.Options.ShowPayment");
if (cb && cb.value !== "Off") {
    this.getField("Form.Payment.Method").display = display.visible;
} else {
    this.getField("Form.Payment.Method").display = display.hidden;
}

event.value = ""; // Pretending this is a "calculation"
```

**Correct approach**: Place visibility logic in the **Mouse Up** event on the controlling checkbox. It fires only when the user clicks the checkbox.

##### Anti-Pattern 3: Cascading Dropdown Logic in Calculate Event

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Calculate event
// Problem: Every time ANY field in the form changes, this code clears and
// repopulates the State dropdown. This means:
// 1. While typing in a Name field, the State dropdown flickers.
// 2. The user's State selection gets cleared on every unrelated field change.
// 3. Performance degrades as the form grows.

var country = this.getField("Form.Address.Country").value;
var stateField = this.getField("Form.Address.State");
stateField.clearItems();  // Fires on EVERY field change!
// ... repopulate logic
event.value = "";
```

**Correct approach**: Place cascading logic in the parent dropdown's **Keystroke** event with `event.willCommit` check. It fires only when the user commits a new selection in the parent dropdown.

##### Anti-Pattern 4: Missing this.delay for Batch Visual Updates

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: Without this.delay, Acrobat repaints the screen after EACH
// individual display change. For 10 fields, that is 10 separate repaints.
// The user sees fields appearing one-by-one in a visible cascade.

var fields = ["Field.1", "Field.2", "Field.3", "Field.4", "Field.5",
              "Field.6", "Field.7", "Field.8", "Field.9", "Field.10"];

for (var i = 0; i < fields.length; i++) {
    var f = this.getField(fields[i]);
    if (f) {
        f.display = display.visible;  // Screen repaints here — 10 times!
    }
}
```

**Correct approach**: Wrap in `this.delay = true` / `false` with `try/finally` (PERF-02, ERR-04).

##### Anti-Pattern 5: Missing Dependent Field Reset in Cascading Dropdowns

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: When the user changes Country from "United States" to "Canada",
// the State dropdown is repopulated, but the previously selected US state
// value remains in the field. The user now appears to have selected
// "California" from the Canadian provinces list.

if (event.willCommit) {
    var options = GetCascadeOptions("Country", event.value);
    var stateField = this.getField("Form.Address.State");
    stateField.setItems(options);  // Items updated, but old value persists!
    // BUG: stateField.value is still "California"
}
```

**Correct approach**: Always clear dependent field values AND items before repopulating. Clear ALL downstream dependents (State clears City, City clears Neighborhood, etc.).

#### Quick Reference Table

| Dynamic Need | Event | Pattern |
|---|---|---|
| Checkbox → show/hide section | Mouse Up (checkbox) | `field.display = display.visible/hidden` |
| Radio → show/hide sections | Mouse Up (radio) | Iterate section map, show match, hide others |
| Dropdown → show/hide sections | Keystroke (willCommit) | Section map with hierarchical parent names |
| Dropdown → cascade child dropdown | Keystroke (willCommit) | `clearItems()` + `setItems()` on child |
| Checkbox → enable/disable section | Mouse Up (checkbox) | `field.readonly = true/false` |
| Condition → mark fields required | Mouse Up (trigger) | `field.required = true/false` + userName |
| Bulk show/hide via parent name | Mouse Up or Keystroke | `parentField.display = display.hidden` |
| 5+ field visual updates | Any | Wrap in `this.delay = true/false` with `try/finally` |

| Anti-Pattern | Problem | Correct Approach |
|---|---|---|
| `display = 1` instead of `display.hidden` | Magic number — unreadable, error-prone (CODE-02) | Use `display.visible`, `display.hidden`, `display.noPrint`, `display.noView` |
| Visibility logic in Calculate event | Fires on every field change — wasteful, causes flicker (EVT-01) | Use Mouse Up on the trigger field |
| Cascading dropdown in Calculate | Clears/repopulates child on every form change (EVT-01) | Use Keystroke with `event.willCommit` on parent dropdown |
| Missing `this.delay` for 5+ updates | Visible flicker from per-field repaints (PERF-02) | Wrap in `this.delay = true/false` with `try/finally` |
| Not resetting dependent values | Stale child selections after parent change | Clear value AND items on ALL downstream dependents |

### 3.4 Form Submission

Form submission in Acrobat PDF forms covers sending form data to a server, emailing the form or its data, and exporting form data to files. All submission logic belongs in **Mouse Up** events on submit buttons — never in Calculate events. Pre-submission validation (Section 3.1) must run before any submission call.

#### Event Architecture for Submission

```
User clicks Submit button → Mouse Up fires → validate all required fields →
    if valid: submitForm / mailForm / mailDoc
    if invalid: highlight errors, show summary alert, block submission
```

<!-- WHY: Submission belongs in Mouse Up because:
     1. It is a user-initiated action — the user explicitly clicks "Submit".
     2. Calculate fires on every field change — placing submitForm there
        would attempt to submit the form on every keystroke (EVT-01).
     3. Mouse Up provides a natural pre-submission validation checkpoint.
     4. Mouse Up fires after the field event pipeline is complete, so all
        field values are finalized and validated. -->

#### submitForm Template — Server Submission

`this.submitForm()` sends form data to a URL. It works in **both Acrobat Pro and Adobe Reader** without special rights — this is the primary Reader-compatible submission method.

```javascript
// ================================================
// Purpose: Submit form data to a server endpoint as XFDF
// Event: Mouse Up
// Placement: Button "Form.Actions.Submit" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: Document-level scripts "ErrorFeedback", "ValidationPatterns" (for pre-validation)
// ================================================

// WHY (COMPAT-02): submitForm works in Adobe Reader without extended rights
// or trustedFunction wrappers. It is the most universally compatible method
// for sending form data from a PDF. No folder-level script needed.

// --- Step 1: Pre-submission validation (reuses Section 3.1 pattern) ---
var requiredFields = [
    { name: "Form.Contact.Name",  label: "Name" },
    { name: "Form.Contact.Email", label: "Email" },
    { name: "Form.Order.Total",   label: "Order Total" }
];

var errors = [];
var firstErrorField = null;

try {
    this.delay = true;

    for (var i = 0; i < requiredFields.length; i++) {
        var entry = requiredFields[i];
        var f = this.getField(entry.name);

        if (!f) {
            console.println("WARN: Required field not found — " + entry.name);
            continue;
        }

        var val = f.valueAsString.replace(/^\s+|\s+$/g, "");

        if (val === "" || val === f.defaultValue) {
            errors.push(entry.label);
            SetFieldError.call(this, entry.name, entry.label + " is required.");
            if (!firstErrorField) {
                firstErrorField = entry.name;
            }
        } else {
            ClearFieldError.call(this, entry.name, entry.label);
        }
    }
} finally {
    this.delay = false;
}

if (errors.length > 0) {
    // WHY: Block submission and show summary. Never submit invalid data.
    app.alert(
        "Please complete the following required fields:\n\n\u2022 " +
        errors.join("\n\u2022 ") +
        "\n\nFields with errors are highlighted in red.",
        1
    );

    var firstField = this.getField(firstErrorField);
    if (firstField) { firstField.setFocus(); }
    return;
}

// --- Step 2: Submit the form ---
try {
    this.submitForm({
        // WHY: cURL is the server endpoint that will receive the form data.
        // Use HTTPS in production to protect form data in transit (SEC-04).
        cURL: "https://example.com/api/form-submit",

        // WHY: cSubmitAs controls the data format:
        //   "XFDF" — XML-based, lightweight, widely supported (RECOMMENDED)
        //   "FDF"  — binary, compact, older format
        //   "PDF"  — sends the entire PDF file (large)
        //   "HTML" — URL-encoded name=value pairs (simple, limited)
        cSubmitAs: "XFDF",

        // WHY: aFields limits which fields are submitted. Omit this parameter
        // to submit ALL form fields. Use it to exclude sensitive fields or
        // send only relevant sections.
        // aFields: ["Form.Contact.Name", "Form.Contact.Email", "Form.Order.Total"],

        // WHY: bEmpty controls whether empty fields are included.
        // true = include empty fields (server gets a complete snapshot)
        // false = omit empty fields (smaller payload)
        bEmpty: false
    });
} catch (e) {
    // WHY (ERR-05): submitForm can fail due to network issues, blocked URLs,
    // or security restrictions. Always catch and inform the user.
    app.alert("Submission failed: " + e.message + "\n\nPlease try again or contact support.", 0);
    console.println("Submit error: " + e.message);
}
```

**Submission format comparison**:

| Format | `cSubmitAs` | Size | Reader | Best For |
|--------|-------------|------|--------|----------|
| XFDF | `"XFDF"` | Small | Yes | Server processing, XML-based workflows |
| FDF | `"FDF"` | Small | Yes | Legacy systems, Acrobat interop |
| PDF | `"PDF"` | Large | Yes | Full document archival with annotations |
| HTML | `"HTML"` | Smallest | Yes | Simple web form backends (CGI, PHP) |

#### mailForm Template — Email Form Data (Reader-Compatible)

`this.mailForm()` opens the user's default email client with form data attached. It works in **Adobe Reader** without special rights. The `bUI: true` parameter ensures the user sees the email before sending (required in Reader).

```javascript
// ================================================
// Purpose: Email form data as FDF attachment via user's email client
// Event: Mouse Up
// Placement: Button "Form.Actions.EmailData" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: Pre-submission validation (optional but recommended)
// ================================================

// WHY (COMPAT-02): mailForm works in Adobe Reader without extended rights.
// It opens the system's default email client with the form data attached
// as an FDF file. The user must manually click Send — this is by design
// for security (the PDF cannot silently send email).

// WHY: bUI MUST be true. When bUI is false, the email is sent silently
// without user interaction — this requires trustedFunction privileges
// and is NOT available in Reader. Always use bUI: true for Reader
// compatibility.

try {
    this.mailForm({
        bUI: true,
        cTo: "forms@example.com",
        cCc: "",
        cBcc: "",
        cSubject: "Form Submission — " + this.info.Title,
        cMsg: "Please find the attached form data.\n\nSubmitted: " +
              util.printd("yyyy-mm-dd HH:MM:ss", new Date())
    });
} catch (e) {
    app.alert("Could not open email client: " + e.message, 0);
    console.println("mailForm error: " + e.message);
}
```

#### mailDoc Template — Email Entire PDF (Reader-Compatible)

`this.mailDoc()` emails the entire PDF document (not just the data). Like `mailForm()`, it works in Reader with `bUI: true`.

```javascript
// ================================================
// Purpose: Email the complete PDF document via user's email client
// Event: Mouse Up
// Placement: Button "Form.Actions.EmailPDF" → Mouse Up event
// Privilege: Non-privileged (with bUI: true)
// Dependencies: Pre-submission validation (optional but recommended)
// ================================================

// WHY: mailDoc sends the ENTIRE PDF file as an attachment, including all
// form data, annotations, and the visual layout. Use this when the
// recipient needs to see the completed form exactly as it appears.
// Use mailForm instead when only the data values are needed.

// WHY: bUI: true is required for Reader compatibility. With bUI: false,
// Acrobat sends the email silently — this requires a trustedFunction
// wrapper and does NOT work in Reader.

try {
    this.mailDoc({
        bUI: true,
        cTo: "forms@example.com",
        cCc: "",
        cBcc: "",
        cSubject: "Completed Form — " + this.info.Title,
        cMsg: "Please find the completed form attached.\n\nSubmitted: " +
              util.printd("yyyy-mm-dd HH:MM:ss", new Date())
    });
} catch (e) {
    app.alert("Could not open email client: " + e.message, 0);
    console.println("mailDoc error: " + e.message);
}
```

#### FDF/XFDF Export Template — Disk Export (Privileged)

Exporting form data to a file on disk (`exportAsFDF`, `exportAsXFDF`) is a **security-restricted** operation. It requires a `trustedFunction` wrapper defined in a **folder-level script** (NOT a document-level script).

<!-- WHY: exportAsFDF/exportAsXFDF writes to the local file system. Acrobat
     restricts this to prevent malicious PDFs from silently writing files.
     Document-level scripts are non-privileged — they cannot perform file
     I/O. Only folder-level scripts (stored in the user's JavaScripts
     folder) have the privilege level required. The trustedFunction wrapper
     elevates a document-level call to folder-level privilege for the
     duration of the beginPriv/endPriv block. -->

**Step 1: Folder-level script** (install in `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\exportHelper.js`):

```javascript
// ================================================
// Purpose: Trusted export helper for FDF/XFDF file export
// Placement: Folder-level script — save as exportHelper.js in:
//   Windows: %AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\
//   macOS: ~/Library/Application Support/Adobe/Acrobat/DC/JavaScripts/
// Privilege: Folder-level (privileged)
// Dependencies: None
// ================================================

// WHY (SEC-02): trustedFunction MUST be defined in a folder-level script.
// Defining it in a document-level script would be pointless — document-level
// scripts are non-privileged, and trustedFunction only works when the
// defining context is already privileged (folder-level or console).

var ExportFormData = app.trustedFunction(function(oDoc, cFilePath, bXFDF) {
    // WHY (SEC-03): beginPriv/endPriv MUST be paired inside the trusted
    // function. beginPriv elevates the execution context to privileged;
    // endPriv drops it back. Missing endPriv leaves an elevated context
    // open — a security risk.
    app.beginPriv();

    try {
        if (bXFDF) {
            oDoc.exportAsXFDF({
                cPath: cFilePath
            });
        } else {
            oDoc.exportAsFDF({
                cPath: cFilePath
            });
        }
        app.alert("Form data exported successfully to:\n" + cFilePath, 3);
    } catch (e) {
        // WHY (SEC-07): Always handle NotAllowedError — this fires when
        // the security policy blocks the operation even with trusted context
        // (e.g., enterprise lockdown, sandboxed Reader).
        app.alert("Export failed: " + e.message, 0);
        console.println("Export error: " + e.message +
            " at " + (e.fileName || "unknown") + ":" + (e.lineNumber || "?"));
    }

    app.endPriv();
});
```

**Step 2: Document-level call** (in the PDF's Mouse Up event):

```javascript
// ================================================
// Purpose: Trigger FDF export via trusted helper
// Event: Mouse Up
// Placement: Button "Form.Actions.ExportFDF" → Mouse Up event
// Privilege: Non-privileged (calls folder-level trustedFunction)
// Dependencies: Folder-level script "exportHelper.js"
// ================================================

// WHY: This document-level script cannot call exportAsFDF directly —
// it would throw NotAllowedError. Instead, it calls the folder-level
// ExportFormData trusted function, which has the required privilege.

try {
    if (typeof ExportFormData === "function") {
        ExportFormData(this, "/c/exports/form-data.fdf", false);
    } else {
        // WHY: If the folder-level script is not installed, ExportFormData
        // will be undefined. Provide a helpful error instead of a crash.
        app.alert(
            "Export is not available.\n\n" +
            "The export helper script (exportHelper.js) must be installed in:\n" +
            "%AppData%\\Adobe\\Acrobat\\Privileged\\DC\\JavaScripts\\",
            0
        );
    }
} catch (e) {
    app.alert("Export failed: " + e.message, 0);
    console.println("ExportFDF call error: " + e.message);
}
```

#### viewerType Check + Reader Fallback Pattern

Before calling Acrobat Pro-only features, always check `app.viewerType`. Provide a graceful fallback for Reader users.

```javascript
// ================================================
// Purpose: Smart submission with viewer-appropriate method
// Event: Mouse Up
// Placement: Button "Form.Actions.SmartSubmit" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: Pre-submission validation, folder-level export script (optional)
// ================================================

// WHY (COMPAT-01): app.viewerType returns:
//   "Exchange" — Acrobat Pro or Acrobat Standard (full feature set)
//   "Reader"   — Adobe Reader (restricted feature set)
// Checking this before Pro-only features prevents NotAllowedError crashes
// and provides the user with a working alternative.

// --- Pre-submission validation (abbreviated — see full pattern in Section 3.1) ---
// ... validate required fields ...
// if (errors.length > 0) { ... show errors, return; }

if (app.viewerType === "Exchange") {
    // WHY: Acrobat Pro/Standard — full feature set available.
    // Offer export to FDF file as an option.
    var choice = app.alert(
        "How would you like to submit the form?\n\n" +
        "1 = Submit to server (XFDF)\n" +
        "2 = Email form data (FDF)\n" +
        "3 = Export to file (FDF)",
        2,  // Question icon
        3   // Yes/No/Cancel buttons
    );

    if (choice === 1) {
        try {
            this.submitForm({
                cURL: "https://example.com/api/form-submit",
                cSubmitAs: "XFDF"
            });
        } catch (e) {
            app.alert("Server submission failed: " + e.message, 0);
        }
    } else if (choice === 2) {
        try {
            this.mailForm({ bUI: true, cTo: "forms@example.com",
                            cSubject: "Form Data — " + this.info.Title });
        } catch (e) {
            app.alert("Email failed: " + e.message, 0);
        }
    } else if (choice === 3) {
        // WHY: File export requires trustedFunction — call the folder-level helper.
        if (typeof ExportFormData === "function") {
            ExportFormData(this, "/c/exports/form-data.fdf", false);
        } else {
            app.alert("File export requires the export helper script to be installed.", 0);
        }
    }
} else {
    // WHY (COMPAT-03): Reader — limited feature set. Fall back to
    // Reader-compatible methods: submitForm and mailForm.
    var readerChoice = app.alert(
        "Submit form data?\n\n" +
        "Click Yes to submit to server.\n" +
        "Click No to email form data instead.",
        2,  // Question icon
        2   // Yes/No buttons (Reader-safe)
    );

    if (readerChoice === 4) {
        // WHY: app.alert with button type 2 returns 4 for "Yes".
        try {
            this.submitForm({
                cURL: "https://example.com/api/form-submit",
                cSubmitAs: "XFDF"
            });
        } catch (e) {
            app.alert("Submission failed: " + e.message, 0);
        }
    } else {
        try {
            this.mailForm({ bUI: true, cTo: "forms@example.com",
                            cSubject: "Form Data — " + this.info.Title });
        } catch (e) {
            app.alert("Email failed: " + e.message, 0);
        }
    }
}
```

#### Anti-Patterns and Common Mistakes

##### Anti-Pattern 1: submitForm in Calculate Event

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Calculate event
// Problem: Calculate fires on EVERY field change. This would attempt to
// submit the form every time the user types a character in ANY field.
// The server would receive hundreds of partial submissions.

var total = Number(this.getField("Form.Order.Total").value);
event.value = total;

if (total > 0) {
    this.submitForm({ cURL: "https://example.com/submit", cSubmitAs: "XFDF" });
    // BUG: fires on every recalculation!
}
```

**Correct approach**: Place submission logic in a **Mouse Up** event on a dedicated Submit button (EVT-01).

##### Anti-Pattern 2: Hardcoded Credentials in Document Scripts

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem (SEC-01, SEC-09): Anyone who opens this PDF can view the document
// scripts in Tools > JavaScript > Document JavaScripts. Passwords, API keys,
// and tokens are visible in plain text to any user.

this.submitForm({
    cURL: "https://api.example.com/submit?apikey=sk_live_abc123def456",
    cSubmitAs: "XFDF"
});
// BUG: API key is visible to every person who opens this PDF!
```

**Correct approach**: Never embed credentials in PDF JavaScript. The server endpoint should handle authentication independently (session tokens, OAuth, etc.). If authentication is needed, use `app.response` to prompt the user at runtime, or handle it server-side.

##### Anti-Pattern 3: exportAsFDF Without trustedFunction

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Document-level script or field-level Mouse Up
// Problem: exportAsFDF is a security-restricted method. Calling it from
// a non-privileged context throws NotAllowedError immediately.

this.exportAsFDF({ cPath: "/c/exports/data.fdf" });
// ERROR: NotAllowedError — requires trustedFunction in folder-level script
```

**Correct approach**: Define a `trustedFunction` in a folder-level script (see FDF/XFDF Export Template above). Call it from the document-level script.

##### Anti-Pattern 4: Missing Pre-Submission Validation

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: Submitting without validating required fields sends incomplete
// or invalid data to the server. The server must then reject it, the user
// gets a generic server error, and they don't know which fields to fix.

// Mouse Up on Submit button — goes straight to submission
this.submitForm({
    cURL: "https://example.com/submit",
    cSubmitAs: "XFDF"
});
// BUG: No validation — empty required fields are submitted
```

**Correct approach**: Always validate before submitting. Use the form-level validation pattern from Section 3.1, then call `submitForm` only if `errors.length === 0`.

#### Quick Reference Table

| Submission Need | Method | Reader | Privilege | Notes |
|---|---|---|---|---|
| Send data to server | `this.submitForm()` | Yes | Non-privileged | XFDF recommended; works without rights |
| Email form data (FDF) | `this.mailForm()` | Yes (bUI:true) | Non-privileged | Opens default email client |
| Email entire PDF | `this.mailDoc()` | Yes (bUI:true) | Non-privileged | Sends full PDF with layout |
| Email silently (no UI) | `this.mailDoc({bUI:false})` | No | trustedFunction | Requires folder-level script |
| Export FDF to disk | `this.exportAsFDF()` | No | trustedFunction | Requires folder-level script |
| Export XFDF to disk | `this.exportAsXFDF()` | No | trustedFunction | Requires folder-level script |
| Pro feature check | `app.viewerType` | N/A | Non-privileged | "Exchange" = Pro, "Reader" = Reader |

| Anti-Pattern | Problem | Correct Approach |
|---|---|---|
| submitForm in Calculate | Fires on every field change — submits constantly (EVT-01) | Use Mouse Up on Submit button |
| Hardcoded credentials | Visible to anyone who opens the PDF (SEC-01, SEC-09) | Handle auth server-side or prompt at runtime |
| exportAsFDF without trustedFunction | NotAllowedError — security restricted (SEC-02) | Define trustedFunction in folder-level script |
| Missing pre-submission validation | Sends incomplete/invalid data to server | Validate required fields before submitForm call |
| bUI: false in Reader | Silent email not allowed in Reader | Always use `bUI: true` for Reader compatibility |

### 3.5 Formatting

Formatting in Acrobat PDF forms controls how field values are **displayed** to the user. The Format event transforms the display string without changing the underlying stored value. Format events are paired with Keystroke events — Format controls display, Keystroke validates input. All formatting uses the built-in AF* functions or `util` object utilities.

#### Event Architecture for Formatting

```
User types → Keystroke (per-key filtering) → Keystroke (willCommit) → Validate → Calculate → Format (display)
                                                                                                  ↑
                                                                              Changes display only, NOT stored value
```

<!-- WHY: The Format event runs AFTER Calculate and changes ONLY what the user
     SEES in the field — not the underlying value that field.value returns.
     For example, a field might store "1234.5" but display "$1,234.50".
     Calculations always operate on the raw stored value ("1234.5"), never
     the formatted display string. This separation is fundamental to how
     Acrobat forms work and prevents rounding/formatting errors in
     arithmetic chains. -->

<!-- WHY: Format and Keystroke events must be PAIRED with the same parameters.
     The Format event defines how the value is displayed. The Keystroke event
     validates that input matches the expected format. If they use different
     format strings or parameters, the user may be able to type values that
     display incorrectly, or valid display values may be rejected on input. -->

#### AFNumber_Format / AFNumber_Keystroke — Numeric Formatting

The most common formatting pair. Controls decimal places, thousands separator style, negative number display, and optional currency symbol.

```javascript
// ================================================
// Purpose: Format numeric field as currency with 2 decimal places (ISO default)
// Event: Format
// Placement: Field "Order.Line1.UnitPrice" → Format event
// Privilege: Non-privileged
// Dependencies: None (AFNumber_Format is built into Acrobat)
// ================================================

// WHY (EVT-07): AFNumber_Format is placed in the Format event. It changes
// the DISPLAY of the value (what the user sees) without altering the
// underlying stored value. A field storing "1234.5" will display as
// "1.234,50" with these settings. Calculations still read "1234.5".

// Parameters: AFNumber_Format(nDec, sepStyle, negStyle, currStyle, strCurrency, bCurrencyPrepend)
//
//   nDec           Number of decimal places
//                  2 = show two decimals (1234 → 1234.00)
//
//   sepStyle       Thousands/decimal separator style:
//                  0 = 1,234.56  (US/UK — comma thousands, period decimal)
//                  1 = 1234.56   (no thousands separator, period decimal)
//                  2 = 1.234,56  (ISO/European — period thousands, comma decimal)
//                  3 = 1234,56   (no thousands separator, comma decimal)
//
//   negStyle       Negative number display:
//                  0 = -1234.56       (minus sign prefix)
//                  1 = 1234.56        (red text, no sign)
//                  2 = (1234.56)      (parentheses)
//                  3 = (1234.56)      (parentheses + red text)
//
//   currStyle      Currency symbol placement:
//                  0 = no currency symbol
//                  1 = currency symbol present
//
//   strCurrency    Currency symbol string (e.g., "$", "R$", "€")
//
//   bCurrencyPrepend  true = symbol before number ($1234)
//                     false = symbol after number (1234€)

AFNumber_Format(2, 2, 0, 0, "", true);
```

```javascript
// ================================================
// Purpose: Pair with Format — validate numeric input
// Event: Keystroke
// Placement: Field "Order.Line1.UnitPrice" → Keystroke event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: The Keystroke parameters MUST match the Format parameters.
// AFNumber_Keystroke(2, 2, ...) matches AFNumber_Format(2, 2, ...).
// If sepStyle differs between Format and Keystroke, the user's input
// will be validated against one format but displayed in another.

AFNumber_Keystroke(2, 2, 0, 0, "", true);
```

**Currency with symbol (US Dollar)**:

```javascript
// Format event — display as $1,234.56
AFNumber_Format(2, 0, 0, 1, "$", true);

// Keystroke event — matching input validation
AFNumber_Keystroke(2, 0, 0, 1, "$", true);
```

**Integer-only (no decimals)**:

```javascript
// Format event — display as 1.234 (ISO thousands separator, no decimals)
AFNumber_Format(0, 2, 0, 0, "", true);

// Keystroke event — matching
AFNumber_Keystroke(0, 2, 0, 0, "", true);
```

#### AFDate_FormatEx / AFDate_KeystrokeEx — Date Formatting

Date formatting uses format strings compatible with `util.printd` and `util.scand`. The default format is `yyyy-mm-dd` (ISO 8601).

```javascript
// ================================================
// Purpose: Format date field as ISO yyyy-mm-dd
// Event: Format
// Placement: Field "Form.Dates.StartDate" → Format event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: AFDate_FormatEx displays the date in the specified format.
// The underlying stored value is a date string that Acrobat can parse.
// Using ISO yyyy-mm-dd as the default avoids locale ambiguity —
// "01/02/2026" could be Jan 2 or Feb 1 depending on the reader's locale.

// Common format strings:
//   "yyyy-mm-dd"       → 2026-03-15 (ISO 8601 — RECOMMENDED DEFAULT)
//   "mm/dd/yyyy"       → 03/15/2026 (US)
//   "dd/mm/yyyy"       → 15/03/2026 (European/Brazilian)
//   "dd.mm.yyyy"       → 15.03.2026 (German/Swiss)
//   "mmmm dd, yyyy"    → March 15, 2026 (long format)
//   "mm/dd/yy"         → 03/15/26 (short — ambiguous, avoid)
//   "yyyy-mm-dd HH:MM" → 2026-03-15 14:30 (with time)

AFDate_FormatEx("yyyy-mm-dd");
```

```javascript
// ================================================
// Purpose: Pair with Format — validate date input
// Event: Keystroke
// Placement: Field "Form.Dates.StartDate" → Keystroke event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: AFDate_KeystrokeEx validates the committed value against the
// format string. It allows free typing per-key (partial dates are OK
// while typing) and only validates on commit. The format string MUST
// match the one used in AFDate_FormatEx.

AFDate_KeystrokeEx("yyyy-mm-dd");
```

**Date with time**:

```javascript
// Format event
AFDate_FormatEx("yyyy-mm-dd HH:MM:ss");

// Keystroke event — must match
AFDate_KeystrokeEx("yyyy-mm-dd HH:MM:ss");
```

#### AFSpecial_Format / AFSpecial_Keystroke — Zip, Phone, SSN

The AFSpecial functions format fields using predefined masks. The `psf` parameter selects the mask.

```javascript
// ================================================
// Purpose: Format field as US ZIP code (5-digit)
// Event: Format
// Placement: Field "Form.Address.ZIP" → Format event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: AFSpecial_Format provides built-in masks for common US formats.
// Using the built-in is preferred over custom formatting because it
// handles edge cases (partial input, paste, selection) consistently.

// psf values:
//   0 = Zip Code      (99999)
//   1 = Zip+4         (99999-9999)
//   2 = Phone Number  ((999) 999-9999)
//   3 = SSN           (999-99-9999)

AFSpecial_Format(0);  // ZIP: 99999
```

```javascript
// Keystroke event — paired
AFSpecial_Keystroke(0);
```

**US Phone Number**:

```javascript
// Format event — display as (555) 123-4567
AFSpecial_Format(2);

// Keystroke event — paired
AFSpecial_Keystroke(2);
```

**Social Security Number**:

```javascript
// Format event — display as 123-45-6789
AFSpecial_Format(3);

// Keystroke event — paired
AFSpecial_Keystroke(3);
```

**Zip+4**:

```javascript
// Format event — display as 12345-6789
AFSpecial_Format(1);

// Keystroke event — paired
AFSpecial_Keystroke(1);
```

#### AFPercent_Format / AFPercent_Keystroke — Percentage Formatting

Formats a decimal value as a percentage. The user enters `25` and sees `25.00%`. The underlying value remains `25` (not `0.25`).

```javascript
// ================================================
// Purpose: Format field as percentage with 2 decimal places
// Event: Format
// Placement: Field "Form.Tax.Rate" → Format event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: AFPercent_Format appends "%" to the display. The user enters "8.25"
// and sees "8.25%". The stored value (field.value) remains "8.25", so
// calculations that read this field must divide by 100 when computing
// actual percentages (e.g., taxAmount = subtotal * rate / 100).

// Parameters: AFPercent_Format(nDec, sepStyle)
//   nDec     = decimal places
//   sepStyle = same as AFNumber (0, 1, 2, 3)

AFPercent_Format(2, 2);
```

```javascript
// Keystroke event — paired
AFPercent_Keystroke(2, 2);
```

#### Custom util.printx Mask Template — Phone, SSN, Custom Patterns

For custom mask formats not covered by the built-in AFSpecial functions, use `util.printx` in a custom Format event. This supports arbitrary mask characters.

```javascript
// ================================================
// Purpose: Custom phone mask format using util.printx
// Event: Format
// Placement: Field "Form.Contact.Phone" → Format event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: util.printx applies a character mask to a string. It is more
// flexible than AFSpecial_Format when you need a non-standard mask
// (e.g., international phone, custom ID formats).

// Mask characters:
//   9 = digit (0-9)
//   A = alpha (A-Z, a-z)
//   O = alphanumeric (A-Z, a-z, 0-9)
//   X = any character
//   * = repeat previous mask character for remaining input
//   ? = make previous mask character optional
//   \ = escape next character as literal

// WHY: Only apply the mask if the field has a value. Formatting an empty
// string would display the mask skeleton (e.g., "(   )    -    ").
if (event.value !== "") {
    // Strip non-digits before applying mask — the user may have typed
    // with or without formatting characters.
    var digits = event.value.replace(/\D/g, "");
    if (digits.length === 10) {
        event.value = util.printx("(999) 999-9999", digits);
    } else if (digits.length === 11) {
        // WHY: Handle optional country code (e.g., 1-555-123-4567)
        event.value = util.printx("9 (999) 999-9999", digits);
    }
    // WHY: If the digit count doesn't match any expected pattern, leave
    // the value as-is. Do not mask incomplete input — the Validate event
    // will catch invalid phone numbers.
}
```

**Custom SSN mask**:

```javascript
// Format event — SSN as 999-99-9999
if (event.value !== "") {
    var digits = event.value.replace(/\D/g, "");
    if (digits.length === 9) {
        event.value = util.printx("999-99-9999", digits);
    }
}
```

**Custom Brazilian CPF mask**:

```javascript
// Format event — CPF as 999.999.999-99
if (event.value !== "") {
    var digits = event.value.replace(/\D/g, "");
    if (digits.length === 11) {
        event.value = util.printx("999.999.999-99", digits);
    }
}
```

**Custom Brazilian CNPJ mask**:

```javascript
// Format event — CNPJ as 99.999.999/9999-99
if (event.value !== "") {
    var digits = event.value.replace(/\D/g, "");
    if (digits.length === 14) {
        event.value = util.printx("99.999.999/9999-99", digits);
    }
}
```

#### Custom Format Event Template — util.printf

For display formatting beyond masks (e.g., adding prefix/suffix text, conditional display), use a custom Format event with `util.printf` or string concatenation.

```javascript
// ================================================
// Purpose: Custom display format — show unit with number
// Event: Format
// Placement: Field "Form.Dimensions.Length" → Format event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY (EVT-07): The Format event changes DISPLAY ONLY. The underlying
// field.value remains the raw number (e.g., "150.5"). This script
// formats the display as "150.50 cm" — but calculations reading this
// field still get the raw numeric value "150.5", not the display string.

if (event.value !== "") {
    var num = Number(event.value);
    if (num === num) {  // NaN check (NaN !== NaN)
        // WHY: util.printf("%,0.2f", num) formats the number with 2 decimal
        // places and comma thousands separator. The Format event then
        // appends the unit suffix for display only.
        event.value = util.printf("%,0.2f", num) + " cm";
    }
}
```

**Currency display with custom formatting**:

```javascript
// ================================================
// Purpose: Custom currency format with util.printf (when AF* doesn't fit)
// Event: Format
// Placement: Field "Order.GrandTotal" → Format event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: Use custom Format when you need formatting behavior that AF*
// functions don't support (e.g., conditional prefixes, dynamic currency
// symbols, or appending text like "estimated" or "tax included").

if (event.value !== "") {
    var num = Number(event.value);
    if (num === num) {
        if (num < 0) {
            event.value = "(" + util.printf("%,0.2f", Math.abs(num)) + ")";
        } else if (num === 0) {
            event.value = "—";  // Em-dash for zero balances
        } else {
            event.value = util.printf("%,0.2f", num);
        }
    }
}
```

#### Locale Override Instructions

The skill defaults to ISO/International formatting (sepStyle=2, `yyyy-mm-dd`, no currency symbol). To override for specific locales, change the AF* parameters as follows.

**Brazilian locale (R$ / dd/mm/yyyy / 1.234,56)**:

```javascript
// --- Numeric formatting ---
// Format event: sepStyle=2 (period thousands, comma decimal), R$ prepended
AFNumber_Format(2, 2, 0, 1, "R$", true);
// Keystroke event — MUST match
AFNumber_Keystroke(2, 2, 0, 1, "R$", true);

// --- Date formatting ---
// Format event: Brazilian date format
AFDate_FormatEx("dd/mm/yyyy");
// Keystroke event — MUST match
AFDate_KeystrokeEx("dd/mm/yyyy");

// --- Percentage ---
AFPercent_Format(2, 2);
AFPercent_Keystroke(2, 2);
```

**US locale ($ / mm/dd/yyyy / 1,234.56)**:

```javascript
// --- Numeric formatting ---
// Format event: sepStyle=0 (comma thousands, period decimal), $ prepended
AFNumber_Format(2, 0, 0, 1, "$", true);
// Keystroke event — MUST match
AFNumber_Keystroke(2, 0, 0, 1, "$", true);

// --- Date formatting ---
// Format event: US date format
AFDate_FormatEx("mm/dd/yyyy");
// Keystroke event — MUST match
AFDate_KeystrokeEx("mm/dd/yyyy");

// --- Percentage ---
AFPercent_Format(2, 0);
AFPercent_Keystroke(2, 0);
```

**European locale (EUR / dd.mm.yyyy / 1.234,56)**:

```javascript
// --- Numeric formatting ---
// Format event: sepStyle=2 (period thousands, comma decimal), € appended
AFNumber_Format(2, 2, 0, 1, "\u20AC", false);
// Keystroke event — MUST match
AFNumber_Keystroke(2, 2, 0, 1, "\u20AC", false);

// --- Date formatting ---
// Format event: European date format with period separator
AFDate_FormatEx("dd.mm.yyyy");
// Keystroke event — MUST match
AFDate_KeystrokeEx("dd.mm.yyyy");

// --- Percentage ---
AFPercent_Format(2, 2);
AFPercent_Keystroke(2, 2);
```

**Locale quick reference**:

| Locale | sepStyle | Date Format | Currency | Prepend | Example Number | Example Date |
|--------|----------|-------------|----------|---------|----------------|--------------|
| ISO (default) | 2 | `yyyy-mm-dd` | none | — | 1.234,56 | 2026-03-15 |
| US | 0 | `mm/dd/yyyy` | `$` | true | $1,234.56 | 03/15/2026 |
| Brazilian | 2 | `dd/mm/yyyy` | `R$` | true | R$1.234,56 | 15/03/2026 |
| European (DE) | 2 | `dd.mm.yyyy` | `\u20AC` | false | 1.234,56\u20AC | 15.03.2026 |
| UK | 0 | `dd/mm/yyyy` | `\u00A3` | true | \u00A31,234.56 | 15/03/2026 |

#### Anti-Patterns and Common Mistakes

##### Anti-Pattern 1: Manual String Formatting for Currency

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Format event
// Problem: Manual string manipulation for number formatting is fragile,
// locale-sensitive, and misses edge cases (negative numbers, NaN, rounding
// errors, thousands separators). The built-in AFNumber_Format handles
// all of these correctly.

if (event.value !== "") {
    var parts = event.value.split(".");
    var whole = parts[0];
    var dec = parts[1] || "00";
    event.value = "$" + whole + "." + dec.substring(0, 2);
    // BUG: No thousands separators, no negative handling, no NaN check,
    //       no rounding (1234.999 → $1234.99 instead of $1235.00)
}
```

**Correct approach**: Use `AFNumber_Format(2, 0, 0, 1, "$", true)`.

##### Anti-Pattern 2: Format Logic in Keystroke Event

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Keystroke event
// Problem: The Keystroke event fires on EVERY key press. Formatting the
// display on every keystroke interferes with typing — the cursor jumps,
// characters shift, and the user cannot type naturally. Format runs AFTER
// the user finishes editing (on blur/commit), which is the correct time
// to transform the display.

if (!event.willCommit) {
    // BAD: Formatting during typing — cursor position will be wrong
    event.value = "$" + event.value;
}
```

**Correct approach**: Place formatting in the **Format event** (EVT-07). Keystroke is for input validation only.

##### Anti-Pattern 3: Mismatched Format and Keystroke Format Strings

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: Format uses "yyyy-mm-dd" but Keystroke uses "mm/dd/yyyy".
// The user types "03/15/2026" (accepted by Keystroke) but it displays
// as "2026-03-15" (Format). If the user re-enters the field, the
// displayed value "2026-03-15" fails the "mm/dd/yyyy" Keystroke
// validation on commit — the field rejects its own display value.

// Format event:
AFDate_FormatEx("yyyy-mm-dd");

// Keystroke event — WRONG format string!
AFDate_KeystrokeEx("mm/dd/yyyy");
// BUG: Format and Keystroke use different date formats!
```

**Correct approach**: Always use **identical format strings** in paired Format and Keystroke events.

```javascript
// GOOD — matched pair
// Format event:
AFDate_FormatEx("yyyy-mm-dd");

// Keystroke event — matches Format:
AFDate_KeystrokeEx("yyyy-mm-dd");
```

##### Anti-Pattern 4: Using Different Separator Styles in Format vs Keystroke

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: Format uses sepStyle=2 (period thousands, comma decimal: 1.234,56)
// but Keystroke uses sepStyle=0 (comma thousands, period decimal: 1,234.56).
// The user types "1234.56" (accepted by Keystroke) but sees "1.234,56" (Format).
// Re-entering the field, "1.234,56" is rejected by the sepStyle=0 Keystroke.

// Format event:
AFNumber_Format(2, 2, 0, 0, "", true);  // sepStyle=2

// Keystroke event — WRONG sepStyle!
AFNumber_Keystroke(2, 0, 0, 0, "", true);  // sepStyle=0
// BUG: Format and Keystroke use different separator styles!
```

**Correct approach**: Use **identical parameters** for paired Format and Keystroke AF* calls.

##### Anti-Pattern 5: Not Checking util.scand Return Value

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: util.scand returns null when the input string does not parse
// as a valid date. Calling getTime() on null throws a TypeError.

var dateStr = this.getField("Form.Dates.Birthday").value;
var parsed = util.scand("yyyy-mm-dd", dateStr);
var timestamp = parsed.getTime();  // CRASH if dateStr is invalid!
```

**Correct approach**:

```javascript
// GOOD — null-check util.scand return value
var dateStr = this.getField("Form.Dates.Birthday").valueAsString;
var parsed = util.scand("yyyy-mm-dd", dateStr);

// WHY: util.scand returns null for ANY string that does not match the
// format or is not a valid calendar date. Always check before using.
if (parsed !== null) {
    var timestamp = parsed.getTime();
    // ... use timestamp
} else {
    console.println("WARN: Invalid date — " + dateStr);
}
```

#### Quick Reference Table

| Formatting Need | Format Event | Keystroke Event | Notes |
|---|---|---|---|
| Currency (ISO default) | `AFNumber_Format(2, 2, 0, 0, "", true)` | `AFNumber_Keystroke(2, 2, 0, 0, "", true)` | 1.234,56 (period thousands, comma decimal) |
| Currency (US $) | `AFNumber_Format(2, 0, 0, 1, "$", true)` | `AFNumber_Keystroke(2, 0, 0, 1, "$", true)` | $1,234.56 |
| Currency (BR R$) | `AFNumber_Format(2, 2, 0, 1, "R$", true)` | `AFNumber_Keystroke(2, 2, 0, 1, "R$", true)` | R$1.234,56 |
| Integer only | `AFNumber_Format(0, 2, 0, 0, "", true)` | `AFNumber_Keystroke(0, 2, 0, 0, "", true)` | 1.234 |
| Date (ISO) | `AFDate_FormatEx("yyyy-mm-dd")` | `AFDate_KeystrokeEx("yyyy-mm-dd")` | 2026-03-15 |
| Date (US) | `AFDate_FormatEx("mm/dd/yyyy")` | `AFDate_KeystrokeEx("mm/dd/yyyy")` | 03/15/2026 |
| Date (BR/EU) | `AFDate_FormatEx("dd/mm/yyyy")` | `AFDate_KeystrokeEx("dd/mm/yyyy")` | 15/03/2026 |
| ZIP (5-digit) | `AFSpecial_Format(0)` | `AFSpecial_Keystroke(0)` | 12345 |
| ZIP+4 | `AFSpecial_Format(1)` | `AFSpecial_Keystroke(1)` | 12345-6789 |
| Phone (US) | `AFSpecial_Format(2)` | `AFSpecial_Keystroke(2)` | (555) 123-4567 |
| SSN | `AFSpecial_Format(3)` | `AFSpecial_Keystroke(3)` | 123-45-6789 |
| Percentage | `AFPercent_Format(2, 2)` | `AFPercent_Keystroke(2, 2)` | 25.00% |
| Custom mask | `util.printx(mask, val)` in Format | Custom Keystroke filter | Flexible mask characters |
| Custom display | `util.printf` / string concat in Format | N/A | Display-only transforms |

| Anti-Pattern | Problem | Correct Approach |
|---|---|---|
| Manual string formatting for currency | Misses edge cases: NaN, negatives, rounding, locales | Use `AFNumber_Format(...)` built-in |
| Format logic in Keystroke event | Fires per-key — disrupts typing, cursor jumps (EVT-07) | Use Format event for display transforms |
| Mismatched Format/Keystroke format strings | Field rejects its own display value on re-entry | Use identical parameters in paired AF* calls |
| Different sepStyle in Format vs Keystroke | Input accepted but displayed wrong, then rejected | Use identical sepStyle in paired AF* calls |
| Not checking `util.scand` return | TypeError crash on null when date is invalid | Always null-check: `if (parsed !== null)` |

### 3.6 Visual Feedback

Visual feedback provides consistent color theming across the form — required fields, error states, readonly fields, focus highlights, and success indicators. Every visual state change MUST be paired with a text cue (tooltip suffix or `app.alert`) for accessibility compliance (A11Y-02, A11Y-03).

#### Document-Level Color Theme Template

Define all visual state colors in a **document-level script** so they are available to every field event. This creates a single source of truth for the form's color palette.

```javascript
// ================================================
// Purpose: Define form-wide visual state color theme
// Event: Document-level script (auto-executes on open)
// Placement: Tools > JavaScript > Document JavaScripts > "ColorTheme"
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// --- Visual State Colors ---
// WHY: Defining colors as named properties on the color object ensures
// consistency across all scripts. Changing a color here updates the entire form.
// WHY (CODE-02): Named constants are self-documenting — color.errorBg is
// clearer than ["RGB", 1, 0.9, 0.9] repeated in 20 field scripts.

color.errorBg      = ["RGB", 1, 0.9, 0.9];      // Light red background
color.errorBorder   = color.red;                   // Red border for errors
color.requiredBg    = ["RGB", 1, 0.95, 0.95];     // Very light red for required empty
color.readonlyBg    = color.ltGray;                // Gray background for readonly
color.focusBg       = ["RGB", 1, 1, 0.8];         // Light yellow for active field
color.successBg     = ["RGB", 0.9, 1, 0.9];       // Light green background
color.successText   = ["RGB", 0, 0.5, 0];         // Dark green text for success
color.defaultBg     = color.white;                 // Default/cleared state
color.defaultBorder = color.black;                 // Default border

// --- State Definitions ---
// Each state pairs color with a tooltip action (A11Y-02: never color alone).
var FIELD_STATES = {
    error: {
        fillColor: color.errorBg,
        strokeColor: color.errorBorder,
        tooltipSuffix: " (error — please correct)",
        alertTemplate: "{label}: {message}"
    },
    required: {
        fillColor: color.requiredBg,
        strokeColor: color.defaultBorder,
        tooltipSuffix: " (required)",
        alertTemplate: null
    },
    readonly: {
        fillColor: color.readonlyBg,
        strokeColor: color.defaultBorder,
        tooltipSuffix: " (read-only)",
        alertTemplate: null
    },
    focus: {
        fillColor: color.focusBg,
        strokeColor: color.defaultBorder,
        tooltipSuffix: "",
        alertTemplate: null
    },
    success: {
        fillColor: color.successBg,
        strokeColor: color.defaultBorder,
        tooltipSuffix: " (valid)",
        alertTemplate: null
    },
    clear: {
        fillColor: color.defaultBg,
        strokeColor: color.defaultBorder,
        tooltipSuffix: "",
        alertTemplate: null
    }
};
```

#### applyFieldState(fieldName, state) Function

Applies a visual state to a field. Pairs every color change with a tooltip update (A11Y-02).

```javascript
// ================================================
// Purpose: Apply a visual state to a form field
// Event: Document-level script (shared function)
// Placement: Document JavaScripts > "FieldStateHelpers"
// Privilege: Non-privileged
// Dependencies: ColorTheme document-level script
// ================================================

// WHY (A11Y-02, A11Y-03): Every visual state change MUST include a text
// cue alongside the color change. Users with color vision deficiency
// cannot distinguish red from green backgrounds. The tooltip suffix
// ensures screen readers announce the field's state.

function applyFieldState(fieldName, stateName, message) {
    var f = this.getField(fieldName);
    if (!f) {  // ERR-01: null-check
        console.println("WARN: applyFieldState — field not found: " + fieldName);
        return;
    }

    var state = FIELD_STATES[stateName];
    if (!state) {
        console.println("WARN: applyFieldState — unknown state: " + stateName);
        return;
    }

    // Store original tooltip if not already stored (for restoration)
    if (typeof f._originalUserName === "undefined") {
        f._originalUserName = f.userName || "";
    }

    // Apply visual changes
    f.fillColor = state.fillColor;
    f.strokeColor = state.strokeColor;

    // Apply text cue (A11Y-02: pair color with text)
    if (state.tooltipSuffix) {
        // WHY: Append to original tooltip, don't replace it. The original
        // label ("Email Address") must remain for screen readers.
        f.userName = f._originalUserName + state.tooltipSuffix;
    } else {
        f.userName = f._originalUserName;
    }

    // Show alert for error state (A11Y-09: identify field and explain error)
    if (state.alertTemplate && message) {
        var alertText = state.alertTemplate
            .replace("{label}", f._originalUserName || fieldName)
            .replace("{message}", message);
        app.alert(alertText, 0);
    }
}
```

#### clearFieldState(fieldName) Function

Restores a field to its default appearance and original tooltip.

```javascript
// ================================================
// Purpose: Clear visual state — restore field to default
// Event: Document-level script (shared function)
// Placement: Document JavaScripts > "FieldStateHelpers"
// Privilege: Non-privileged
// Dependencies: ColorTheme document-level script
// ================================================

function clearFieldState(fieldName) {
    var f = this.getField(fieldName);
    if (!f) return;  // ERR-01

    f.fillColor = color.defaultBg;
    f.strokeColor = color.defaultBorder;

    // Restore original tooltip
    if (typeof f._originalUserName !== "undefined") {
        f.userName = f._originalUserName;
    }
}
```

#### Form-Level highlightRequired() Function

Scans all required fields and highlights any that are empty. Returns an array of missing field labels for a summary alert.

```javascript
// ================================================
// Purpose: Highlight all empty required fields before submission
// Event: Document-level script (called from Submit button MouseUp)
// Placement: Document JavaScripts > "FieldStateHelpers"
// Privilege: Non-privileged
// Dependencies: applyFieldState, clearFieldState, ColorTheme
// ================================================

function highlightRequired() {
    var missing = [];

    // WHY (PERF-02): Updating many fields at once — use this.delay
    this.delay = true;
    try {
        for (var i = 0; i < this.numFields; i++) {
            var fname = this.getNthFieldName(i);
            var f = this.getField(fname);
            if (!f) continue;

            // Skip hidden and non-required fields
            if (f.display === display.hidden || f.display === display.noView) continue;
            if (!f.required) continue;

            var val = f.value;
            var isEmpty = (val === "" || val === null || val === undefined ||
                          (f.type === "checkbox" && val === "Off"));

            if (isEmpty) {
                applyFieldState.call(this, fname, "required");
                missing.push(f.userName || fname);
            } else {
                // Clear required state if field is filled
                clearFieldState.call(this, fname);
            }
        }
    } finally {
        this.delay = false;  // ERR-04: always restore in finally
    }

    // WHY (A11Y-09): Summary alert lists ALL missing fields by label,
    // not just "some fields are required". Users need to know WHICH fields.
    if (missing.length > 0) {
        app.alert("Please complete the following required fields:\n\n• " +
                  missing.join("\n• "), 0, 0, "Required Fields");
    }

    return missing;
}
```

#### Using color.equal() for State Comparison

```javascript
// WHY (CODE-03): Colors are arrays. The == operator compares references,
// not values. Two arrays ["RGB", 1, 0, 0] will FAIL == even though they
// represent the same color. Always use color.equal().

// GOOD: Check if field is currently in error state
if (color.equal(f.fillColor, color.errorBg)) {
    // Field is in error state — clear it
    clearFieldState.call(this, f.name);
}

// BAD: This ALWAYS fails — comparing array references, not values
if (f.fillColor == color.errorBg) {  // BUG: always false
    clearFieldState.call(this, f.name);
}
```

#### Usage Example — Validate Event with Visual Feedback

```javascript
// ================================================
// Purpose: Validate email and apply visual feedback
// Event: Validate event on "Contact.Email" field
// Placement: Contact.Email field > Validate tab
// Privilege: Non-privileged
// Dependencies: applyFieldState, clearFieldState (document-level)
// ================================================

var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (event.value === "") {
    // Empty is allowed (field may not be required) — clear any state
    clearFieldState.call(this, "Contact.Email");
    event.rc = true;
} else if (!emailPattern.test(event.value)) {
    // Invalid email — apply error state with descriptive message
    applyFieldState.call(this, "Contact.Email", "error",
        "Please enter a valid email address (e.g., user@example.com).");
    event.rc = false;
} else {
    // Valid — apply success state
    applyFieldState.call(this, "Contact.Email", "success");
    event.rc = true;
}
```

#### Accessibility Rules for Visual Feedback

> **WCAG 2.1 AA Compliance** — these rules are NON-NEGOTIABLE when generating visual feedback:

| Rule | Requirement | Implementation |
|---|---|---|
| **A11Y-02** | Never convey information by color alone | Every `fillColor`/`strokeColor` change MUST be paired with a `userName` suffix or `app.alert` |
| **A11Y-03** | Required fields need visual + text indicators | `requiredBg` color + `" (required)"` tooltip suffix |
| **A11Y-09** | Error alerts must identify the field | `app.alert` includes field label AND what's expected |
| **A11Y-10** | 4.5:1 contrast ratio for text | Dark text on light backgrounds; test with WebAIM Contrast Checker |
| **WCAG 1.4.1** | Color is not the only visual means | Pair with: tooltip text, border style, app.alert, or icon |

**Recommended color contrast verification**:
- Error text `color.red` on `color.white` → 4:1 (barely passes large text, fails normal — use darker red `["RGB", 0.8, 0, 0]` for text)
- Success text `["RGB", 0, 0.5, 0]` on `color.white` → 5.1:1 (passes AA)
- Error bg `["RGB", 1, 0.9, 0.9]` with `color.black` text → 17.4:1 (passes AAA)

#### Anti-Patterns

| Anti-Pattern | Problem | Correct Approach |
|---|---|---|
| Setting only `fillColor` for errors | Color-blind users miss the error (A11Y-02) | Pair with `userName` suffix + `app.alert` |
| Replacing `userName` instead of appending | Screen reader loses the field label | Append suffix to original: `f._originalUserName + " (error)"` |
| Not restoring original tooltip on clear | Field keeps "(error)" suffix forever | Store original in `f._originalUserName`, restore on clear |
| Hardcoded color arrays in every script | Inconsistent colors, maintenance nightmare | Define once in document-level `ColorTheme` script |
| Using `==` for color comparison | Always `false` — compares array references (CODE-03) | Use `color.equal(a, b)` |
| Missing `this.delay` for batch highlights | Fields highlight one-by-one with visible flicker (PERF-02) | Wrap in `this.delay = true/false` with `try/finally` |

### 3.7a Debugging

Debugging utilities for Acrobat PDF forms. All scripts below are designed for the JavaScript Console (Ctrl+J) or as document-level helper functions gated behind a `DEBUG` flag.

#### DEBUG Flag Pattern

Gate all debug output behind a single flag. Set to `false` before deployment (SEC-10).

```javascript
// ================================================
// Purpose: Global debug flag — gates all console output
// Event: Document-level script
// Placement: Document JavaScripts > "DebugConfig"
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: A single flag controls ALL debug output. Set to false before
// distributing the form. This avoids exposing internal field names,
// calculation logic, and data values in the console (SEC-10).
var DEBUG = false;

function debugLog(msg) {
    if (DEBUG) console.println("[DEBUG] " + msg);
}
```

#### InspectField(name) — Runtime Field Inspector

Prints all key properties of a single field. Use from the Console to diagnose issues.

```javascript
// ================================================
// Purpose: Inspect a single field's properties
// Event: Document-level script or Console one-liner
// Placement: Document JavaScripts > "DebugUtilities"
// Privilege: Non-privileged (Console for interactive use)
// Dependencies: None
// ================================================

function InspectField(name) {
    var f = this.getField(name);
    if (!f) {
        console.println("NOT FOUND: " + name);
        return;
    }

    console.println("=== InspectField: " + name + " ===");
    console.println("  type:         " + f.type);
    console.println("  value:        " + f.value);
    console.println("  valueAsString:" + f.valueAsString);
    console.println("  defaultValue: " + f.defaultValue);
    console.println("  display:      " + f.display +
        (f.display === display.visible ? " (visible)" :
         f.display === display.hidden ? " (hidden)" :
         f.display === display.noPrint ? " (noPrint)" :
         f.display === display.noView ? " (noView)" : ""));
    console.println("  readonly:     " + f.readonly);
    console.println("  required:     " + f.required);
    console.println("  page:         " + f.page);
    console.println("  userName:     " + (f.userName || "(empty)"));
    console.println("  fillColor:    " + f.fillColor);
    console.println("  strokeColor:  " + f.strokeColor);
    console.println("  textColor:    " + f.textColor);
    console.println("  textSize:     " + f.textSize);
    console.println("  alignment:    " + f.alignment);

    if (f.type === "combobox" || f.type === "listbox") {
        console.println("  numItems:     " + f.numItems);
    }
    if (f.type === "checkbox" || f.type === "radiobutton") {
        console.println("  exportValues: " + f.exportValues);
        if (f.type === "checkbox") {
            console.println("  isBoxChecked: " + f.isBoxChecked(0));
        }
    }
    if (typeof f.calcOrderIndex !== "undefined") {
        console.println("  calcOrderIdx: " + f.calcOrderIndex);
    }

    // Check for scripts on this field
    var events = ["Calculate", "Validate", "Format", "Keystroke",
                  "MouseUp", "MouseDown", "OnFocus", "OnBlur"];
    var scripts = [];
    for (var e = 0; e < events.length; e++) {
        try {
            var s = f.getScript(events[e]);
            if (s && s.replace(/\s/g, "").length > 0) {
                scripts.push(events[e] + " (" + s.length + " chars)");
            }
        } catch (ex) {}
    }
    if (scripts.length > 0) {
        console.println("  scripts:      " + scripts.join(", "));
    }
    console.println("=== End InspectField ===");
}
```

#### ListAllFields() — Complete Field Dump

Iterates every field in the form and prints name, type, value, and key properties.

```javascript
// ================================================
// Purpose: List all form fields with key properties
// Event: Console or document-level function
// Placement: Document JavaScripts > "DebugUtilities"
// Privilege: Non-privileged
// Dependencies: None
// ================================================

function ListAllFields() {
    console.println("=== All Fields (" + this.numFields + " total) ===");
    console.println("Name | Type | Value | Display | Req | RO");
    console.println("-----|------|-------|---------|-----|---");

    for (var i = 0; i < this.numFields; i++) {
        var name = this.getNthFieldName(i);
        var f = this.getField(name);
        if (!f) continue;

        var dispLabel =
            f.display === display.visible ? "visible" :
            f.display === display.hidden ? "hidden" :
            f.display === display.noPrint ? "noPrint" :
            f.display === display.noView ? "noView" : f.display;

        var val = String(f.value);
        if (val.length > 30) val = val.substring(0, 30) + "...";

        console.println(name + " | " + f.type + " | " + val +
            " | " + dispLabel + " | " + (f.required ? "Y" : "N") +
            " | " + (f.readonly ? "Y" : "N"));
    }
    console.println("=== End List ===");
}
```

#### AuditCalcOrder() — Calculation Order Inspector

Lists all fields with Calculate events sorted by `calcOrderIndex`. Essential for debugging calculation chains.

```javascript
// ================================================
// Purpose: Display calculation order for all calc fields
// Event: Console or document-level function
// Placement: Document JavaScripts > "DebugUtilities"
// Privilege: Non-privileged (Console recommended for getScript)
// Dependencies: None
// ================================================

function AuditCalcOrder() {
    var calcFields = [];

    for (var i = 0; i < this.numFields; i++) {
        var name = this.getNthFieldName(i);
        var f = this.getField(name);
        if (!f) continue;

        try {
            var script = f.getScript("Calculate");
            if (script && script.replace(/\s/g, "").length > 0) {
                calcFields.push({
                    name: name,
                    index: f.calcOrderIndex,
                    scriptLen: script.length,
                    preview: script.substring(0, 60).replace(/\n/g, " ")
                });
            }
        } catch (ex) {}
    }

    // Sort by calcOrderIndex
    calcFields.sort(function(a, b) { return a.index - b.index; });

    console.println("=== Calculation Order (" + calcFields.length + " fields) ===");
    console.println("Index | Field | Script Length | Preview");
    console.println("------|-------|--------------|--------");

    for (var c = 0; c < calcFields.length; c++) {
        var cf = calcFields[c];
        console.println(cf.index + " | " + cf.name +
            " | " + cf.scriptLen + " chars | " + cf.preview + "...");
    }

    // Warn about duplicate indices
    for (var c = 1; c < calcFields.length; c++) {
        if (calcFields[c].index === calcFields[c-1].index) {
            console.println("  [WARN] Duplicate index " + calcFields[c].index +
                ": " + calcFields[c-1].name + " and " + calcFields[c].name);
        }
    }
    console.println("=== End Calc Order ===");
}
```

#### Event Tracing Template

Add to any field event to trace execution order. Useful for understanding when events fire and in what sequence.

```javascript
// ================================================
// Purpose: Trace event execution (add to any field event)
// Event: Any field event (Calculate, Validate, Keystroke, etc.)
// Placement: Prepend to any field event script
// Privilege: Non-privileged
// Dependencies: DEBUG flag (document-level)
// ================================================

// WHY: Event tracing reveals the ACTUAL firing order and values.
// This is critical when debugging cascade issues, unexpected
// recalculations, or events firing more often than expected.

if (DEBUG) {
    console.println("[TRACE] " +
        "event=" + event.name +
        " type=" + event.type +
        " target=" + event.target.name +
        " value=" + event.value +
        (typeof event.willCommit !== "undefined" ?
            " willCommit=" + event.willCommit : "") +
        (typeof event.change !== "undefined" ?
            " change=" + event.change : "") +
        (typeof event.rc !== "undefined" ?
            " rc=" + event.rc : ""));
}
```

#### console.show() Menu Item for Reader

Adobe Reader doesn't show the Console by default. Add a menu item via a folder-level script to enable it.

```javascript
// ================================================
// Purpose: Add "Show Console" menu item for Reader users
// Event: Folder-level script (auto-executes on Acrobat start)
// Placement: %AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\showConsole.js
// Privilege: Folder-level (privileged)
// Dependencies: None
// ================================================

// WHY: Adobe Reader hides the JavaScript Console by default.
// This folder-level script adds a menu item so developers/testers
// can access the console for debugging and running test scripts.

app.addMenuItem({
    cName: "Show JS Console",
    cParent: "Tools",
    cExec: "console.show();",
    nPos: 0
});
```

#### Debugging Best Practices

| Practice | Rationale |
|---|---|
| **Prefer `console.println` over Acrobat's debugger** | The built-in debugger (`app.execMenuItem("Debugger")`) has significant performance impact and can freeze the UI. `console.println` is lightweight and non-blocking. |
| **Always gate debug output behind `DEBUG` flag** | Remove or gate ALL `console.println` before deployment. Debug output exposes internal field names, logic, and data (SEC-10). |
| **Use `try/finally` to ensure `this.delay` restoration** | If debugging code throws while `this.delay = true`, the UI never repaints. Always restore in `finally` (ERR-04). |
| **Include error details in catch blocks** | `e.message` alone is insufficient. Include `e.fileName` and `e.lineNumber` for precise identification (ERR-03). |
| **Log event.target.name in traces** | Without the target field name, trace output is useless — you can't tell which field triggered the event. |
| **Remove trace scripts before production** | Trace scripts add overhead to every event fire. Even gated behind `DEBUG = false`, the `if` check still runs. Remove entirely for final deployment. |

#### Error Logging Pattern

```javascript
// WHY (ERR-02, ERR-03): The standard error logging pattern captures
// enough detail to identify the failure without exposing sensitive data.

try {
    // complex operation
} catch (e) {
    console.println("ERROR in " +
        (e.fileName || "unknown") + ":" +
        (e.lineNumber || "?") + " — " +
        e.message);
    // Optionally: log to a hidden text field for non-console access
    var logField = this.getField("Debug.ErrorLog");
    if (logField) {
        logField.value += new Date() + ": " + e.message + "\n";
    }
}

### 3.7b Page Templates

Page templates enable dynamic content in AcroForms — spawning new pages with pre-designed field layouts (the AcroForms alternative to XFA dynamic forms). OCG (Optional Content Groups) provide layer-based visibility control.

#### Template.spawn Pattern

A hidden page in the PDF serves as a template. `Template.spawn()` creates a copy with all fields, annotations, and layout intact. With `bRename=true`, spawned fields are prefixed with `P<pageNum>.` to avoid name collisions.

```javascript
// ================================================
// Purpose: Spawn a new row/page from a hidden template
// Event: Mouse Up on "Add Row" button
// Placement: AddRow.Button field > Mouse Up tab
// Privilege: Non-privileged
// Dependencies: Template page named "RowTemplate" (hidden)
// ================================================

// WHY: Template.spawn is the AcroForms way to add dynamic content.
// Unlike XFA (which Acrobat no longer supports well), this works
// across all viewers and maintains AcroForms compatibility.

// --- Setup: Hide the template page and get a reference ---
// (This runs once at document level or is already set in the PDF)
// var tmpl = this.getTemplate("RowTemplate");
// tmpl.hidden = true;

// --- Spawn a new page ---
// WHY (NAME-06): bRename=true causes Acrobat to prefix all field names
// on the spawned page with P<pageNumber>. For page 2, a field named
// "Line.Qty" becomes "P2.Line.Qty". Code MUST account for this prefix.

var tmpl = this.getTemplate("RowTemplate");
if (!tmpl) {
    app.alert("Template 'RowTemplate' not found.");
} else {
    // Track row count in a document-level variable or hidden field
    var counterField = this.getField("Meta.RowCount");
    if (!counterField) {
        app.alert("Counter field 'Meta.RowCount' not found.");
    } else {
        var currentCount = Number(counterField.value) || 0;
        var newPage = this.numPages; // spawn at end

        // WHY: nPage = -1 means "append after last page".
        // bRename = true adds P<n> prefix to avoid field name collisions.
        // bOverlay = false means "replace page content" — use true to overlay.
        tmpl.spawn({
            nPage: newPage,
            bRename: true,
            bOverlay: false
        });

        currentCount++;
        counterField.value = currentCount;

        debugLog("Spawned row " + currentCount + " on page " + newPage);
    }
}
```

#### Dynamic Row Add/Remove Button Scripts

```javascript
// ================================================
// Purpose: Remove the last spawned row/page
// Event: Mouse Up on "Remove Row" button
// Placement: RemoveRow.Button field > Mouse Up tab
// Privilege: Non-privileged
// Dependencies: Meta.RowCount field, spawned pages
// ================================================

var counterField = this.getField("Meta.RowCount");
if (!counterField) return;

var currentCount = Number(counterField.value) || 0;
if (currentCount <= 0) {
    app.alert("No rows to remove.");
} else {
    // WHY: deletePage removes the page and all its fields. The page
    // index is 0-based. The last page is (numPages - 1).
    var pageToDelete = this.numPages - 1;

    // Safety: don't delete the first page (base form) or template page
    if (pageToDelete < 2) {
        app.alert("Cannot remove base form pages.");
    } else {
        this.deletePages({ nStart: pageToDelete, nEnd: pageToDelete });
        currentCount--;
        counterField.value = currentCount;

        // Recalculate after removing a row
        this.calculateNow();
    }
}
```

#### Spawned Field Value Collection for Calculations

When spawned pages use `bRename=true`, field names get a `P<n>.` prefix. Calculations that sum across spawned rows must iterate using this prefix pattern.

```javascript
// ================================================
// Purpose: Sum a field across all spawned rows
// Event: Calculate event on GrandTotal field (or document-level function)
// Placement: GrandTotal field > Calculate tab, or Document JavaScripts
// Privilege: Non-privileged
// Dependencies: Meta.RowCount, spawned pages with P<n> prefix
// ================================================

// WHY: With bRename=true, page 2's fields are "P2.Line.Qty",
// page 3's are "P3.Line.Qty", etc. Page 0 and 1 (base form and
// template) use unprefixed names.

function sumSpawnedField(fieldSuffix) {
    var total = 0;
    var counter = this.getField("Meta.RowCount");
    var rowCount = counter ? Number(counter.value) || 0 : 0;

    // Sum the base form field (page 0/1, no prefix)
    var baseField = this.getField(fieldSuffix);
    if (baseField) {
        var baseVal = Number(baseField.value);
        if (!isNaN(baseVal)) total += baseVal;
    }

    // Sum spawned page fields (P2, P3, P4, ...)
    // WHY: Spawned pages start at page 2 (page 0 = form, page 1 = template).
    // The prefix is P<pageNum> where pageNum is the 0-based page index.
    for (var p = 2; p < 2 + rowCount; p++) {
        var spawnedName = "P" + p + "." + fieldSuffix;
        var sf = this.getField(spawnedName);
        if (sf) {
            var val = Number(sf.value);
            if (!isNaN(val)) total += val;
        }
    }

    return total;
}

// Usage in Calculate event:
// event.value = sumSpawnedField.call(this, "Line.Total");
```

#### OCG Layer Visibility Toggle Pattern

Optional Content Groups (OCG / layers) provide page-level visibility control without field manipulation. Useful for showing/hiding entire sections of content including static text and graphics.

```javascript
// ================================================
// Purpose: Toggle OCG layer visibility
// Event: Mouse Up on toggle button
// Placement: LayerToggle.Button field > Mouse Up tab
// Privilege: Non-privileged
// Dependencies: OCG layers defined in the PDF
// ================================================

// WHY: OCG layers control visibility of static content (text, images,
// graphics) that is NOT a form field. For form field visibility,
// use field.display. For page section visibility including both
// static content AND fields, combine OCG toggle with field.display.

// --- List all OCG layers ---
var ocgs = this.getOCGs();
if (!ocgs || ocgs.length === 0) {
    app.alert("No layers found in this document.");
} else {
    // Toggle a specific layer by name
    var targetLayerName = "DetailSection";
    for (var i = 0; i < ocgs.length; i++) {
        if (ocgs[i].name === targetLayerName) {
            // Toggle: if visible, hide; if hidden, show
            ocgs[i].state = !ocgs[i].state;
            debugLog("Layer '" + targetLayerName + "' state: " + ocgs[i].state);
            break;
        }
    }
}
```

```javascript
// ================================================
// Purpose: Show/hide layer based on checkbox state
// Event: Mouse Up on controlling checkbox
// Placement: ShowDetails.Checkbox field > Mouse Up tab
// Privilege: Non-privileged
// Dependencies: OCG layer named "DetailLayer"
// ================================================

var isChecked = (event.target.value !== "Off");
var ocgs = this.getOCGs();

if (ocgs) {
    for (var i = 0; i < ocgs.length; i++) {
        if (ocgs[i].name === "DetailLayer") {
            ocgs[i].state = isChecked;
        }
    }
}

// Also toggle any form fields in the detail section
// WHY: OCG only controls static content visibility. Form fields
// on that layer need their display property set separately.
this.delay = true;
try {
    var detailFields = ["Detail.Field1", "Detail.Field2", "Detail.Field3"];
    for (var f = 0; f < detailFields.length; f++) {
        var field = this.getField(detailFields[f]);
        if (field) {
            field.display = isChecked ? display.visible : display.hidden;
        }
    }
} finally {
    this.delay = false;
}
```

#### ListOCGs() — Debug Helper

```javascript
// Console utility: list all OCG layers with current state
function ListOCGs() {
    var ocgs = this.getOCGs();
    if (!ocgs || ocgs.length === 0) {
        console.println("No OCG layers found.");
        return;
    }
    console.println("=== OCG Layers (" + ocgs.length + ") ===");
    for (var i = 0; i < ocgs.length; i++) {
        console.println("  " + ocgs[i].name +
            " | state=" + ocgs[i].state +
            " | initState=" + ocgs[i].initState +
            " | locked=" + ocgs[i].locked);
    }
}
```

#### Quick Reference Table

| Dynamic Need | Pattern | Key Considerations |
|---|---|---|
| Add repeating rows | `Template.spawn({bRename:true})` | Fields get `P<pageNum>.` prefix; track count in hidden field |
| Remove last row | `this.deletePages({nStart:n, nEnd:n})` | Never delete base form or template page |
| Sum across spawned rows | Iterate `P2.`, `P3.`, ... with field suffix | Use `Meta.RowCount` to know how many pages exist |
| Toggle static content | `this.getOCGs()` → set `.state` | OCG controls static content only; combine with `field.display` for form fields |
| Show/hide section with fields + static | OCG toggle + field.display loop | Wrap field updates in `this.delay` for performance |

| Anti-Pattern | Problem | Correct Approach |
|---|---|---|
| Spawning with `bRename=false` | All spawned fields share names — values collide | Always use `bRename: true` for multi-row spawning |
| Hardcoding page numbers for spawned fields | Breaks when pages are added/removed | Use `Meta.RowCount` counter and iterate dynamically |
| Forgetting OCG + field.display pairing | Static content hides but form fields remain visible (or vice versa) | Toggle both OCG layer state AND field display property |
| Deleting template page | Can no longer spawn new rows | Keep template hidden (`tmpl.hidden = true`) but never delete it |

---

## 4. AUDIT ENGINE

### 4.1 Script Extraction

> **Purpose**: Extract ALL JavaScript from a PDF form into a structured, categorized report. This is the foundation for all other audit subsections — they analyze what this script extracts.

> **Execution context**: Acrobat Pro JavaScript Console (Ctrl+J). Select all code → Ctrl+Enter.

#### Complete Extraction Script Template

```javascript
// ================================================
// Purpose: Extract ALL JavaScript from current PDF
// Event: Console (Ctrl+J) — paste and run with Ctrl+Enter
// Privilege: Console (privileged — can access getScript)
// Output: Categorized report in console
// ================================================

var _report = {
    docScripts: [],
    fieldScripts: [],
    docActions: [],
    totalScripts: 0,
    errors: []
};

// --- 1. Document-Level Scripts ---
console.println("=== DOCUMENT-LEVEL SCRIPTS ===\n");
try {
    var scriptNames = this.dataObjects;
    // Document-level scripts are accessed via doc.getScript
    // In some versions, iterate known script names from the doc
    var docScriptList = [];
    // Acrobat exposes doc-level scripts via this internal mechanism:
    // Use AcroJS to enumerate — not all versions expose a list
    // Fallback: check for common doc-level script containers
    console.println("Document: " + this.documentFileName);
    console.println("Pages: " + this.numPages);
    console.println("Fields: " + this.numFields);
    console.println("");
} catch (e) {
    _report.errors.push("Doc info: " + e.message);
}

// --- 2. Field-Level Scripts (per event type) ---
console.println("=== FIELD-LEVEL SCRIPTS ===\n");

var eventTypes = [
    "Calculate", "Validate", "Format", "Keystroke",
    "MouseUp", "MouseDown", "MouseEnter", "MouseExit",
    "OnFocus", "OnBlur"
];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var fieldHasScripts = false;

    for (var e = 0; e < eventTypes.length; e++) {
        try {
            var script = f.getScript(eventTypes[e]);
            if (script && script.replace(/\s/g, "").length > 0) {
                if (!fieldHasScripts) {
                    console.println("--- Field: " + fname + " [" + f.type + "] ---");
                    fieldHasScripts = true;
                }
                console.println("  Event: " + eventTypes[e]);
                console.println("  Script (" + script.length + " chars):");
                console.println("  " + script.replace(/\n/g, "\n  "));
                console.println("");
                _report.fieldScripts.push({
                    field: fname,
                    type: f.type,
                    event: eventTypes[e],
                    script: script,
                    length: script.length
                });
                _report.totalScripts++;
            }
        } catch (ex) {
            // getScript may not work for all event types on all field types
            _report.errors.push(fname + "/" + eventTypes[e] + ": " + ex.message);
        }
    }
}

// --- 3. Document Action Scripts ---
console.println("\n=== DOCUMENT ACTION SCRIPTS ===\n");

var docActionTypes = [
    "Open", "WillSave", "DidSave",
    "WillPrint", "DidPrint", "WillClose"
];

for (var d = 0; d < docActionTypes.length; d++) {
    try {
        var actionScript = this.getScript("Doc/" + docActionTypes[d]);
        if (!actionScript) {
            // Alternative: try without the prefix
            actionScript = this.getScript(docActionTypes[d]);
        }
        if (actionScript && actionScript.replace(/\s/g, "").length > 0) {
            console.println("  Action: Doc/" + docActionTypes[d]);
            console.println("  Script (" + actionScript.length + " chars):");
            console.println("  " + actionScript.replace(/\n/g, "\n  "));
            console.println("");
            _report.docActions.push({
                action: "Doc/" + docActionTypes[d],
                script: actionScript,
                length: actionScript.length
            });
            _report.totalScripts++;
        }
    } catch (ex) {
        _report.errors.push("DocAction/" + docActionTypes[d] + ": " + ex.message);
    }
}

// --- 4. Page Action Scripts ---
console.println("\n=== PAGE ACTION SCRIPTS ===\n");

for (var p = 0; p < this.numPages; p++) {
    try {
        var pageOpen = this.getPageNthWordQuads(p); // trigger page load
        // Page actions are accessed via this.setPageAction / getPageAction
        // Not all versions expose getPageAction — use try/catch
        var openScript = null;
        var closeScript = null;
        try { openScript = this.getScript("Page/Open/" + p); } catch (pe) {}
        try { closeScript = this.getScript("Page/Close/" + p); } catch (pe) {}
        if (openScript) {
            console.println("  Page " + p + " Open (" + openScript.length + " chars):");
            console.println("  " + openScript.replace(/\n/g, "\n  "));
            _report.totalScripts++;
        }
        if (closeScript) {
            console.println("  Page " + p + " Close (" + closeScript.length + " chars):");
            console.println("  " + closeScript.replace(/\n/g, "\n  "));
            _report.totalScripts++;
        }
    } catch (ex) {
        // Page actions may not be accessible — non-critical
    }
}

// --- 5. Summary ---
console.println("\n=== EXTRACTION SUMMARY ===");
console.println("Total fields scanned: " + this.numFields);
console.println("Fields with scripts: " + _report.fieldScripts.length);
console.println("Document actions: " + _report.docActions.length);
console.println("Total script blocks: " + _report.totalScripts);
if (_report.errors.length > 0) {
    console.println("\nExtraction warnings (" + _report.errors.length + "):");
    for (var w = 0; w < _report.errors.length; w++) {
        console.println("  ! " + _report.errors[w]);
    }
}
console.println("\n=== END EXTRACTION ===");
```

#### Script Extraction — Event Type Reference

| Event Name (getScript arg) | When It Fires | Typical Content |
|---|---|---|
| `Calculate` | After any field value changes across the form | `event.value = ...` arithmetic |
| `Validate` | After field loses focus / commit | `event.rc = false` rejection |
| `Format` | After Validate passes, before display | `event.value = util.printf(...)` |
| `Keystroke` | Per keypress AND on commit (`willCommit`) | `event.rc = false` per-char filter |
| `MouseUp` | Button/field click release | Navigation, submit, toggle |
| `MouseDown` | Button/field click press | Rare — pre-click state |
| `MouseEnter` | Cursor enters field area | Tooltip, highlight |
| `MouseExit` | Cursor leaves field area | Clear highlight |
| `OnFocus` | Field receives keyboard focus | Highlight, help text |
| `OnBlur` | Field loses keyboard focus | Clear highlight, validate |

#### Extraction Limitations

| Limitation | Impact | Workaround |
|---|---|---|
| `getScript()` may return `null` for some widget-level events | Some MouseDown/MouseEnter scripts missed | Wrap in `try/catch`, note in report |
| Document-level script names not enumerable in all versions | May miss some doc-level scripts | Check Acrobat Pro > Document JavaScript dialog manually |
| Page Open/Close actions may not be accessible via `getScript` | Page-level scripts missed | Check Page Properties > Actions tab manually |
| Folder-level scripts (`.js` files) are external | Not part of the PDF — cannot extract | Inspect `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts` manually |
| Encrypted/secured PDFs may block script access | Extraction fails entirely | Remove security restrictions first |

#### Using Extraction Output for Audit

The extraction report feeds into all subsequent audit subsections:

1. **Section 4.2** (Deprecated API): Scan extracted scripts for deprecated API names
2. **Section 4.3** (Security): Scan for credential patterns, `eval()`, missing `try/catch`
3. **Section 4.4** (Event Misuse): Check which event each script is assigned to vs. what it does
4. **Section 4.5** (Performance): Scan for `getField` in loops, missing `this.delay`
5. **Section 4.6** (Accessibility): Check field properties (`userName`, `required`, `exportValues`)
6. **Section 4.7** (Code Quality): Scan for global vars, magic numbers, duplicated logic
7. **Section 4.8** (Calc Order): Analyze Calculate scripts for dependency chains

### 4.2 Deprecated API Detection

> **Purpose**: Detect deprecated or removed Acrobat JavaScript APIs in existing scripts and recommend modern replacements.

#### Deprecated API Detection Script Template

```javascript
// ================================================
// Purpose: Scan all scripts for deprecated/removed API usage
// Event: Console (Ctrl+J) — run after Script Extraction (§4.1)
// Privilege: Console (privileged)
// Output: Report with location, removal version, and replacement
// ================================================

var _deprecatedPatterns = [
    {
        id: "DEP-01",
        pattern: /\bADBC\b/,
        name: "ADBC (Acrobat Database Connectivity)",
        removedIn: "Acrobat X",
        severity: "Critical",
        replacement: "this.submitForm() with server-side DB processing, or Net.HTTP.request()",
        explanation: "ADBC was removed entirely in Acrobat X. Direct database access from PDFs is no longer supported."
    },
    {
        id: "DEP-02",
        pattern: /\bdoc\.nocache\b|\bthis\.nocache\b/i,
        name: "Doc.nocache",
        removedIn: "Acrobat 8.0",
        severity: "Medium",
        replacement: "Remove entirely — property is undefined and has no effect",
        explanation: "Doc.nocache was removed in Acrobat 8.0. References to it are harmless but indicate legacy code."
    },
    {
        id: "DEP-03",
        pattern: /\bsubmitForm\s*\([^)]*cPassword\b/,
        name: "submitForm with cPassword parameter",
        removedIn: "Acrobat 8.0",
        severity: "Critical",
        replacement: "HTTPS-based submission without embedded password: this.submitForm({cURL: 'https://...', cSubmitAs: 'XFDF'})",
        explanation: "Embedding passwords in submitForm was a security vulnerability. Use HTTPS transport security instead."
    },
    {
        id: "DEP-04",
        pattern: /\bthesaurus\b|\bsoundex\b/,
        name: "thesaurus / soundex (search features)",
        removedIn: "Acrobat X",
        severity: "Low",
        replacement: "N/A — feature eliminated. Remove references entirely.",
        explanation: "Linguistic search features were removed. No in-PDF replacement exists."
    },
    {
        id: "DEP-05",
        pattern: /\blegacySearch\b/,
        name: "legacySearch",
        removedIn: "Acrobat X (deprecated)",
        severity: "Low",
        replacement: "Remove — always returns false. Use search.query() for full-text search.",
        explanation: "legacySearch was deprecated and always returns false in modern Acrobat."
    },
    {
        id: "DEP-06",
        pattern: /\bcolorOverride\b|PrintParams\s*\.\s*colorOverride/,
        name: "PrintParams.colorOverride",
        removedIn: "Acrobat XI",
        severity: "Low",
        replacement: "N/A — use printer driver settings for color management",
        explanation: "Color override was removed from PrintParams. Printer settings now control color output."
    },
    {
        id: "DEP-07",
        pattern: /app\s*\.\s*execMenuItem\s*\(\s*["'](?:SaveAs|AcrobatSendMail|Print)["']\s*\)/,
        name: "Menu execution as privileged shortcut",
        removedIn: "Acrobat 7.0 (privilege restricted)",
        severity: "High",
        replacement: "app.trustedFunction() in folder-level script with app.beginPriv()/app.endPriv()",
        explanation: "Menu-based privilege escalation was blocked. Use explicit trustedFunction pattern."
    },
    {
        id: "DEP-08",
        pattern: /JavaScripts[\\\/](?!.*Privileged)/,
        name: "Old JavaScript folder path (pre-10.1.1)",
        removedIn: "Acrobat 10.1.1 (relocated)",
        severity: "High",
        replacement: "%AppData%\\Adobe\\Acrobat\\Privileged\\DC\\JavaScripts",
        explanation: "The JS folder was moved to a Privileged subdirectory for security. Old path scripts are ignored."
    },
    {
        id: "DEP-09",
        pattern: /\bglobal\s*\.\s*\w+\s*=[^=](?!.*setPersistent)/,
        name: "global storage without setPersistent (changed in DC)",
        removedIn: "Changed in DC",
        severity: "Medium",
        replacement: "global.myVar = value; global.setPersistent('myVar', true); // explicit persistence in JSCache",
        explanation: "In DC, global variables are stored in JSCache. Without setPersistent(), values may not persist across sessions."
    }
];

console.println("=== DEPRECATED API SCAN ===\n");

var _depFindings = [];

// Scan field-level scripts
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var events = ["Calculate", "Validate", "Format", "Keystroke",
                  "MouseUp", "MouseDown", "MouseEnter", "MouseExit",
                  "OnFocus", "OnBlur"];

    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (!script || script.replace(/\s/g, "").length === 0) continue;

            for (var d = 0; d < _deprecatedPatterns.length; d++) {
                var dep = _deprecatedPatterns[d];
                if (dep.pattern.test(script)) {
                    _depFindings.push({
                        id: dep.id,
                        name: dep.name,
                        severity: dep.severity,
                        location: fname + " / " + events[e],
                        removedIn: dep.removedIn,
                        replacement: dep.replacement
                    });
                }
            }
        } catch (ex) { /* getScript not available for this event */ }
    }
}

// Scan document action scripts
var docActions = ["Open", "WillSave", "DidSave", "WillPrint", "DidPrint", "WillClose"];
for (var a = 0; a < docActions.length; a++) {
    try {
        var aScript = this.getScript("Doc/" + docActions[a]);
        if (!aScript) continue;
        for (var d = 0; d < _deprecatedPatterns.length; d++) {
            var dep = _deprecatedPatterns[d];
            if (dep.pattern.test(aScript)) {
                _depFindings.push({
                    id: dep.id,
                    name: dep.name,
                    severity: dep.severity,
                    location: "Doc/" + docActions[a],
                    removedIn: dep.removedIn,
                    replacement: dep.replacement
                });
            }
        }
    } catch (ex) {}
}

// Report
if (_depFindings.length === 0) {
    console.println("  No deprecated APIs detected.\n");
} else {
    console.println("  Found " + _depFindings.length + " deprecated API usage(s):\n");
    for (var r = 0; r < _depFindings.length; r++) {
        var finding = _depFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.name);
        console.println("    Location: " + finding.location);
        console.println("    Removed in: " + finding.removedIn);
        console.println("    Replacement: " + finding.replacement);
        console.println("");
    }
}

console.println("=== END DEPRECATED API SCAN ===");
```

#### Deprecated API Reference Table

| ID | API | Removed In | Severity | Modern Replacement |
|---|---|---|---|---|
| DEP-01 | `ADBC` object | Acrobat X | Critical | `this.submitForm()` + server-side processing, or `Net.HTTP.request()` |
| DEP-02 | `Doc.nocache` | Acrobat 8.0 | Medium | Remove — undefined, no effect |
| DEP-03 | `submitForm` with `cPassword` | Acrobat 8.0 | Critical | HTTPS-based submission without embedded password |
| DEP-04 | `thesaurus` / `soundex` | Acrobat X | Low | N/A — feature eliminated |
| DEP-05 | `legacySearch` | Acrobat X | Low | Remove — always returns `false`; use `search.query()` |
| DEP-06 | `PrintParams.colorOverride` | Acrobat XI | Low | Printer driver settings |
| DEP-07 | `app.execMenuItem` as privilege escalation | Acrobat 7.0 | High | `app.trustedFunction()` in folder-level script |
| DEP-08 | Old JS folder path (non-Privileged) | Acrobat 10.1.1 | High | `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts` |
| DEP-09 | `global.*` without `setPersistent` | Changed in DC | Medium | Explicit `global.setPersistent('key', true)` |

### 4.3 Security Risk Scanner

> **Purpose**: Detect security vulnerabilities in existing PDF form scripts — hardcoded credentials, dangerous functions, privilege misuse, and unvalidated URLs.

#### Security Risk Detection Script Template

```javascript
// ================================================
// Purpose: Scan scripts for security vulnerabilities
// Event: Console (Ctrl+J) — run after Script Extraction (§4.1)
// Privilege: Console (privileged)
// Output: Security findings with severity and remediation
// ================================================

var _secRules = [
    {
        id: "SEC-CRED",
        pattern: /(?:password|passwd|pwd|apikey|api_key|token|secret|credential)\s*[:=]\s*["'][^"']+["']/i,
        severity: "Critical",
        title: "Hardcoded credentials detected",
        impact: "Passwords/keys embedded in document-level scripts are visible to anyone who opens the PDF. PDF JavaScript is NOT encrypted.",
        fix: "Move credentials to folder-level scripts or server-side. Use HTTPS for authentication."
    },
    {
        id: "SEC-EVAL",
        pattern: /\beval\s*\(/,
        severity: "Critical",
        title: "eval() usage detected",
        impact: "eval() executes arbitrary code strings, enabling injection attacks if input is user-controlled.",
        fix: "Replace eval() with direct function calls, lookup tables, or switch statements."
    },
    {
        id: "SEC-TRUST-DOC",
        pattern: /app\s*\.\s*trustedFunction\s*\(/,
        severity: "High",
        title: "trustedFunction in document-level script",
        impact: "trustedFunction defined at document level is a privilege escalation vector. Malicious PDFs could abuse this.",
        fix: "Move trustedFunction definitions to folder-level scripts only (%AppData%\\Adobe\\Acrobat\\Privileged\\DC\\JavaScripts)."
    },
    {
        id: "SEC-PRIV-UNPAIRED",
        pattern: /app\s*\.\s*beginPriv\s*\(\s*\)/,
        severity: "High",
        title: "beginPriv() detected — verify endPriv() pairing",
        impact: "Missing app.endPriv() leaves the privileged context open longer than necessary.",
        fix: "Every app.beginPriv() MUST have a matching app.endPriv() in a try/finally block."
    },
    {
        id: "SEC-URL-HARDCODED",
        pattern: /(?:launchURL|submitForm|Net\.HTTP\.request)\s*\(\s*(?:{[^}]*cURL\s*:\s*)?["']http:\/\//i,
        severity: "High",
        title: "HTTP (non-HTTPS) URL in submission/launch",
        impact: "Form data sent over unencrypted HTTP can be intercepted (man-in-the-middle).",
        fix: "Use HTTPS URLs for all data submission and external launches."
    },
    {
        id: "SEC-URL-UNVALIDATED",
        pattern: /launchURL\s*\(\s*(?:f\.value|this\.getField|event\.value|v\b)/,
        severity: "Critical",
        title: "launchURL with field-derived URL (unvalidated)",
        impact: "User-controlled URLs can redirect to malicious sites, enabling phishing.",
        fix: "Validate URLs against an allowlist before passing to launchURL(). Never use raw field values."
    },
    {
        id: "SEC-NO-TRYCATCH",
        pattern: /app\s*\.\s*beginPriv\s*\(\s*\)(?:(?!try)[\s\S]){0,200}app\s*\.\s*endPriv/,
        severity: "Medium",
        title: "Privileged operation without try/catch",
        impact: "If the privileged operation throws, endPriv() may not execute, and error details leak.",
        fix: "Wrap privileged operations in try/catch/finally with endPriv() in finally block."
    },
    {
        id: "SEC-FILESYSTEM",
        pattern: /\bapp\s*\.\s*openDoc\s*\(\s*["']\/|saveAs\s*\(\s*["']\/|\.path\b/,
        severity: "High",
        title: "Direct file system access detected",
        impact: "File system operations can read/write sensitive directories if not restricted.",
        fix: "Validate all paths as 'safe paths' (no system directories). Use app.trustedFunction with explicit path checks."
    },
    {
        id: "SEC-GLOBAL-SENSITIVE",
        pattern: /global\s*\.\s*(?:password|token|key|secret|auth)/i,
        severity: "High",
        title: "Sensitive data in global persistence",
        impact: "global.setPersistent stores data in JSCache directory — accessible to all PDFs and visible on disk.",
        fix: "Never persist credentials in global storage. Use folder-level scripts with session-only variables."
    }
];

console.println("=== SECURITY RISK SCAN ===\n");

var _secFindings = [];

function scanScriptForSecurity(script, location) {
    for (var r = 0; r < _secRules.length; r++) {
        var rule = _secRules[r];
        if (rule.pattern.test(script)) {
            _secFindings.push({
                id: rule.id,
                severity: rule.severity,
                title: rule.title,
                location: location,
                impact: rule.impact,
                fix: rule.fix
            });
        }
    }
}

// Scan field scripts
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var events = ["Calculate", "Validate", "Format", "Keystroke",
                  "MouseUp", "MouseDown", "OnFocus", "OnBlur"];
    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (script && script.replace(/\s/g, "").length > 0) {
                scanScriptForSecurity(script, fname + " / " + events[e]);
            }
        } catch (ex) {}
    }
}

// Scan document actions
var docActions = ["Open", "WillSave", "DidSave", "WillPrint", "DidPrint", "WillClose"];
for (var a = 0; a < docActions.length; a++) {
    try {
        var aScript = this.getScript("Doc/" + docActions[a]);
        if (aScript) scanScriptForSecurity(aScript, "Doc/" + docActions[a]);
    } catch (ex) {}
}

// Check for beginPriv without matching endPriv (structural check)
// Additional: verify trustedFunction is NOT in a document-level script
// This requires knowing the script origin — doc-level scripts are flagged above

// Report
if (_secFindings.length === 0) {
    console.println("  No security risks detected.\n");
} else {
    // Sort by severity
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _secFindings.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("  Found " + _secFindings.length + " security issue(s):\n");
    for (var r = 0; r < _secFindings.length; r++) {
        var finding = _secFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Location: " + finding.location);
        console.println("    Impact: " + finding.impact);
        console.println("    Fix: " + finding.fix);
        console.println("");
    }
}

console.println("=== END SECURITY RISK SCAN ===");
```

#### Severity Classification

| Severity | Definition | Action Required |
|---|---|---|
| **Critical** | Immediate security vulnerability — data exposure, code injection, credential leak | Must fix before deployment |
| **High** | Significant risk — privilege escalation, unencrypted transmission, filesystem access | Fix in current release |
| **Medium** | Moderate risk — missing best practices that could lead to issues | Fix in next maintenance cycle |
| **Low** | Informational — potential concern in specific contexts | Review and fix if applicable |

#### beginPriv/endPriv Structural Validation

When `app.trustedFunction` is detected, the skill verifies the correct structural pattern:

**Correct pattern**:
```javascript
var myTrustedOp = app.trustedFunction(function() {
    app.beginPriv();
    try {
        // privileged operation
    } catch (e) {
        console.println("Error: " + e.message);
    } finally {
        app.endPriv();
    }
});
```

**Common mistakes detected**:
- `beginPriv()` without `endPriv()` in the same function scope
- `endPriv()` not in a `finally` block (skipped if exception thrown)
- `trustedFunction` defined in document-level script (should be folder-level)
- Privileged operations outside `beginPriv/endPriv` boundary

### 4.4 Event Type Misuse Detector

> **Purpose**: Detect logic placed in the wrong event type — the most common source of broken PDF forms. References event processing order from §2.2 and Principle III.

#### Event Misuse Detection Script Template

```javascript
// ================================================
// Purpose: Detect logic placed in wrong event types
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Misuse findings with correct event and explanation
// ================================================

var _evtRules = [
    {
        id: "EVT-CALC-IN-MOUSEUP",
        event: "MouseUp",
        pattern: /event\s*\.\s*value\s*=\s*(?!["'])|AFSimple_Calculate|calculateNow|Number\s*\(\s*this\.getField/,
        title: "Calculation logic in MouseUp event",
        correctEvent: "Calculate",
        explanation: "Calculate fires automatically when ANY field changes. MouseUp only fires on click — calculations will be stale when users tab between fields or paste values.",
        severity: "High"
    },
    {
        id: "EVT-VALID-IN-CALC",
        event: "Calculate",
        pattern: /event\s*\.\s*rc\s*=\s*false|app\s*\.\s*alert\s*\(\s*["'].*(?:invalid|error|required|must|cannot|please)/i,
        title: "Validation logic in Calculate event",
        correctEvent: "Validate (for field-level) or MouseUp (for form-level pre-submit)",
        explanation: "Calculate fires for ALL fields on every change across the form. Validation alerts here will interrupt the user on unrelated field edits. Use Validate event for field-level or MouseUp for pre-submit validation.",
        severity: "High"
    },
    {
        id: "EVT-ALERT-IN-CALC",
        event: "Calculate",
        pattern: /app\s*\.\s*alert\s*\(/,
        title: "app.alert() in Calculate event",
        correctEvent: "Validate or MouseUp",
        explanation: "app.alert() blocks the UI thread. In Calculate (which fires on every form change), this creates repeated blocking dialogs that make the form unusable.",
        severity: "Critical"
    },
    {
        id: "EVT-SETVALUE-IN-CALC",
        event: "Calculate",
        pattern: /this\s*\.\s*getField\s*\([^)]+\)\s*\.\s*value\s*=/,
        title: "Setting other field values inside Calculate event",
        correctEvent: "Calculate (use event.value for THIS field only)",
        explanation: "Setting another field's value inside Calculate triggers a recalculation cascade. This can cause infinite loops or unexpected calculation order. Each field should compute its OWN value via event.value.",
        severity: "High"
    },
    {
        id: "EVT-FORMAT-IN-KEYSTROKE",
        event: "Keystroke",
        pattern: /AFNumber_Format|AFDate_FormatEx|AFSpecial_Format|AFPercent_Format|util\s*\.\s*printf\s*\(|util\s*\.\s*printd\s*\(/,
        title: "Format logic in Keystroke event",
        correctEvent: "Format",
        explanation: "Keystroke fires per-keypress — applying formatting here causes cursor jumps, disrupts typing, and mangles partial input. Format fires AFTER validation, specifically to transform the display value.",
        severity: "High"
    },
    {
        id: "EVT-SUBMIT-IN-CALC",
        event: "Calculate",
        pattern: /submitForm|mailDoc|mailForm|launchURL/,
        title: "Submission/navigation in Calculate event",
        correctEvent: "MouseUp",
        explanation: "Calculate fires on every field value change across the form. Submission here would send the form on every keystroke. Use MouseUp on a dedicated Submit button.",
        severity: "Critical"
    },
    {
        id: "EVT-DISPLAY-IN-CALC",
        event: "Calculate",
        pattern: /\.display\s*=\s*(?:display\.hidden|display\.visible|display\.noPrint|display\.noView|[0-3]\s*[;,\n])/,
        title: "Visibility toggle in Calculate event",
        correctEvent: "MouseUp (button click) or Validate (conditional)",
        explanation: "Changing field visibility in Calculate fires on every form change, causing fields to flash or flicker. Use MouseUp for user-driven visibility or Validate for value-dependent conditions.",
        severity: "Medium"
    },
    {
        id: "EVT-KEYSTROKE-MISSING-WILLCOMMIT",
        event: "Keystroke",
        pattern: /^(?![\s\S]*event\s*\.\s*willCommit\b)/,
        title: "Keystroke event without willCommit check",
        correctEvent: "Keystroke (with willCommit guard)",
        explanation: "Keystroke fires BOTH per-key and on commit (Tab/Enter). Without checking event.willCommit, commit-time validation runs on every keypress, or per-key filtering runs at commit time. Always branch: if (event.willCommit) { /* commit logic */ } else { /* per-key logic */ }",
        severity: "Medium"
    }
];

console.println("=== EVENT TYPE MISUSE SCAN ===\n");

var _evtFindings = [];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var eventsToCheck = ["Calculate", "Validate", "Format", "Keystroke",
                         "MouseUp", "MouseDown", "OnFocus", "OnBlur"];

    for (var e = 0; e < eventsToCheck.length; e++) {
        try {
            var script = f.getScript(eventsToCheck[e]);
            if (!script || script.replace(/\s/g, "").length === 0) continue;

            for (var r = 0; r < _evtRules.length; r++) {
                var rule = _evtRules[r];
                if (rule.event === eventsToCheck[e] && rule.pattern.test(script)) {
                    _evtFindings.push({
                        id: rule.id,
                        severity: rule.severity,
                        title: rule.title,
                        field: fname,
                        currentEvent: eventsToCheck[e],
                        correctEvent: rule.correctEvent,
                        explanation: rule.explanation
                    });
                }
            }
        } catch (ex) {}
    }
}

// Report
if (_evtFindings.length === 0) {
    console.println("  No event type misuse detected.\n");
} else {
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _evtFindings.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("  Found " + _evtFindings.length + " event misuse(s):\n");
    for (var r = 0; r < _evtFindings.length; r++) {
        var finding = _evtFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Field: " + finding.field);
        console.println("    Current event: " + finding.currentEvent);
        console.println("    Correct event: " + finding.correctEvent);
        console.println("    Why: " + finding.explanation);
        console.println("");
    }
}

console.println("=== END EVENT MISUSE SCAN ===");
```

#### Event-to-Purpose Matrix (Quick Reference)

| Event | Correct Purpose | Common Misuse | Rule ID |
|---|---|---|---|
| **Calculate** | Derive `event.value` from other fields | Validation alerts, field.value assignment, submitForm, visibility toggle | EVT-VALID-IN-CALC, EVT-ALERT-IN-CALC, EVT-SETVALUE-IN-CALC, EVT-SUBMIT-IN-CALC, EVT-DISPLAY-IN-CALC |
| **Validate** | Accept/reject with `event.rc`, show errors | — (rarely misused) | — |
| **Format** | Transform display via `event.value` | — (rarely misused) | — |
| **Keystroke** | Filter per-key input; commit-time check | Format logic, missing willCommit branch | EVT-FORMAT-IN-KEYSTROKE, EVT-KEYSTROKE-MISSING-WILLCOMMIT |
| **MouseUp** | Actions: submit, navigate, toggle | — (correct for actions) | — |

#### Why Calculate Is the Most Misused Event

Calculate fires for **every field** in the form's calculation order whenever **any** field value changes. Developers often treat it as a "general update" event. This leads to:

1. **Blocking dialogs** — `app.alert()` in Calculate interrupts every keystroke in any field
2. **Cascade loops** — Setting `fieldB.value` inside `fieldA`'s Calculate retriggers all calculations
3. **Premature submission** — `submitForm()` in Calculate sends data on every edit
4. **Flickering UI** — Visibility changes in Calculate cause fields to appear/disappear on every edit

**Correct approach**: Calculate should ONLY set `event.value` for the field it belongs to. All side effects belong in other events.

### 4.5 Performance Anti-Pattern Detector

> **Purpose**: Detect performance anti-patterns that cause slow calculation cycles, UI flicker, and unresponsive forms — especially in forms with 50+ fields.

#### Performance Anti-Pattern Detection Script Template

```javascript
// ================================================
// Purpose: Detect performance anti-patterns in form scripts
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Performance findings with impact estimates and fixes
// ================================================

var _perfRules = [
    {
        id: "PERF-GETFIELD-LOOP",
        pattern: /for\s*\([^)]*\)\s*\{[\s\S]{0,500}this\s*\.\s*getField\s*\(/,
        title: "getField() called inside a loop without caching",
        impact: "getField() performs a name lookup on every call. In loops over many fields, this causes O(n×m) lookups instead of O(n).",
        fix: "Cache field references before the loop: var fields = []; for (...) { fields.push(this.getField(names[i])); } then iterate the cached array.",
        severity: "High",
        estimatedImpact: "~2-10ms per uncached getField in a 100+ field form"
    },
    {
        id: "PERF-NO-DELAY",
        pattern: /(?:\.fillColor\s*=|\.strokeColor\s*=|\.display\s*=|\.readonly\s*=|\.required\s*=)[\s\S]{0,300}(?:\.fillColor\s*=|\.strokeColor\s*=|\.display\s*=|\.readonly\s*=|\.required\s*=)/,
        title: "Multiple field property changes without this.delay",
        impact: "Each property change triggers an immediate UI repaint. Updating 10+ fields without delay causes visible flicker and blocks the UI thread.",
        fix: "Wrap batch updates: this.delay = true; try { /* updates */ } finally { this.delay = false; }",
        severity: "High",
        estimatedImpact: "~50-200ms flicker for 10+ field updates"
    },
    {
        id: "PERF-NUMFIELDS-IN-CALC",
        pattern: /this\s*\.\s*numFields|this\s*\.\s*getNthFieldName/,
        title: "numFields/getNthFieldName in Calculate event",
        impact: "Calculate fires for every field on every value change. Iterating all fields inside Calculate makes each edit O(n²) where n is total field count.",
        fix: "Move field iteration to a document-level function called from MouseUp, or maintain a cached field list.",
        severity: "Critical",
        estimatedImpact: ">500ms per keystroke in forms with 200+ fields"
    },
    {
        id: "PERF-SETTIMEOUT-POLL",
        pattern: /app\s*\.\s*setTimeOut\s*\([\s\S]{0,200}app\s*\.\s*setTimeOut|setInterval/,
        title: "Polling loop via setTimeOut/setInterval",
        impact: "Acrobat is single-threaded. Polling loops consume CPU continuously, making the form sluggish and draining battery on laptops.",
        fix: "Replace polling with event-driven patterns: use Calculate for value-dependent logic, MouseUp for user actions. If polling is truly needed, use long intervals (>5000ms).",
        severity: "Medium",
        estimatedImpact: "Continuous CPU usage, battery drain"
    },
    {
        id: "PERF-EXCESSIVE-CALC",
        title: "Excessive Calculate scripts (>20 fields with Calculate)",
        impact: "Every field with a Calculate event runs on every value change. With 50+ Calculate fields, a single edit triggers 50+ script executions.",
        fix: "Use master calculation pattern: one hub field runs all calculations, set calcOrderIndex to run last. Other fields use AFSimple_Calculate for simple sums or no Calculate event.",
        severity: "Medium",
        estimatedImpact: "~5-20ms per Calculate script × field count per edit"
    },
    {
        id: "PERF-CALCULATENOW-LOOP",
        pattern: /for\s*\([^)]*\)\s*\{[\s\S]{0,500}this\s*\.\s*calculateNow\s*\(\s*\)/,
        title: "calculateNow() called inside a loop",
        impact: "calculateNow() triggers a full recalculation cycle. Calling it inside a loop causes n full cycles instead of 1.",
        fix: "Set all field values first, then call this.calculateNow() once after the loop.",
        severity: "Critical",
        estimatedImpact: "Full calc cycle per iteration — exponential slowdown"
    },
    {
        id: "PERF-NO-CALC-SUSPEND",
        pattern: /for\s*\([^)]*\)\s*\{[\s\S]{0,300}\.value\s*=/,
        title: "Batch value assignment without suspending calculation",
        impact: "Each field.value assignment triggers a full recalculation cycle. Setting 20 fields triggers 20 cycles.",
        fix: "Suspend: this.calculate = false; try { /* set values */ } finally { this.calculate = true; this.calculateNow(); }",
        severity: "High",
        estimatedImpact: "20 fields × calc cycle time instead of 1 cycle"
    }
];

console.println("=== PERFORMANCE ANTI-PATTERN SCAN ===\n");

var _perfFindings = [];

// Check field scripts for pattern-based rules
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var events = ["Calculate", "Validate", "Format", "Keystroke",
                  "MouseUp", "MouseDown", "OnFocus", "OnBlur"];

    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (!script || script.replace(/\s/g, "").length === 0) continue;

            for (var r = 0; r < _perfRules.length; r++) {
                var rule = _perfRules[r];
                if (!rule.pattern) continue;
                // numFields check only applies in Calculate
                if (rule.id === "PERF-NUMFIELDS-IN-CALC" && events[e] !== "Calculate") continue;
                if (rule.pattern.test(script)) {
                    _perfFindings.push({
                        id: rule.id,
                        severity: rule.severity,
                        title: rule.title,
                        location: fname + " / " + events[e],
                        impact: rule.impact,
                        fix: rule.fix,
                        estimated: rule.estimatedImpact
                    });
                }
            }
        } catch (ex) {}
    }
}

// Structural check: count fields with Calculate events
var calcFieldCount = 0;
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;
    try {
        var calcScript = f.getScript("Calculate");
        if (calcScript && calcScript.replace(/\s/g, "").length > 0) {
            calcFieldCount++;
        }
    } catch (ex) {}
}
if (calcFieldCount > 20) {
    _perfFindings.push({
        id: "PERF-EXCESSIVE-CALC",
        severity: "Medium",
        title: "Excessive Calculate scripts: " + calcFieldCount + " fields with Calculate events",
        location: "Form-wide",
        impact: "Every value change triggers " + calcFieldCount + " Calculate script executions",
        fix: "Consider master calculation pattern: consolidate into 1-3 hub fields",
        estimated: "~" + (calcFieldCount * 10) + "ms per edit (estimated)"
    });
}

// Report
if (_perfFindings.length === 0) {
    console.println("  No performance anti-patterns detected.");
    console.println("  Fields with Calculate events: " + calcFieldCount + "\n");
} else {
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _perfFindings.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("  Found " + _perfFindings.length + " performance issue(s):\n");
    for (var r = 0; r < _perfFindings.length; r++) {
        var finding = _perfFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Location: " + finding.location);
        console.println("    Impact: " + finding.impact);
        console.println("    Estimated: " + finding.estimated);
        console.println("    Fix: " + finding.fix);
        console.println("");
    }
}

console.println("=== END PERFORMANCE SCAN ===");
```

#### Performance Targets

| Form Size | Target Calc Cycle | Strategy |
|---|---|---|
| < 50 fields | < 50ms | Standard Calculate events per field |
| 50–200 fields | < 200ms | Cache field refs, use `this.delay`, consider master calc |
| 200+ fields | < 500ms | Master calculation pattern, `this.calculate = false` for batch, `this.delay = true` |
| 500+ fields | Flag for review | Split into multiple PDFs or use page template spawning |

#### Master Calculation Pattern (Performance Solution)

For forms with 50+ calculated fields, consolidate into a single hub:

```javascript
// Document-level script: all calculation logic in one place
function MasterCalc() {
    this.delay = true;
    this.calculate = false;
    try {
        var subtotal = 0;
        for (var i = 0; i < 50; i++) {
            var qty = this.getField("Line." + i + ".Qty");
            var price = this.getField("Line." + i + ".Price");
            var line = this.getField("Line." + i + ".Total");
            if (qty && price && line) {
                var val = Number(qty.value) * Number(price.value);
                if (isNaN(val)) val = 0;
                line.value = val;
                subtotal += val;
            }
        }
        var tax = this.getField("Tax");
        var grand = this.getField("GrandTotal");
        if (tax) tax.value = subtotal * 0.1;
        if (grand) grand.value = subtotal + Number(tax.value);
    } finally {
        this.calculate = true;
        this.delay = false;
    }
}

// Hub field's Calculate event (calcOrderIndex = 9999):
// event.value = ""; MasterCalc.call(this);
```

### 4.6 Accessibility Gap Detector

> **Purpose**: Detect accessibility gaps that prevent screen readers, keyboard-only users, and assistive technologies from using the form correctly. References WCAG 2.1 AA and PDF/UA (ISO 14289-1).

#### Accessibility Gap Detection Script Template

```javascript
// ================================================
// Purpose: Audit form accessibility compliance
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Accessibility findings by WCAG/PDF/UA criteria
// ================================================

console.println("=== ACCESSIBILITY GAP SCAN ===\n");

var _a11yFindings = [];

// --- 1. Check userName (tooltip) on every field ---
console.println("--- Checking field tooltips (userName) ---");
var missingTooltipCount = 0;
var missingTooltipFields = [];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    // Skip hidden fields (display.hidden or display.noView)
    if (f.display === display.hidden || f.display === display.noView) continue;

    if (!f.userName || f.userName.replace(/\s/g, "").length === 0) {
        missingTooltipCount++;
        missingTooltipFields.push(fname + " [" + f.type + "]");
        _a11yFindings.push({
            id: "A11Y-TOOLTIP",
            severity: "High",
            field: fname,
            title: "Missing userName (tooltip) — screen readers announce field name as tooltip",
            fix: "Set field.userName to a human-readable description: e.g., 'First Name', 'Email Address'"
        });
    }
}
console.println("  Fields missing tooltip: " + missingTooltipCount + " of " + this.numFields);
if (missingTooltipFields.length > 0 && missingTooltipFields.length <= 20) {
    for (var t = 0; t < missingTooltipFields.length; t++) {
        console.println("    - " + missingTooltipFields[t]);
    }
} else if (missingTooltipFields.length > 20) {
    for (var t = 0; t < 10; t++) {
        console.println("    - " + missingTooltipFields[t]);
    }
    console.println("    ... and " + (missingTooltipFields.length - 10) + " more");
}

// --- 2. Required fields indicated by color alone ---
console.println("\n--- Checking required field indicators ---");
var colorOnlyRequired = 0;

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    if (f.required) {
        var hasTextIndicator = f.userName && /required|mandatory|\*/i.test(f.userName);
        var hasColorChange = !color.equal(f.fillColor, color.transparent) &&
                             !color.equal(f.fillColor, color.white);

        if (hasColorChange && !hasTextIndicator) {
            colorOnlyRequired++;
            _a11yFindings.push({
                id: "A11Y-COLOR-ONLY",
                severity: "High",
                field: fname,
                title: "Required field uses color indicator only — no text cue",
                fix: "Add '(required)' suffix to userName tooltip: field.userName = 'Field Label (required)'"
            });
        }
    }
}
console.println("  Required fields with color-only indicator: " + colorOnlyRequired);

// --- 3. Document language ---
console.println("\n--- Checking document metadata ---");
try {
    var lang = this.language;
    if (!lang || lang === "" || lang === "null") {
        console.println("  [HIGH] Missing document language");
        _a11yFindings.push({
            id: "A11Y-LANG",
            severity: "High",
            field: "Document",
            title: "Missing document language — screen readers cannot determine pronunciation",
            fix: "Set via Acrobat Pro: File > Properties > Advanced > Language. Or programmatically (privileged)."
        });
    } else {
        console.println("  Document language: " + lang + " (OK)");
    }
} catch (e) {
    console.println("  Could not check document language: " + e.message);
}

// --- 4. Document title ---
try {
    var title = this.info.Title;
    if (!title || title.replace(/\s/g, "").length === 0) {
        console.println("  [HIGH] Missing document title");
        _a11yFindings.push({
            id: "A11Y-TITLE",
            severity: "High",
            field: "Document",
            title: "Missing document title — assistive technologies use this to identify the document",
            fix: "Set this.info.Title = 'Form Title' in document-level script or via File > Properties > Description."
        });
    } else {
        console.println("  Document title: " + title + " (OK)");
    }
} catch (e) {
    console.println("  Could not check document title: " + e.message);
}

// --- 5. Tab order ---
console.println("\n--- Checking tab order ---");
try {
    for (var p = 0; p < this.numPages; p++) {
        var tabOrder = this.getPageTabOrder(p);
        if (tabOrder !== "structure" && tabOrder !== "S") {
            _a11yFindings.push({
                id: "A11Y-TABORDER",
                severity: "Medium",
                field: "Page " + p,
                title: "Tab order is not set to 'Structure' (current: '" + tabOrder + "')",
                fix: "Set via Acrobat Pro: Page Thumbnails > right-click page > Page Properties > Tab Order > Use Document Structure. Or: this.setPageTabOrder(p, 'structure')"
            });
        }
    }
} catch (e) {
    console.println("  Could not check tab order: " + e.message);
}

// --- 6. Radio groups with missing export values ---
console.println("\n--- Checking radio button export values ---");
var radioIssues = 0;

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f || f.type !== "radiobutton") continue;

    try {
        var widgets = f.getArray();
        for (var w = 0; w < widgets.length; w++) {
            var ev = widgets[w].exportValues;
            if (!ev || ev === "Off" || ev === "") {
                radioIssues++;
                _a11yFindings.push({
                    id: "A11Y-RADIO-EXPORT",
                    severity: "Medium",
                    field: fname + " (widget " + w + ")",
                    title: "Radio button missing meaningful export value",
                    fix: "Set unique, descriptive export values for each radio widget (e.g., 'Yes', 'No', 'Maybe')"
                });
            }
        }
    } catch (e) {}
}
console.println("  Radio buttons with missing export values: " + radioIssues);

// --- 7. Checkbox export values ---
console.println("\n--- Checking checkbox export values ---");
var checkboxIssues = 0;

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f || f.type !== "checkbox") continue;

    try {
        var ev = f.exportValues;
        if (!ev || ev === "" || ev === "Yes") {
            // "Yes" is the default — may be intentional but could be more descriptive
            if (ev === "Yes") {
                // Only flag if there are multiple checkboxes (likely a group)
            } else {
                checkboxIssues++;
                _a11yFindings.push({
                    id: "A11Y-CHECKBOX-EXPORT",
                    severity: "Low",
                    field: fname,
                    title: "Checkbox with empty export value",
                    fix: "Set a descriptive export value reflecting what the checkbox represents"
                });
            }
        }
    } catch (e) {}
}

// --- Summary ---
console.println("\n=== ACCESSIBILITY SUMMARY ===");
console.println("Total findings: " + _a11yFindings.length);

var sevCounts = { "Critical": 0, "High": 0, "Medium": 0, "Low": 0 };
for (var f = 0; f < _a11yFindings.length; f++) {
    sevCounts[_a11yFindings[f].severity]++;
}
console.println("  Critical: " + sevCounts["Critical"]);
console.println("  High: " + sevCounts["High"]);
console.println("  Medium: " + sevCounts["Medium"]);
console.println("  Low: " + sevCounts["Low"]);

if (_a11yFindings.length > 0) {
    console.println("\nDetailed findings:");
    for (var f = 0; f < _a11yFindings.length; f++) {
        var finding = _a11yFindings[f];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Field: " + finding.field);
        console.println("    Fix: " + finding.fix);
        console.println("");
    }
}

console.println("=== END ACCESSIBILITY SCAN ===");
```

#### Accessibility Checks Reference

| Check | WCAG Criterion | What It Verifies | Severity |
|---|---|---|---|
| userName (tooltip) | 1.3.1, 4.1.2 | Every visible field has a human-readable label | High |
| Color-only indicators | 1.4.1 | Required/error states use text + color (not color alone) | High |
| Document language | 3.1.1 | Document has a language tag for screen readers | High |
| Document title | 2.4.2 | Document has a descriptive title | High |
| Tab order | 2.4.3 | Pages use "Structure" tab order (not row/column) | Medium |
| Radio export values | 4.1.2 | Radio buttons have meaningful export values | Medium |
| Checkbox export values | 4.1.2 | Checkboxes have descriptive export values | Low |

#### Recommended External Tools

| Tool | Purpose | Cost |
|---|---|---|
| **PAC (PDF Accessibility Checker)** | Full PDF/UA compliance check | Free |
| **Acrobat Pro Accessibility Checker** | Built-in automated + manual checks | Included with Acrobat Pro |
| **NVDA** | Screen reader testing | Free |
| **WebAIM Contrast Checker** | Color contrast validation (4.5:1 AA) | Free |

### 4.7 Code Quality Analyzer

> **Purpose**: Detect code quality issues — global variable leaks, duplicated inline logic, magic numbers, incorrect comparisons, and risky API usage patterns.

#### Code Quality Detection Script Template

```javascript
// ================================================
// Purpose: Scan scripts for code quality issues
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Code quality findings with fix recommendations
// ================================================

var _codeRules = [
    {
        id: "CODE-GLOBAL-VAR",
        pattern: /(?:^|\n)\s*(?!var\s|const\s|let\s|function\s|\/\/|\/\*|\*|if|else|for|while|switch|try|catch|finally|return|throw|break|continue)\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=[^=]/,
        title: "Possible global variable (missing var/const/let declaration)",
        severity: "Medium",
        impact: "Variables without var/const/let pollute the global scope, causing cross-script naming collisions and hard-to-debug state leaks.",
        fix: "Add 'var' (ES3) or 'const'/'let' (ES5/DC) before the variable name."
    },
    {
        id: "CODE-MAGIC-DISPLAY",
        pattern: /\.display\s*=\s*[0-3]\s*[;,\n\r]|\.display\s*===?\s*[0-3]\b/,
        title: "Magic number for display property",
        severity: "Low",
        impact: "Raw numbers (0, 1, 2, 3) are unreadable. Acrobat provides named constants: display.visible, display.hidden, display.noPrint, display.noView.",
        fix: "Replace: 0→display.visible, 1→display.hidden, 2→display.noPrint, 3→display.noView"
    },
    {
        id: "CODE-COLOR-EQUALITY",
        pattern: /(?:fillColor|strokeColor|textColor)\s*(?:===?|!==?)\s*(?:color\.|[\["])/,
        title: "Color comparison with == instead of color.equal()",
        severity: "Medium",
        impact: "Colors are arrays — == compares references, not values. Two identical colors will fail == comparison. Always use color.equal(a, b).",
        fix: "Replace: if (f.fillColor == color.red) → if (color.equal(f.fillColor, color.red))"
    },
    {
        id: "CODE-RESETFORM-ALL",
        pattern: /this\s*\.\s*resetForm\s*\(\s*\)/,
        title: "resetForm() without field array — resets ENTIRE form",
        severity: "High",
        impact: "resetForm() with no arguments resets every field in the form to default values, including fields the user has already completed.",
        fix: "Pass specific field names: this.resetForm(['Section.Field1', 'Section.Field2'])"
    },
    {
        id: "CODE-FLAT-NAMING",
        pattern: /this\s*\.\s*getField\s*\(\s*["'](?:txt|chk|cmb|lst|btn|rad)[A-Z]/,
        title: "Hungarian/flat field naming convention (legacy pattern)",
        severity: "Low",
        impact: "Flat names like 'txtFirstName' prevent hierarchical operations (getField('Person.*'), getArray()). Hierarchical names enable bulk operations.",
        fix: "Prefer hierarchical: 'Person.FirstName', 'Order.Line.0.Qty'. See §6.3 for renaming migration."
    },
    {
        id: "CODE-DUPLICATE-INLINE",
        title: "Duplicated inline logic across multiple fields",
        severity: "Medium",
        impact: "The same logic copy-pasted into multiple field events is hard to maintain — fixing a bug requires editing every copy.",
        fix: "Extract to a document-level function and call it from each field: event.value = calcLineTotal.call(this, event.target.name)"
    },
    {
        id: "CODE-NO-NULLCHECK",
        pattern: /this\s*\.\s*getField\s*\(\s*[^)]+\)\s*\.\s*(?:value|type|display|readonly|required|fillColor)/,
        title: "getField() result used without null-check",
        severity: "High",
        impact: "If the field name is wrong or the field was removed, getField() returns null. Accessing .value on null throws a TypeError that crashes the script.",
        fix: "Always: var f = this.getField('name'); if (f) { f.value ... }"
    }
];

console.println("=== CODE QUALITY SCAN ===\n");

var _codeFindings = [];
var _scriptCache = {}; // for duplicate detection

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var events = ["Calculate", "Validate", "Format", "Keystroke",
                  "MouseUp", "MouseDown", "OnFocus", "OnBlur"];

    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (!script || script.replace(/\s/g, "").length === 0) continue;

            // Check pattern-based rules
            for (var r = 0; r < _codeRules.length; r++) {
                var rule = _codeRules[r];
                if (!rule.pattern) continue;
                if (rule.pattern.test(script)) {
                    _codeFindings.push({
                        id: rule.id,
                        severity: rule.severity,
                        title: rule.title,
                        location: fname + " / " + events[e],
                        fix: rule.fix
                    });
                }
            }

            // Track scripts for duplicate detection
            var normalized = script.replace(/\s+/g, " ").trim();
            if (normalized.length > 30) { // ignore trivial one-liners
                var key = events[e] + ":" + normalized;
                if (!_scriptCache[key]) {
                    _scriptCache[key] = [];
                }
                _scriptCache[key].push(fname);
            }
        } catch (ex) {}
    }
}

// Report duplicates
for (var key in _scriptCache) {
    if (_scriptCache[key].length >= 3) { // 3+ identical scripts = duplication issue
        _codeFindings.push({
            id: "CODE-DUPLICATE-INLINE",
            severity: "Medium",
            title: "Identical script duplicated across " + _scriptCache[key].length + " fields",
            location: _scriptCache[key].slice(0, 5).join(", ") +
                      (_scriptCache[key].length > 5 ? " +" + (_scriptCache[key].length - 5) + " more" : ""),
            fix: "Extract to document-level function and call from each field event"
        });
    }
}

// Report
if (_codeFindings.length === 0) {
    console.println("  No code quality issues detected.\n");
} else {
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _codeFindings.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("  Found " + _codeFindings.length + " code quality issue(s):\n");
    for (var r = 0; r < _codeFindings.length; r++) {
        var finding = _codeFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Location: " + finding.location);
        console.println("    Fix: " + finding.fix);
        console.println("");
    }
}

console.println("=== END CODE QUALITY SCAN ===");
```

---

### 4.8 Calculation Order Auditor

> **Purpose**: Analyze calculation order dependencies, detect circular references, identify `calcOrderIndex` gaps, and verify that chained calculations execute in the correct sequence.

#### Calculation Order Audit Script Template

```javascript
// ================================================
// Purpose: Audit calculation order and detect dependency issues
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Dependency map, order analysis, circular ref detection
// ================================================

console.println("=== CALCULATION ORDER AUDIT ===\n");

var _calcFields = [];
var _dependencies = {}; // fieldName → [dependent field names]
var _calcOrderIssues = [];

// --- 1. Collect all fields with Calculate events ---
console.println("--- Collecting Calculate fields ---");
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    try {
        var calcScript = f.getScript("Calculate");
        if (!calcScript || calcScript.replace(/\s/g, "").length === 0) continue;

        _calcFields.push({
            name: fname,
            calcOrderIndex: f.calcOrderIndex,
            script: calcScript,
            dependencies: []
        });

        // Parse script to find field dependencies (getField references)
        var depPattern = /(?:this\s*\.\s*)?getField\s*\(\s*["']([^"']+)["']\s*\)/g;
        var match;
        var deps = [];
        while ((match = depPattern.exec(calcScript)) !== null) {
            if (match[1] !== fname) { // exclude self-reference
                deps.push(match[1]);
            }
        }

        // Also check for AFSimple_Calculate field references
        var afPattern = /AFSimple_Calculate\s*\(\s*["'][^"']+["']\s*,\s*\[([^\]]+)\]/g;
        while ((match = afPattern.exec(calcScript)) !== null) {
            var fieldList = match[1].replace(/["'\s]/g, "").split(",");
            for (var fl = 0; fl < fieldList.length; fl++) {
                if (fieldList[fl] !== fname) deps.push(fieldList[fl]);
            }
        }

        _dependencies[fname] = deps;
        _calcFields[_calcFields.length - 1].dependencies = deps;
    } catch (ex) {}
}

console.println("  Fields with Calculate events: " + _calcFields.length + "\n");

// --- 2. Sort by calcOrderIndex and display ---
_calcFields.sort(function(a, b) { return a.calcOrderIndex - b.calcOrderIndex; });

console.println("--- Calculation Order ---");
console.println("  Index | Field Name | Dependencies");
console.println("  ------|------------|-------------");
for (var c = 0; c < _calcFields.length; c++) {
    var cf = _calcFields[c];
    var depStr = cf.dependencies.length > 0 ? cf.dependencies.join(", ") : "(none detected)";
    console.println("  " + cf.calcOrderIndex + " | " + cf.name + " | reads: " + depStr);
}

// --- 3. Detect calcOrderIndex gaps ---
console.println("\n--- Checking for calcOrderIndex issues ---");
var prevIndex = -1;
for (var c = 0; c < _calcFields.length; c++) {
    var cf = _calcFields[c];
    if (cf.calcOrderIndex === prevIndex) {
        _calcOrderIssues.push({
            id: "CALC-DUPLICATE-INDEX",
            severity: "Medium",
            title: "Duplicate calcOrderIndex: " + cf.calcOrderIndex,
            fields: cf.name + " (and previous field)",
            fix: "Assign unique calcOrderIndex values to ensure deterministic order"
        });
    }
    prevIndex = cf.calcOrderIndex;
}

// --- 4. Detect order violations (field reads from a later-calculated field) ---
var calcOrder = {};
for (var c = 0; c < _calcFields.length; c++) {
    calcOrder[_calcFields[c].name] = _calcFields[c].calcOrderIndex;
}

for (var c = 0; c < _calcFields.length; c++) {
    var cf = _calcFields[c];
    for (var d = 0; d < cf.dependencies.length; d++) {
        var depName = cf.dependencies[d];
        if (calcOrder[depName] !== undefined && calcOrder[depName] >= cf.calcOrderIndex) {
            _calcOrderIssues.push({
                id: "CALC-ORDER-VIOLATION",
                severity: "High",
                title: "Field '" + cf.name + "' (index " + cf.calcOrderIndex +
                       ") reads from '" + depName + "' (index " + calcOrder[depName] + ")",
                fields: cf.name + " → " + depName,
                fix: "Ensure " + depName + " calculates BEFORE " + cf.name +
                     ". Set " + depName + ".calcOrderIndex < " + cf.calcOrderIndex
            });
        }
    }
}

// --- 5. Detect circular dependencies ---
console.println("\n--- Checking for circular dependencies ---");
var _visited = {};
var _inStack = {};
var _cycles = [];

function detectCycle(fieldName, path) {
    if (_inStack[fieldName]) {
        var cycleStart = path.indexOf(fieldName);
        _cycles.push(path.slice(cycleStart).concat(fieldName).join(" → "));
        return;
    }
    if (_visited[fieldName]) return;
    _visited[fieldName] = true;
    _inStack[fieldName] = true;
    path.push(fieldName);

    var deps = _dependencies[fieldName] || [];
    for (var d = 0; d < deps.length; d++) {
        if (_dependencies[deps[d]]) { // only follow calc-fields
            detectCycle(deps[d], path.slice());
        }
    }
    _inStack[fieldName] = false;
}

for (var fname in _dependencies) {
    _visited = {};
    _inStack = {};
    detectCycle(fname, []);
}

// Deduplicate cycles
var uniqueCycles = [];
var cycleSet = {};
for (var cy = 0; cy < _cycles.length; cy++) {
    var sortedCycle = _cycles[cy].split(" → ").sort().join(",");
    if (!cycleSet[sortedCycle]) {
        cycleSet[sortedCycle] = true;
        uniqueCycles.push(_cycles[cy]);
    }
}

if (uniqueCycles.length > 0) {
    for (var cy = 0; cy < uniqueCycles.length; cy++) {
        console.println("  [CRITICAL] Circular dependency: " + uniqueCycles[cy]);
        _calcOrderIssues.push({
            id: "CALC-CIRCULAR",
            severity: "Critical",
            title: "Circular dependency detected: " + uniqueCycles[cy],
            fields: uniqueCycles[cy],
            fix: "Break the cycle by removing one dependency or restructuring the calculation chain"
        });
    }
} else {
    console.println("  No circular dependencies detected.");
}

// --- 6. Report ---
console.println("\n=== CALCULATION ORDER SUMMARY ===");
console.println("Fields with Calculate: " + _calcFields.length);
console.println("Issues found: " + _calcOrderIssues.length);

if (_calcOrderIssues.length > 0) {
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _calcOrderIssues.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("\nDetailed findings:");
    for (var r = 0; r < _calcOrderIssues.length; r++) {
        var issue = _calcOrderIssues[r];
        console.println("  [" + issue.severity.toUpperCase() + "] " + issue.id + ": " + issue.title);
        console.println("    Fields: " + issue.fields);
        console.println("    Fix: " + issue.fix);
        console.println("");
    }
}

console.println("=== END CALCULATION ORDER AUDIT ===");
```

#### Calculation Order Concepts

| Concept | Description |
|---|---|
| **calcOrderIndex** | Integer property on each field controlling execution order. Lower values execute first. |
| **Dependency** | Field A depends on Field B if A's Calculate script reads B's value. B must calculate first. |
| **Circular dependency** | A reads B, B reads A — creates infinite recalculation or stale values |
| **Order violation** | A reads B, but A.calcOrderIndex < B.calcOrderIndex — A sees B's OLD value |
| **Duplicate index** | Two fields share the same calcOrderIndex — execution order is non-deterministic |

#### Common Calculation Order Fixes

| Issue | Fix |
|---|---|
| Line totals calculate after grand total | Set line total `calcOrderIndex` < grand total `calcOrderIndex` |
| Tax calculates before subtotal | Set subtotal `calcOrderIndex` < tax `calcOrderIndex` |
| Circular: A reads B, B reads A | Restructure: create an intermediate field C that both read, or combine into one calculation |
| Non-deterministic order after field rename | Renaming fields resets `calcOrderIndex` — reassign all indices after rename |

---

## 5. TEST GENERATION

> **Context**: No testing framework exists for Acrobat JavaScript. The Acrobat Console (Ctrl+J) is the only execution environment. All test scripts in this section are designed to be pasted into the Console and executed with Ctrl+Enter. Tests use `console.println()` for output, programmatically set field values, and trigger recalculation with `this.calculateNow()`.

> **Limitation**: Validation events (Keystroke, Validate) cannot be triggered programmatically from the Console. Only calculation results, field properties, and format display values can be verified through automated test scripts. Validation behavior must be tested manually.

### 5.1 Functional Tests

#### assertEqual / assertNotEqual Framework

Every test suite begins with this lightweight assertion framework. Paste it at the top of any test script. It tracks pass/fail counts, records failure details, and prints a summary report.

```javascript
// === PDF Form Test Framework ===
// Paste this block at the top of every test script.
// It provides assertEqual, assertNotEqual, assertTrue, assertFalse,
// and printSummary for structured PASS/FAIL output.

var _testResults = { pass: 0, fail: 0, errors: [] };

/**
 * assertEqual - Verify that an actual value matches an expected value.
 *
 * WHY: Strict equality (===) is used because Acrobat field values
 * are strings, and loose equality (==) would treat "0" == 0 as true,
 * masking type-coercion bugs in calculations. When comparing numeric
 * results, the caller must ensure both sides are the same type.
 *
 * @param {string} name - Test name in "Suite.Category.Case" format
 * @param {*} actual - The value produced by the form
 * @param {*} expected - The value the test expects
 */
function assertEqual(name, actual, expected) {
    if (actual === expected) {
        _testResults.pass++;
        console.println("  PASS: " + name);
    } else {
        _testResults.fail++;
        _testResults.errors.push(name);
        console.println("  FAIL: " + name
            + " (expected: " + expected
            + ", got: " + actual + ")");
    }
}

/**
 * assertNotEqual - Verify that an actual value does NOT match an unexpected value.
 *
 * WHY: Used to confirm a calculation produces any valid result other than
 * a known bad value — typically NaN, undefined, or a stale default.
 *
 * @param {string} name - Test name
 * @param {*} actual - The value produced by the form
 * @param {*} unexpected - The value that indicates failure
 */
function assertNotEqual(name, actual, unexpected) {
    if (actual !== unexpected) {
        _testResults.pass++;
        console.println("  PASS: " + name);
    } else {
        _testResults.fail++;
        _testResults.errors.push(name);
        console.println("  FAIL: " + name
            + " (should NOT be: " + unexpected
            + ", but got: " + actual + ")");
    }
}

/**
 * assertTrue - Verify that a condition is truthy.
 *
 * @param {string} name - Test name
 * @param {*} condition - The value or expression to check
 */
function assertTrue(name, condition) {
    if (condition) {
        _testResults.pass++;
        console.println("  PASS: " + name);
    } else {
        _testResults.fail++;
        _testResults.errors.push(name);
        console.println("  FAIL: " + name + " (expected truthy, got falsy)");
    }
}

/**
 * assertFalse - Verify that a condition is falsy.
 *
 * @param {string} name - Test name
 * @param {*} condition - The value or expression to check
 */
function assertFalse(name, condition) {
    if (!condition) {
        _testResults.pass++;
        console.println("  PASS: " + name);
    } else {
        _testResults.fail++;
        _testResults.errors.push(name);
        console.println("  FAIL: " + name + " (expected falsy, got truthy)");
    }
}

/**
 * printSummary - Print the final test results.
 *
 * WHY: A structured summary at the end of the console output makes it
 * easy to see overall pass/fail at a glance, even after hundreds of
 * individual test lines scroll past.
 */
function printSummary() {
    console.println("");
    console.println("========================================");
    console.println("  TEST RESULTS");
    console.println("========================================");
    console.println("  Total:  " + (_testResults.pass + _testResults.fail));
    console.println("  Pass:   " + _testResults.pass);
    console.println("  Fail:   " + _testResults.fail);
    if (_testResults.errors.length > 0) {
        console.println("----------------------------------------");
        console.println("  FAILED TESTS:");
        for (var i = 0; i < _testResults.errors.length; i++) {
            console.println("    - " + _testResults.errors[i]);
        }
    }
    console.println("========================================");
}
```

#### Test Naming Convention

All test names use the format `"Suite.Category.Case"` with dot-separated hierarchy:

| Segment | Purpose | Examples |
|---------|---------|---------|
| **Suite** | Form or feature area | `Invoice`, `Timesheet`, `Application` |
| **Category** | What is being tested | `Calc`, `Format`, `Visibility`, `FieldExists`, `Property` |
| **Case** | Specific scenario | `LineTotal`, `GrandTotal`, `EmptyQty`, `ZeroDivision` |

Example names: `Invoice.Calc.LineTotal`, `Invoice.Calc.GrandTotalWithTax`, `Invoice.Format.CurrencyDisplay`, `Invoice.FieldExists.SubmitButton`

#### Calculation Verification Pattern

The core testing pattern for calculations: set input field values, force recalculation, then read and assert the calculated output.

```javascript
// === Calculation Verification Test Suite ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PREREQUISITES: The PDF form must be open with the following fields:
//   - Order.Line1.Qty, Order.Line1.UnitPrice, Order.Line1.Total (Calculate)
//   - Order.Subtotal (Calculate: SUM of all line totals)
//   - Order.TaxRate, Order.TaxAmount (Calculate: Subtotal * TaxRate)
//   - Order.GrandTotal (Calculate: Subtotal + TaxAmount)
//
// This test verifies the complete calculation chain by setting input
// values and checking that all derived fields produce correct results.

// --- [Paste the assertEqual framework above here] ---

console.println("=== Invoice Calculation Tests ===");
console.println("");

// --- Setup: Set known input values ---
// WHY: We set inputs to known values so we can predict exact outputs.
// Always set ALL input fields to establish a deterministic state before
// testing any calculated field.

var fQty = this.getField("Order.Line1.Qty");
var fPrice = this.getField("Order.Line1.UnitPrice");
var fTaxRate = this.getField("Order.TaxRate");

if (fQty) { fQty.value = "5"; }
if (fPrice) { fPrice.value = "20.00"; }
if (fTaxRate) { fTaxRate.value = "0.10"; }

// --- Action: Trigger recalculation ---
// WHY: Programmatic field.value assignment does not automatically
// trigger Calculate events the way user typing does. We must
// explicitly call calculateNow() to force the full calculation
// cascade in calcOrderIndex order.
this.calculateNow();

// --- Assertions: Check calculated results ---
var fTotal = this.getField("Order.Line1.Total");
var fSubtotal = this.getField("Order.Subtotal");
var fTaxAmt = this.getField("Order.TaxAmount");
var fGrand = this.getField("Order.GrandTotal");

// WHY: We read .value (not .valueAsString) and compare as Number
// because Calculate events set event.value as a number, but
// field.value may be stored as a string. Using Number() ensures
// consistent comparison regardless of Acrobat's internal storage.

if (fTotal) {
    assertEqual("Invoice.Calc.LineTotal",
        Number(fTotal.value), 100);
}
if (fSubtotal) {
    assertEqual("Invoice.Calc.Subtotal",
        Number(fSubtotal.value), 100);
}
if (fTaxAmt) {
    assertEqual("Invoice.Calc.TaxAmount",
        Number(fTaxAmt.value), 10);
}
if (fGrand) {
    assertEqual("Invoice.Calc.GrandTotal",
        Number(fGrand.value), 110);
}

printSummary();
```

#### Format Verification Pattern

Format events change the **display** value (what the user sees) without altering the underlying numeric value. To verify formatting, read `field.valueAsString` after setting a value.

```javascript
// === Format Verification Test Suite ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PREREQUISITES: Fields with Format events configured:
//   - Invoice.Amount (AFNumber_Format with 2 decimals)
//   - Invoice.Date (AFDate_FormatEx with "yyyy-mm-dd")
//   - Contact.Phone (AFSpecial_Format with psf=2)

// --- [Paste the assertEqual framework above here] ---

console.println("=== Format Verification Tests ===");
console.println("");

// --- Currency formatting ---
var fAmount = this.getField("Invoice.Amount");
if (fAmount) {
    fAmount.value = "1234.5";
    // WHY: calculateNow() triggers the Format event after Calculate.
    // Format events transform the display value (valueAsString) without
    // changing the underlying numeric value (value).
    this.calculateNow();

    // WHY: valueAsString returns the formatted display text — this is
    // what the user actually sees in the form field. field.value returns
    // the raw underlying value, which is NOT affected by Format events.
    assertEqual("Invoice.Format.CurrencyDisplay",
        fAmount.valueAsString, "1234.50");

    // Also verify the underlying value is unchanged
    assertEqual("Invoice.Format.CurrencyUnderlyingValue",
        Number(fAmount.value), 1234.5);
}

// --- Date formatting ---
var fDate = this.getField("Invoice.Date");
if (fDate) {
    fDate.value = "03/15/2026";
    this.calculateNow();
    // WHY: The Format event should transform the display from the input
    // format to the configured display format (yyyy-mm-dd in this case).
    assertEqual("Invoice.Format.DateDisplay",
        fDate.valueAsString, "2026-03-15");
}

// --- Phone formatting ---
var fPhone = this.getField("Contact.Phone");
if (fPhone) {
    fPhone.value = "5551234567";
    this.calculateNow();
    assertEqual("Invoice.Format.PhoneDisplay",
        fPhone.valueAsString, "(555) 123-4567");
}

printSummary();
```

#### Field Existence Test Pattern

Verify that all expected fields exist in the PDF. This is especially useful after field renaming, template spawning, or when validating a form structure against a specification.

```javascript
// === Field Existence Test Suite ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute

// --- [Paste the assertEqual framework above here] ---

console.println("=== Field Existence Tests ===");
console.println("");

// WHY: this.getField() returns null if a field does not exist.
// A non-null return means the field is present in the PDF.

var requiredFields = [
    "Order.Line1.Qty",
    "Order.Line1.UnitPrice",
    "Order.Line1.Total",
    "Order.Subtotal",
    "Order.TaxRate",
    "Order.TaxAmount",
    "Order.GrandTotal",
    "Buttons.Submit",
    "Buttons.Reset",
    "Contact.Name",
    "Contact.Email",
    "Contact.Phone"
];

for (var i = 0; i < requiredFields.length; i++) {
    var name = requiredFields[i];
    var f = this.getField(name);
    assertTrue("FieldExists." + name, f !== null);
}

printSummary();
```

#### Field Property Verification Pattern

Verify that fields have the correct properties set (type, readonly, required, display state, etc.).

```javascript
// === Field Property Test Suite ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute

// --- [Paste the assertEqual framework above here] ---

console.println("=== Field Property Tests ===");
console.println("");

// Test field types
var fQty = this.getField("Order.Line1.Qty");
if (fQty) {
    assertEqual("Property.Type.Qty", fQty.type, "text");
    assertEqual("Property.Required.Qty", fQty.required, true);
    assertEqual("Property.Readonly.Qty", fQty.readonly, false);
}

// Test calculated fields are readonly
var fTotal = this.getField("Order.Line1.Total");
if (fTotal) {
    assertEqual("Property.Readonly.Total", fTotal.readonly, true);
    assertEqual("Property.Display.Total", fTotal.display, display.visible);
}

// Test button field type
var fSubmit = this.getField("Buttons.Submit");
if (fSubmit) {
    assertEqual("Property.Type.Submit", fSubmit.type, "button");
}

printSummary();
```

#### Console Execution Instructions

When generating test scripts for a developer, always include these instructions at the top:

```
// === HOW TO RUN THIS TEST ===
// 1. Open the target PDF form in Acrobat Pro DC
// 2. Open the JavaScript Console: Ctrl+J (Windows) or Cmd+J (Mac)
// 3. Clear the console: click the trash icon or type console.clear()
// 4. Select ALL the test code below (Ctrl+A in the console editor)
// 5. Press Ctrl+Enter to execute
// 6. Read the PASS/FAIL results in the console output panel
// 7. Scroll to the bottom for the summary (total pass/fail count)
//
// NOTE: This test modifies field values. Use Edit → Undo or
// File → Revert to restore the form after testing.
// NOTE: Validation events (Keystroke, Validate) cannot be triggered
// programmatically. Those must be tested by manual data entry.
```

### 5.2 Edge Case Tests

Edge case tests protect against the most common failure modes in PDF form calculations: empty fields, zero values, boundary limits, invalid input, and unusual characters. Each template below follows the same Setup-Action-Assert pattern from Section 5.1.

#### Empty Value Test — All Fields Blank

The most frequent production failure: a user opens the form and all calculated fields display "NaN" because no inputs have been entered yet. This test verifies that all calculations gracefully handle empty strings.

```javascript
// === Edge Case: Empty Value Tests ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Verify that all calculated fields produce 0 or "" (not NaN,
// not "undefined", not errors) when all input fields are empty.
//
// WHY THIS MATTERS: When a user first opens a form, every text field
// contains "". If calculations do Number(""), the result is 0 — but
// if they concatenate strings or skip coercion, the result is "NaN"
// displayed in the field, which looks broken to the user.

// --- [Paste the assertEqual framework above here] ---

console.println("=== Edge Case: Empty Values ===");
console.println("");

// --- Setup: Clear all input fields ---
var inputFields = [
    "Order.Line1.Qty",
    "Order.Line1.UnitPrice",
    "Order.Line2.Qty",
    "Order.Line2.UnitPrice",
    "Order.TaxRate"
];

for (var i = 0; i < inputFields.length; i++) {
    var f = this.getField(inputFields[i]);
    if (f) { f.value = ""; }
}

// --- Action ---
this.calculateNow();

// --- Assertions: Calculated fields must NOT be NaN ---
var calculatedFields = [
    "Order.Line1.Total",
    "Order.Line2.Total",
    "Order.Subtotal",
    "Order.TaxAmount",
    "Order.GrandTotal"
];

for (var j = 0; j < calculatedFields.length; j++) {
    var name = calculatedFields[j];
    var cf = this.getField(name);
    if (cf) {
        var val = cf.value;
        // WHY: NaN is the only value in JavaScript where val !== val.
        // We also check for the string "NaN" because Acrobat may store
        // the display text as the field value after a format event.
        var isNaN_value = (val !== val) || (String(val) === "NaN");
        assertFalse("EmptyInput.NotNaN." + name, isNaN_value);

        // WHY: Also verify the value is either 0, "", or a valid number.
        // Any of these are acceptable "empty state" results.
        var numVal = Number(val);
        var isValidEmpty = (val === "" || val === "0" || numVal === 0
            || (!isNaN(numVal)));
        assertTrue("EmptyInput.ValidResult." + name, isValidEmpty);
    }
}

printSummary();
```

#### Zero Value Test — Numeric Fields Set to Zero

Zero is a valid input that exposes division-by-zero bugs and incorrect "empty" detection (code that treats `0` and `""` identically).

```javascript
// === Edge Case: Zero Value Tests ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Verify calculations handle zero correctly — especially
// division operations and conditional logic that checks for "empty."

// --- [Paste the assertEqual framework above here] ---

console.println("=== Edge Case: Zero Values ===");
console.println("");

// --- Setup: Set all numeric inputs to "0" ---
var numericInputs = [
    "Order.Line1.Qty",
    "Order.Line1.UnitPrice",
    "Order.TaxRate"
];

for (var i = 0; i < numericInputs.length; i++) {
    var f = this.getField(numericInputs[i]);
    if (f) { f.value = "0"; }
}

// --- Action ---
this.calculateNow();

// --- Assertions ---
var fTotal = this.getField("Order.Line1.Total");
if (fTotal) {
    // WHY: 0 * 0 = 0, not NaN, not "", not "Infinity"
    assertEqual("ZeroInput.LineTotal", Number(fTotal.value), 0);
}

var fGrand = this.getField("Order.GrandTotal");
if (fGrand) {
    // WHY: Sum of zeros = 0 + tax on zero = 0
    assertEqual("ZeroInput.GrandTotal", Number(fGrand.value), 0);
}

// --- Test zero division specifically ---
// Set up a scenario where a divisor field is zero
var fDivisor = this.getField("Order.Quantity");
var fDividend = this.getField("Order.TotalCost");
if (fDivisor && fDividend) {
    fDividend.value = "100";
    fDivisor.value = "0";
    this.calculateNow();

    var fPerUnit = this.getField("Order.PerUnitCost");
    if (fPerUnit) {
        // WHY: Division by zero must NOT produce "Infinity" or "NaN".
        // The field should show 0 or "" depending on the implementation.
        assertNotEqual("ZeroInput.NoDivByZeroInfinity",
            String(fPerUnit.value), "Infinity");
        assertNotEqual("ZeroInput.NoDivByZeroNaN",
            String(fPerUnit.value), "NaN");
    }
}

printSummary();
```

#### Boundary Value Test — Min/Max of Valid Ranges

Boundary testing verifies that range-validated fields accept values at the edges of their valid range and that calculations produce correct results at extremes.

```javascript
// === Edge Case: Boundary Value Tests ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Verify fields and calculations at the exact boundaries of
// their valid ranges. Customize the boundaries array below for your form.
//
// WHY: Off-by-one errors in range checks (using < instead of <=) are
// the most common boundary bug. These tests catch that class of error.

// --- [Paste the assertEqual framework above here] ---

console.println("=== Edge Case: Boundary Values ===");
console.println("");

// --- Define boundaries for each field ---
// Format: [fieldName, minValue, maxValue, description]
// Customize this array for your form's specific field constraints.
var boundaries = [
    ["Order.Line1.Qty",       0,    9999, "Quantity range"],
    ["Order.DiscountPercent",  0,     100, "Discount percentage"],
    ["Order.TaxRate",          0,       1, "Tax rate (0.0 to 1.0)"],
    ["Employee.Age",          18,     120, "Employee age"]
];

for (var i = 0; i < boundaries.length; i++) {
    var fieldName = boundaries[i][0];
    var minVal = boundaries[i][1];
    var maxVal = boundaries[i][2];
    var desc = boundaries[i][3];

    var f = this.getField(fieldName);
    if (!f) {
        console.println("  SKIP: " + fieldName + " not found");
        continue;
    }

    // Test minimum boundary (should be accepted)
    f.value = String(minVal);
    this.calculateNow();
    assertEqual("Boundary." + fieldName + ".Min",
        Number(f.value), minVal);

    // Test maximum boundary (should be accepted)
    f.value = String(maxVal);
    this.calculateNow();
    assertEqual("Boundary." + fieldName + ".Max",
        Number(f.value), maxVal);

    // Test below minimum (value may be reset or rejected)
    // WHY: We cannot trigger Validate events programmatically, so we
    // can only check if the calculation chain handles out-of-range
    // inputs without crashing. Manual testing is needed to verify that
    // the Validate event properly rejects these values.
    f.value = String(minVal - 1);
    this.calculateNow();
    var belowMin = Number(f.value);
    assertNotEqual("Boundary." + fieldName + ".BelowMin.NotNaN",
        String(f.value), "NaN");

    // Test above maximum
    f.value = String(maxVal + 1);
    this.calculateNow();
    assertNotEqual("Boundary." + fieldName + ".AboveMax.NotNaN",
        String(f.value), "NaN");
}

printSummary();
```

#### Non-Numeric Input Test

Verify that numeric calculation fields handle alphabetic input gracefully. This tests whether the `safeNum()` helper (or equivalent) correctly converts non-numeric strings to zero.

```javascript
// === Edge Case: Non-Numeric Input Tests ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Verify that typing "abc" into a numeric field does not
// produce NaN in any calculated field downstream.
//
// WHY: In Acrobat, Keystroke events can filter input character-by-character,
// but if a user pastes non-numeric text or a Keystroke filter is missing,
// the raw string reaches the Calculate event. safeNum() must catch this.

// --- [Paste the assertEqual framework above here] ---

console.println("=== Edge Case: Non-Numeric Input ===");
console.println("");

// --- Setup: Set numeric fields to non-numeric strings ---
var numericFields = [
    "Order.Line1.Qty",
    "Order.Line1.UnitPrice",
    "Order.TaxRate"
];

for (var i = 0; i < numericFields.length; i++) {
    var f = this.getField(numericFields[i]);
    if (f) { f.value = "abc"; }
}

// --- Action ---
this.calculateNow();

// --- Assertions: No calculated field should show NaN ---
var calculatedFields = [
    "Order.Line1.Total",
    "Order.Subtotal",
    "Order.TaxAmount",
    "Order.GrandTotal"
];

for (var j = 0; j < calculatedFields.length; j++) {
    var name = calculatedFields[j];
    var cf = this.getField(name);
    if (cf) {
        assertNotEqual("NonNumeric.NotNaN." + name,
            String(cf.value), "NaN");
        assertNotEqual("NonNumeric.NotUndefined." + name,
            String(cf.value), "undefined");
    }
}

// --- Test mixed input: some valid, some invalid ---
var fQty = this.getField("Order.Line1.Qty");
var fPrice = this.getField("Order.Line1.UnitPrice");
if (fQty) { fQty.value = "5"; }       // valid
if (fPrice) { fPrice.value = "abc"; }  // invalid

this.calculateNow();

var fTotal = this.getField("Order.Line1.Total");
if (fTotal) {
    // WHY: If safeNum("abc") returns 0, then 5 * 0 = 0
    assertEqual("NonNumeric.MixedInput.LineTotal",
        Number(fTotal.value), 0);
}

printSummary();
```

#### Long String Test

Verify that text fields handle extremely long input without crashing Acrobat or breaking layout.

```javascript
// === Edge Case: Long String Tests ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Verify that fields handle 1000+ character strings without
// script errors, crashes, or infinite loops.
//
// WHY: While most text fields have charLimit set, some may not. Forms
// that concatenate field values (e.g., building an address block or a
// summary) can encounter memory issues with extremely long strings.

// --- [Paste the assertEqual framework above here] ---

console.println("=== Edge Case: Long Strings ===");
console.println("");

// --- Generate a long test string ---
var longStr = "";
for (var k = 0; k < 100; k++) {
    longStr += "ABCDEFGHIJ";  // 1000 characters total
}

// --- Setup: Set text fields to long strings ---
var textFields = [
    "Contact.Name",
    "Contact.Email",
    "Contact.Address"
];

var crashDetected = false;
for (var i = 0; i < textFields.length; i++) {
    var name = textFields[i];
    var f = this.getField(name);
    if (!f) {
        console.println("  SKIP: " + name + " not found");
        continue;
    }
    try {
        f.value = longStr;
        assertTrue("LongString.NoError." + name, true);
    } catch (e) {
        crashDetected = true;
        console.println("  FAIL: LongString.NoError." + name
            + " (threw: " + e.message + ")");
        _testResults.fail++;
        _testResults.errors.push("LongString.NoError." + name);
    }
}

// --- Action: Verify calculations still work after long input ---
this.calculateNow();

// WHY: Even if a text field accepts the long string, we need to verify
// the entire calculation chain still functions. Long strings in non-
// numeric fields should not break unrelated calculations.
var fGrand = this.getField("Order.GrandTotal");
if (fGrand) {
    assertNotEqual("LongString.CalcStillWorks.GrandTotal",
        String(fGrand.value), "NaN");
}

assertFalse("LongString.NoCrash", crashDetected);

printSummary();
```

#### Special Character Test

Verify that fields handle special characters (quotes, backslashes, newlines, angle brackets) without script injection or display errors.

```javascript
// === Edge Case: Special Character Tests ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Verify that special characters in field values do not cause
// script injection, parsing errors, or display corruption.
//
// WHY: If field values are ever concatenated into scripts (e.g., via
// app.setTimeOut which takes a string argument), unescaped quotes or
// backslashes could alter program flow. This test ensures resilience.

// --- [Paste the assertEqual framework above here] ---

console.println("=== Edge Case: Special Characters ===");
console.println("");

var specialInputs = [
    ["SingleQuote",     "O'Brien"],
    ["DoubleQuote",     'She said "hello"'],
    ["Backslash",       "C:\\Users\\test\\file.pdf"],
    ["Newline",         "Line1\nLine2"],
    ["CarriageReturn",  "Line1\rLine2"],
    ["Tab",             "Col1\tCol2"],
    ["AngleBrackets",   "<script>alert(1)</script>"],
    ["Ampersand",       "Tom & Jerry"],
    ["Unicode",         "\u00E9\u00E0\u00FC\u00F1"],
    ["NullChar",        "before\x00after"]
];

var textField = "Contact.Name";
var f = this.getField(textField);

if (f) {
    for (var i = 0; i < specialInputs.length; i++) {
        var label = specialInputs[i][0];
        var input = specialInputs[i][1];
        try {
            f.value = input;
            this.calculateNow();
            // WHY: We just verify no exception was thrown and the
            // value was accepted. The exact stored value may differ
            // from the input (Acrobat may strip certain characters).
            assertTrue("SpecialChar.NoError." + label, true);
        } catch (e) {
            console.println("  FAIL: SpecialChar.NoError." + label
                + " (threw: " + e.message + ")");
            _testResults.fail++;
            _testResults.errors.push("SpecialChar.NoError." + label);
        }
    }
} else {
    console.println("  SKIP: " + textField + " not found — "
        + "change the textField variable to a text field in your form");
}

// Reset the field to a clean value
if (f) { f.value = ""; }

printSummary();
```

### 5.3 Performance Benchmarks

#### Calculation Cycle Timing

Measure how long a full `calculateNow()` cycle takes. Runs multiple iterations and reports the average, minimum, and maximum. Use this to establish baseline performance and detect regressions.

```javascript
// === Performance Benchmark: Calculation Cycle Timing ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Measure the time required for a full calculation cycle.
// Reports average, min, and max over multiple iterations.
//
// WHY: Acrobat recalculates ALL calculated fields every time any field
// value changes. If the calculation cycle exceeds ~200ms, users will
// perceive noticeable lag when typing. This benchmark quantifies that.

console.println("=== Performance Benchmark: Calculation Cycle ===");
console.println("");

var ITERATIONS = 10;
var times = [];

// --- Warm-up pass (not measured) ---
// WHY: The first calculateNow() after opening a PDF may be slower due to
// JIT compilation, field property caching, and initial script parsing.
// A warm-up pass ensures the benchmark measures steady-state performance.
this.calculateNow();

// --- Timed iterations ---
for (var i = 0; i < ITERATIONS; i++) {
    var start = new Date().getTime();
    this.calculateNow();
    var end = new Date().getTime();
    times.push(end - start);
}

// --- Calculate statistics ---
var sum = 0;
var min = times[0];
var max = times[0];

for (var j = 0; j < times.length; j++) {
    sum += times[j];
    if (times[j] < min) { min = times[j]; }
    if (times[j] > max) { max = times[j]; }
}

var avg = Math.round(sum / times.length);

console.println("  Iterations: " + ITERATIONS);
console.println("  Average:    " + avg + " ms");
console.println("  Min:        " + min + " ms");
console.println("  Max:        " + max + " ms");
console.println("  Raw times:  [" + times.join(", ") + "] ms");
console.println("");

// --- Performance targets ---
// WHY: These thresholds are based on user-perceived responsiveness.
// Under 50ms feels instant. 50-200ms is acceptable but noticeable.
// Over 500ms feels sluggish and may cause users to think the form is broken.
if (avg < 50) {
    console.println("  VERDICT: EXCELLENT (<50ms) — form feels instant");
} else if (avg < 200) {
    console.println("  VERDICT: ACCEPTABLE (50-200ms) — minor lag possible");
} else if (avg < 500) {
    console.println("  VERDICT: SLOW (200-500ms) — user may notice lag");
    console.println("  RECOMMENDATION: Review Section 3.2 Master Calculation Pattern (PERF-04)");
} else {
    console.println("  VERDICT: CRITICAL (>500ms) — form feels unresponsive");
    console.println("  RECOMMENDATION: Implement this.calculate = false/true batching");
    console.println("  RECOMMENDATION: Reduce number of Calculate events (consolidate into master calc)");
}

console.println("");
console.println("========================================");
```

#### Field Count and Complexity Report

Count total fields, fields with Calculate events, and fields by type. This provides context for interpreting performance numbers and identifies forms that may benefit from the master calculation pattern.

```javascript
// === Performance Benchmark: Field Count & Complexity Report ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Report the form's structural complexity — total fields, field
// types, and which fields have Calculate events. This contextualizes
// the performance benchmark results.

console.println("=== Field Count & Complexity Report ===");
console.println("");

var totalFields = this.numFields;
var typeCount = {};
var calcFields = [];
var scriptedFields = 0;

// WHY: We iterate all fields by index rather than by name because
// this.numFields + this.getNthFieldName() is the standard enumeration
// pattern. There is no getAllFields() method in Acrobat JavaScript.

for (var i = 0; i < totalFields; i++) {
    var name = this.getNthFieldName(i);
    var f = this.getField(name);
    if (!f) { continue; }

    // Count by type
    var t = f.type;
    if (!typeCount[t]) { typeCount[t] = 0; }
    typeCount[t]++;

    // Check for Calculate event
    // WHY: getScript("Calculate") returns the script text if a Calculate
    // event is assigned, or "" if none is set.
    try {
        var calcScript = f.getScript("Calculate");
        if (calcScript && calcScript.length > 0) {
            calcFields.push(name);
        }
    } catch (e) {
        // WHY: getScript may throw for certain field types (buttons)
        // or event types not applicable to that field. Ignore silently.
    }

    // Check for any scripted event
    var eventNames = ["Calculate", "Validate", "Format",
        "Keystroke", "MouseUp", "MouseDown", "OnFocus", "OnBlur"];
    for (var k = 0; k < eventNames.length; k++) {
        try {
            var script = f.getScript(eventNames[k]);
            if (script && script.length > 0) {
                scriptedFields++;
                break;  // count each field only once
            }
        } catch (e2) { /* ignore */ }
    }
}

// --- Report ---
console.println("  Total fields:           " + totalFields);
console.println("  Fields with scripts:    " + scriptedFields);
console.println("  Fields with Calculate:  " + calcFields.length);
console.println("");

console.println("  Fields by type:");
for (var typeName in typeCount) {
    if (typeCount.hasOwnProperty(typeName)) {
        console.println("    " + typeName + ": " + typeCount[typeName]);
    }
}

console.println("");

// --- Performance guidance ---
if (totalFields < 50) {
    console.println("  GUIDANCE: Small form (<50 fields) — performance concerns unlikely");
    console.println("  TARGET: <50ms per calculateNow() cycle");
} else if (totalFields < 200) {
    console.println("  GUIDANCE: Medium form (50-200 fields) — monitor calc cycle time");
    console.println("  TARGET: <200ms per calculateNow() cycle");
} else {
    console.println("  GUIDANCE: Large form (200+ fields) — consider master calculation pattern");
    console.println("  TARGET: <500ms per calculateNow() cycle");
    console.println("  SEE: Section 3.2 Master Calculation Pattern (PERF-04)");
}

if (calcFields.length > 30) {
    console.println("");
    console.println("  WARNING: " + calcFields.length
        + " Calculate events detected.");
    console.println("  RECOMMENDATION: Consider consolidating into a master Calculate");
    console.println("  function on a single hub field (see PERF-04 in Section 3.2).");
}

console.println("");

// --- List calculated fields and their calcOrderIndex ---
if (calcFields.length > 0) {
    console.println("  Calculated fields (sorted by calcOrderIndex):");
    // Build sortable array
    var calcInfo = [];
    for (var c = 0; c < calcFields.length; c++) {
        var cf = this.getField(calcFields[c]);
        if (cf) {
            calcInfo.push({
                name: calcFields[c],
                idx: cf.calcOrderIndex
            });
        }
    }
    // Sort by calcOrderIndex
    calcInfo.sort(function(a, b) { return a.idx - b.idx; });
    for (var s = 0; s < calcInfo.length; s++) {
        console.println("    [" + calcInfo[s].idx + "] "
            + calcInfo[s].name);
    }
}

console.println("");
console.println("========================================");
```

#### Stress Test — Full Cycle Under Load

Set all input fields to various states (empty, zero, valid values) and measure the calculation cycle for each state. This reveals whether performance varies with data content.

```javascript
// === Performance Benchmark: Stress Test ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Measure calculation performance under three data states —
// all empty, all zero, and all valid — to detect content-dependent
// performance issues.
//
// IMPORTANT: Customize the inputFields array with YOUR form's input
// field names before running.

console.println("=== Performance Benchmark: Stress Test ===");
console.println("");

// --- Customize: List all INPUT (non-calculated) fields ---
var inputFields = [
    "Order.Line1.Qty", "Order.Line1.UnitPrice",
    "Order.Line2.Qty", "Order.Line2.UnitPrice",
    "Order.Line3.Qty", "Order.Line3.UnitPrice",
    "Order.Line4.Qty", "Order.Line4.UnitPrice",
    "Order.Line5.Qty", "Order.Line5.UnitPrice",
    "Order.TaxRate", "Order.DiscountPercent"
];

var ITERATIONS = 5;

/**
 * setAllFields - Set all input fields to a given value.
 * @param {string} val - The value to assign
 */
function setAllFields(val) {
    for (var i = 0; i < inputFields.length; i++) {
        var f = this.getField(inputFields[i]);
        if (f) { f.value = val; }
    }
}

/**
 * benchmarkCycle - Measure average calculateNow() time.
 * @param {number} iters - Number of iterations
 * @returns {number} Average time in ms
 */
function benchmarkCycle(iters) {
    var total = 0;
    for (var i = 0; i < iters; i++) {
        var s = new Date().getTime();
        this.calculateNow();
        var e = new Date().getTime();
        total += (e - s);
    }
    return Math.round(total / iters);
}

// --- Test 1: All empty ---
setAllFields.call(this, "");
var emptyAvg = benchmarkCycle.call(this, ITERATIONS);
console.println("  All empty:  " + emptyAvg + " ms avg ("
    + ITERATIONS + " iterations)");

// --- Test 2: All zero ---
setAllFields.call(this, "0");
var zeroAvg = benchmarkCycle.call(this, ITERATIONS);
console.println("  All zero:   " + zeroAvg + " ms avg ("
    + ITERATIONS + " iterations)");

// --- Test 3: All valid values ---
// WHY: Valid values exercise more code paths in calculations (e.g.,
// the non-zero branches of if/else, division operations, formatting).
for (var i = 0; i < inputFields.length; i++) {
    var f = this.getField(inputFields[i]);
    if (f) {
        // Assign incrementing values to create variety
        f.value = String((i + 1) * 10);
    }
}
var validAvg = benchmarkCycle.call(this, ITERATIONS);
console.println("  All valid:  " + validAvg + " ms avg ("
    + ITERATIONS + " iterations)");

// --- Summary ---
console.println("");
var worst = Math.max(emptyAvg, zeroAvg, validAvg);
if (worst < 50) {
    console.println("  VERDICT: All states under 50ms — EXCELLENT");
} else if (worst < 200) {
    console.println("  VERDICT: Worst case " + worst + "ms — ACCEPTABLE");
} else if (worst < 500) {
    console.println("  VERDICT: Worst case " + worst + "ms — SLOW");
    console.println("  RECOMMENDATION: Profile which Calculate events are slowest");
} else {
    console.println("  VERDICT: Worst case " + worst + "ms — CRITICAL");
    console.println("  RECOMMENDATION: Implement master calculation pattern (PERF-04)");
}

// --- Detect content-dependent variance ---
var variance = Math.abs(validAvg - emptyAvg);
if (variance > 50) {
    console.println("");
    console.println("  NOTE: " + variance + "ms variance between empty and valid data.");
    console.println("  This suggests calculations have content-dependent performance.");
    console.println("  Review Calculate events for expensive operations (loops, regex, getField in loops).");
}

console.println("");
console.println("========================================");
```

### 5.4 Accessibility Audit

This audit script checks all form fields for common accessibility issues. It runs in the Console and produces a structured report with specific field names, issue descriptions, and remediation steps.

```javascript
// === Accessibility Audit Script ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Identify accessibility gaps in the PDF form — missing tooltips,
// poor export values, missing document metadata, and other issues that
// affect screen reader users and assistive technology.
//
// STANDARDS REFERENCED: WCAG 2.1 AA, PDF/UA (ISO 14289-1)
// BEST PRACTICE IDS: A11Y-01 through A11Y-12

console.println("=== ACCESSIBILITY AUDIT ===");
console.println("");

var issues = [];
var warnings = [];
var totalFields = this.numFields;
var fieldsChecked = 0;

// ----------------------------------------------------------
// CHECK 1: Document Language (A11Y-04)
// WHY: Screen readers need the document language to select the
// correct pronunciation engine. Without it, text may be read
// with the wrong accent or garbled entirely.
// ----------------------------------------------------------
console.println("--- Document Metadata ---");

var docLang = "";
try { docLang = this.info.Language || ""; } catch (e) { /* ignore */ }
if (!docLang || docLang === "") {
    issues.push("A11Y-04: Document language is not set. "
        + "Set via File > Properties > Advanced > Language.");
    console.println("  FAIL: Document language not set");
} else {
    console.println("  PASS: Document language = \"" + docLang + "\"");
}

// ----------------------------------------------------------
// CHECK 2: Document Title (A11Y-05)
// WHY: Screen readers announce the document title when the PDF
// is opened. Without a title, the user hears only the filename.
// ----------------------------------------------------------
var docTitle = "";
try { docTitle = this.info.Title || ""; } catch (e) { /* ignore */ }
if (!docTitle || docTitle === "") {
    issues.push("A11Y-05: Document title is not set. "
        + "Set via File > Properties > Description > Title.");
    console.println("  FAIL: Document title not set");
} else {
    console.println("  PASS: Document title = \"" + docTitle + "\"");
}

console.println("");

// ----------------------------------------------------------
// CHECK 3: Field Tooltips / userName (A11Y-01)
// WHY: The userName property is read aloud by screen readers as
// the field's accessible label. Without it, the screen reader
// falls back to the field name, which may be cryptic
// (e.g., "Text23" instead of "Enter your email address").
// ----------------------------------------------------------
console.println("--- Field Tooltips (userName) ---");

var missingTooltips = [];
for (var i = 0; i < totalFields; i++) {
    var name = this.getNthFieldName(i);
    var f = this.getField(name);
    if (!f) { continue; }
    fieldsChecked++;

    var tooltip = f.userName || "";
    if (tooltip === "" || tooltip === name) {
        // WHY: A tooltip that just repeats the field name provides no
        // additional information to screen reader users.
        missingTooltips.push(name + " [" + f.type + "]");
    }
}

if (missingTooltips.length === 0) {
    console.println("  PASS: All " + fieldsChecked
        + " fields have descriptive tooltips");
} else {
    issues.push("A11Y-01: " + missingTooltips.length
        + " field(s) missing descriptive tooltip (userName).");
    console.println("  FAIL: " + missingTooltips.length
        + " field(s) missing tooltip:");
    for (var m = 0; m < missingTooltips.length; m++) {
        console.println("    - " + missingTooltips[m]);
    }
}

console.println("");

// ----------------------------------------------------------
// CHECK 4: Checkbox/Radio Export Values (A11Y-07, A11Y-08)
// WHY: Default export values ("Yes"/"Off" for checkboxes,
// generic values for radios) provide no semantic meaning when
// form data is submitted. Screen readers may also announce
// the export value, so descriptive values improve usability.
// ----------------------------------------------------------
console.println("--- Checkbox/Radio Export Values ---");

var poorExportValues = [];
for (var i2 = 0; i2 < totalFields; i2++) {
    var name2 = this.getNthFieldName(i2);
    var f2 = this.getField(name2);
    if (!f2) { continue; }

    if (f2.type === "checkbox") {
        // WHY: The default export value for a new checkbox is "Yes",
        // which is meaningless in a multi-checkbox form.
        var exportVal = "";
        try { exportVal = f2.exportValues ? f2.exportValues[0] : ""; }
        catch (e) { exportVal = ""; }
        if (exportVal === "Yes" || exportVal === "" || exportVal === "Off") {
            poorExportValues.push(name2 + " (checkbox, export=\""
                + exportVal + "\")");
        }
    }

    if (f2.type === "radiobutton") {
        // WHY: Radio buttons in a group should each have a unique,
        // descriptive export value that identifies the choice.
        var widgets = f2.getArray();
        for (var w = 0; w < widgets.length; w++) {
            var rVal = "";
            try { rVal = widgets[w].exportValues ? widgets[w].exportValues[0] : ""; }
            catch (e2) { rVal = ""; }
            if (rVal === "" || rVal === "Off" || rVal === "Choice" + (w + 1)) {
                poorExportValues.push(name2 + " widget[" + w
                    + "] (radio, export=\"" + rVal + "\")");
            }
        }
    }
}

if (poorExportValues.length === 0) {
    console.println("  PASS: All checkboxes/radios have descriptive export values");
} else {
    warnings.push("A11Y-07/A11Y-08: " + poorExportValues.length
        + " checkbox/radio(s) with generic export values.");
    console.println("  WARN: " + poorExportValues.length
        + " checkbox/radio(s) with generic export values:");
    for (var p = 0; p < poorExportValues.length; p++) {
        console.println("    - " + poorExportValues[p]);
    }
}

console.println("");

// ----------------------------------------------------------
// CHECK 5: Required Field Indicators (A11Y-03)
// WHY: Users (especially screen reader users) need to know which
// fields are required BEFORE attempting to submit. The field.required
// property enables Acrobat to announce "required" to assistive tech.
// ----------------------------------------------------------
console.println("--- Required Field Indicators ---");

var requiredFields = [];
var requiredNoTooltipHint = [];
for (var i3 = 0; i3 < totalFields; i3++) {
    var name3 = this.getNthFieldName(i3);
    var f3 = this.getField(name3);
    if (!f3) { continue; }

    if (f3.required) {
        requiredFields.push(name3);
        // Check if the tooltip mentions "required"
        var tt = (f3.userName || "").toLowerCase();
        if (tt.indexOf("required") === -1 && tt.indexOf("*") === -1
            && tt.indexOf("mandatory") === -1) {
            requiredNoTooltipHint.push(name3);
        }
    }
}

console.println("  Required fields found: " + requiredFields.length);
if (requiredNoTooltipHint.length > 0) {
    warnings.push("A11Y-03: " + requiredNoTooltipHint.length
        + " required field(s) lack 'required' hint in tooltip.");
    console.println("  WARN: " + requiredNoTooltipHint.length
        + " required field(s) do not mention 'required' in tooltip:");
    for (var r = 0; r < requiredNoTooltipHint.length; r++) {
        console.println("    - " + requiredNoTooltipHint[r]);
    }
} else if (requiredFields.length > 0) {
    console.println("  PASS: All required fields mention 'required' in tooltip");
} else {
    warnings.push("A11Y-03: No fields have required=true. "
        + "Verify this is intentional.");
    console.println("  WARN: No required fields found — verify this is intentional");
}

console.println("");

// ----------------------------------------------------------
// CHECK 6: Tab Order (A11Y-06)
// WHY: A logical tab order ensures keyboard-only users and screen
// reader users encounter fields in the expected reading order.
// Acrobat supports "Row Order", "Column Order", "Structure" (best),
// or "Unspecified" (worst). We check via page-level tab order.
// Note: Tab order per page is set via page properties, which is not
// directly readable via JavaScript. We report field page distribution
// as guidance instead.
// ----------------------------------------------------------
console.println("--- Tab Order (Field Distribution by Page) ---");

var pageFieldCount = {};
for (var i4 = 0; i4 < totalFields; i4++) {
    var name4 = this.getNthFieldName(i4);
    var f4 = this.getField(name4);
    if (!f4) { continue; }

    var pg = f4.page;
    // WHY: Multi-widget fields (radio groups) can have page as an array
    if (typeof pg === "object") { pg = pg[0]; }
    if (!pageFieldCount[pg]) { pageFieldCount[pg] = 0; }
    pageFieldCount[pg]++;
}

for (var pgNum in pageFieldCount) {
    if (pageFieldCount.hasOwnProperty(pgNum)) {
        console.println("  Page " + pgNum + ": "
            + pageFieldCount[pgNum] + " field(s)");
    }
}
console.println("  NOTE: Verify tab order is set to 'Structure' on each page");
console.println("  (Page Properties > Tab Order > Use Document Structure)");

console.println("");

// ----------------------------------------------------------
// SUMMARY
// ----------------------------------------------------------
console.println("========================================");
console.println("  ACCESSIBILITY AUDIT SUMMARY");
console.println("========================================");
console.println("  Fields checked:  " + fieldsChecked);
console.println("  Issues (FAIL):   " + issues.length);
console.println("  Warnings (WARN): " + warnings.length);
console.println("");

if (issues.length > 0) {
    console.println("  ISSUES:");
    for (var ii = 0; ii < issues.length; ii++) {
        console.println("    " + (ii + 1) + ". " + issues[ii]);
    }
    console.println("");
}

if (warnings.length > 0) {
    console.println("  WARNINGS:");
    for (var ww = 0; ww < warnings.length; ww++) {
        console.println("    " + (ww + 1) + ". " + warnings[ww]);
    }
    console.println("");
}

if (issues.length === 0 && warnings.length === 0) {
    console.println("  All accessibility checks passed.");
}

console.println("");
console.println("  NEXT STEPS:");
console.println("  - Run Acrobat Pro Accessibility Checker (Advanced > Accessibility > Full Check)");
console.println("  - Test with a screen reader (NVDA is free)");
console.println("  - Validate with PAC (PDF Accessibility Checker)");
console.println("========================================");
```

### 5.5 Cross-Viewer Compatibility

#### Feature Compatibility Matrix

Not all Acrobat JavaScript features work in all viewers. This matrix defines what works where. Use it when generating code to decide whether a feature needs a fallback.

| Feature | Acrobat Pro DC | Reader DC | Reader Extended* | Acrobat XI |
|---------|:-:|:-:|:-:|:-:|
| `this.getField()` | Yes | Yes | Yes | Yes |
| `field.value` (read/write) | Yes | Yes | Yes | Yes |
| `this.calculateNow()` | Yes | Yes | Yes | Yes |
| `this.submitForm()` | Yes | Yes | Yes | Yes |
| `this.mailForm()` | Yes | Yes | Yes | Yes |
| `this.mailDoc()` | Yes | Yes (bUI:true) | Yes | Yes |
| `app.alert()` / `app.response()` | Yes | Yes | Yes | Yes |
| `field.getScript()` | Yes | Yes | Yes | Yes |
| `console.println()` | Yes | Yes** | Yes** | Yes |
| `this.exportAsFDF()` | Yes | **No** | Yes | Yes |
| `this.exportAsXFDF()` | Yes | **No** | Yes | Yes |
| `this.addField()` | Yes | **No** | Yes | **No*** |
| `this.removeField()` | Yes | **No** | Yes | **No*** |
| `doc.saveAs()` | Yes | **No** | Yes | Yes |
| `field.signatureSign()` | Yes | **No** | Yes | Yes |
| `Template.spawn()` | Yes | **No** | Yes | Yes |
| `app.trustedFunction()` | Folder-level | Folder-level | Folder-level | Folder-level |
| `Net.HTTP.request()` | Yes | **No** | Yes | Yes |
| `new Report()` | Yes | **No** | **No** | Yes |

\* **Reader Extended**: A PDF saved from Acrobat Pro with "Enable Additional Features" (File > Save As Other > Reader Extended PDF) gains elevated rights in Reader.

\** **console.println() in Reader**: Output works but the Console has no default keyboard shortcut. Users must access it via a folder-level script that calls `console.show()`.

\*** **addField/removeField in Acrobat XI**: Limited support; not available in all builds.

#### viewerType and viewerVersion Detection

Always check the viewer before calling restricted features. Generate fallback code for Reader users.

```javascript
// === Cross-Viewer Compatibility Test ===
// Run in Acrobat JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Detect the current viewer type and version, and report
// which features are available in this execution context.

console.println("=== Viewer Compatibility Report ===");
console.println("");

// --- Viewer identification ---
// WHY: app.viewerType returns "Exchange" for Acrobat Pro/Standard
// and "Reader" for Adobe Reader. This is the primary check for
// determining which features are available.

var viewerType = app.viewerType;
var viewerVersion = app.viewerVersion;
var platform = app.platform;
var formsVersion = (typeof app.formsVersion !== "undefined")
    ? app.formsVersion : "unknown";

console.println("  Viewer Type:    " + viewerType);
console.println("  Viewer Version: " + viewerVersion);
console.println("  Platform:       " + platform);
console.println("  Forms Version:  " + formsVersion);
console.println("");

var isPro = (viewerType === "Exchange");
var isReader = (viewerType === "Reader");
var isDC = (viewerVersion >= 15.0);
var isXI = (viewerVersion >= 11.0 && viewerVersion < 15.0);

if (isPro) {
    console.println("  Context: Acrobat Pro/Standard"
        + (isDC ? " DC" : (isXI ? " XI" : " (pre-XI)")));
} else if (isReader) {
    console.println("  Context: Adobe Reader"
        + (isDC ? " DC" : (isXI ? " XI" : " (pre-XI)")));
} else {
    console.println("  Context: Unknown viewer type: " + viewerType);
}

console.println("");

// --- Feature availability ---
console.println("  Feature Availability:");

var features = [
    ["getField / field.value",  true],
    ["calculateNow",            true],
    ["submitForm",              true],
    ["mailForm",                true],
    ["exportAsFDF",             isPro],
    ["exportAsXFDF",            isPro],
    ["addField",                isPro],
    ["removeField",             isPro],
    ["saveAs",                  isPro],
    ["signatureSign",           isPro],
    ["Template.spawn",          isPro],
    ["Net.HTTP.request",        isPro],
    ["new Report()",            isPro]
];

for (var i = 0; i < features.length; i++) {
    var label = features[i][0];
    var available = features[i][1];
    var status = available ? "Available" : "NOT AVAILABLE";
    console.println("    " + label + ": " + status);
}

console.println("");

// --- Reader Extension check ---
// WHY: Reader Extended PDFs gain additional capabilities. There is no
// direct JavaScript API to detect Reader Extension rights, but we can
// infer it by attempting a restricted operation in a try/catch.
if (isReader) {
    console.println("  Reader Extension Detection:");
    var hasExtendedRights = false;
    try {
        // WHY: Attempting to access a restricted method in Reader without
        // extension rights throws a NotAllowedError. If it does NOT throw,
        // the PDF has extended rights.
        var testExport = typeof this.exportAsFDF;
        // The above check alone is not definitive; the property exists
        // but calling it would throw. We report as "unknown" and suggest
        // manual verification.
        console.println("    Cannot detect programmatically in all cases.");
        console.println("    To verify: File > Properties > Security tab");
        console.println("    Look for 'Document Restrictions Summary'");
    } catch (e) {
        console.println("    Detection attempted: " + e.message);
    }
}

console.println("");

// --- Recommendations ---
console.println("  Recommendations for this viewer:");
if (isPro) {
    console.println("    - All features available. No restrictions.");
    console.println("    - Remember to save as Reader Extended if distributing to Reader users.");
} else if (isReader) {
    console.println("    - Use submitForm() or mailForm() for data submission");
    console.println("    - Use app.alert() for user feedback (no console shortcut)");
    console.println("    - Dynamic field creation (addField/removeField) is NOT available");
    console.println("    - Use show/hide patterns instead of addField/removeField");
    console.println("    - Template.spawn() requires Reader Extended rights");
}

console.println("");
console.println("========================================");
```

#### Viewer-Safe Feature Guard Pattern

When generating code that uses restricted features, always wrap with a viewer check and provide a Reader-compatible fallback.

```javascript
// === Pattern: Viewer-Safe Feature Guard ===
// Use this pattern whenever calling a feature that may not be
// available in all viewers.

// --- Example: Export with Reader fallback ---
// WHY: exportAsFDF is Acrobat Pro only. Reader users need an
// alternative. mailForm() works in all viewers because it delegates
// to the system email client and requires no special rights.

if (app.viewerType === "Exchange") {
    // Acrobat Pro: export to FDF file
    try {
        app.beginPriv();
        this.exportAsFDF({
            bAllFields: true,
            cPath: "/c/temp/formdata.fdf"
        });
        app.endPriv();
        app.alert("Data exported to formdata.fdf", 3);
    } catch (e) {
        app.alert("Export failed: " + e.message, 0);
    }
} else {
    // Reader: fall back to email submission
    this.mailForm({
        bUI: true,
        cTo: "forms@example.com",
        cSubject: "Form Data Submission",
        cSubmitAs: "XFDF"
    });
}
```

```javascript
// --- Example: Dynamic field creation with Reader fallback ---
// WHY: addField() is Pro-only. In Reader, pre-create all fields as
// hidden and toggle visibility instead of creating dynamically.

if (app.viewerType === "Exchange") {
    // Pro: create field dynamically
    var newField = this.addField("DynamicNote", "text", 0,
        [72, 720, 540, 690]);
    if (newField) {
        newField.value = "Added at runtime";
        newField.textSize = 10;
    }
} else {
    // Reader: show a pre-existing hidden field
    var f = this.getField("DynamicNote.Fallback");
    if (f) {
        f.display = display.visible;
        f.value = "Added at runtime";
    } else {
        app.alert("This feature requires Acrobat Pro.", 1);
    }
}
```

#### Generating Compatibility-Aware Test Suites

When generating tests for a developer, the skill should automatically include viewer detection at the top of the test script and skip tests for features not available in the current viewer:

```javascript
// === Pattern: Compatibility-Aware Test Execution ===
// Include this at the top of any test suite that exercises
// viewer-restricted features.

var _isPro = (app.viewerType === "Exchange");
var _isReader = (app.viewerType === "Reader");
var _isDC = (app.viewerVersion >= 15.0);
var _skipped = 0;

/**
 * skipIfReader - Skip a test when running in Reader.
 *
 * @param {string} name - Test name
 * @param {string} reason - Why the test is skipped
 * @returns {boolean} true if skipped (caller should return early)
 */
function skipIfReader(name, reason) {
    if (_isReader) {
        _skipped++;
        console.println("  SKIP: " + name + " (" + reason + ")");
        return true;
    }
    return false;
}

// --- Usage in tests ---
// if (skipIfReader("Export.FDF.Basic", "exportAsFDF requires Pro")) { /* skip */ }
// else { /* run the test */ }

// --- Enhanced printSummary that includes skip count ---
function printSummaryWithSkips() {
    console.println("");
    console.println("========================================");
    console.println("  TEST RESULTS");
    console.println("========================================");
    console.println("  Total:    "
        + (_testResults.pass + _testResults.fail + _skipped));
    console.println("  Pass:     " + _testResults.pass);
    console.println("  Fail:     " + _testResults.fail);
    console.println("  Skipped:  " + _skipped);
    if (_testResults.errors.length > 0) {
        console.println("----------------------------------------");
        console.println("  FAILED TESTS:");
        for (var i = 0; i < _testResults.errors.length; i++) {
            console.println("    - " + _testResults.errors[i]);
        }
    }
    console.println("========================================");
}
```

---

## 6. MODERNIZATION PATTERNS

### 6.1 Deprecated API Migration Table

> **Purpose**: Provide a complete old → new API mapping with runnable before/after code examples for every deprecated or removed Acrobat JavaScript API. Use this table when modernizing legacy forms — each entry includes detection guidance, the exact replacement code, and a migration rationale.

<!-- WHY Section 6.1 exists separately from Section 4.2 (Deprecated API Detection):
     Section 4.2 is an AUDIT SCRIPT that detects deprecated APIs at runtime.
     Section 6.1 is a MIGRATION GUIDE with complete before/after code examples
     that Claude uses to generate replacement code during modernization requests.
     The audit detects; the migration table fixes. -->

#### Migration Reference

| ID | Deprecated API | Removed In | Severity | Modern Replacement |
|----|----------------|------------|----------|--------------------|
| MIG-01 | `ADBC` object (database connectivity) | Acrobat X | Critical | `this.submitForm()` + server-side DB, or `Net.HTTP.request()` |
| MIG-02 | `Doc.nocache` property | Acrobat 8.0 | Medium | Remove entirely — undefined in modern Acrobat |
| MIG-03 | `submitForm()` with `cPassword` | Acrobat 8.0 | Critical | HTTPS-based submission without embedded password |
| MIG-04 | `thesaurus` / `soundex` objects | Acrobat X | Low | N/A — feature eliminated; remove references |
| MIG-05 | `legacySearch` | Acrobat X | Low | Remove — always returns `false`; use `search.query()` |
| MIG-06 | `PrintParams.colorOverride` | Acrobat XI | Low | Remove — use printer driver settings |
| MIG-07 | `app.execMenuItem()` as privilege shortcut | Acrobat 7.0 | High | `app.trustedFunction()` in folder-level script |
| MIG-08 | Old JavaScript folder path | Acrobat 10.1.1 | High | `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts` |
| MIG-09 | `global.*` without `setPersistent()` | Changed in DC | Medium | Explicit `global.setPersistent('key', true)` |

#### MIG-01: ADBC → Server-Side Processing

**What changed**: The `ADBC` object (Acrobat Database Connectivity) provided direct ODBC database access from PDF scripts. It was removed entirely in Acrobat X due to security risks — PDFs should never have direct database access.

**Before** (Legacy — will error in Acrobat X+):
```javascript
// LEGACY: Direct database access from PDF (removed in Acrobat X)
var conn = ADBC.newConnection("myDSN", "user", "pass");
var stmt = conn.newStatement();
stmt.execute("SELECT name, email FROM customers WHERE id = " + custId);
while (stmt.nextRow()) {
    this.getField("Customer.Name").value = stmt.getColumn("name");
    this.getField("Customer.Email").value = stmt.getColumn("email");
}
stmt.close();
conn.close();
```

**After** (Modern — server-side processing):
```javascript
// MODERN: Submit form data to server, which handles database operations
// Event: Mouse Up on "Lookup" button
// Privilege: Non-privileged (submitForm works in Reader)

// Option A: Submit form data to a server endpoint that performs the DB query
// and returns results (server renders a response PDF or redirects back)
this.submitForm({
    cURL: "https://example.com/api/customer-lookup",
    cSubmitAs: "XFDF",
    bAnnotations: false
});

// Option B: Use Net.HTTP.request (folder-level / privileged context only)
// This is for interactive lookups where you want to populate fields in-place
// NOTE: Net.HTTP.request requires folder-level or console privileges
var lookupTrusted = app.trustedFunction(function(doc, custId) {
    app.beginPriv();
    try {
        // Net.HTTP.request is synchronous in Acrobat
        var response = Net.HTTP.request({
            cVerb: "GET",
            cURL: "https://example.com/api/customers/" + encodeURIComponent(custId),
            oHandler: {
                response: function(msg, uri, err) {
                    if (err === undefined && msg) {
                        var data = eval("(" + msg + ")"); // Parse JSON response
                        var nameField = doc.getField("Customer.Name");
                        if (nameField) nameField.value = data.name || "";
                        var emailField = doc.getField("Customer.Email");
                        if (emailField) emailField.value = data.email || "";
                    }
                }
            }
        });
    } finally {
        app.endPriv();
    }
});
```

#### MIG-02: Doc.nocache → Remove

**What changed**: `Doc.nocache` controlled browser caching of PDF data. Removed in Acrobat 8.0 — the property is undefined and has no effect. References are harmless but indicate unmaintained code.

**Before** (Legacy):
```javascript
// LEGACY: Attempting to control PDF caching (removed in Acrobat 8.0)
this.nocache = true;
this.submitForm("https://example.com/submit");
```

**After** (Modern):
```javascript
// MODERN: Remove nocache reference — caching is controlled by HTTP headers
// The server should set Cache-Control and Pragma headers instead
this.submitForm({
    cURL: "https://example.com/submit",
    cSubmitAs: "XFDF"
});
```

#### MIG-03: submitForm cPassword → HTTPS

**What changed**: The `cPassword` parameter in `submitForm()` embedded a plaintext password in the PDF script. Removed in Acrobat 8.0 because it is a critical security vulnerability — anyone can read PDF scripts.

**Before** (Legacy — security vulnerability):
```javascript
// LEGACY: Password embedded in script text (removed in Acrobat 8.0)
// SECURITY RISK: Anyone who opens this PDF can read the password
this.submitForm({
    cURL: "http://example.com/submit",
    cPassword: "s3cretPassw0rd",
    cSubmitAs: "FDF"
});
```

**After** (Modern — HTTPS transport security):
```javascript
// MODERN: Use HTTPS for transport security (SEC-04)
// Authentication is handled server-side (tokens, sessions, certificates)
this.submitForm({
    cURL: "https://example.com/submit",
    cSubmitAs: "XFDF",
    bAnnotations: false
});
// NOTE: If server requires authentication, use:
// - HTTP Basic Auth over HTTPS (browser prompts for credentials)
// - Session tokens set via server redirect flow
// - Client certificate authentication (enterprise environments)
```

#### MIG-04: thesaurus / soundex → Remove

**What changed**: Linguistic search features (`thesaurus`, `soundex`) were removed in Acrobat X. No in-PDF replacement exists — these were rarely used features.

**Before** (Legacy):
```javascript
// LEGACY: Linguistic search (removed in Acrobat X)
var synonyms = thesaurus.lookup("search term");
var similar = soundex("Smith");
```

**After** (Modern):
```javascript
// MODERN: Remove references entirely — no in-PDF replacement
// For search functionality, use search.query() for full-text search
// or implement application-level search on the server side
search.query("search term", "ActiveDoc");
```

#### MIG-05: legacySearch → Remove

**What changed**: `legacySearch` was deprecated in Acrobat X and always returns `false`. Any code relying on its return value will silently malfunction.

**Before** (Legacy):
```javascript
// LEGACY: legacySearch always returns false (deprecated in Acrobat X)
if (legacySearch("keyword")) {
    app.alert("Found!");  // This NEVER executes in modern Acrobat
}
```

**After** (Modern):
```javascript
// MODERN: Use search.query() for full-text search
// NOTE: search.query() requires privileged context
search.query("keyword", "ActiveDoc");
```

#### MIG-06: PrintParams.colorOverride → Remove

**What changed**: `PrintParams.colorOverride` was removed in Acrobat XI. Color management is now handled entirely by printer driver settings.

**Before** (Legacy):
```javascript
// LEGACY: PrintParams.colorOverride (removed in Acrobat XI)
var pp = this.getPrintParams();
pp.colorOverride = pp.colorOverrides.mono;  // Force grayscale
this.print(pp);
```

**After** (Modern):
```javascript
// MODERN: Let printer driver handle color management
// Instruct users to set color/grayscale in printer preferences
var pp = this.getPrintParams();
// pp.colorOverride is no longer available — remove the line
// Users select color mode in the Print dialog or printer properties
this.print(pp);
```

#### MIG-07: Menu Execution as Privilege → trustedFunction

**What changed**: Before Acrobat 7.0, calling `app.execMenuItem()` from document-level scripts could execute privileged operations (SaveAs, Print, etc.) without explicit privilege escalation. This was blocked as a security fix. Modern code must use `app.trustedFunction()` defined in folder-level scripts.

**Before** (Legacy — blocked since Acrobat 7.0):
```javascript
// LEGACY: Using menu execution as a privilege shortcut (blocked in Acrobat 7.0)
// This worked pre-7.0 but now throws NotAllowedError
app.execMenuItem("SaveAs");
app.execMenuItem("AcrobatSendMail_SendMail");
```

**After** (Modern — folder-level trustedFunction):
```javascript
// MODERN: Define trustedFunction in folder-level script (SEC-02)
// File: %AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\myTrusted.js

var mySaveAs = app.trustedFunction(function(doc, path) {
    // WHY (SEC-03): beginPriv/endPriv in try/finally ensures privilege
    // context is always closed, even if an exception occurs
    app.beginPriv();
    try {
        doc.saveAs(path);
    } finally {
        app.endPriv();
    }
});

// Call from document-level script or field event:
// mySaveAs(this, "/c/Users/docs/output.pdf");
```

#### MIG-08: Old JavaScript Folder Path → Privileged Path

**What changed**: In Acrobat 10.1.1, the JavaScript folder was moved to a `Privileged` subdirectory for enhanced security. Scripts in the old path are ignored.

**Before** (Legacy path — scripts ignored in 10.1.1+):
```
Old (Windows): %AppData%\Adobe\Acrobat\DC\JavaScripts\
Old (macOS):   ~/Library/Application Support/Adobe/Acrobat/DC/JavaScripts/
```

**After** (Modern path):
```
Modern (Windows): %AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\
Modern (macOS):   ~/Library/Application Support/Adobe/Acrobat/Privileged/DC/JavaScripts/

Installation steps:
1. Navigate to the Privileged\DC\JavaScripts folder (create if it does not exist)
2. Place .js files in this directory
3. Restart Acrobat for scripts to load
4. Verify by opening Console (Ctrl+J) and checking for load errors
```

#### MIG-09: global Storage → Explicit setPersistent

**What changed**: In Acrobat DC, `global` variable persistence behavior changed. Values are stored in the `JSCache` directory, and `setPersistent()` must be called explicitly for values to survive across sessions.

**Before** (Legacy — persistence behavior unreliable in DC):
```javascript
// LEGACY: Setting global variable without explicit persistence
// In older Acrobat, this sometimes persisted; in DC, it may not
global.lastUser = "John";
global.formVersion = 3;
// Values may be lost when Acrobat closes
```

**After** (Modern — explicit persistence):
```javascript
// MODERN: Always call setPersistent() for cross-session values
// Values are stored in JSCache directory on disk
global.lastUser = "John";
global.setPersistent("lastUser", true);

global.formVersion = 3;
global.setPersistent("formVersion", true);

// WHY: In DC, global variables without setPersistent() exist only
// for the current Acrobat session. setPersistent(key, true) writes
// the value to JSCache so it survives application restart.

// To read back:
var user = global.lastUser; // Available if setPersistent was called

// To clear persistence:
global.setPersistent("lastUser", false);
delete global.lastUser;

// SECURITY NOTE (SEC-09): Never persist sensitive data (tokens,
// passwords) in global — JSCache files are readable by any PDF
// and any user with filesystem access.
```

#### Automated Migration Script Template

Generate this console script to scan a form and produce a migration report with specific line-by-line replacement instructions:

```javascript
// ================================================
// Purpose: Generate deprecated API migration plan for this document
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Migration plan with before/after replacements
// Reference: §6.1 MIG-01 through MIG-09
// ================================================

var _migrations = [];

var _migPatterns = [
    {
        id: "MIG-01", pattern: /\bADBC\b/,
        name: "ADBC database connectivity",
        action: "Replace with this.submitForm() + server-side processing"
    },
    {
        id: "MIG-02", pattern: /\b(?:doc|this)\.nocache\b/i,
        name: "Doc.nocache property",
        action: "Remove line — property is undefined in Acrobat 8.0+"
    },
    {
        id: "MIG-03", pattern: /submitForm\s*\([^)]*cPassword/,
        name: "submitForm with cPassword",
        action: "Remove cPassword; use HTTPS URL (SEC-04)"
    },
    {
        id: "MIG-04", pattern: /\b(?:thesaurus|soundex)\b/,
        name: "thesaurus/soundex",
        action: "Remove — feature eliminated; use search.query() if needed"
    },
    {
        id: "MIG-05", pattern: /\blegacySearch\b/,
        name: "legacySearch",
        action: "Remove — always returns false; use search.query()"
    },
    {
        id: "MIG-06", pattern: /\bcolorOverride\b/,
        name: "PrintParams.colorOverride",
        action: "Remove line — use printer driver settings"
    },
    {
        id: "MIG-07", pattern: /app\s*\.\s*execMenuItem\s*\(\s*["'](?:SaveAs|AcrobatSendMail|Print)/,
        name: "execMenuItem privilege shortcut",
        action: "Wrap in app.trustedFunction() in folder-level script"
    },
    {
        id: "MIG-08", pattern: /JavaScripts[\\\/](?!.*Privileged)/,
        name: "Old JS folder path reference",
        action: "Update path to include Privileged subdirectory"
    },
    {
        id: "MIG-09", pattern: /global\s*\.\s*\w+\s*=[^=](?![\s\S]*setPersistent)/,
        name: "global without setPersistent",
        action: "Add global.setPersistent('key', true) after assignment"
    }
];

// Scan all field-level scripts
var events = ["Calculate", "Validate", "Format", "Keystroke",
              "MouseUp", "MouseDown", "MouseEnter", "MouseExit",
              "OnFocus", "OnBlur"];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (!script || script.replace(/\s/g, "").length === 0) continue;

            for (var m = 0; m < _migPatterns.length; m++) {
                if (_migPatterns[m].pattern.test(script)) {
                    _migrations.push({
                        id: _migPatterns[m].id,
                        name: _migPatterns[m].name,
                        location: fname + " / " + events[e],
                        action: _migPatterns[m].action
                    });
                }
            }
        } catch (ex) { /* getScript unavailable for this event */ }
    }
}

// Scan document action scripts
var docActions = ["Open", "WillSave", "DidSave", "WillPrint", "DidPrint", "WillClose"];
for (var a = 0; a < docActions.length; a++) {
    try {
        var aScript = this.getScript("Doc/" + docActions[a]);
        if (!aScript) continue;
        for (var m = 0; m < _migPatterns.length; m++) {
            if (_migPatterns[m].pattern.test(aScript)) {
                _migrations.push({
                    id: _migPatterns[m].id,
                    name: _migPatterns[m].name,
                    location: "Doc Action: " + docActions[a],
                    action: _migPatterns[m].action
                });
            }
        }
    } catch (ex) {}
}

// Generate migration plan
console.println("=== DEPRECATED API MIGRATION PLAN ===");
console.println("Document: " + this.documentFileName);
console.println("Date: " + util.printd("yyyy-mm-dd", new Date()));
console.println("");

if (_migrations.length === 0) {
    console.println("  No deprecated APIs detected. Document is up-to-date.");
} else {
    console.println("  Found " + _migrations.length + " item(s) requiring migration:\n");
    for (var r = 0; r < _migrations.length; r++) {
        var mig = _migrations[r];
        console.println("  " + (r + 1) + ". [" + mig.id + "] " + mig.name);
        console.println("     Location: " + mig.location);
        console.println("     Action:   " + mig.action);
        console.println("");
    }
    console.println("  Refer to §6.1 for complete before/after code examples.");
}

console.println("\n=== END MIGRATION PLAN ===");
```

### 6.2 Script Modularization

> **Purpose**: Transform duplicated inline scripts into shared document-level functions. This is the most impactful modernization step — reducing maintenance burden, eliminating copy-paste inconsistencies, and making forms easier to audit and extend.

<!-- WHY: Legacy forms often have the same calculation or validation logic
     copy-pasted into dozens of field events. When a bug is found or a rule
     changes, every copy must be updated manually. Extracting shared functions
     to document-level scripts creates a single source of truth. -->

#### Identifying Duplicated Logic

Run this console script to find repeated inline scripts across fields. Scripts that appear in 3+ fields with >80% similarity are prime candidates for extraction.

```javascript
// ================================================
// Purpose: Detect duplicated inline scripts across fields
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Groups of fields sharing near-identical scripts
// ================================================

var _scriptMap = {};  // normalized script → [field/event locations]

function normalizeScript(s) {
    // Strip comments, normalize whitespace, remove field-specific names
    // to find structurally identical scripts
    return s.replace(/\/\/[^\n]*/g, "")       // remove line comments
            .replace(/\/\*[\s\S]*?\*\//g, "") // remove block comments
            .replace(/\s+/g, " ")             // normalize whitespace
            .replace(/"[^"]*"/g, '""')         // normalize string literals
            .replace(/'[^']*'/g, "''")
            .trim();
}

var events = ["Calculate", "Validate", "Format", "Keystroke", "MouseUp", "OnFocus", "OnBlur"];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (!script || script.replace(/\s/g, "").length < 20) continue;

            var normalized = normalizeScript(script);
            if (!_scriptMap[normalized]) {
                _scriptMap[normalized] = [];
            }
            _scriptMap[normalized].push(fname + " / " + events[e]);
        } catch (ex) {}
    }
}

// Report duplicates (3+ occurrences)
console.println("=== DUPLICATED SCRIPT ANALYSIS ===\n");
var groupCount = 0;

for (var key in _scriptMap) {
    if (_scriptMap[key].length >= 3) {
        groupCount++;
        console.println("  Group " + groupCount + " (" + _scriptMap[key].length + " occurrences):");
        for (var j = 0; j < _scriptMap[key].length; j++) {
            console.println("    - " + _scriptMap[key][j]);
        }
        console.println("    Suggestion: Extract to document-level function");
        console.println("");
    }
}

if (groupCount === 0) {
    console.println("  No duplicated scripts found (threshold: 3+ identical copies).");
} else {
    console.println("  Total groups: " + groupCount);
    console.println("  Recommendation: Extract each group into a shared document-level function.");
}

console.println("\n=== END DUPLICATED SCRIPT ANALYSIS ===");
```

#### Document-Level Function Extraction Patterns

When extracting shared logic, follow these naming conventions and patterns:

**Naming Conventions for Shared Functions**:
- **PascalCase** for document-level functions: `CalcLineSubtotal()`, `SetFieldError()`, `ValidateEmail()`
- Prefix with purpose verb: `Calc*`, `Validate*`, `Format*`, `Set*`, `Get*`, `Check*`
- Function name should describe WHAT it does, not WHERE it is used

**Comment Header Template for Document-Level Scripts**:
```javascript
// ================================================
// Document-Level Script: [Script Name]
// Purpose: [Brief description]
// Version: 1.0
// Used by: [List of field events that call this function]
// Dependencies: [Other document-level functions if any]
// ================================================
```

**Pattern 1: Numeric Calculation Extraction**

Before (duplicated in 20+ Calculate events):
```javascript
// Field: Invoice.Line.0.Subtotal / Calculate
var qty = this.getField("Invoice.Line.0.Qty");
var price = this.getField("Invoice.Line.0.Price");
if (!qty || !price) { event.value = ""; return; }
var q = Number(qty.value) || 0;
var p = Number(price.value) || 0;
event.value = q * p;

// Field: Invoice.Line.1.Subtotal / Calculate  — IDENTICAL structure
var qty = this.getField("Invoice.Line.1.Qty");
var price = this.getField("Invoice.Line.1.Price");
if (!qty || !price) { event.value = ""; return; }
var q = Number(qty.value) || 0;
var p = Number(price.value) || 0;
event.value = q * p;
```

After (document-level function + one-liner field events):
```javascript
// ================================================
// Document-Level Script: Line Calculations
// Purpose: Shared calculation functions for invoice line items
// Version: 1.0
// Used by: Invoice.Line.*.Subtotal / Calculate events
// Dependencies: None
// ================================================

// WHY: safeNum() centralizes Number coercion and NaN handling
// so every calculation field handles empty/invalid values identically
function safeNum(val) {
    var n = Number(val);
    return isNaN(n) ? 0 : n;
}

// WHY: CalcLineSubtotal uses the calling field's hierarchical name
// to derive the row prefix, so ONE function serves all line items.
// 'this' inside a Calculate event refers to the Doc object.
function CalcLineSubtotal(linePrefix) {
    var qtyField = this.getField(linePrefix + ".Qty");
    var priceField = this.getField(linePrefix + ".Price");
    if (!qtyField || !priceField) return "";

    var qty = safeNum(qtyField.value);
    var price = safeNum(priceField.value);
    return qty * price;
}
```

Field-level one-liner replacement:
```javascript
// Field: Invoice.Line.0.Subtotal / Calculate
// ONE LINE replaces the entire duplicated script
event.value = CalcLineSubtotal.call(this, "Invoice.Line.0");

// Field: Invoice.Line.1.Subtotal / Calculate
event.value = CalcLineSubtotal.call(this, "Invoice.Line.1");
```

**Pattern 2: Validation Function Extraction**

Before (duplicated in 10+ Validate events):
```javascript
// Duplicated email validation in every email field
var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (event.value !== "" && !emailRegex.test(event.value)) {
    event.rc = false;
    app.alert("Please enter a valid email address.", 1);
    var f = event.target;
    f.fillColor = ["RGB", 1, 0.9, 0.9];
    f.strokeColor = color.red;
}
```

After (document-level function):
```javascript
// ================================================
// Document-Level Script: Shared Validators
// Purpose: Reusable validation functions for common field types
// Version: 1.0
// Used by: *.Email / Validate events
// Dependencies: None
// ================================================

function ValidateEmail(fieldValue) {
    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return fieldValue === "" || emailRegex.test(fieldValue);
}

function SetFieldError(field, message) {
    // WHY (A11Y-01): Always pair color with text feedback —
    // color alone is not accessible to colorblind users
    field.fillColor = ["RGB", 1, 0.9, 0.9];
    field.strokeColor = color.red;
    app.alert(message, 1);
}

function ClearFieldError(field) {
    field.fillColor = color.transparent;
    field.strokeColor = color.black;
}
```

Field-level one-liner replacement:
```javascript
// Field: Contact.Email / Validate
if (!ValidateEmail(event.value)) {
    event.rc = false;
    SetFieldError(event.target, "Please enter a valid email address.");
} else {
    ClearFieldError(event.target);
}
```

**Pattern 3: Visual State Function Extraction**

Before (duplicated display logic):
```javascript
// Same visibility toggle in 15+ Mouse Up events
var section = this.getField("Form.PaymentSection");
if (section) {
    if (event.target.value !== "Off") {
        section.display = display.visible;
    } else {
        section.display = display.hidden;
    }
}
```

After (document-level function):
```javascript
// ================================================
// Document-Level Script: Display Helpers
// Purpose: Shared visibility and state management functions
// Version: 1.0
// Used by: Various Mouse Up events for section toggling
// Dependencies: None
// ================================================

// WHY (CODE-02): Named constants for display values prevent
// magic number errors (display.hidden = 1, display.noPrint = 2, etc.)
function SetSectionVisible(doc, sectionPrefix, visible) {
    // Uses hierarchical naming: all fields starting with sectionPrefix
    // are shown or hidden together
    for (var i = 0; i < doc.numFields; i++) {
        var fname = doc.getNthFieldName(i);
        if (fname.indexOf(sectionPrefix) === 0) {
            var f = doc.getField(fname);
            if (f) f.display = visible ? display.visible : display.hidden;
        }
    }
}
```

Field-level one-liner replacement:
```javascript
// Field: Form.Options.ShowPayment / Mouse Up
SetSectionVisible(this, "Form.PaymentSection", event.target.value !== "Off");
```

#### Modularization Checklist

When extracting shared functions, verify:

| Step | Check | Why |
|------|-------|-----|
| 1 | Function uses parameters, not hardcoded field names | Enables reuse across fields |
| 2 | Uses `.call(this, ...)` from field events | Preserves `this` as Doc reference |
| 3 | Handles null from `getField()` | Prevents runtime errors on missing fields |
| 4 | Returns value (Calculate) or sets `event.rc` (Validate) | Correct output pattern per event type |
| 5 | Has comment header with Used-by list | Enables audit trail of which fields depend on it |
| 6 | Original inline scripts replaced with one-liners | No remaining duplicates |
| 7 | `this.calculateNow()` called after bulk changes | Ensures calculation chain is refreshed |

### 6.3 Field Renaming

> **Purpose**: Migrate flat, unstructured field names to hierarchical dot-notation naming. Hierarchical naming enables bulk operations, improves readability, and aligns with Acrobat's field grouping features (Principle IV: Field Manipulation Patterns).

<!-- WHY: Legacy forms often use flat names like txtItem1Qty, txtItem2Qty, etc.
     Hierarchical naming (Item.0.Qty, Item.1.Qty) enables:
     - Bulk visibility: set "Item.0" parent → all children hidden
     - Pattern-based operations: iterate all "Item.*.Qty" fields
     - Template.spawn compatibility: spawned pages prefix with "P<n>."
     - Clearer script logic: field.name reveals the data structure -->

#### Naming Convention Guide

**Flat-to-Hierarchical Mapping Rules**:

| Legacy Pattern | Modern Pattern | Example |
|----------------|----------------|---------|
| `txtFieldName` | `Section.FieldName` | `txtCustomerName` → `Customer.Name` |
| `txtItem1Qty` | `Item.0.Qty` | Zero-indexed for Template.spawn compatibility |
| `chkAgree` | `Form.Options.Agree` | Checkbox under options group |
| `rbPayType` | `Payment.Type` | Radio button group |
| `cmbCountry` | `Address.Country` | Dropdown under address section |
| `btnSubmit` | `Form.Actions.Submit` | Action button under form actions |

**Hierarchy Design Principles**:
1. **Top level**: Form section (Customer, Invoice, Payment, Address, Form)
2. **Middle level**: Subsection or row index (Line.0, Options, Actions)
3. **Leaf level**: Actual data point (Name, Qty, Price, Subtotal)
4. **Row indices**: Use zero-based integers for Template.spawn compatibility (P0, P1, P2...)
5. **Maximum depth**: 4 levels (deeper hierarchies become hard to manage)

**Prefix Removal Rules**:
| Prefix | Meaning | Action |
|--------|---------|--------|
| `txt` | Text field | Remove — type is in field properties |
| `chk` | Checkbox | Remove — type is in field properties |
| `rb` | Radio button | Remove — type is in field properties |
| `cmb` | Combobox | Remove — type is in field properties |
| `lst` | Listbox | Remove — type is in field properties |
| `btn` | Button | Remove — encode in hierarchy (e.g., `Form.Actions.Submit`) |

#### Rename Mapping Generator

Run this console script to analyze current field names and generate a rename mapping proposal:

```javascript
// ================================================
// Purpose: Analyze field names and suggest hierarchical renaming
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Proposed rename map (old → new) and rename script
// ================================================

console.println("=== FIELD RENAME ANALYSIS ===");
console.println("Document: " + this.documentFileName + "\n");

var _flatFields = [];
var _hierarchicalFields = [];
var _renameMap = {};

// Common prefixes to strip
var _prefixes = /^(txt|chk|rb|cmb|lst|btn|sig|fld)/i;

// Detect CamelCase boundaries for splitting
function splitCamelCase(name) {
    return name.replace(/([a-z])([A-Z])/g, "$1.$2")
               .replace(/([A-Z]+)([A-Z][a-z])/g, "$1.$2");
}

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);

    if (fname.indexOf(".") >= 0) {
        _hierarchicalFields.push(fname);
    } else {
        _flatFields.push(fname);

        // Generate suggested hierarchical name
        var suggested = fname;
        // Strip type prefix
        suggested = suggested.replace(_prefixes, "");
        // Split CamelCase into hierarchy
        suggested = splitCamelCase(suggested);
        // Replace number sequences with dot-separated indices
        suggested = suggested.replace(/(\d+)/g, ".$1");
        // Clean up double dots
        suggested = suggested.replace(/\.+/g, ".");
        // Remove leading/trailing dots
        suggested = suggested.replace(/^\.+|\.+$/g, "");

        if (suggested !== fname) {
            _renameMap[fname] = suggested;
        }
    }
}

console.println("  Flat names (candidates for renaming): " + _flatFields.length);
console.println("  Hierarchical names (already structured): " + _hierarchicalFields.length);
console.println("");

if (_flatFields.length > 0) {
    console.println("  Proposed Renames:");
    console.println("  " + new Array(60).join("-"));

    for (var old in _renameMap) {
        console.println("    " + old + "  →  " + _renameMap[old]);
    }

    console.println("\n  IMPORTANT: Review these suggestions before applying.");
    console.println("  Adjust names to match your form's logical structure.");
}

console.println("\n=== END FIELD RENAME ANALYSIS ===");
```

#### Bulk Rename Script Template

**WARNING**: Field renaming in Acrobat is destructive and cannot be undone. Always save a backup copy before running rename scripts. Renaming also resets calculation order — you must re-verify `calcOrderIndex` values after renaming.

```javascript
// ================================================
// Purpose: Bulk rename flat field names to hierarchical dot-notation
// Event: Console (Ctrl+J)
// Privilege: Console (privileged) — field.name setter requires it
// IMPORTANT: Save a backup copy of the PDF BEFORE running this script
// ================================================

// WHY: Define the complete rename map before executing any changes.
// Review and adjust these mappings to match your form's logical structure.
var renameMap = {
    // OLD NAME              NEW NAME
    "txtCustomerName":       "Customer.Name",
    "txtCustomerEmail":      "Customer.Email",
    "txtCustomerPhone":      "Customer.Phone",
    "txtItem1Desc":          "Invoice.Line.0.Description",
    "txtItem1Qty":           "Invoice.Line.0.Qty",
    "txtItem1Price":         "Invoice.Line.0.Price",
    "txtItem1Subtotal":      "Invoice.Line.0.Subtotal",
    "txtItem2Desc":          "Invoice.Line.1.Description",
    "txtItem2Qty":           "Invoice.Line.1.Qty",
    "txtItem2Price":         "Invoice.Line.1.Price",
    "txtItem2Subtotal":      "Invoice.Line.1.Subtotal",
    "txtGrandTotal":         "Invoice.GrandTotal",
    "chkAgreeTerms":         "Form.Options.AgreeTerms",
    "btnSubmit":             "Form.Actions.Submit"
};

console.println("=== BULK FIELD RENAME ===");
console.println("Fields to rename: " + Object.keys(renameMap).length + "\n");

var renamed = 0;
var errors = [];

for (var oldName in renameMap) {
    var newName = renameMap[oldName];
    var f = this.getField(oldName);

    if (!f) {
        errors.push("  SKIP: '" + oldName + "' not found in document");
        continue;
    }

    try {
        f.name = newName;
        renamed++;
        console.println("  OK: " + oldName + " → " + newName);
    } catch (ex) {
        errors.push("  ERROR: " + oldName + " → " + newName + ": " + ex.message);
    }
}

console.println("\nRenamed: " + renamed + " / " + Object.keys(renameMap).length);

if (errors.length > 0) {
    console.println("\nIssues:");
    for (var e = 0; e < errors.length; e++) {
        console.println(errors[e]);
    }
}

console.println("\n*** IMPORTANT POST-RENAME STEPS ***");
console.println("1. Update ALL scripts that reference old field names (see §6.3 reference update guide)");
console.println("2. Re-verify calculation order (renaming can reset calcOrderIndex)");
console.println("3. Test all calculations, validations, and visibility toggles");
console.println("4. Save the document");

console.println("\n=== END BULK FIELD RENAME ===");
```

#### Script Reference Update Guide

After renaming fields, ALL scripts that reference old field names must be updated. This includes:

| Script Location | How to Access | What to Update |
|-----------------|---------------|----------------|
| Calculate events | Field Properties → Calculate | `this.getField("oldName")` → `this.getField("newName")` |
| Validate events | Field Properties → Validate | Same pattern |
| Format events | Field Properties → Format | Same pattern |
| Keystroke events | Field Properties → Keystroke | Same pattern |
| Mouse Up events | Field Properties → Actions → Mouse Up | Same pattern |
| Document-level scripts | Advanced → Document Processing → Document JavaScripts | Function parameters referencing field names |
| Page actions | Page Properties → Actions | `this.getField("oldName")` references |
| Bookmark actions | Bookmark Properties → Actions | Same pattern |
| AFSimple_Calculate | Format tab → Calculation → Custom | Field name arrays in `AFSimple_Calculate("SUM", ...)` |
| submitForm aFields | Submission actions | Field name arrays in `aFields` parameter |

**Script Reference Update Scanner**:
```javascript
// ================================================
// Purpose: Find all scripts still referencing old field names after rename
// Event: Console (Ctrl+J) — run AFTER bulk rename
// Privilege: Console (privileged)
// ================================================

// Paste your renameMap here (same as used in bulk rename)
var renameMap = {
    "txtCustomerName": "Customer.Name"
    // ... add all renamed fields
};

var _staleRefs = [];
var events = ["Calculate", "Validate", "Format", "Keystroke",
              "MouseUp", "MouseDown", "OnFocus", "OnBlur"];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (!script) continue;

            for (var oldName in renameMap) {
                if (script.indexOf(oldName) >= 0) {
                    _staleRefs.push({
                        field: fname,
                        event: events[e],
                        oldRef: oldName,
                        newRef: renameMap[oldName]
                    });
                }
            }
        } catch (ex) {}
    }
}

console.println("=== STALE REFERENCE SCAN ===\n");

if (_staleRefs.length === 0) {
    console.println("  No stale references found. All scripts use new names.");
} else {
    console.println("  Found " + _staleRefs.length + " stale reference(s):\n");
    for (var r = 0; r < _staleRefs.length; r++) {
        var ref = _staleRefs[r];
        console.println("  " + ref.field + " / " + ref.event + ":");
        console.println("    Replace: \"" + ref.oldRef + "\" → \"" + ref.newRef + "\"");
    }
}

console.println("\n=== END STALE REFERENCE SCAN ===");
```

#### Calculation Order Re-Verification

**WARNING**: Renaming fields in Acrobat can reset `calcOrderIndex` values, causing calculations to execute in the wrong order. After renaming, always audit and restore the calculation order.

```javascript
// ================================================
// Purpose: Verify and report calculation order after field renaming
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: §4.8 Calculation Order Auditor for detailed analysis
// ================================================

console.println("=== POST-RENAME CALC ORDER AUDIT ===\n");

var calcFields = [];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    try {
        var calcScript = f.getScript("Calculate");
        if (calcScript && calcScript.replace(/\s/g, "").length > 0) {
            calcFields.push({
                name: fname,
                order: f.calcOrderIndex,
                script: calcScript.substring(0, 80) + (calcScript.length > 80 ? "..." : "")
            });
        }
    } catch (ex) {}
}

// Sort by calcOrderIndex
calcFields.sort(function(a, b) { return a.order - b.order; });

console.println("  Fields with Calculate events (sorted by calcOrderIndex):\n");
for (var c = 0; c < calcFields.length; c++) {
    var cf = calcFields[c];
    console.println("  [" + cf.order + "] " + cf.name);
    console.println("       " + cf.script);
    console.println("");
}

// Check for duplicates or gaps
var orders = calcFields.map(function(cf) { return cf.order; });
var dupes = orders.filter(function(v, i, a) { return a.indexOf(v) !== i; });
if (dupes.length > 0) {
    console.println("  WARNING: Duplicate calcOrderIndex values: " + dupes.join(", "));
    console.println("  Fix: Set unique calcOrderIndex values with gaps (10, 20, 30...)");
}

console.println("\n=== END POST-RENAME CALC ORDER AUDIT ===");
```

#### Template.spawn Field Name Handling

When forms use `Template.spawn()` to create dynamic rows, spawned fields are automatically prefixed with `P<n>.` (e.g., `P0.Invoice.Line.Qty`, `P1.Invoice.Line.Qty`). This affects renaming strategy:

- **Template page fields**: Name without `P<n>` prefix — the prefix is added on spawn
- **Spawned field references**: Always include the `P<n>.` prefix when accessing spawned fields
- **Rename caution**: Do NOT rename fields on the hidden template page directly if they are spawned — rename the template field name, and all future spawns will use the new name
- **Existing spawned fields**: Must be renamed individually or the form must be re-spawned from the renamed template

```javascript
// WHY: When using Template.spawn with bRename=true, Acrobat prefixes
// all field names on the spawned page with "P<n>." where n is the
// spawn count. This means:
//   Template field: "Invoice.Line.Qty"
//   Spawned page 0: "P0.Invoice.Line.Qty"
//   Spawned page 1: "P1.Invoice.Line.Qty"
//
// When renaming fields in a form that uses Templates:
// 1. Rename the TEMPLATE field first (e.g., on the hidden page)
// 2. Delete existing spawned pages
// 3. Re-spawn pages — new spawns use the renamed template field names
// 4. Alternatively, rename each spawned field individually:

var totalRows = 5; // Number of spawned rows
for (var row = 0; row < totalRows; row++) {
    var oldSpawned = "P" + row + ".txtItemQty";
    var newSpawned = "P" + row + ".Invoice.Line.Qty";
    var sf = this.getField(oldSpawned);
    if (sf) {
        try {
            sf.name = newSpawned;
        } catch (ex) {
            console.println("Error renaming " + oldSpawned + ": " + ex.message);
        }
    }
}
```

### 6.4 Accessibility Remediation

> **Purpose**: Generate scripts that bulk-add accessibility attributes to existing forms — tooltips (userName), tab order, required field indicators, and document metadata. These are the most common accessibility gaps found by the audit engine (§4.6).

<!-- WHY: Most legacy forms have zero accessibility attributes — no tooltips,
     no tab order, no required field indicators, no document metadata.
     Adding these manually in Acrobat Pro's field properties UI is tedious
     for forms with 50+ fields. These scripts automate the remediation. -->

#### Bulk Tooltip Generation

Tooltips (`userName` property) are the most critical accessibility attribute — screen readers announce the tooltip text when a user tabs into a field. This script derives readable tooltips from field names by splitting CamelCase and dot-notation into human-readable phrases.

```javascript
// ================================================
// Purpose: Auto-generate tooltips for all fields missing userName
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-01 (every field must have a tooltip)
// ================================================

// WHY (A11Y-01): Screen readers (JAWS, NVDA) announce the userName
// property when a user tabs into a field. Without it, the screen reader
// falls back to the raw field name, which is often cryptic
// (e.g., "Invoice.Line.0.Qty" instead of "Invoice Line 1 Quantity").

function humanize(fieldName) {
    // Split on dots, handle indices, expand abbreviations
    var parts = fieldName.split(".");
    var result = [];

    var abbreviations = {
        "Qty": "Quantity",
        "Desc": "Description",
        "Amt": "Amount",
        "Addr": "Address",
        "Tel": "Telephone",
        "Num": "Number",
        "Org": "Organization",
        "Dept": "Department",
        "Mgr": "Manager",
        "Pmt": "Payment",
        "Acct": "Account",
        "Ref": "Reference",
        "Dt": "Date",
        "DOB": "Date of Birth",
        "SSN": "Social Security Number",
        "ID": "Identification",
        "Info": "Information",
        "Subj": "Subject",
        "Msg": "Message"
    };

    for (var i = 0; i < parts.length; i++) {
        var part = parts[i];

        // Convert zero-based index to 1-based for human readability
        if (/^\d+$/.test(part)) {
            result.push(String(Number(part) + 1));
            continue;
        }

        // Skip P<n> template prefixes (e.g., "P0", "P1")
        if (/^P\d+$/.test(part)) continue;

        // Expand abbreviations
        if (abbreviations[part]) {
            result.push(abbreviations[part]);
            continue;
        }

        // Split CamelCase: "FirstName" → "First Name"
        var spaced = part.replace(/([a-z])([A-Z])/g, "$1 $2")
                         .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
        result.push(spaced);
    }

    return result.join(" ");
}

console.println("=== BULK TOOLTIP GENERATION ===\n");

var updated = 0;
var skipped = 0;

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    // Skip fields that already have a tooltip
    if (f.userName && f.userName.length > 0) {
        skipped++;
        continue;
    }

    var tooltip = humanize(fname);
    f.userName = tooltip;
    updated++;
    console.println("  " + fname + " → \"" + tooltip + "\"");
}

console.println("\n  Updated: " + updated + " | Already had tooltips: " + skipped);
console.println("  Total fields: " + this.numFields);
console.println("\n  REVIEW: Check generated tooltips for accuracy and clarity.");
console.println("  Manually adjust any tooltips that need better descriptions.");

console.println("\n=== END BULK TOOLTIP GENERATION ===");
```

#### Tab Order Configuration

Set a logical tab order across all pages so keyboard-only users can navigate the form predictably. Acrobat supports three tab order modes: Row, Column, and Structure (recommended).

```javascript
// ================================================
// Purpose: Set tab order to "Structure" on all pages
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-06 (set tab order to Structure for accessibility)
// ================================================

// WHY (A11Y-06): "Structure" tab order follows the document's tag
// structure, which matches the visual reading order when the document
// is properly tagged. This provides the most accessible experience
// for keyboard and screen reader users.

// Tab order options:
//   "Row"       — left to right, top to bottom (visual layout)
//   "Column"    — top to bottom, left to right (columnar layout)
//   "Structure" — follows tag tree order (RECOMMENDED for accessibility)
//   "Unspecified" — Acrobat's internal order (unpredictable)

console.println("=== TAB ORDER CONFIGURATION ===\n");

var tabOrder = "Structure"; // Recommended for accessibility

for (var p = 0; p < this.numPages; p++) {
    try {
        this.setPageTabOrder(p, tabOrder);
        console.println("  Page " + (p + 1) + ": tab order set to \"" + tabOrder + "\"");
    } catch (ex) {
        console.println("  Page " + (p + 1) + ": ERROR — " + ex.message);
    }
}

console.println("\n  All " + this.numPages + " page(s) updated.");
console.println("  Tab order: " + tabOrder);
console.println("\n  TIP: Use Acrobat's Reading Order tool to verify the");
console.println("  tag structure matches the intended visual flow.");

console.println("\n=== END TAB ORDER CONFIGURATION ===");
```

#### Required Field Marking

Mark required fields with both visual indicators (fillColor) and tooltip suffixes (userName). This ensures accessibility compliance — information must never be conveyed by color alone (A11Y-02).

```javascript
// ================================================
// Purpose: Mark specified fields as required with visual + text indicators
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-02 (never color alone), A11Y-01 (tooltip present)
// ================================================

// WHY (A11Y-02): Color alone is not accessible to colorblind users.
// Required fields get BOTH a light red background AND a "(Required)"
// suffix in the tooltip, so screen readers announce the requirement.

// Define which fields are required
// Customize this list for your form
var requiredFieldNames = [
    "Customer.Name",
    "Customer.Email",
    "Invoice.Line.0.Description",
    "Invoice.Line.0.Qty",
    "Invoice.Line.0.Price",
    "Form.Options.AgreeTerms"
];

var REQUIRED_BG = ["RGB", 1, 0.93, 0.93];  // Light red background
var REQUIRED_SUFFIX = " (Required)";

console.println("=== REQUIRED FIELD MARKING ===\n");

var marked = 0;
var notFound = [];

for (var i = 0; i < requiredFieldNames.length; i++) {
    var fname = requiredFieldNames[i];
    var f = this.getField(fname);

    if (!f) {
        notFound.push(fname);
        continue;
    }

    // Set required property
    f.required = true;

    // Add visual indicator (light red background)
    f.fillColor = REQUIRED_BG;

    // Add text indicator to tooltip
    if (f.userName && f.userName.indexOf("(Required)") < 0) {
        f.userName = f.userName + REQUIRED_SUFFIX;
    } else if (!f.userName || f.userName.length === 0) {
        f.userName = fname + REQUIRED_SUFFIX;
    }

    marked++;
    console.println("  MARKED: " + fname);
}

console.println("\n  Marked: " + marked + " / " + requiredFieldNames.length);

if (notFound.length > 0) {
    console.println("  Not found: " + notFound.join(", "));
}

console.println("\n  Each required field now has:");
console.println("    - required = true (Acrobat enforces on submit)");
console.println("    - Light red background (visual indicator)");
console.println("    - '(Required)' tooltip suffix (screen reader indicator)");

console.println("\n=== END REQUIRED FIELD MARKING ===");
```

#### Document Metadata Script

Set essential document metadata for accessibility compliance. Screen readers and PDF accessibility checkers require document title, language, and author information.

```javascript
// ================================================
// Purpose: Set document metadata for accessibility compliance
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-04 (document language), A11Y-05 (document title)
// ================================================

// WHY (A11Y-05): Screen readers announce the document title when
// opening the PDF. Without a title, the reader announces the filename,
// which is often meaningless (e.g., "form_v2_final_FINAL.pdf").

// WHY (A11Y-04): Document language is required for screen readers to
// select the correct pronunciation engine. Without it, JAWS/NVDA
// may mispronounce words or skip content.

// Customize these values for your document
var metadata = {
    title: "Invoice Form",          // Descriptive title (A11Y-05)
    author: "Company Name",         // Organization or author
    subject: "Customer Invoice",    // Brief description
    keywords: "invoice, form, PDF", // Search keywords
    language: "EN-US"               // ISO 639-1 language code (A11Y-04)
};

console.println("=== DOCUMENT METADATA UPDATE ===\n");

// Set info dictionary properties
this.info.Title = metadata.title;
this.info.Author = metadata.author;
this.info.Subject = metadata.subject;
this.info.Keywords = metadata.keywords;

console.println("  Title:    " + metadata.title);
console.println("  Author:   " + metadata.author);
console.println("  Subject:  " + metadata.subject);
console.println("  Keywords: " + metadata.keywords);

// Set document language
// NOTE: this.language is a read-only property in some contexts.
// If setting language fails, use Acrobat UI: File → Properties → Advanced → Language
try {
    this.language = metadata.language;
    console.println("  Language: " + metadata.language);
} catch (ex) {
    console.println("  Language: Could not set programmatically.");
    console.println("    → Set manually: File → Properties → Advanced → Language → " + metadata.language);
}

// Configure initial view to show document title (not filename)
// NOTE: this.info.DisplayDocTitle requires save and reopen to take effect
console.println("\n  IMPORTANT: To display title instead of filename in title bar:");
console.println("    File → Properties → Initial View → Window Options → Show: Document Title");
console.println("    Then save and reopen the document.");

console.println("\n=== END DOCUMENT METADATA UPDATE ===");
```

#### Comprehensive Accessibility Remediation Script

Combines all accessibility fixes into a single console script for one-pass remediation:

```javascript
// ================================================
// Purpose: One-pass accessibility remediation — tooltips, required
//          marking, tab order, and metadata in a single script
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-01 through A11Y-06, §4.6 Accessibility Gap Detector
// ================================================

console.println("=== COMPREHENSIVE ACCESSIBILITY REMEDIATION ===");
console.println("Document: " + this.documentFileName + "\n");

var _report = { tooltips: 0, required: 0, tabOrder: 0, metadata: 0 };

// --- 1. TOOLTIPS ---
console.println("--- Step 1: Tooltip Generation ---");
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;
    if (!f.userName || f.userName.length === 0) {
        // Derive tooltip from field name (see humanize() in §6.4)
        var parts = fname.split(".");
        var tooltip = [];
        for (var p = 0; p < parts.length; p++) {
            var part = parts[p];
            if (/^\d+$/.test(part)) { tooltip.push(String(Number(part) + 1)); continue; }
            if (/^P\d+$/.test(part)) continue;
            tooltip.push(part.replace(/([a-z])([A-Z])/g, "$1 $2"));
        }
        f.userName = tooltip.join(" ");
        _report.tooltips++;
    }
}
console.println("  Tooltips added: " + _report.tooltips);

// --- 2. TAB ORDER ---
console.println("--- Step 2: Tab Order ---");
for (var pg = 0; pg < this.numPages; pg++) {
    try {
        this.setPageTabOrder(pg, "Structure");
        _report.tabOrder++;
    } catch (ex) {}
}
console.println("  Pages configured: " + _report.tabOrder);

// --- 3. DOCUMENT METADATA ---
console.println("--- Step 3: Document Metadata ---");
if (!this.info.Title || this.info.Title.length === 0) {
    // Derive title from filename
    var title = this.documentFileName.replace(/\.pdf$/i, "").replace(/[_-]/g, " ");
    this.info.Title = title;
    _report.metadata++;
    console.println("  Title set: " + title);
} else {
    console.println("  Title already set: " + this.info.Title);
}

try {
    if (!this.language || this.language.length === 0) {
        this.language = "EN-US";
        _report.metadata++;
        console.println("  Language set: EN-US");
    }
} catch (ex) {
    console.println("  Language: Set manually (File → Properties → Advanced)");
}

// --- 4. SUMMARY ---
console.println("\n--- Remediation Summary ---");
console.println("  Tooltips added:       " + _report.tooltips);
console.println("  Pages with tab order: " + _report.tabOrder + " / " + this.numPages);
console.println("  Metadata updates:     " + _report.metadata);
console.println("\n  Next steps:");
console.println("    1. Review generated tooltips for accuracy");
console.println("    2. Mark required fields (run required marking script)");
console.println("    3. Run Acrobat Accessibility Checker (Advanced → Accessibility → Full Check)");
console.println("    4. Test with NVDA or JAWS screen reader");

console.println("\n=== END ACCESSIBILITY REMEDIATION ===");
```

### 6.5 Modernization Checklist

> **Purpose**: Provide a phased, ordered modernization workflow for transforming legacy PDF forms into modern, accessible, maintainable Acrobat DC forms. Each phase builds on the previous one, with verification steps and before/after comparison format.

<!-- WHY: Modernization is a multi-step process where order matters.
     Deprecated API migration must happen before modularization (so the
     new shared functions use modern APIs). Field renaming must happen
     before script modularization (so extracted functions use the new
     names). Accessibility comes after renaming (so tooltips derive
     from the new hierarchical names). -->

#### Modernization Phases (Execute in Order)

```
Phase 1: Assessment        → Audit the current state (§4.1-§4.8)
Phase 2: Deprecated APIs   → Replace removed/deprecated APIs (§6.1)
Phase 3: Modularization    → Extract shared functions (§6.2)
Phase 4: Field Renaming    → Convert to hierarchical naming (§6.3)
Phase 5: Accessibility     → Add tooltips, tab order, metadata (§6.4)
Phase 6: Calc Order        → Verify and fix calculation order (§4.8)
Phase 7: Regression Test   → Run functional tests (§5.1-§5.2)
```

#### Phase 1: Assessment

**Goal**: Understand the current state of the form before making changes.

| Step | Action | Tool | Expected Output |
|------|--------|------|-----------------|
| 1.1 | Extract all scripts | §4.1 Script Extraction | Complete script inventory |
| 1.2 | Run deprecated API scan | §4.2 / §6.1 Migration Script | List of deprecated API usages |
| 1.3 | Run security scan | §4.3 Security Risk Scanner | Security findings with severity |
| 1.4 | Run event misuse scan | §4.4 Event Misuse Detector | Misplaced logic findings |
| 1.5 | Run performance scan | §4.5 Performance Anti-Patterns | Performance issue findings |
| 1.6 | Run accessibility scan | §4.6 Accessibility Gap Detector | Missing tooltips, tab order, etc. |
| 1.7 | Run code quality scan | §4.7 Code Quality Analyzer | Global vars, magic numbers, etc. |
| 1.8 | Run calc order audit | §4.8 Calc Order Auditor | Dependency map, circular refs |
| 1.9 | Run duplication scan | §6.2 Duplication Detector | Groups of duplicate scripts |
| 1.10 | Run rename analysis | §6.3 Rename Analyzer | Flat-to-hierarchical mapping proposal |

**Before/After Template**:
```
ASSESSMENT REPORT
=================
Document: [filename]
Date:     [yyyy-mm-dd]
Fields:   [count]
Scripts:  [count] (document-level: [n], field-level: [n], doc actions: [n])

Findings:
  Deprecated APIs:    [count] (Critical: [n], High: [n], Medium: [n], Low: [n])
  Security risks:     [count]
  Event misuse:       [count]
  Performance issues: [count]
  Accessibility gaps: [count]
  Code quality:       [count]
  Calc order issues:  [count]
  Duplicated scripts: [count] groups ([total] instances)
  Flat field names:   [count] candidates for renaming

Estimated effort: [Low/Medium/High]
```

#### Phase 2: Deprecated API Replacement

**Goal**: Replace all deprecated/removed APIs with modern equivalents before refactoring.

| Step | Action | Reference |
|------|--------|-----------|
| 2.1 | Run migration plan script | §6.1 Automated Migration Script |
| 2.2 | Replace each deprecated API per MIG-01 through MIG-09 | §6.1 Migration Reference |
| 2.3 | Remove dead code (references to eliminated features) | MIG-04, MIG-05, MIG-06 |
| 2.4 | Update folder-level script paths | MIG-08 |
| 2.5 | Add `setPersistent()` to global variables | MIG-09 |
| 2.6 | Test: verify no runtime errors from removed APIs | Console + form interaction |

**Before/After Example**:
```
BEFORE: var conn = ADBC.newConnection("myDSN", "user", "pass");
AFTER:  this.submitForm({cURL: "https://api.example.com/lookup", cSubmitAs: "XFDF"});

BEFORE: this.nocache = true;
AFTER:  [line removed — caching controlled by server HTTP headers]

BEFORE: app.execMenuItem("SaveAs");
AFTER:  mySaveAs(this, path);  // trustedFunction in folder-level script
```

#### Phase 3: Script Modularization

**Goal**: Extract duplicated inline scripts into shared document-level functions.

| Step | Action | Reference |
|------|--------|-----------|
| 3.1 | Run duplication analysis | §6.2 Duplication Detector |
| 3.2 | Create document-level script with shared functions | §6.2 Extraction Patterns |
| 3.3 | Replace inline scripts with one-liner calls | §6.2 One-Liner Replacement |
| 3.4 | Verify all field events still produce correct results | Manual test or §5.1 |
| 3.5 | Remove any remaining duplicated code | Review |

**Before/After Example**:
```
BEFORE (20 fields, each with 8-line Calculate script):
  var qty = this.getField("txtItem1Qty");
  var price = this.getField("txtItem1Price");
  if (!qty || !price) { event.value = ""; return; }
  var q = Number(qty.value) || 0;
  var p = Number(price.value) || 0;
  event.value = q * p;

AFTER (1 document-level function + 20 one-liners):
  Document-level: function CalcLineSubtotal(prefix) { ... }
  Each field:     event.value = CalcLineSubtotal.call(this, "Invoice.Line.0");
```

#### Phase 4: Field Renaming

**Goal**: Convert flat field names to hierarchical dot-notation.

| Step | Action | Reference |
|------|--------|-----------|
| 4.1 | Generate rename mapping | §6.3 Rename Mapping Generator |
| 4.2 | Review and adjust proposed names | Manual review |
| 4.3 | **BACKUP the PDF** | Save As → different filename |
| 4.4 | Run bulk rename script | §6.3 Bulk Rename Script |
| 4.5 | Update all script references | §6.3 Stale Reference Scanner |
| 4.6 | Update document-level function parameters | Manual |
| 4.7 | Handle Template.spawn field prefixes | §6.3 Template Spawn Handling |

**Before/After Example**:
```
BEFORE: txtCustomerName, txtItem1Qty, txtItem1Price, txtItem1Subtotal
AFTER:  Customer.Name, Invoice.Line.0.Qty, Invoice.Line.0.Price, Invoice.Line.0.Subtotal
```

#### Phase 5: Accessibility Remediation

**Goal**: Add all required accessibility attributes.

| Step | Action | Reference |
|------|--------|-----------|
| 5.1 | Run bulk tooltip generation | §6.4 Bulk Tooltip Generation |
| 5.2 | Review and refine generated tooltips | Manual review |
| 5.3 | Mark required fields | §6.4 Required Field Marking |
| 5.4 | Set tab order on all pages | §6.4 Tab Order Configuration |
| 5.5 | Set document metadata | §6.4 Document Metadata Script |
| 5.6 | Run Acrobat Accessibility Checker | Advanced → Accessibility → Full Check |
| 5.7 | Test with screen reader (NVDA/JAWS) | Manual testing |

**Before/After Example**:
```
BEFORE: Field "Invoice.Line.0.Qty" — no tooltip, no required indicator
AFTER:  Field "Invoice.Line.0.Qty" — tooltip: "Invoice Line 1 Quantity (Required)",
        required=true, fillColor=light red, tab order=Structure
```

#### Phase 6: Calculation Order Verification

**Goal**: Ensure calculation chain executes in the correct order after all changes.

| Step | Action | Reference |
|------|--------|-----------|
| 6.1 | Run calc order audit | §4.8 / §6.3 Post-Rename Calc Audit |
| 6.2 | Fix duplicate `calcOrderIndex` values | Set unique indices with gaps (10, 20, 30) |
| 6.3 | Verify dependency chain | Inputs calculated before outputs |
| 6.4 | Test with known values | Set inputs → calculateNow → check outputs |

#### Phase 7: Regression Testing

**Goal**: Verify all form functionality still works after modernization.

| Step | Action | Reference |
|------|--------|-----------|
| 7.1 | Generate functional tests | §5.1 Functional Test Generation |
| 7.2 | Generate edge case tests | §5.2 Edge Case Test Generation |
| 7.3 | Run all tests in Console | Copy/paste → Ctrl+J → Enter |
| 7.4 | Run performance benchmark | §5.3 Performance Benchmark |
| 7.5 | Fix any failing tests | Debug and correct |
| 7.6 | Run full audit again | §4.1-§4.8 (should show 0 findings) |

#### Modernization Summary Report Template

Generate this report after completing all phases:

```
MODERNIZATION REPORT
====================
Document: [filename]
Date:     [yyyy-mm-dd]

Phase 1 — Assessment:
  Total findings: [n] → [n] remaining after modernization

Phase 2 — Deprecated API Migration:
  APIs migrated: [n] / [n]
  Status: [COMPLETE / PARTIAL]

Phase 3 — Script Modularization:
  Functions extracted: [n]
  Inline scripts replaced: [n]
  Lines of code reduced: [n] → [n] (XX% reduction)
  Status: [COMPLETE / PARTIAL]

Phase 4 — Field Renaming:
  Fields renamed: [n] / [n]
  Stale references fixed: [n]
  Status: [COMPLETE / PARTIAL]

Phase 5 — Accessibility:
  Tooltips added: [n]
  Required fields marked: [n]
  Tab order set: [n] pages
  Document metadata: [set / missing]
  Status: [COMPLETE / PARTIAL]

Phase 6 — Calculation Order:
  Calc fields verified: [n]
  Order issues fixed: [n]
  Status: [COMPLETE / PARTIAL]

Phase 7 — Regression Testing:
  Tests run: [n]
  Tests passed: [n]
  Tests failed: [n]
  Performance: [<50ms / <200ms / >500ms flagged]
  Status: [PASS / FAIL]

Overall: [MODERNIZATION COMPLETE / NEEDS ATTENTION]
```

---

## 7. BEST PRACTICES CHECKLIST

> **69 items** across **8 categories**. Each item has a coded ID for precise citation in audit reports (§4), code reviews, and educational comments. When generating code, cite relevant IDs. When auditing, reference violated IDs.

### 7.1 Security (SEC-01 through SEC-10)

**SEC-01: Never hardcode credentials in document-level scripts**
- **Rationale**: PDF JavaScript is stored in plain text within the PDF — anyone who opens the file can read all scripts.
- **Good**: Store credentials in folder-level scripts or use HTTPS authentication
- **Bad**: `var apiKey = "sk-abc123def456";` in document-level script
- **Source**: Adobe Security Guide, Principle II

**SEC-02: Define trustedFunction only in folder-level scripts**
- **Rationale**: `app.trustedFunction` in document-level scripts is a privilege escalation vector — malicious PDFs could abuse it.
- **Good**: `app.trustedFunction(...)` in `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\myTrusted.js`
- **Bad**: `app.trustedFunction(...)` in Document JavaScript
- **Source**: Adobe SDK, Principle II

**SEC-03: Pair every beginPriv() with endPriv() in try/finally**
- **Rationale**: If an exception occurs between `beginPriv()` and `endPriv()`, the privileged context remains open.
- **Good**: `app.beginPriv(); try { ... } finally { app.endPriv(); }`
- **Bad**: `app.beginPriv(); doSomething(); app.endPriv();` (no try/finally)
- **Source**: Adobe SDK

**SEC-04: Use HTTPS for all form submission URLs**
- **Rationale**: HTTP transmits form data (including personal information) in cleartext, vulnerable to interception.
- **Good**: `this.submitForm({cURL: "https://example.com/submit"})`
- **Bad**: `this.submitForm({cURL: "http://example.com/submit"})`
- **Source**: OWASP, Principle II

**SEC-05: Validate URLs before passing to launchURL()**
- **Rationale**: If URL is derived from field input, users could be redirected to malicious sites.
- **Good**: Validate against an allowlist: `if (allowedDomains.indexOf(domain) >= 0) app.launchURL(url);`
- **Bad**: `app.launchURL(this.getField("URL").value);`
- **Source**: OWASP

**SEC-06: Never use eval() in form scripts**
- **Rationale**: `eval()` executes arbitrary code strings, enabling injection if input is user-controlled.
- **Good**: Use lookup tables, switch statements, or direct function calls
- **Bad**: `eval("this.getField('" + fieldName + "').value = " + newValue);`
- **Source**: CWE-95

**SEC-07: Handle NotAllowedError for security-restricted methods**
- **Rationale**: Security-restricted methods throw `NotAllowedError` when called from non-privileged contexts. Unhandled, this crashes the script.
- **Good**: `try { this.saveAs(...); } catch(e) { if (e.name === "NotAllowedError") app.alert("Save requires Acrobat Pro."); }`
- **Bad**: `this.saveAs(...)` without try/catch
- **Source**: Adobe SDK, Principle II

**SEC-08: Validate file paths as safe paths**
- **Rationale**: Unrestricted file paths could target system-critical directories.
- **Good**: Check path starts with user's documents folder; reject absolute system paths
- **Bad**: `app.openDoc("/etc/passwd")` or user-controlled path without validation
- **Source**: Adobe Security Guide

**SEC-09: Do not store sensitive data in global persistence**
- **Rationale**: `global.setPersistent` writes to JSCache directory on disk — accessible to all PDFs and visible to anyone with filesystem access.
- **Good**: Session-only variables in folder-level scripts; server-side token management
- **Bad**: `global.authToken = "bearer xyz"; global.setPersistent("authToken", true);`
- **Source**: Adobe SDK

**SEC-10: Remove debug output before deployment**
- **Rationale**: `console.println` statements may expose internal field names, calculation logic, and data values to anyone who opens the console.
- **Good**: Gate behind DEBUG flag: `if (DEBUG) console.println(...);` — set `DEBUG = false` before deploy
- **Bad**: `console.println("Password field value: " + f.value);` in production
- **Source**: Principle VIII

---

### 7.2 Performance (PERF-01 through PERF-10)

**PERF-01: Cache getField() references — never call inside loops**
- **Rationale**: `getField()` performs a field name lookup on each call. In loops, cache the reference.
- **Good**: `var f = this.getField("X"); for (...) { use f.value; }`
- **Bad**: `for (var i=0; i<100; i++) { this.getField("Line."+i+".Qty").value ... }`
- **Source**: Adobe Community, Principle IV

**PERF-02: Use this.delay = true for 5+ field updates**
- **Rationale**: Each property change triggers an immediate UI repaint. Delay batches all repaints into one.
- **Good**: `this.delay = true; try { /* updates */ } finally { this.delay = false; }`
- **Bad**: Updating 20 field colors individually without delay
- **Source**: Adobe SDK, Principle IV

**PERF-03: Suspend calculations during bulk value changes**
- **Rationale**: Each `field.value = x` triggers a full recalculation cycle. Setting 20 values triggers 20 cycles.
- **Good**: `this.calculate = false; try { /* set values */ } finally { this.calculate = true; this.calculateNow(); }`
- **Bad**: Setting 20 field values in a loop without suspending
- **Source**: Adobe Community

**PERF-04: Use master calculation pattern for 50+ calculated fields**
- **Rationale**: Each field with a Calculate event runs on every value change. Consolidating into 1-3 hub fields reduces overhead.
- **Good**: Single hub field with `MasterCalc.call(this)` and high `calcOrderIndex`
- **Bad**: 50 individual Calculate events each reading multiple fields
- **Source**: pdfscripting.com

**PERF-05: Never call calculateNow() inside a loop**
- **Rationale**: `calculateNow()` triggers a full recalculation. Inside a loop, this means n full cycles instead of 1.
- **Good**: Set all values first, then call `this.calculateNow()` once after the loop
- **Bad**: `for (...) { f.value = x; this.calculateNow(); }`
- **Source**: Adobe Community

**PERF-06: Avoid numFields/getNthFieldName in Calculate events**
- **Rationale**: Calculate fires for every field on every change. Iterating all fields inside Calculate creates O(n²) per edit.
- **Good**: Move iteration to document-level function called from MouseUp; cache field references
- **Bad**: `for (var i=0; i<this.numFields; i++) { ... }` inside a Calculate event
- **Source**: Adobe SDK

**PERF-07: Avoid app.setTimeOut polling loops**
- **Rationale**: Acrobat is single-threaded. Polling loops consume CPU continuously and block UI.
- **Good**: Event-driven patterns — Calculate for value changes, MouseUp for user actions
- **Bad**: `app.setTimeOut("checkStatus()", 500);` with recursive re-scheduling
- **Source**: Adobe Community

**PERF-08: Keep scripts under 32KB per field event**
- **Rationale**: Acrobat has a 32KB limit per script. Large scripts also parse slower on every event fire.
- **Good**: Extract logic to document-level functions; keep field events as short callers
- **Bad**: 20KB of inline logic in a single Calculate event
- **Source**: Adobe SDK

**PERF-09: Use AFSimple_Calculate for simple aggregations**
- **Rationale**: AFSimple_Calculate is a native built-in — faster than custom JavaScript loops for SUM/AVG/MIN/MAX.
- **Good**: `AFSimple_Calculate("SUM", ["Line.0.Total", "Line.1.Total", "Line.2.Total"])`
- **Bad**: Manual `for` loop summing the same fields
- **Source**: Adobe SDK, Principle V

**PERF-10: Minimize script in Keystroke events**
- **Rationale**: Keystroke fires on every key press. Heavy logic here causes typing lag.
- **Good**: Simple character filter (regex test on `event.change`) — move complex validation to Validate event
- **Bad**: Field iteration, getField loops, or calculations inside Keystroke
- **Source**: Adobe Community

---

### 7.3 Accessibility (A11Y-01 through A11Y-12)

**A11Y-01: Set userName (tooltip) on every visible form field**
- **Rationale**: Screen readers (JAWS, NVDA) announce the tooltip as the field label. Without it, the field is unlabeled.
- **Good**: `f.userName = "First Name";`
- **Bad**: Empty tooltip — screen reader announces raw field name
- **Source**: WCAG 1.3.1, 4.1.2; PDF/UA

**A11Y-02: Never convey information by color alone**
- **Rationale**: Users with color vision deficiency cannot distinguish color-only indicators.
- **Good**: Red background + "(required)" in tooltip + app.alert text
- **Bad**: Only setting `fillColor = color.red` to indicate error
- **Source**: WCAG 1.4.1

**A11Y-03: Mark required fields with both visual and text indicators**
- **Rationale**: Required fields need both a visual cue (color) AND a text cue (tooltip suffix, asterisk in label).
- **Good**: `f.fillColor = ["RGB",1,0.9,0.9]; f.userName = "Email Address (required)";`
- **Bad**: Only changing the background color
- **Source**: WCAG 3.3.2

**A11Y-04: Set document language**
- **Rationale**: Screen readers use the document language to determine pronunciation rules.
- **Good**: Set via File > Properties > Advanced > Language (e.g., "en-US")
- **Source**: WCAG 3.1.1; PDF/UA

**A11Y-05: Set document title and display in title bar**
- **Rationale**: Assistive technologies use the document title for identification, not the filename.
- **Good**: `this.info.Title = "Employee Expense Report Form";`
- **Source**: WCAG 2.4.2; PDF/UA

**A11Y-06: Use "Structure" tab order on all pages**
- **Rationale**: Keyboard navigation must follow logical reading order, not visual layout (row/column).
- **Good**: `this.setPageTabOrder(pageNum, "structure");`
- **Bad**: Default "Unspecified" or "Row Order" tab order
- **Source**: WCAG 2.4.3; PDF/UA

**A11Y-07: Provide descriptive export values for radio buttons**
- **Rationale**: Export values are submitted with form data. "Choice1"/"Choice2" is meaningless; "Yes"/"No"/"Maybe" is clear.
- **Good**: Export values: "Full-time", "Part-time", "Contractor"
- **Bad**: Export values: "Choice1", "Choice2", "Choice3"
- **Source**: PDF/UA

**A11Y-08: Provide descriptive export values for checkboxes**
- **Rationale**: Default "Yes" export value gives no context in exported data.
- **Good**: Export value: "AcceptTerms" for a terms checkbox
- **Source**: PDF/UA

**A11Y-09: Pair error alerts with field identification**
- **Rationale**: "Invalid input" alone doesn't help — include which field and what's expected.
- **Good**: `app.alert("Email Address: Please enter a valid email (e.g., user@example.com).");`
- **Bad**: `app.alert("Error!");`
- **Source**: WCAG 3.3.1, 3.3.3

**A11Y-10: Maintain 4.5:1 contrast ratio for text**
- **Rationale**: WCAG AA requires minimum 4.5:1 contrast for normal text, 3:1 for large text.
- **Good**: Dark text on light background (`color.black` on `color.white`)
- **Bad**: Light gray text on white background
- **Source**: WCAG 1.4.3

**A11Y-11: Use structured tag tree for complex forms**
- **Rationale**: Screen readers need the tag tree to understand form structure (sections, tables, labels).
- **Good**: Tag each field with its label in the Tags panel
- **Source**: WCAG 1.3.1; PDF/UA

**A11Y-12: Provide clear instructions before complex form sections**
- **Rationale**: Users need to understand what information is required before encountering the fields.
- **Good**: Static text: "Enter your employment history below. All fields marked * are required."
- **Source**: WCAG 3.3.2

---

### 7.4 Code Quality (CODE-01 through CODE-08)

**CODE-01: Declare all variables with var, const, or let**
- **Rationale**: Undeclared variables leak to the global scope, causing cross-script collisions.
- **Good**: `var total = 0;` or `const TAX_RATE = 0.1;`
- **Bad**: `total = 0;` (implicit global)
- **Source**: Principle VIII

**CODE-02: Use named constants for display property**
- **Rationale**: `display.visible`, `display.hidden`, `display.noPrint`, `display.noView` are self-documenting.
- **Good**: `f.display = display.hidden;`
- **Bad**: `f.display = 1;`
- **Source**: Principle IV

**CODE-03: Use color.equal() for color comparison**
- **Rationale**: Colors are arrays — `==` compares references, not values. Two identical RGB arrays will fail `==`.
- **Good**: `if (color.equal(f.fillColor, color.red)) { ... }`
- **Bad**: `if (f.fillColor == color.red) { ... }`
- **Source**: Principle VI

**CODE-04: Use resetForm() with field name array**
- **Rationale**: `resetForm()` without arguments resets the entire form, potentially wiping user data.
- **Good**: `this.resetForm(["Section.Field1", "Section.Field2"]);`
- **Bad**: `this.resetForm();`
- **Source**: Principle IV

**CODE-05: Extract duplicated logic to document-level functions**
- **Rationale**: Copy-pasted logic across fields is a maintenance nightmare — fixing a bug requires editing every copy.
- **Good**: Document-level `function calcLineTotal(lineNum) { ... }` called from each field
- **Bad**: Same 20-line calculation pasted into 15 field events
- **Source**: Principle VIII

**CODE-06: Add comment headers to document-level scripts**
- **Rationale**: Document-level scripts can accumulate — headers identify purpose, author, and dependencies.
- **Good**: `// Purpose: Calculate all line item totals and grand total\n// Dependencies: None\n// Fields affected: Line.*.Total, Subtotal, Tax, GrandTotal`
- **Source**: Principle VIII

**CODE-07: Use hierarchical field naming**
- **Rationale**: Hierarchical names (`Order.Line.0.Qty`) enable `getField("Order.Line.0.*")` and `getArray()` for bulk operations.
- **Good**: `Order.Line.0.Qty`, `Order.Line.0.Price`, `Order.Line.0.Total`
- **Bad**: `txtItem1Qty`, `txtItem1Price`, `txtItem1Total`
- **Source**: Principle IV

**CODE-08: Use strict equality (===) for value comparison**
- **Rationale**: `==` performs type coercion, leading to unexpected matches (`"0" == false` is `true`).
- **Good**: `if (f.value === "Yes") { ... }`
- **Bad**: `if (f.value == "Yes") { ... }` (may match unexpected values)
- **Source**: ES best practices

---

### 7.5 Field Naming (NAME-01 through NAME-07)

**NAME-01: Use dot notation for hierarchy**
- **Rationale**: Dots create parent-child relationships enabling `getField("Parent.*")` and `getArray()`.
- **Good**: `Person.FirstName`, `Person.LastName`, `Person.Email`
- **Bad**: `txtPersonFirstName`, `PersonFirstName`
- **Source**: Adobe SDK, Principle IV

**NAME-02: Use numeric indices for repeating items**
- **Rationale**: Consistent numeric indices enable loop-based processing: `"Line." + i + ".Qty"`.
- **Good**: `Order.Line.0.Qty`, `Order.Line.1.Qty`, `Order.Line.2.Qty`
- **Bad**: `Order.LineA.Qty`, `Order.LineB.Qty`
- **Source**: Adobe SDK

**NAME-03: Avoid spaces and special characters in field names**
- **Rationale**: Spaces require quoted access and break some API calls. Special chars may cause parsing issues.
- **Good**: `Customer.PhoneNumber`
- **Bad**: `Customer Phone Number`, `Customer/Phone#`
- **Source**: Adobe SDK

**NAME-04: Use PascalCase for name segments**
- **Rationale**: Consistent casing improves readability and prevents case-sensitivity issues.
- **Good**: `Person.FirstName`, `Order.TotalAmount`
- **Bad**: `person.firstname`, `Person.first_name`
- **Source**: Convention

**NAME-05: Group related fields under a common parent**
- **Rationale**: Enables bulk operations: `this.getField("Address").getArray()` returns all Address subfields.
- **Good**: `Address.Street`, `Address.City`, `Address.State`, `Address.Zip`
- **Bad**: `Street`, `City`, `State`, `Zip` (flat, ungrouped)
- **Source**: Adobe SDK, Principle IV

**NAME-06: Prefix template-spawned fields with page indicator**
- **Rationale**: Template.spawn with `bRename=true` prefixes fields with `P<pageNum>.` — code must handle this.
- **Good**: Access spawned field: `this.getField("P2.Line.0.Qty")`
- **Bad**: Assuming spawned fields keep original names: `this.getField("Line.0.Qty")` (wrong on page 2)
- **Source**: Adobe SDK

**NAME-07: Reserve consistent names for common form elements**
- **Rationale**: Standardized names across forms enable reusable scripts and consistent audit patterns.
- **Good**: `Submit.Button`, `Reset.Button`, `Print.Button`, `Subtotal`, `Tax`, `GrandTotal`
- **Source**: Convention

---

### 7.6 Event Architecture (EVT-01 through EVT-07)

**EVT-01: Place calculations in Calculate event only**
- **Rationale**: Calculate fires automatically on any form change. MouseUp only fires on click — calculations miss tab/paste changes.
- **Good**: Calculate event: `event.value = Number(qty.value) * Number(price.value);`
- **Bad**: MouseUp: `this.getField("Total").value = qty * price;`
- **Source**: Principle III, §4.4

**EVT-02: Place validation in Validate event (field-level) or MouseUp (form-level)**
- **Rationale**: Validate fires after field loses focus — appropriate for single-field validation. Form-wide validation belongs in a Submit button's MouseUp.
- **Good**: Validate event: `if (event.value < 0) { event.rc = false; app.alert("Must be positive."); }`
- **Bad**: Calculate event: `if (f.value < 0) app.alert("Error");`
- **Source**: Principle III

**EVT-03: Never use app.alert() in Calculate events**
- **Rationale**: Calculate fires on every form change. Blocking dialogs in Calculate make the form unusable.
- **Good**: Use `event.rc = false` in Validate, or visual feedback (fillColor) in Calculate
- **Bad**: `app.alert("Invalid!")` inside Calculate
- **Source**: Principle III, §4.4

**EVT-04: Use Format event for display transformation only**
- **Rationale**: Format transforms the display value (`event.value`) without changing the underlying stored value.
- **Good**: Format: `event.value = util.printf("$%,0.2f", event.value);`
- **Bad**: Format: `this.getField("Other").value = event.value;` (side effect)
- **Source**: Principle III

**EVT-05: Always check event.willCommit in Keystroke events**
- **Rationale**: Keystroke fires per-key AND on commit (Tab/Enter). Without branching, per-key logic runs at commit or commit logic runs per-key.
- **Good**: `if (event.willCommit) { /* commit validation */ } else { /* per-key filter */ }`
- **Bad**: Keystroke without any `event.willCommit` check
- **Source**: Principle III, §3.1

**EVT-06: Do not set other field values inside Calculate**
- **Rationale**: Setting `fieldB.value` inside `fieldA`'s Calculate triggers a recalculation cascade. Use `event.value` for the field's OWN value only.
- **Good**: `event.value = Number(a.value) + Number(b.value);`
- **Bad**: `this.getField("Other").value = event.value * 2;` inside Calculate
- **Source**: Principle III, §4.4

**EVT-07: Do not place format logic in Keystroke event**
- **Rationale**: Keystroke fires per-keypress. Formatting mid-input causes cursor jumps and mangled text.
- **Good**: Format event: `AFNumber_Format(2, 2, 0, 0, "", false);`
- **Bad**: Keystroke: `event.value = util.printf("$%,0.2f", Number(event.value));`
- **Source**: Principle III

---

### 7.7 Error Handling (ERR-01 through ERR-07)

**ERR-01: Null-check every getField() call**
- **Rationale**: `getField()` returns `null` if the field doesn't exist. Accessing properties on `null` crashes the script.
- **Good**: `var f = this.getField("X"); if (f) { f.value = "test"; }`
- **Bad**: `this.getField("X").value = "test";`
- **Source**: Principle IV

**ERR-02: Wrap complex operations in try/catch**
- **Rationale**: Unhandled exceptions crash the script silently. try/catch enables logging and graceful degradation.
- **Good**: `try { /* complex op */ } catch(e) { console.println("Error: " + e.message); }`
- **Bad**: Multi-step operation without any error handling
- **Source**: Principle VIII

**ERR-03: Include error details in catch blocks**
- **Rationale**: `e.message`, `e.fileName`, `e.lineNumber` help identify the exact failure point.
- **Good**: `catch(e) { console.println("Error in " + e.fileName + ":" + e.lineNumber + " — " + e.message); }`
- **Bad**: `catch(e) { /* silently ignore */ }`
- **Source**: Principle VIII

**ERR-04: Use try/finally to restore this.delay**
- **Rationale**: If an exception occurs while `this.delay = true`, the UI never repaints until the next `delay = false`.
- **Good**: `this.delay = true; try { /* updates */ } finally { this.delay = false; }`
- **Bad**: `this.delay = true; /* updates */ this.delay = false;` (exception skips restoration)
- **Source**: Principle IV

**ERR-05: Handle NaN from Number() coercion**
- **Rationale**: `Number("")` returns `0`, but `Number("abc")` returns `NaN`. NaN propagates through all arithmetic.
- **Good**: `var n = Number(f.value); if (isNaN(n)) n = 0;`
- **Bad**: `var total = Number(a.value) + Number(b.value);` (NaN if either is non-numeric)
- **Source**: §3.2

**ERR-06: Validate util.scand() return before using result**
- **Rationale**: `util.scand()` returns `null` for invalid date strings. Using null as a Date crashes.
- **Good**: `var d = util.scand("yyyy-mm-dd", val); if (d !== null) { /* use d */ }`
- **Bad**: `var days = util.scand("yyyy-mm-dd", val).getTime();`
- **Source**: Principle V

**ERR-07: Provide user-friendly error messages**
- **Rationale**: Technical error messages confuse end users. Alert messages should explain what's wrong and how to fix it.
- **Good**: `app.alert("Please enter a valid date in YYYY-MM-DD format (e.g., 2026-01-15).");`
- **Bad**: `app.alert("TypeError: Cannot read property 'getTime' of null");`
- **Source**: WCAG 3.3.1

---

### 7.8 Cross-Viewer Compatibility (COMPAT-01 through COMPAT-08)

**COMPAT-01: Check app.viewerType before Pro-only features**
- **Rationale**: "Exchange" = Acrobat Pro/Standard; "Reader" = Adobe Reader. Pro-only calls crash in Reader.
- **Good**: `if (app.viewerType === "Exchange") { this.addField(...); } else { app.alert("Requires Acrobat Pro."); }`
- **Bad**: `this.addField(...)` without viewer check
- **Source**: Principle VII

**COMPAT-02: Use submitForm/mailForm for Reader-compatible submission**
- **Rationale**: `submitForm()` and `mailForm()` work in Reader without special rights. `exportAsFDF` does not.
- **Good**: `this.submitForm({cURL: "https://...", cSubmitAs: "XFDF"});`
- **Bad**: `this.exportAsFDF(...)` in a form distributed to Reader users
- **Source**: Principle VII

**COMPAT-03: Provide fallbacks for Reader-restricted operations**
- **Rationale**: When a Pro-only feature is needed, provide an alternative workflow for Reader users.
- **Good**: `if (app.viewerType === "Reader") { this.mailDoc(true); } else { this.saveAs(...); }`
- **Bad**: No fallback — Reader users get a cryptic error
- **Source**: Principle VII

**COMPAT-04: Check app.viewerVersion for version-specific APIs**
- **Rationale**: Newer APIs may not exist in older Acrobat versions. Version check prevents undefined method errors.
- **Good**: `if (typeof app.formsVersion !== "undefined" && app.formsVersion >= 8.0) { /* DC feature */ }`
- **Bad**: Calling DC-only methods without version check
- **Source**: Principle VII

**COMPAT-05: Use ES5 features only for DC; ES3 for XI compatibility**
- **Rationale**: Acrobat DC supports ES5 (`forEach`, `const`, `let`). XI supports ES3 only (`var`, `for` loops).
- **Good**: DC: `fields.forEach(function(f) { ... });` — XI: `for (var i=0; i<fields.length; i++) { ... }`
- **Bad**: Using `forEach` in a form targeting Acrobat XI
- **Source**: Research R2, R10

**COMPAT-06: Never use arrow functions in Acrobat JavaScript**
- **Rationale**: Arrow functions capture `this` from the lexical scope, which may not be the Doc object in Acrobat's event model.
- **Good**: `function(e) { return e.value; }` or `fields.map(function(f) { return f.value; })`
- **Bad**: `fields.map(f => f.value)` (unreliable `this` binding)
- **Source**: Research R10

**COMPAT-07: Use string arguments for app.setTimeOut**
- **Rationale**: `app.setTimeOut` in Acrobat requires a string argument (code to eval), NOT a function reference.
- **Good**: `app.setTimeOut("myFunction();", 1000);`
- **Bad**: `app.setTimeOut(myFunction, 1000);` (may not work in all versions)
- **Source**: Adobe SDK

**COMPAT-08: Test in both Acrobat Pro DC and Adobe Reader DC**
- **Rationale**: Scripts may work in Pro but fail in Reader due to privilege restrictions, missing APIs, or different behavior.
- **Good**: Test in both viewers before distribution; document which features require Pro
- **Source**: Principle VII

---

## 8. RULES & CONSTRAINTS

This section governs ALL skill output. Every code block, audit finding, test scaffold, and explanation MUST satisfy these rules.

### 8.1 Constitutional Principles

#### I. AcroForms-First (NON-NEGOTIABLE)
- MUST NOT generate XFA markup or `xfa.resolveNode()` / `xfa.*` calls
- MUST use `this.getField()`, `Field.value`, `event.*`, and standard Acrobat JS API exclusively
- MUST target Acrobat DC / Reader DC (JS >= 8.0) by default
- MUST use `Template.spawn()` or show/hide patterns for dynamic content — never XFA

#### II. Security-Aware Scripting
- MUST wrap restricted ops (`saveAs`, `exportAsFDF`, `mailDoc` without UI) in `app.trustedFunction`
- MUST pair every `beginPriv()` with `endPriv()` including error paths
- MUST NOT hardcode credentials in document/field scripts
- MUST document privilege level in every script header
- MUST handle `NotAllowedError` for all restricted method calls

#### III. Event-Driven Architecture
- MUST NOT place calculations in MouseUp (use Calculate event)
- MUST NOT place validation in Calculate (use Validate event)
- MUST check `event.willCommit` in Keystroke events
- MUST use `AFSimple_Calculate` for simple aggregations
- MUST use `this.calculateNow()` for programmatic recalculation

#### IV. Field Manipulation Patterns
- MUST null-check every `this.getField()` result
- MUST use `this.delay = true/false` for batch updates (5+ fields)
- MUST cache field references accessed multiple times
- MUST use `display.visible`/`display.hidden` constants, not raw integers
- MUST use `this.resetForm(["field1","field2"])`, never without arguments

#### V. Formatting Utilities
- MUST use `util.scand`/`util.printd` for dates, `util.printf` for currency, `util.printx` for masks
- MUST handle `null` return from `util.scand`
- MUST use `AFNumber_Keystroke`/`AFDate_KeystrokeEx` for input filtering

#### VI. Color Consistency
- MUST define project colors as named constants in document-level scripts
- MUST use `color.equal(a, b)` for comparison — NEVER `==`
- MUST apply visual states consistently across all fields

#### VII. Reader Compatibility
- MUST check `app.viewerType` before Pro-only features
- MUST provide `app.alert` fallback when feature is unavailable in Reader
- MUST use `submitForm`/`mailForm` for Reader-compatible submission

#### VIII. Debugging & Maintainability
- MUST gate debug output behind `var DEBUG = false;`
- MUST use `try/catch` with `e.message`, `e.fileName`, `e.lineNumber`
- MUST place reusable functions in document-level scripts with PascalCase names
- MUST add comment header to every document-level script

### 8.2 Generated Code Quality Standards

**Mandatory checks (MUST) — applied to EVERY code block:**

1. **Null-check every `getField()`** — `var f = this.getField("X"); if (f) { ... }`
2. **`Number()` coercion** — `field.value` is always string; convert before arithmetic
3. **`try/catch`** for complex and privileged operations
4. **Named display constants** — `display.hidden` not `1`
5. **`color.equal()`** for color comparison — never `==`
6. **Reader compatibility check** before any restricted API call
7. **Educational comments** explaining WHY, not just WHAT
8. **Privilege level** documented in comment header
9. **Performance patterns** — `delay`, cached refs, `AFSimple_Calculate`
10. **Accessibility** — `userName` on every field; color + text for feedback

**Prohibited patterns (MUST NOT):**
- Arrow functions `=>` (unreliable `this` binding in Acrobat)
- Template literals `` ` `` (not supported)
- `class`, `Promise`, `async/await`, destructuring, `Symbol` (ES6+ not supported)
- `this.resetForm()` without field array
- `app.setTimeOut` with function reference (must use string)
- `field.display = 0` (use `display.visible`)
- Any `xfa.*` reference

### 8.3 Output Format Specifications

#### Comment Header Template (REQUIRED)

```javascript
/**
 * PURPOSE:      [What and why]
 * EVENT:        [Calculate | Validate | Keystroke | Format | MouseUp | Document-level | Folder-level]
 * PLACEMENT:    [Field "X.Y.Z" > Properties > Calculate | Document JavaScripts > "Name" | Folder-level path]
 * PRIVILEGE:    [Non-privileged | Privileged — requires app.trustedFunction]
 * DEPENDENCIES: [List of required functions/fields, or "None"]
 * VERSION:      [Acrobat DC (ES5) | Acrobat XI (ES3)]
 */
```

#### Placement Instructions

Every code block MUST include placement instructions specifying where to paste the script in Acrobat's UI.

#### Language Requirement

All comments, alerts, reports, and explanations MUST be in English.

#### Default Locale

| Setting | Default | Rationale |
|---------|---------|-----------|
| Date format | `yyyy-mm-dd` | ISO 8601 |
| `sepStyle` | `2` | International (no thousands sep, period decimal) |
| Currency | `""` (none) | No regional assumption |
| `negStyle` | `0` | Minus sign prefix |

#### ES Version Targeting

| Target | Default? | Permitted | Prohibited |
|--------|----------|-----------|------------|
| **Acrobat DC (ES5)** | YES | `const`, `let`, `forEach`, `map`, `filter`, `Array.isArray` | Arrow functions, template literals, `class`, `Promise`, destructuring |
| **Acrobat XI (ES3)** | On request | `var`, `for` loops, `function` only | All ES5+ features above |

**Rule Precedence**: Constitutional Principles (8.1) are supreme and non-negotiable. Code Quality Standards (8.2) cannot be overridden. Output Format (8.3) may be adjusted at user's explicit request.
