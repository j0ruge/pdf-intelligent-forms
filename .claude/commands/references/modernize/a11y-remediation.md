> Reference: pdf-forms → modernize/a11y-remediation.md

### 6.4 Accessibility Remediation

> **Purpose**: Generate scripts that bulk-add accessibility attributes to existing forms — tooltips (userName), tab order, required field indicators, and document metadata. These are the most common accessibility gaps found by the audit engine (§4.6).

<!-- WHY: Most legacy forms have zero accessibility attributes — no tooltips,
     no tab order, no required field indicators, no document metadata.
     Adding these manually in Acrobat Pro's field properties UI is tedious
     for forms with 50+ fields. These scripts automate the remediation. -->

#### Bulk Tooltip Generation

Tooltips (`userName` property) are the most critical accessibility attribute — screen readers announce the tooltip text when a user tabs into a field. This script derives readable tooltips from field names by splitting CamelCase and dot-notation into human-readable phrases.

```javascript
// ================================================
// Purpose: Auto-generate tooltips for all fields missing userName
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-01 (every field must have a tooltip)
// ================================================

// WHY (A11Y-01): Screen readers (JAWS, NVDA) announce the userName
// property when a user tabs into a field. Without it, the screen reader
// falls back to the raw field name, which is often cryptic
// (e.g., "Invoice.Line.0.Qty" instead of "Invoice Line 1 Quantity").

function humanize(fieldName) {
    // Split on dots, handle indices, expand abbreviations
    var parts = fieldName.split(".");
    var result = [];

    var abbreviations = {
        "Qty": "Quantity",
        "Desc": "Description",
        "Amt": "Amount",
        "Addr": "Address",
        "Tel": "Telephone",
        "Num": "Number",
        "Org": "Organization",
        "Dept": "Department",
        "Mgr": "Manager",
        "Pmt": "Payment",
        "Acct": "Account",
        "Ref": "Reference",
        "Dt": "Date",
        "DOB": "Date of Birth",
        "SSN": "Social Security Number",
        "ID": "Identification",
        "Info": "Information",
        "Subj": "Subject",
        "Msg": "Message"
    };

    for (var i = 0; i < parts.length; i++) {
        var part = parts[i];

        // Convert zero-based index to 1-based for human readability
        if (/^\d+$/.test(part)) {
            result.push(String(Number(part) + 1));
            continue;
        }

        // Skip P<n> template prefixes (e.g., "P0", "P1")
        if (/^P\d+$/.test(part)) continue;

        // Expand abbreviations
        if (abbreviations[part]) {
            result.push(abbreviations[part]);
            continue;
        }

        // Split CamelCase: "FirstName" → "First Name"
        var spaced = part.replace(/([a-z])([A-Z])/g, "$1 $2")
                         .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
        result.push(spaced);
    }

    return result.join(" ");
}

console.println("=== BULK TOOLTIP GENERATION ===\n");

var updated = 0;
var skipped = 0;

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    // Skip fields that already have a tooltip
    if (f.userName && f.userName.length > 0) {
        skipped++;
        continue;
    }

    var tooltip = humanize(fname);
    f.userName = tooltip;
    updated++;
    console.println("  " + fname + " → \"" + tooltip + "\"");
}

console.println("\n  Updated: " + updated + " | Already had tooltips: " + skipped);
console.println("  Total fields: " + this.numFields);
console.println("\n  REVIEW: Check generated tooltips for accuracy and clarity.");
console.println("  Manually adjust any tooltips that need better descriptions.");

console.println("\n=== END BULK TOOLTIP GENERATION ===");
```

#### Tab Order Configuration

Set a logical tab order across all pages so keyboard-only users can navigate the form predictably. Acrobat supports three tab order modes: Row, Column, and Structure (recommended).

