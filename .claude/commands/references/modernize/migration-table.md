> Reference: pdf-forms → modernize/migration-table.md

### 6.1 Deprecated API Migration Table

> **Purpose**: Provide a complete old → new API mapping with runnable before/after code examples for every deprecated or removed Acrobat JavaScript API. Use this table when modernizing legacy forms — each entry includes detection guidance, the exact replacement code, and a migration rationale.

<!-- WHY Section 6.1 exists separately from Section 4.2 (Deprecated API Detection):
     Section 4.2 is an AUDIT SCRIPT that detects deprecated APIs at runtime.
     Section 6.1 is a MIGRATION GUIDE with complete before/after code examples
     that Claude uses to generate replacement code during modernization requests.
     The audit detects; the migration table fixes. -->

#### Migration Reference

| ID | Deprecated API | Removed In | Severity | Modern Replacement |
|----|----------------|------------|----------|--------------------|
| MIG-01 | `ADBC` object (database connectivity) | Acrobat X | Critical | `this.submitForm()` + server-side DB, or `Net.HTTP.request()` |
| MIG-02 | `Doc.nocache` property | Acrobat 8.0 | Medium | Remove entirely — undefined in modern Acrobat |
| MIG-03 | `submitForm()` with `cPassword` | Acrobat 8.0 | Critical | HTTPS-based submission without embedded password |
| MIG-04 | `thesaurus` / `soundex` objects | Acrobat X | Low | N/A — feature eliminated; remove references |
| MIG-05 | `legacySearch` | Acrobat X | Low | Remove — always returns `false`; use `search.query()` |
| MIG-06 | `PrintParams.colorOverride` | Acrobat XI | Low | Remove — use printer driver settings |
| MIG-07 | `app.execMenuItem()` as privilege shortcut | Acrobat 7.0 | High | `app.trustedFunction()` in folder-level script |
| MIG-08 | Old JavaScript folder path | Acrobat 10.1.1 | High | `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts` |
| MIG-09 | `global.*` without `setPersistent()` | Changed in DC | Medium | Explicit `global.setPersistent('key', true)` |

#### MIG-01: ADBC → Server-Side Processing

**What changed**: The `ADBC` object (Acrobat Database Connectivity) provided direct ODBC database access from PDF scripts. It was removed entirely in Acrobat X due to security risks — PDFs should never have direct database access.

**Before** (Legacy — will error in Acrobat X+):
```javascript
// LEGACY: Direct database access from PDF (removed in Acrobat X)
var conn = ADBC.newConnection("myDSN", "user", "pass");
var stmt = conn.newStatement();
stmt.execute("SELECT name, email FROM customers WHERE id = " + custId);
while (stmt.nextRow()) {
    this.getField("Customer.Name").value = stmt.getColumn("name");
    this.getField("Customer.Email").value = stmt.getColumn("email");
}
stmt.close();
conn.close();
```

**After** (Modern — server-side processing):
```javascript
// MODERN: Submit form data to server, which handles database operations
// Event: Mouse Up on "Lookup" button
// Privilege: Non-privileged (submitForm works in Reader)

// Option A: Submit form data to a server endpoint that performs the DB query
// and returns results (server renders a response PDF or redirects back)
this.submitForm({
    cURL: "https://example.com/api/customer-lookup",
    cSubmitAs: "XFDF",
    bAnnotations: false
});

// Option B: Use Net.HTTP.request (folder-level / privileged context only)
// This is for interactive lookups where you want to populate fields in-place
// NOTE: Net.HTTP.request requires folder-level or console privileges
var lookupTrusted = app.trustedFunction(function(doc, custId) {
    app.beginPriv();
    try {
        // Net.HTTP.request is synchronous in Acrobat
        var response = Net.HTTP.request({
            cVerb: "GET",
            cURL: "https://example.com/api/customers/" + encodeURIComponent(custId),
            oHandler: {
                response: function(msg, uri, err) {
                    if (err === undefined && msg) {
                        var data = eval("(" + msg + ")"); // Parse JSON response
                        var nameField = doc.getField("Customer.Name");
                        if (nameField) nameField.value = data.name || "";
                        var emailField = doc.getField("Customer.Email");
                        if (emailField) emailField.value = data.email || "";
                    }
                }
            }
        });
    } finally {
        app.endPriv();
    }
});
```

