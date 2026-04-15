> Reference: pdf-forms → test/cross-viewer.md

### 5.5 Cross-Viewer Compatibility

#### Feature Compatibility Matrix

Not all Acrobat JavaScript features work in all viewers. This matrix defines what works where. Use it when generating code to decide whether a feature needs a fallback.

| Feature | Acrobat Pro DC | Reader DC | Reader Extended* | Acrobat XI |
|---------|:-:|:-:|:-:|:-:|
| `this.getField()` | Yes | Yes | Yes | Yes |
| `field.value` (read/write) | Yes | Yes | Yes | Yes |
| `this.calculateNow()` | Yes | Yes | Yes | Yes |
| `this.submitForm()` | Yes | Yes | Yes | Yes |
| `this.mailForm()` | Yes | Yes | Yes | Yes |
| `this.mailDoc()` | Yes | Yes (bUI:true) | Yes | Yes |
| `app.alert()` / `app.response()` | Yes | Yes | Yes | Yes |
| `field.getScript()` | Yes | Yes | Yes | Yes |
| `console.println()` | Yes | Yes** | Yes** | Yes |
| `this.exportAsFDF()` | Yes | **No** | Yes | Yes |
| `this.exportAsXFDF()` | Yes | **No** | Yes | Yes |
| `this.addField()` | Yes | **No** | Yes | **No*** |
| `this.removeField()` | Yes | **No** | Yes | **No*** |
| `doc.saveAs()` | Yes | **No** | Yes | Yes |
| `field.signatureSign()` | Yes | **No** | Yes | Yes |
| `Template.spawn()` | Yes | **No** | Yes | Yes |
| `app.trustedFunction()` | Folder-level | Folder-level | Folder-level | Folder-level |
| `Net.HTTP.request()` | Yes | **No** | Yes | Yes |
| `new Report()` | Yes | **No** | **No** | Yes |

\* **Reader Extended**: A PDF saved from Acrobat Pro with "Enable Additional Features" (File > Save As Other > Reader Extended PDF) gains elevated rights in Reader.

\** **console.println() in Reader**: Output works but the Console has no default keyboard shortcut. Users must access it via a folder-level script that calls `console.show()`.

\*** **addField/removeField in Acrobat XI**: Limited support; not available in all builds.

#### viewerType and viewerVersion Detection

Always check the viewer before calling restricted features. Generate fallback code for Reader users.

```javascript
// === Cross-Viewer Compatibility Test ===
// Run in Acrobat JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Detect the current viewer type and version, and report
// which features are available in this execution context.

console.println("=== Viewer Compatibility Report ===");
console.println("");

// --- Viewer identification ---
// WHY: app.viewerType returns "Exchange" for Acrobat Pro/Standard
// and "Reader" for Adobe Reader. This is the primary check for
// determining which features are available.

var viewerType = app.viewerType;
var viewerVersion = app.viewerVersion;
var platform = app.platform;
var formsVersion = (typeof app.formsVersion !== "undefined")
    ? app.formsVersion : "unknown";

console.println("  Viewer Type:    " + viewerType);
console.println("  Viewer Version: " + viewerVersion);
console.println("  Platform:       " + platform);
console.println("  Forms Version:  " + formsVersion);
console.println("");

var isPro = (viewerType === "Exchange");
var isReader = (viewerType === "Reader");
var isDC = (viewerVersion >= 15.0);
var isXI = (viewerVersion >= 11.0 && viewerVersion < 15.0);

if (isPro) {
    console.println("  Context: Acrobat Pro/Standard"
        + (isDC ? " DC" : (isXI ? " XI" : " (pre-XI)")));
} else if (isReader) {
    console.println("  Context: Adobe Reader"
        + (isDC ? " DC" : (isXI ? " XI" : " (pre-XI)")));
} else {
    console.println("  Context: Unknown viewer type: " + viewerType);
}

console.println("");

// --- Feature availability ---
console.println("  Feature Availability:");

var features = [
    ["getField / field.value",  true],
    ["calculateNow",            true],
    ["submitForm",              true],
    ["mailForm",                true],
    ["exportAsFDF",             isPro],
    ["exportAsXFDF",            isPro],
    ["addField",                isPro],
    ["removeField",             isPro],
    ["saveAs",                  isPro],
    ["signatureSign",           isPro],
    ["Template.spawn",          isPro],
    ["Net.HTTP.request",        isPro],
    ["new Report()",            isPro]
];

for (var i = 0; i < features.length; i++) {
    var label = features[i][0];
    var available = features[i][1];
    var status = available ? "Available" : "NOT AVAILABLE";
    console.println("    " + label + ": " + status);
}

console.println("");

// --- Reader Extension check ---
// WHY: Reader Extended PDFs gain additional capabilities. There is no
// direct JavaScript API to detect Reader Extension rights, but we can
// infer it by attempting a restricted operation in a try/catch.
if (isReader) {
    console.println("  Reader Extension Detection:");
    var hasExtendedRights = false;
    try {
        // WHY: Attempting to access a restricted method in Reader without
        // extension rights throws a NotAllowedError. If it does NOT throw,
        // the PDF has extended rights.
        var testExport = typeof this.exportAsFDF;
        // The above check alone is not definitive; the property exists
        // but calling it would throw. We report as "unknown" and suggest
        // manual verification.
        console.println("    Cannot detect programmatically in all cases.");
        console.println("    To verify: File > Properties > Security tab");
        console.println("    Look for 'Document Restrictions Summary'");
    } catch (e) {
        console.println("    Detection attempted: " + e.message);
    }
}

console.println("");

// --- Recommendations ---
console.println("  Recommendations for this viewer:");
if (isPro) {
    console.println("    - All features available. No restrictions.");
    console.println("    - Remember to save as Reader Extended if distributing to Reader users.");
} else if (isReader) {
    console.println("    - Use submitForm() or mailForm() for data submission");
    console.println("    - Use app.alert() for user feedback (no console shortcut)");
    console.println("    - Dynamic field creation (addField/removeField) is NOT available");
    console.println("    - Use show/hide patterns instead of addField/removeField");
    console.println("    - Template.spawn() requires Reader Extended rights");
}

console.println("");
console.println("========================================");
```