```javascript
// ================================================
// Purpose: Set tab order to "Structure" on all pages
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-06 (set tab order to Structure for accessibility)
// ================================================

// WHY (A11Y-06): "Structure" tab order follows the document's tag
// structure, which matches the visual reading order when the document
// is properly tagged. This provides the most accessible experience
// for keyboard and screen reader users.

// Tab order options:
//   "Row"       — left to right, top to bottom (visual layout)
//   "Column"    — top to bottom, left to right (columnar layout)
//   "Structure" — follows tag tree order (RECOMMENDED for accessibility)
//   "Unspecified" — Acrobat's internal order (unpredictable)

console.println("=== TAB ORDER CONFIGURATION ===\n");

var tabOrder = "Structure"; // Recommended for accessibility

for (var p = 0; p < this.numPages; p++) {
    try {
        this.setPageTabOrder(p, tabOrder);
        console.println("  Page " + (p + 1) + ": tab order set to \"" + tabOrder + "\"");
    } catch (ex) {
        console.println("  Page " + (p + 1) + ": ERROR — " + ex.message);
    }
}

console.println("\n  All " + this.numPages + " page(s) updated.");
console.println("  Tab order: " + tabOrder);
console.println("\n  TIP: Use Acrobat's Reading Order tool to verify the");
console.println("  tag structure matches the intended visual flow.");

console.println("\n=== END TAB ORDER CONFIGURATION ===");
```

#### Required Field Marking

Mark required fields with both visual indicators (fillColor) and tooltip suffixes (userName). This ensures accessibility compliance — information must never be conveyed by color alone (A11Y-02).

```javascript
// ================================================
// Purpose: Mark specified fields as required with visual + text indicators
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-02 (never color alone), A11Y-01 (tooltip present)
// ================================================

// WHY (A11Y-02): Color alone is not accessible to colorblind users.
// Required fields get BOTH a light red background AND a "(Required)"
// suffix in the tooltip, so screen readers announce the requirement.

// Define which fields are required
// Customize this list for your form
var requiredFieldNames = [
    "Customer.Name",
    "Customer.Email",
    "Invoice.Line.0.Description",
    "Invoice.Line.0.Qty",
    "Invoice.Line.0.Price",
    "Form.Options.AgreeTerms"
];

var REQUIRED_BG = ["RGB", 1, 0.93, 0.93];  // Light red background
var REQUIRED_SUFFIX = " (Required)";

console.println("=== REQUIRED FIELD MARKING ===\n");

var marked = 0;
var notFound = [];

for (var i = 0; i < requiredFieldNames.length; i++) {
    var fname = requiredFieldNames[i];
    var f = this.getField(fname);

    if (!f) {
        notFound.push(fname);
        continue;
    }

    // Set required property
    f.required = true;

    // Add visual indicator (light red background)
    f.fillColor = REQUIRED_BG;

    // Add text indicator to tooltip
    if (f.userName && f.userName.indexOf("(Required)") < 0) {
        f.userName = f.userName + REQUIRED_SUFFIX;
    } else if (!f.userName || f.userName.length === 0) {
        f.userName = fname + REQUIRED_SUFFIX;
    }

    marked++;
    console.println("  MARKED: " + fname);
}

console.println("\n  Marked: " + marked + " / " + requiredFieldNames.length);

if (notFound.length > 0) {
    console.println("  Not found: " + notFound.join(", "));
}

console.println("\n  Each required field now has:");
console.println("    - required = true (Acrobat enforces on submit)");
console.println("    - Light red background (visual indicator)");
console.println("    - '(Required)' tooltip suffix (screen reader indicator)");

console.println("\n=== END REQUIRED FIELD MARKING ===");
```

#### Document Metadata Script

Set essential document metadata for accessibility compliance. Screen readers and PDF accessibility checkers require document title, language, and author information.

