> Reference: pdf-forms → audit/deprecated-apis.md

### 4.2 Deprecated API Detection

> **Purpose**: Detect deprecated or removed Acrobat JavaScript APIs in existing scripts and recommend modern replacements.

#### Deprecated API Detection Script Template

```javascript
// ================================================
// Purpose: Scan all scripts for deprecated/removed API usage
// Event: Console (Ctrl+J) — run after Script Extraction (§4.1)
// Privilege: Console (privileged)
// Output: Report with location, removal version, and replacement
// ================================================

var _deprecatedPatterns = [
    {
        id: "DEP-01",
        pattern: /\bADBC\b/,
        name: "ADBC (Acrobat Database Connectivity)",
        removedIn: "Acrobat X",
        severity: "Critical",
        replacement: "this.submitForm() with server-side DB processing, or Net.HTTP.request()",
        explanation: "ADBC was removed entirely in Acrobat X. Direct database access from PDFs is no longer supported."
    },
    {
        id: "DEP-02",
        pattern: /\bdoc\.nocache\b|\bthis\.nocache\b/i,
        name: "Doc.nocache",
        removedIn: "Acrobat 8.0",
        severity: "Medium",
        replacement: "Remove entirely — property is undefined and has no effect",
        explanation: "Doc.nocache was removed in Acrobat 8.0. References to it are harmless but indicate legacy code."
    },
    {
        id: "DEP-03",
        pattern: /\bsubmitForm\s*\([^)]*cPassword\b/,
        name: "submitForm with cPassword parameter",
        removedIn: "Acrobat 8.0",
        severity: "Critical",
        replacement: "HTTPS-based submission without embedded password: this.submitForm({cURL: 'https://...', cSubmitAs: 'XFDF'})",
        explanation: "Embedding passwords in submitForm was a security vulnerability. Use HTTPS transport security instead."
    },
    {
        id: "DEP-04",
        pattern: /\bthesaurus\b|\bsoundex\b/,
        name: "thesaurus / soundex (search features)",
        removedIn: "Acrobat X",
        severity: "Low",
        replacement: "N/A — feature eliminated. Remove references entirely.",
        explanation: "Linguistic search features were removed. No in-PDF replacement exists."
    },
    {
        id: "DEP-05",
        pattern: /\blegacySearch\b/,
        name: "legacySearch",
        removedIn: "Acrobat X (deprecated)",
        severity: "Low",
        replacement: "Remove — always returns false. Use search.query() for full-text search.",
        explanation: "legacySearch was deprecated and always returns false in modern Acrobat."
    },
    {
        id: "DEP-06",
        pattern: /\bcolorOverride\b|PrintParams\s*\.\s*colorOverride/,
        name: "PrintParams.colorOverride",
        removedIn: "Acrobat XI",
        severity: "Low",
        replacement: "N/A — use printer driver settings for color management",
        explanation: "Color override was removed from PrintParams. Printer settings now control color output."
    },
    {
        id: "DEP-07",
        pattern: /app\s*\.\s*execMenuItem\s*\(\s*["'](?:SaveAs|AcrobatSendMail|Print)["']\s*\)/,
        name: "Menu execution as privileged shortcut",
        removedIn: "Acrobat 7.0 (privilege restricted)",
        severity: "High",
        replacement: "app.trustedFunction() in folder-level script with app.beginPriv()/app.endPriv()",
        explanation: "Menu-based privilege escalation was blocked. Use explicit trustedFunction pattern."
    },
    {
        id: "DEP-08",
        pattern: /JavaScripts[\\\/](?!.*Privileged)/,
        name: "Old JavaScript folder path (pre-10.1.1)",
        removedIn: "Acrobat 10.1.1 (relocated)",
        severity: "High",
        replacement: "%AppData%\\Adobe\\Acrobat\\Privileged\\DC\\JavaScripts",
        explanation: "The JS folder was moved to a Privileged subdirectory for security. Old path scripts are ignored."
    },
    {
        id: "DEP-09",
        pattern: /\bglobal\s*\.\s*\w+\s*=[^=](?!.*setPersistent)/,
        name: "global storage without setPersistent (changed in DC)",
        removedIn: "Changed in DC",
        severity: "Medium",
        replacement: "global.myVar = value; global.setPersistent('myVar', true); // explicit persistence in JSCache",
        explanation: "In DC, global variables are stored in JSCache. Without setPersistent(), values may not persist across sessions."
    }
];

console.println("=== DEPRECATED API SCAN ===\n");

var _depFindings = [];

// Scan field-level scripts
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var events = ["Calculate", "Validate", "Format", "Keystroke",
                  "MouseUp", "MouseDown", "MouseEnter", "MouseExit",
                  "OnFocus", "OnBlur"];

    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (!script || script.replace(/\s/g, "").length === 0) continue;

            for (var d = 0; d < _deprecatedPatterns.length; d++) {
                var dep = _deprecatedPatterns[d];
                if (dep.pattern.test(script)) {
                    _depFindings.push({
                        id: dep.id,
                        name: dep.name,
                        severity: dep.severity,
                        location: fname + " / " + events[e],
                        removedIn: dep.removedIn,
                        replacement: dep.replacement
                    });
                }
            }
        } catch (ex) { /* getScript not available for this event */ }
    }
}

// Scan document action scripts
var docActions = ["Open", "WillSave", "DidSave", "WillPrint", "DidPrint", "WillClose"];
for (var a = 0; a < docActions.length; a++) {
    try {
        var aScript = this.getScript("Doc/" + docActions[a]);
        if (!aScript) continue;
        for (var d = 0; d < _deprecatedPatterns.length; d++) {
            var dep = _deprecatedPatterns[d];
            if (dep.pattern.test(aScript)) {
                _depFindings.push({
                    id: dep.id,
                    name: dep.name,
                    severity: dep.severity,
                    location: "Doc/" + docActions[a],
                    removedIn: dep.removedIn,
                    replacement: dep.replacement
                });
            }
        }
    } catch (ex) {}
}

// Report
if (_depFindings.length === 0) {
    console.println("  No deprecated APIs detected.\n");
} else {
    console.println("  Found " + _depFindings.length + " deprecated API usage(s):\n");
    for (var r = 0; r < _depFindings.length; r++) {
        var finding = _depFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.name);
        console.println("    Location: " + finding.location);
        console.println("    Removed in: " + finding.removedIn);
        console.println("    Replacement: " + finding.replacement);
        console.println("");
    }
}

console.println("=== END DEPRECATED API SCAN ===");
```

#### Deprecated API Reference Table

| ID | API | Removed In | Severity | Modern Replacement |
|---|---|---|---|---|
| DEP-01 | `ADBC` object | Acrobat X | Critical | `this.submitForm()` + server-side processing, or `Net.HTTP.request()` |
| DEP-02 | `Doc.nocache` | Acrobat 8.0 | Medium | Remove — undefined, no effect |
| DEP-03 | `submitForm` with `cPassword` | Acrobat 8.0 | Critical | HTTPS-based submission without embedded password |
| DEP-04 | `thesaurus` / `soundex` | Acrobat X | Low | N/A — feature eliminated |
| DEP-05 | `legacySearch` | Acrobat X | Low | Remove — always returns `false`; use `search.query()` |
| DEP-06 | `PrintParams.colorOverride` | Acrobat XI | Low | Printer driver settings |
| DEP-07 | `app.execMenuItem` as privilege escalation | Acrobat 7.0 | High | `app.trustedFunction()` in folder-level script |
| DEP-08 | Old JS folder path (non-Privileged) | Acrobat 10.1.1 | High | `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts` |
| DEP-09 | `global.*` without `setPersistent` | Changed in DC | Medium | Explicit `global.setPersistent('key', true)` |