#### Viewer-Safe Feature Guard Pattern

When generating code that uses restricted features, always wrap with a viewer check and provide a Reader-compatible fallback.

```javascript
// === Pattern: Viewer-Safe Feature Guard ===
// Use this pattern whenever calling a feature that may not be
// available in all viewers.

// --- Example: Export with Reader fallback ---
// WHY: exportAsFDF is Acrobat Pro only. Reader users need an
// alternative. mailForm() works in all viewers because it delegates
// to the system email client and requires no special rights.

if (app.viewerType === "Exchange") {
    // Acrobat Pro: export to FDF file
    try {
        app.beginPriv();
        this.exportAsFDF({
            bAllFields: true,
            cPath: "/c/temp/formdata.fdf"
        });
        app.endPriv();
        app.alert("Data exported to formdata.fdf", 3);
    } catch (e) {
        app.alert("Export failed: " + e.message, 0);
    }
} else {
    // Reader: fall back to email submission
    this.mailForm({
        bUI: true,
        cTo: "forms@example.com",
        cSubject: "Form Data Submission",
        cSubmitAs: "XFDF"
    });
}
```

```javascript
// --- Example: Dynamic field creation with Reader fallback ---
// WHY: addField() is Pro-only. In Reader, pre-create all fields as
// hidden and toggle visibility instead of creating dynamically.

if (app.viewerType === "Exchange") {
    // Pro: create field dynamically
    var newField = this.addField("DynamicNote", "text", 0,
        [72, 720, 540, 690]);
    if (newField) {
        newField.value = "Added at runtime";
        newField.textSize = 10;
    }
} else {
    // Reader: show a pre-existing hidden field
    var f = this.getField("DynamicNote.Fallback");
    if (f) {
        f.display = display.visible;
        f.value = "Added at runtime";
    } else {
        app.alert("This feature requires Acrobat Pro.", 1);
    }
}
```

#### Generating Compatibility-Aware Test Suites

When generating tests for a developer, the skill should automatically include viewer detection at the top of the test script and skip tests for features not available in the current viewer:

```javascript
// === Pattern: Compatibility-Aware Test Execution ===
// Include this at the top of any test suite that exercises
// viewer-restricted features.

var _isPro = (app.viewerType === "Exchange");
var _isReader = (app.viewerType === "Reader");
var _isDC = (app.viewerVersion >= 15.0);
var _skipped = 0;

/**
 * skipIfReader - Skip a test when running in Reader.
 *
 * @param {string} name - Test name
 * @param {string} reason - Why the test is skipped
 * @returns {boolean} true if skipped (caller should return early)
 */
function skipIfReader(name, reason) {
    if (_isReader) {
        _skipped++;
        console.println("  SKIP: " + name + " (" + reason + ")");
        return true;
    }
    return false;
}

// --- Usage in tests ---
// if (skipIfReader("Export.FDF.Basic", "exportAsFDF requires Pro")) { /* skip */ }
// else { /* run the test */ }

// --- Enhanced printSummary that includes skip count ---
function printSummaryWithSkips() {
    console.println("");
    console.println("========================================");
    console.println("  TEST RESULTS");
    console.println("========================================");
    console.println("  Total:    "
        + (_testResults.pass + _testResults.fail + _skipped));
    console.println("  Pass:     " + _testResults.pass);
    console.println("  Fail:     " + _testResults.fail);
    console.println("  Skipped:  " + _skipped);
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

---

