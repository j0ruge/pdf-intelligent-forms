> Reference: pdf-forms → generate/visuals.md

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

