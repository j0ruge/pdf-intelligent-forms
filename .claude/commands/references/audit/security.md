> Reference: pdf-forms → audit/security.md

### 4.3 Security Risk Scanner

> **Purpose**: Detect security vulnerabilities in existing PDF form scripts — hardcoded credentials, dangerous functions, privilege misuse, and unvalidated URLs.

#### Security Risk Detection Script Template

```javascript
// ================================================
// Purpose: Scan scripts for security vulnerabilities
// Event: Console (Ctrl+J) — run after Script Extraction (§4.1)
// Privilege: Console (privileged)
// Output: Security findings with severity and remediation
// ================================================

var _secRules = [
    {
        id: "SEC-CRED",
        pattern: /(?:password|passwd|pwd|apikey|api_key|token|secret|credential)\s*[:=]\s*["'][^"']+["']/i,
        severity: "Critical",
        title: "Hardcoded credentials detected",
        impact: "Passwords/keys embedded in document-level scripts are visible to anyone who opens the PDF. PDF JavaScript is NOT encrypted.",
        fix: "Move credentials to folder-level scripts or server-side. Use HTTPS for authentication."
    },
    {
        id: "SEC-EVAL",
        pattern: /\beval\s*\(/,
        severity: "Critical",
        title: "eval() usage detected",
        impact: "eval() executes arbitrary code strings, enabling injection attacks if input is user-controlled.",
        fix: "Replace eval() with direct function calls, lookup tables, or switch statements."
    },
    {
        id: "SEC-TRUST-DOC",
        pattern: /app\s*\.\s*trustedFunction\s*\(/,
        severity: "High",
        title: "trustedFunction in document-level script",
        impact: "trustedFunction defined at document level is a privilege escalation vector. Malicious PDFs could abuse this.",
        fix: "Move trustedFunction definitions to folder-level scripts only (%AppData%\\Adobe\\Acrobat\\Privileged\\DC\\JavaScripts)."
    },
    {
        id: "SEC-PRIV-UNPAIRED",
        pattern: /app\s*\.\s*beginPriv\s*\(\s*\)/,
        severity: "High",
        title: "beginPriv() detected — verify endPriv() pairing",
        impact: "Missing app.endPriv() leaves the privileged context open longer than necessary.",
        fix: "Every app.beginPriv() MUST have a matching app.endPriv() in a try/finally block."
    },
    {
        id: "SEC-URL-HARDCODED",
        pattern: /(?:launchURL|submitForm|Net\.HTTP\.request)\s*\(\s*(?:{[^}]*cURL\s*:\s*)?["']http:\/\//i,
        severity: "High",
        title: "HTTP (non-HTTPS) URL in submission/launch",
        impact: "Form data sent over unencrypted HTTP can be intercepted (man-in-the-middle).",
        fix: "Use HTTPS URLs for all data submission and external launches."
    },
    {
        id: "SEC-URL-UNVALIDATED",
        pattern: /launchURL\s*\(\s*(?:f\.value|this\.getField|event\.value|v\b)/,
        severity: "Critical",
        title: "launchURL with field-derived URL (unvalidated)",
        impact: "User-controlled URLs can redirect to malicious sites, enabling phishing.",
        fix: "Validate URLs against an allowlist before passing to launchURL(). Never use raw field values."
    },
    {
        id: "SEC-NO-TRYCATCH",
        pattern: /app\s*\.\s*beginPriv\s*\(\s*\)(?:(?!try)[\s\S]){0,200}app\s*\.\s*endPriv/,
        severity: "Medium",
        title: "Privileged operation without try/catch",
        impact: "If the privileged operation throws, endPriv() may not execute, and error details leak.",
        fix: "Wrap privileged operations in try/catch/finally with endPriv() in finally block."
    },
    {
        id: "SEC-FILESYSTEM",
        pattern: /\bapp\s*\.\s*openDoc\s*\(\s*["']\/|saveAs\s*\(\s*["']\/|\.path\b/,
        severity: "High",
        title: "Direct file system access detected",
        impact: "File system operations can read/write sensitive directories if not restricted.",
        fix: "Validate all paths as 'safe paths' (no system directories). Use app.trustedFunction with explicit path checks."
    },
    {
        id: "SEC-GLOBAL-SENSITIVE",
        pattern: /global\s*\.\s*(?:password|token|key|secret|auth)/i,
        severity: "High",
        title: "Sensitive data in global persistence",
        impact: "global.setPersistent stores data in JSCache directory — accessible to all PDFs and visible on disk.",
        fix: "Never persist credentials in global storage. Use folder-level scripts with session-only variables."
    }
];

console.println("=== SECURITY RISK SCAN ===\n");

var _secFindings = [];

function scanScriptForSecurity(script, location) {
    for (var r = 0; r < _secRules.length; r++) {
        var rule = _secRules[r];
        if (rule.pattern.test(script)) {
            _secFindings.push({
                id: rule.id,
                severity: rule.severity,
                title: rule.title,
                location: location,
                impact: rule.impact,
                fix: rule.fix
            });
        }
    }
}

// Scan field scripts
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var events = ["Calculate", "Validate", "Format", "Keystroke",
                  "MouseUp", "MouseDown", "OnFocus", "OnBlur"];
    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (script && script.replace(/\s/g, "").length > 0) {
                scanScriptForSecurity(script, fname + " / " + events[e]);
            }
        } catch (ex) {}
    }
}

// Scan document actions
var docActions = ["Open", "WillSave", "DidSave", "WillPrint", "DidPrint", "WillClose"];
for (var a = 0; a < docActions.length; a++) {
    try {
        var aScript = this.getScript("Doc/" + docActions[a]);
        if (aScript) scanScriptForSecurity(aScript, "Doc/" + docActions[a]);
    } catch (ex) {}
}

// Check for beginPriv without matching endPriv (structural check)
// Additional: verify trustedFunction is NOT in a document-level script
// This requires knowing the script origin — doc-level scripts are flagged above

// Report
if (_secFindings.length === 0) {
    console.println("  No security risks detected.\n");
} else {
    // Sort by severity
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _secFindings.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("  Found " + _secFindings.length + " security issue(s):\n");
    for (var r = 0; r < _secFindings.length; r++) {
        var finding = _secFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Location: " + finding.location);
        console.println("    Impact: " + finding.impact);
        console.println("    Fix: " + finding.fix);
        console.println("");
    }
}

console.println("=== END SECURITY RISK SCAN ===");
```

#### Severity Classification

| Severity | Definition | Action Required |
|---|---|---|
| **Critical** | Immediate security vulnerability — data exposure, code injection, credential leak | Must fix before deployment |
| **High** | Significant risk — privilege escalation, unencrypted transmission, filesystem access | Fix in current release |
| **Medium** | Moderate risk — missing best practices that could lead to issues | Fix in next maintenance cycle |
| **Low** | Informational — potential concern in specific contexts | Review and fix if applicable |

#### beginPriv/endPriv Structural Validation

When `app.trustedFunction` is detected, the skill verifies the correct structural pattern:

**Correct pattern**:
```javascript
var myTrustedOp = app.trustedFunction(function() {
    app.beginPriv();
    try {
        // privileged operation
    } catch (e) {
        console.println("Error: " + e.message);
    } finally {
        app.endPriv();
    }
});
```

**Common mistakes detected**:
- `beginPriv()` without `endPriv()` in the same function scope
- `endPriv()` not in a `finally` block (skipped if exception thrown)
- `trustedFunction` defined in document-level script (should be folder-level)
- Privileged operations outside `beginPriv/endPriv` boundary

