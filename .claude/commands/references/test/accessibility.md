> Reference: pdf-forms → test/accessibility.md

### 5.4 Accessibility Audit

This audit script checks all form fields for common accessibility issues. It runs in the Console and produces a structured report with specific field names, issue descriptions, and remediation steps.

```javascript
// === Accessibility Audit Script ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Identify accessibility gaps in the PDF form — missing tooltips,
// poor export values, missing document metadata, and other issues that
// affect screen reader users and assistive technology.
//
// STANDARDS REFERENCED: WCAG 2.1 AA, PDF/UA (ISO 14289-1)
// BEST PRACTICE IDS: A11Y-01 through A11Y-12

console.println("=== ACCESSIBILITY AUDIT ===");
console.println("");

var issues = [];
var warnings = [];
var totalFields = this.numFields;
var fieldsChecked = 0;

// ----------------------------------------------------------
// CHECK 1: Document Language (A11Y-04)
// WHY: Screen readers need the document language to select the
// correct pronunciation engine. Without it, text may be read
// with the wrong accent or garbled entirely.
// ----------------------------------------------------------
console.println("--- Document Metadata ---");

var docLang = "";
try { docLang = this.info.Language || ""; } catch (e) { /* ignore */ }
if (!docLang || docLang === "") {
    issues.push("A11Y-04: Document language is not set. "
        + "Set via File > Properties > Advanced > Language.");
    console.println("  FAIL: Document language not set");
} else {
    console.println("  PASS: Document language = \"" + docLang + "\"");
}

// ----------------------------------------------------------
// CHECK 2: Document Title (A11Y-05)
// WHY: Screen readers announce the document title when the PDF
// is opened. Without a title, the user hears only the filename.
// ----------------------------------------------------------
var docTitle = "";
try { docTitle = this.info.Title || ""; } catch (e) { /* ignore */ }
if (!docTitle || docTitle === "") {
    issues.push("A11Y-05: Document title is not set. "
        + "Set via File > Properties > Description > Title.");
    console.println("  FAIL: Document title not set");
} else {
    console.println("  PASS: Document title = \"" + docTitle + "\"");
}

console.println("");

// ----------------------------------------------------------
// CHECK 3: Field Tooltips / userName (A11Y-01)
// WHY: The userName property is read aloud by screen readers as
// the field's accessible label. Without it, the screen reader
// falls back to the field name, which may be cryptic
// (e.g., "Text23" instead of "Enter your email address").
// ----------------------------------------------------------
console.println("--- Field Tooltips (userName) ---");

var missingTooltips = [];
for (var i = 0; i < totalFields; i++) {
    var name = this.getNthFieldName(i);
    var f = this.getField(name);
    if (!f) { continue; }
    fieldsChecked++;

    var tooltip = f.userName || "";
    if (tooltip === "" || tooltip === name) {
        // WHY: A tooltip that just repeats the field name provides no
        // additional information to screen reader users.
        missingTooltips.push(name + " [" + f.type + "]");
    }
}

if (missingTooltips.length === 0) {
    console.println("  PASS: All " + fieldsChecked
        + " fields have descriptive tooltips");
} else {
    issues.push("A11Y-01: " + missingTooltips.length
        + " field(s) missing descriptive tooltip (userName).");
    console.println("  FAIL: " + missingTooltips.length
        + " field(s) missing tooltip:");
    for (var m = 0; m < missingTooltips.length; m++) {
        console.println("    - " + missingTooltips[m]);
    }
}

console.println("");

// ----------------------------------------------------------
// CHECK 4: Checkbox/Radio Export Values (A11Y-07, A11Y-08)
// WHY: Default export values ("Yes"/"Off" for checkboxes,
// generic values for radios) provide no semantic meaning when
// form data is submitted. Screen readers may also announce
// the export value, so descriptive values improve usability.
// ----------------------------------------------------------
console.println("--- Checkbox/Radio Export Values ---");

var poorExportValues = [];
for (var i2 = 0; i2 < totalFields; i2++) {
    var name2 = this.getNthFieldName(i2);
    var f2 = this.getField(name2);
    if (!f2) { continue; }

    if (f2.type === "checkbox") {
        // WHY: The default export value for a new checkbox is "Yes",
        // which is meaningless in a multi-checkbox form.
        var exportVal = "";
        try { exportVal = f2.exportValues ? f2.exportValues[0] : ""; }
        catch (e) { exportVal = ""; }
        if (exportVal === "Yes" || exportVal === "" || exportVal === "Off") {
            poorExportValues.push(name2 + " (checkbox, export=\""
                + exportVal + "\")");
        }
    }

    if (f2.type === "radiobutton") {
        // WHY: Radio buttons in a group should each have a unique,
        // descriptive export value that identifies the choice.
        var widgets = f2.getArray();
        for (var w = 0; w < widgets.length; w++) {
            var rVal = "";
            try { rVal = widgets[w].exportValues ? widgets[w].exportValues[0] : ""; }
            catch (e2) { rVal = ""; }
            if (rVal === "" || rVal === "Off" || rVal === "Choice" + (w + 1)) {
                poorExportValues.push(name2 + " widget[" + w
                    + "] (radio, export=\"" + rVal + "\")");
            }
        }
    }
}

if (poorExportValues.length === 0) {
    console.println("  PASS: All checkboxes/radios have descriptive export values");
} else {
    warnings.push("A11Y-07/A11Y-08: " + poorExportValues.length
        + " checkbox/radio(s) with generic export values.");
    console.println("  WARN: " + poorExportValues.length
        + " checkbox/radio(s) with generic export values:");
    for (var p = 0; p < poorExportValues.length; p++) {
        console.println("    - " + poorExportValues[p]);
    }
}

console.println("");

// ----------------------------------------------------------
// CHECK 5: Required Field Indicators (A11Y-03)
// WHY: Users (especially screen reader users) need to know which
// fields are required BEFORE attempting to submit. The field.required
// property enables Acrobat to announce "required" to assistive tech.
// ----------------------------------------------------------
console.println("--- Required Field Indicators ---");

var requiredFields = [];
var requiredNoTooltipHint = [];
for (var i3 = 0; i3 < totalFields; i3++) {
    var name3 = this.getNthFieldName(i3);
    var f3 = this.getField(name3);
    if (!f3) { continue; }

    if (f3.required) {
        requiredFields.push(name3);
        // Check if the tooltip mentions "required"
        var tt = (f3.userName || "").toLowerCase();
        if (tt.indexOf("required") === -1 && tt.indexOf("*") === -1
            && tt.indexOf("mandatory") === -1) {
            requiredNoTooltipHint.push(name3);
        }
    }
}

console.println("  Required fields found: " + requiredFields.length);
if (requiredNoTooltipHint.length > 0) {
    warnings.push("A11Y-03: " + requiredNoTooltipHint.length
        + " required field(s) lack 'required' hint in tooltip.");
    console.println("  WARN: " + requiredNoTooltipHint.length
        + " required field(s) do not mention 'required' in tooltip:");
    for (var r = 0; r < requiredNoTooltipHint.length; r++) {
        console.println("    - " + requiredNoTooltipHint[r]);
    }
} else if (requiredFields.length > 0) {
    console.println("  PASS: All required fields mention 'required' in tooltip");
} else {
    warnings.push("A11Y-03: No fields have required=true. "
        + "Verify this is intentional.");
    console.println("  WARN: No required fields found — verify this is intentional");
}

console.println("");

// ----------------------------------------------------------
// CHECK 6: Tab Order (A11Y-06)
// WHY: A logical tab order ensures keyboard-only users and screen
// reader users encounter fields in the expected reading order.
// Acrobat supports "Row Order", "Column Order", "Structure" (best),
// or "Unspecified" (worst). We check via page-level tab order.
// Note: Tab order per page is set via page properties, which is not
// directly readable via JavaScript. We report field page distribution
// as guidance instead.
// ----------------------------------------------------------
console.println("--- Tab Order (Field Distribution by Page) ---");

var pageFieldCount = {};
for (var i4 = 0; i4 < totalFields; i4++) {
    var name4 = this.getNthFieldName(i4);
    var f4 = this.getField(name4);
    if (!f4) { continue; }

    var pg = f4.page;
    // WHY: Multi-widget fields (radio groups) can have page as an array
    if (typeof pg === "object") { pg = pg[0]; }
    if (!pageFieldCount[pg]) { pageFieldCount[pg] = 0; }
    pageFieldCount[pg]++;
}

for (var pgNum in pageFieldCount) {
    if (pageFieldCount.hasOwnProperty(pgNum)) {
        console.println("  Page " + pgNum + ": "
            + pageFieldCount[pgNum] + " field(s)");
    }
}
console.println("  NOTE: Verify tab order is set to 'Structure' on each page");
console.println("  (Page Properties > Tab Order > Use Document Structure)");

console.println("");

// ----------------------------------------------------------
// SUMMARY
// ----------------------------------------------------------
console.println("========================================");
console.println("  ACCESSIBILITY AUDIT SUMMARY");
console.println("========================================");
console.println("  Fields checked:  " + fieldsChecked);
console.println("  Issues (FAIL):   " + issues.length);
console.println("  Warnings (WARN): " + warnings.length);
console.println("");

if (issues.length > 0) {
    console.println("  ISSUES:");
    for (var ii = 0; ii < issues.length; ii++) {
        console.println("    " + (ii + 1) + ". " + issues[ii]);
    }
    console.println("");
}

if (warnings.length > 0) {
    console.println("  WARNINGS:");
    for (var ww = 0; ww < warnings.length; ww++) {
        console.println("    " + (ww + 1) + ". " + warnings[ww]);
    }
    console.println("");
}

if (issues.length === 0 && warnings.length === 0) {
    console.println("  All accessibility checks passed.");
}

console.println("");
console.println("  NEXT STEPS:");
console.println("  - Run Acrobat Pro Accessibility Checker (Advanced > Accessibility > Full Check)");
console.println("  - Test with a screen reader (NVDA is free)");
console.println("  - Validate with PAC (PDF Accessibility Checker)");
console.println("========================================");
```

