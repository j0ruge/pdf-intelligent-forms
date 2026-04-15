> Reference: pdf-forms → generate/formatting.md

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

