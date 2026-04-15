> Reference: pdf-forms → test/functional.md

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

