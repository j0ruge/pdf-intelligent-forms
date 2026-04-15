> Reference: pdf-forms → test/edge-cases.md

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

