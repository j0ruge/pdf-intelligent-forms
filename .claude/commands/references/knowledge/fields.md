> Reference: pdf-forms → knowledge/fields.md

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

