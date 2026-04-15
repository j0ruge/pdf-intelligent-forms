> Reference: pdf-forms → audit/extraction.md

### 4.1 Script Extraction

> **Purpose**: Extract ALL JavaScript from a PDF form into a structured, categorized report. This is the foundation for all other audit subsections — they analyze what this script extracts.

> **Execution context**: Acrobat Pro JavaScript Console (Ctrl+J). Select all code → Ctrl+Enter.

#### Complete Extraction Script Template

```javascript
// ================================================
// Purpose: Extract ALL JavaScript from current PDF
// Event: Console (Ctrl+J) — paste and run with Ctrl+Enter
// Privilege: Console (privileged — can access getScript)
// Output: Categorized report in console
// ================================================

var _report = {
    docScripts: [],
    fieldScripts: [],
    docActions: [],
    totalScripts: 0,
    errors: []
};

// --- 1. Document-Level Scripts ---
console.println("=== DOCUMENT-LEVEL SCRIPTS ===\n");
try {
    var scriptNames = this.dataObjects;
    // Document-level scripts are accessed via doc.getScript
    // In some versions, iterate known script names from the doc
    var docScriptList = [];
    // Acrobat exposes doc-level scripts via this internal mechanism:
    // Use AcroJS to enumerate — not all versions expose a list
    // Fallback: check for common doc-level script containers
    console.println("Document: " + this.documentFileName);
    console.println("Pages: " + this.numPages);
    console.println("Fields: " + this.numFields);
    console.println("");
} catch (e) {
    _report.errors.push("Doc info: " + e.message);
}

// --- 2. Field-Level Scripts (per event type) ---
console.println("=== FIELD-LEVEL SCRIPTS ===\n");

var eventTypes = [
    "Calculate", "Validate", "Format", "Keystroke",
    "MouseUp", "MouseDown", "MouseEnter", "MouseExit",
    "OnFocus", "OnBlur"
];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var fieldHasScripts = false;

    for (var e = 0; e < eventTypes.length; e++) {
        try {
            var script = f.getScript(eventTypes[e]);
            if (script && script.replace(/\s/g, "").length > 0) {
                if (!fieldHasScripts) {
                    console.println("--- Field: " + fname + " [" + f.type + "] ---");
                    fieldHasScripts = true;
                }
                console.println("  Event: " + eventTypes[e]);
                console.println("  Script (" + script.length + " chars):");
                console.println("  " + script.replace(/\n/g, "\n  "));
                console.println("");
                _report.fieldScripts.push({
                    field: fname,
                    type: f.type,
                    event: eventTypes[e],
                    script: script,
                    length: script.length
                });
                _report.totalScripts++;
            }
        } catch (ex) {
            // getScript may not work for all event types on all field types
            _report.errors.push(fname + "/" + eventTypes[e] + ": " + ex.message);
        }
    }
}

// --- 3. Document Action Scripts ---
console.println("\n=== DOCUMENT ACTION SCRIPTS ===\n");

var docActionTypes = [
    "Open", "WillSave", "DidSave",
    "WillPrint", "DidPrint", "WillClose"
];

for (var d = 0; d < docActionTypes.length; d++) {
    try {
        var actionScript = this.getScript("Doc/" + docActionTypes[d]);
        if (!actionScript) {
            // Alternative: try without the prefix
            actionScript = this.getScript(docActionTypes[d]);
        }
        if (actionScript && actionScript.replace(/\s/g, "").length > 0) {
            console.println("  Action: Doc/" + docActionTypes[d]);
            console.println("  Script (" + actionScript.length + " chars):");
            console.println("  " + actionScript.replace(/\n/g, "\n  "));
            console.println("");
            _report.docActions.push({
                action: "Doc/" + docActionTypes[d],
                script: actionScript,
                length: actionScript.length
            });
            _report.totalScripts++;
        }
    } catch (ex) {
        _report.errors.push("DocAction/" + docActionTypes[d] + ": " + ex.message);
    }
}

// --- 4. Page Action Scripts ---
console.println("\n=== PAGE ACTION SCRIPTS ===\n");

for (var p = 0; p < this.numPages; p++) {
    try {
        var pageOpen = this.getPageNthWordQuads(p); // trigger page load
        // Page actions are accessed via this.setPageAction / getPageAction
        // Not all versions expose getPageAction — use try/catch
        var openScript = null;
        var closeScript = null;
        try { openScript = this.getScript("Page/Open/" + p); } catch (pe) {}
        try { closeScript = this.getScript("Page/Close/" + p); } catch (pe) {}
        if (openScript) {
            console.println("  Page " + p + " Open (" + openScript.length + " chars):");
            console.println("  " + openScript.replace(/\n/g, "\n  "));
            _report.totalScripts++;
        }
        if (closeScript) {
            console.println("  Page " + p + " Close (" + closeScript.length + " chars):");
            console.println("  " + closeScript.replace(/\n/g, "\n  "));
            _report.totalScripts++;
        }
    } catch (ex) {
        // Page actions may not be accessible — non-critical
    }
}

// --- 5. Summary ---
console.println("\n=== EXTRACTION SUMMARY ===");
console.println("Total fields scanned: " + this.numFields);
console.println("Fields with scripts: " + _report.fieldScripts.length);
console.println("Document actions: " + _report.docActions.length);
console.println("Total script blocks: " + _report.totalScripts);
if (_report.errors.length > 0) {
    console.println("\nExtraction warnings (" + _report.errors.length + "):");
    for (var w = 0; w < _report.errors.length; w++) {
        console.println("  ! " + _report.errors[w]);
    }
}
console.println("\n=== END EXTRACTION ===");
```

