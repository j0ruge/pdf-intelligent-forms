> Reference: pdf-forms → generate/validation.md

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

