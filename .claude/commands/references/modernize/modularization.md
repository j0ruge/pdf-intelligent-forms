> Reference: pdf-forms → modernize/modularization.md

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

