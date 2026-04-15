> Reference: pdf-forms → knowledge/platform.md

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

