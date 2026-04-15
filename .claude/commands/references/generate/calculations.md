> Reference: pdf-forms → generate/calculations.md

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

