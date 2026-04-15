> Reference: pdf-forms → modernize/field-renaming.md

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