#### MIG-02: Doc.nocache → Remove

**What changed**: `Doc.nocache` controlled browser caching of PDF data. Removed in Acrobat 8.0 — the property is undefined and has no effect. References are harmless but indicate unmaintained code.

**Before** (Legacy):
```javascript
// LEGACY: Attempting to control PDF caching (removed in Acrobat 8.0)
this.nocache = true;
this.submitForm("https://example.com/submit");
```

**After** (Modern):
```javascript
// MODERN: Remove nocache reference — caching is controlled by HTTP headers
// The server should set Cache-Control and Pragma headers instead
this.submitForm({
    cURL: "https://example.com/submit",
    cSubmitAs: "XFDF"
});
```

#### MIG-03: submitForm cPassword → HTTPS

**What changed**: The `cPassword` parameter in `submitForm()` embedded a plaintext password in the PDF script. Removed in Acrobat 8.0 because it is a critical security vulnerability — anyone can read PDF scripts.

**Before** (Legacy — security vulnerability):
```javascript
// LEGACY: Password embedded in script text (removed in Acrobat 8.0)
// SECURITY RISK: Anyone who opens this PDF can read the password
this.submitForm({
    cURL: "http://example.com/submit",
    cPassword: "s3cretPassw0rd",
    cSubmitAs: "FDF"
});
```

**After** (Modern — HTTPS transport security):
```javascript
// MODERN: Use HTTPS for transport security (SEC-04)
// Authentication is handled server-side (tokens, sessions, certificates)
this.submitForm({
    cURL: "https://example.com/submit",
    cSubmitAs: "XFDF",
    bAnnotations: false
});
// NOTE: If server requires authentication, use:
// - HTTP Basic Auth over HTTPS (browser prompts for credentials)
// - Session tokens set via server redirect flow
// - Client certificate authentication (enterprise environments)
```

#### MIG-04: thesaurus / soundex → Remove

**What changed**: Linguistic search features (`thesaurus`, `soundex`) were removed in Acrobat X. No in-PDF replacement exists — these were rarely used features.

**Before** (Legacy):
```javascript
// LEGACY: Linguistic search (removed in Acrobat X)
var synonyms = thesaurus.lookup("search term");
var similar = soundex("Smith");
```

**After** (Modern):
```javascript
// MODERN: Remove references entirely — no in-PDF replacement
// For search functionality, use search.query() for full-text search
// or implement application-level search on the server side
search.query("search term", "ActiveDoc");
```

#### MIG-05: legacySearch → Remove

**What changed**: `legacySearch` was deprecated in Acrobat X and always returns `false`. Any code relying on its return value will silently malfunction.

**Before** (Legacy):
```javascript
// LEGACY: legacySearch always returns false (deprecated in Acrobat X)
if (legacySearch("keyword")) {
    app.alert("Found!");  // This NEVER executes in modern Acrobat
}
```

**After** (Modern):
```javascript
// MODERN: Use search.query() for full-text search
// NOTE: search.query() requires privileged context
search.query("keyword", "ActiveDoc");
```

#### MIG-06: PrintParams.colorOverride → Remove

**What changed**: `PrintParams.colorOverride` was removed in Acrobat XI. Color management is now handled entirely by printer driver settings.

**Before** (Legacy):
```javascript
// LEGACY: PrintParams.colorOverride (removed in Acrobat XI)
var pp = this.getPrintParams();
pp.colorOverride = pp.colorOverrides.mono;  // Force grayscale
this.print(pp);
```

**After** (Modern):
```javascript
// MODERN: Let printer driver handle color management
// Instruct users to set color/grayscale in printer preferences
var pp = this.getPrintParams();
// pp.colorOverride is no longer available — remove the line
// Users select color mode in the Print dialog or printer properties
this.print(pp);
```