```javascript
// ================================================
// Purpose: Set document metadata for accessibility compliance
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-04 (document language), A11Y-05 (document title)
// ================================================

// WHY (A11Y-05): Screen readers announce the document title when
// opening the PDF. Without a title, the reader announces the filename,
// which is often meaningless (e.g., "form_v2_final_FINAL.pdf").

// WHY (A11Y-04): Document language is required for screen readers to
// select the correct pronunciation engine. Without it, JAWS/NVDA
// may mispronounce words or skip content.

// Customize these values for your document
var metadata = {
    title: "Invoice Form",          // Descriptive title (A11Y-05)
    author: "Company Name",         // Organization or author
    subject: "Customer Invoice",    // Brief description
    keywords: "invoice, form, PDF", // Search keywords
    language: "EN-US"               // ISO 639-1 language code (A11Y-04)
};

console.println("=== DOCUMENT METADATA UPDATE ===\n");

// Set info dictionary properties
this.info.Title = metadata.title;
this.info.Author = metadata.author;
this.info.Subject = metadata.subject;
this.info.Keywords = metadata.keywords;

console.println("  Title:    " + metadata.title);
console.println("  Author:   " + metadata.author);
console.println("  Subject:  " + metadata.subject);
console.println("  Keywords: " + metadata.keywords);

// Set document language
// NOTE: this.language is a read-only property in some contexts.
// If setting language fails, use Acrobat UI: File → Properties → Advanced → Language
try {
    this.language = metadata.language;
    console.println("  Language: " + metadata.language);
} catch (ex) {
    console.println("  Language: Could not set programmatically.");
    console.println("    → Set manually: File → Properties → Advanced → Language → " + metadata.language);
}

// Configure initial view to show document title (not filename)
// NOTE: this.info.DisplayDocTitle requires save and reopen to take effect
console.println("\n  IMPORTANT: To display title instead of filename in title bar:");
console.println("    File → Properties → Initial View → Window Options → Show: Document Title");
console.println("    Then save and reopen the document.");

console.println("\n=== END DOCUMENT METADATA UPDATE ===");
```

#### Comprehensive Accessibility Remediation Script

Combines all accessibility fixes into a single console script for one-pass remediation:

```javascript
// ================================================
// Purpose: One-pass accessibility remediation — tooltips, required
//          marking, tab order, and metadata in a single script
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Reference: A11Y-01 through A11Y-06, §4.6 Accessibility Gap Detector
// ================================================

console.println("=== COMPREHENSIVE ACCESSIBILITY REMEDIATION ===");
console.println("Document: " + this.documentFileName + "\n");

var _report = { tooltips: 0, required: 0, tabOrder: 0, metadata: 0 };

// --- 1. TOOLTIPS ---
console.println("--- Step 1: Tooltip Generation ---");
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;
    if (!f.userName || f.userName.length === 0) {
        // Derive tooltip from field name (see humanize() in §6.4)
        var parts = fname.split(".");
        var tooltip = [];
        for (var p = 0; p < parts.length; p++) {
            var part = parts[p];
            if (/^\d+$/.test(part)) { tooltip.push(String(Number(part) + 1)); continue; }
            if (/^P\d+$/.test(part)) continue;
            tooltip.push(part.replace(/([a-z])([A-Z])/g, "$1 $2"));
        }
        f.userName = tooltip.join(" ");
        _report.tooltips++;
    }
}
console.println("  Tooltips added: " + _report.tooltips);

// --- 2. TAB ORDER ---
console.println("--- Step 2: Tab Order ---");
for (var pg = 0; pg < this.numPages; pg++) {
    try {
        this.setPageTabOrder(pg, "Structure");
        _report.tabOrder++;
    } catch (ex) {}
}
console.println("  Pages configured: " + _report.tabOrder);

// --- 3. DOCUMENT METADATA ---
console.println("--- Step 3: Document Metadata ---");
if (!this.info.Title || this.info.Title.length === 0) {
    // Derive title from filename
    var title = this.documentFileName.replace(/\.pdf$/i, "").replace(/[_-]/g, " ");
    this.info.Title = title;
    _report.metadata++;
    console.println("  Title set: " + title);
} else {
    console.println("  Title already set: " + this.info.Title);
}

try {
    if (!this.language || this.language.length === 0) {
        this.language = "EN-US";
        _report.metadata++;
        console.println("  Language set: EN-US");
    }
} catch (ex) {
    console.println("  Language: Set manually (File → Properties → Advanced)");
}

// --- 4. SUMMARY ---
console.println("\n--- Remediation Summary ---");
console.println("  Tooltips added:       " + _report.tooltips);
console.println("  Pages with tab order: " + _report.tabOrder + " / " + this.numPages);
console.println("  Metadata updates:     " + _report.metadata);
console.println("\n  Next steps:");
console.println("    1. Review generated tooltips for accuracy");
console.println("    2. Mark required fields (run required marking script)");
console.println("    3. Run Acrobat Accessibility Checker (Advanced → Accessibility → Full Check)");
console.println("    4. Test with NVDA or JAWS screen reader");

console.println("\n=== END ACCESSIBILITY REMEDIATION ===");
```