#### Script Extraction — Event Type Reference

| Event Name (getScript arg) | When It Fires | Typical Content |
|---|---|---|
| `Calculate` | After any field value changes across the form | `event.value = ...` arithmetic |
| `Validate` | After field loses focus / commit | `event.rc = false` rejection |
| `Format` | After Validate passes, before display | `event.value = util.printf(...)` |
| `Keystroke` | Per keypress AND on commit (`willCommit`) | `event.rc = false` per-char filter |
| `MouseUp` | Button/field click release | Navigation, submit, toggle |
| `MouseDown` | Button/field click press | Rare — pre-click state |
| `MouseEnter` | Cursor enters field area | Tooltip, highlight |
| `MouseExit` | Cursor leaves field area | Clear highlight |
| `OnFocus` | Field receives keyboard focus | Highlight, help text |
| `OnBlur` | Field loses keyboard focus | Clear highlight, validate |

#### Extraction Limitations

| Limitation | Impact | Workaround |
|---|---|---|
| `getScript()` may return `null` for some widget-level events | Some MouseDown/MouseEnter scripts missed | Wrap in `try/catch`, note in report |
| Document-level script names not enumerable in all versions | May miss some doc-level scripts | Check Acrobat Pro > Document JavaScript dialog manually |
| Page Open/Close actions may not be accessible via `getScript` | Page-level scripts missed | Check Page Properties > Actions tab manually |
| Folder-level scripts (`.js` files) are external | Not part of the PDF — cannot extract | Inspect `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts` manually |
| Encrypted/secured PDFs may block script access | Extraction fails entirely | Remove security restrictions first |

#### Using Extraction Output for Audit

The extraction report feeds into all subsequent audit subsections:

1. **Section 4.2** (Deprecated API): Scan extracted scripts for deprecated API names
2. **Section 4.3** (Security): Scan for credential patterns, `eval()`, missing `try/catch`
3. **Section 4.4** (Event Misuse): Check which event each script is assigned to vs. what it does
4. **Section 4.5** (Performance): Scan for `getField` in loops, missing `this.delay`
5. **Section 4.6** (Accessibility): Check field properties (`userName`, `required`, `exportValues`)
6. **Section 4.7** (Code Quality): Scan for global vars, magic numbers, duplicated logic
7. **Section 4.8** (Calc Order): Analyze Calculate scripts for dependency chains