#### MIG-07: Menu Execution as Privilege → trustedFunction

**What changed**: Before Acrobat 7.0, calling `app.execMenuItem()` from document-level scripts could execute privileged operations (SaveAs, Print, etc.) without explicit privilege escalation. This was blocked as a security fix. Modern code must use `app.trustedFunction()` defined in folder-level scripts.

**Before** (Legacy — blocked since Acrobat 7.0):
```javascript
// LEGACY: Using menu execution as a privilege shortcut (blocked in Acrobat 7.0)
// This worked pre-7.0 but now throws NotAllowedError
app.execMenuItem("SaveAs");
app.execMenuItem("AcrobatSendMail_SendMail");
```

**After** (Modern — folder-level trustedFunction):
```javascript
// MODERN: Define trustedFunction in folder-level script (SEC-02)
// File: %AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\myTrusted.js

var mySaveAs = app.trustedFunction(function(doc, path) {
    // WHY (SEC-03): beginPriv/endPriv in try/finally ensures privilege
    // context is always closed, even if an exception occurs
    app.beginPriv();
    try {
        doc.saveAs(path);
    } finally {
        app.endPriv();
    }
});

// Call from document-level script or field event:
// mySaveAs(this, "/c/Users/docs/output.pdf");
```

#### MIG-08: Old JavaScript Folder Path → Privileged Path

**What changed**: In Acrobat 10.1.1, the JavaScript folder was moved to a `Privileged` subdirectory for enhanced security. Scripts in the old path are ignored.

**Before** (Legacy path — scripts ignored in 10.1.1+):
```
Old (Windows): %AppData%\Adobe\Acrobat\DC\JavaScripts\
Old (macOS):   ~/Library/Application Support/Adobe/Acrobat/DC/JavaScripts/
```

**After** (Modern path):
```
Modern (Windows): %AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\
Modern (macOS):   ~/Library/Application Support/Adobe/Acrobat/Privileged/DC/JavaScripts/

Installation steps:
1. Navigate to the Privileged\DC\JavaScripts folder (create if it does not exist)
2. Place .js files in this directory
3. Restart Acrobat for scripts to load
4. Verify by opening Console (Ctrl+J) and checking for load errors
```

#### MIG-09: global Storage → Explicit setPersistent

**What changed**: In Acrobat DC, `global` variable persistence behavior changed. Values are stored in the `JSCache` directory, and `setPersistent()` must be called explicitly for values to survive across sessions.

**Before** (Legacy — persistence behavior unreliable in DC):
```javascript
// LEGACY: Setting global variable without explicit persistence
// In older Acrobat, this sometimes persisted; in DC, it may not
global.lastUser = "John";
global.formVersion = 3;
// Values may be lost when Acrobat closes
```

**After** (Modern — explicit persistence):
```javascript
// MODERN: Always call setPersistent() for cross-session values
// Values are stored in JSCache directory on disk
global.lastUser = "John";
global.setPersistent("lastUser", true);

global.formVersion = 3;
global.setPersistent("formVersion", true);

// WHY: In DC, global variables without setPersistent() exist only
// for the current Acrobat session. setPersistent(key, true) writes
// the value to JSCache so it survives application restart.

// To read back:
var user = global.lastUser; // Available if setPersistent was called

// To clear persistence:
global.setPersistent("lastUser", false);
delete global.lastUser;

// SECURITY NOTE (SEC-09): Never persist sensitive data (tokens,
// passwords) in global — JSCache files are readable by any PDF
// and any user with filesystem access.
```

#### Automated Migration Script Template

Generate this console script to scan a form and produce a migration report with specific line-by-line replacement instructions:

```javascript
// ================================================
// Purpose: Generate deprecated API migration plan for this document
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Migration plan with before/after replacements
// Reference: §6.1 MIG-01 through MIG-09
// ================================================

var _migrations = [];

var _migPatterns = [
    {
        id: "MIG-01", pattern: /\bADBC\b/,
        name: "ADBC database connectivity",
        action: "Replace with this.submitForm() + server-side processing"
    },
    {
        id: "MIG-02", pattern: /\b(?:doc|this)\.nocache\b/i,
        name: "Doc.nocache property",
        action: "Remove line — property is undefined in Acrobat 8.0+"
    },
    {
        id: "MIG-03", pattern: /submitForm\s*\([^)]*cPassword/,
        name: "submitForm with cPassword",
        action: "Remove cPassword; use HTTPS URL (SEC-04)"
    },
    {
        id: "MIG-04", pattern: /\b(?:thesaurus|soundex)\b/,
        name: "thesaurus/soundex",
        action: "Remove — feature eliminated; use search.query() if needed"
    },
    {
        id: "MIG-05", pattern: /\blegacySearch\b/,
        name: "legacySearch",
        action: "Remove — always returns false; use search.query()"
    },
    {
        id: "MIG-06", pattern: /\bcolorOverride\b/,
        name: "PrintParams.colorOverride",
        action: "Remove line — use printer driver settings"
    },
    {
        id: "MIG-07", pattern: /app\s*\.\s*execMenuItem\s*\(\s*["'](?:SaveAs|AcrobatSendMail|Print)/,
        name: "execMenuItem privilege shortcut",
        action: "Wrap in app.trustedFunction() in folder-level script"
    },
    {
        id: "MIG-08", pattern: /JavaScripts[\\\/](?!.*Privileged)/,
        name: "Old JS folder path reference",
        action: "Update path to include Privileged subdirectory"
    },
    {
        id: "MIG-09", pattern: /global\s*\.\s*\w+\s*=[^=](?![\s\S]*setPersistent)/,
        name: "global without setPersistent",
        action: "Add global.setPersistent('key', true) after assignment"
    }
];

// Scan all field-level scripts
var events = ["Calculate", "Validate", "Format", "Keystroke",
              "MouseUp", "MouseDown", "MouseEnter", "MouseExit",
              "OnFocus", "OnBlur"];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (!script || script.replace(/\s/g, "").length === 0) continue;

            for (var m = 0; m < _migPatterns.length; m++) {
                if (_migPatterns[m].pattern.test(script)) {
                    _migrations.push({
                        id: _migPatterns[m].id,
                        name: _migPatterns[m].name,
                        location: fname + " / " + events[e],
                        action: _migPatterns[m].action
                    });
                }
            }
        } catch (ex) { /* getScript unavailable for this event */ }
    }
}

// Scan document action scripts
var docActions = ["Open", "WillSave", "DidSave", "WillPrint", "DidPrint", "WillClose"];
for (var a = 0; a < docActions.length; a++) {
    try {
        var aScript = this.getScript("Doc/" + docActions[a]);
        if (!aScript) continue;
        for (var m = 0; m < _migPatterns.length; m++) {
            if (_migPatterns[m].pattern.test(aScript)) {
                _migrations.push({
                    id: _migPatterns[m].id,
                    name: _migPatterns[m].name,
                    location: "Doc Action: " + docActions[a],
                    action: _migPatterns[m].action
                });
            }
        }
    } catch (ex) {}
}

// Generate migration plan
console.println("=== DEPRECATED API MIGRATION PLAN ===");
console.println("Document: " + this.documentFileName);
console.println("Date: " + util.printd("yyyy-mm-dd", new Date()));
console.println("");

if (_migrations.length === 0) {
    console.println("  No deprecated APIs detected. Document is up-to-date.");
} else {
    console.println("  Found " + _migrations.length + " item(s) requiring migration:\n");
    for (var r = 0; r < _migrations.length; r++) {
        var mig = _migrations[r];
        console.println("  " + (r + 1) + ". [" + mig.id + "] " + mig.name);
        console.println("     Location: " + mig.location);
        console.println("     Action:   " + mig.action);
        console.println("");
    }
    console.println("  Refer to §6.1 for complete before/after code examples.");
}

console.println("\n=== END MIGRATION PLAN ===");
```

