> Reference: pdf-forms → audit/code-quality.md

### 4.7 Code Quality Analyzer

> **Purpose**: Detect code quality issues — global variable leaks, duplicated inline logic, magic numbers, incorrect comparisons, and risky API usage patterns.

#### Code Quality Detection Script Template

```javascript
// ================================================
// Purpose: Scan scripts for code quality issues
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Code quality findings with fix recommendations
// ================================================

var _codeRules = [
    {
        id: "CODE-GLOBAL-VAR",
        pattern: /(?:^|\n)\s*(?!var\s|const\s|let\s|function\s|\/\/|\/\*|\*|if|else|for|while|switch|try|catch|finally|return|throw|break|continue)\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=[^=]/,
        title: "Possible global variable (missing var/const/let declaration)",
        severity: "Medium",
        impact: "Variables without var/const/let pollute the global scope, causing cross-script naming collisions and hard-to-debug state leaks.",
        fix: "Add 'var' (ES3) or 'const'/'let' (ES5/DC) before the variable name."
    },
    {
        id: "CODE-MAGIC-DISPLAY",
        pattern: /\.display\s*=\s*[0-3]\s*[;,\n\r]|\.display\s*===?\s*[0-3]\b/,
        title: "Magic number for display property",
        severity: "Low",
        impact: "Raw numbers (0, 1, 2, 3) are unreadable. Acrobat provides named constants: display.visible, display.hidden, display.noPrint, display.noView.",
        fix: "Replace: 0→display.visible, 1→display.hidden, 2→display.noPrint, 3→display.noView"
    },
    {
        id: "CODE-COLOR-EQUALITY",
        pattern: /(?:fillColor|strokeColor|textColor)\s*(?:===?|!==?)\s*(?:color\.|[\["])/,
        title: "Color comparison with == instead of color.equal()",
        severity: "Medium",
        impact: "Colors are arrays — == compares references, not values. Two identical colors will fail == comparison. Always use color.equal(a, b).",
        fix: "Replace: if (f.fillColor == color.red) → if (color.equal(f.fillColor, color.red))"
    },
    {
        id: "CODE-RESETFORM-ALL",
        pattern: /this\s*\.\s*resetForm\s*\(\s*\)/,
        title: "resetForm() without field array — resets ENTIRE form",
        severity: "High",
        impact: "resetForm() with no arguments resets every field in the form to default values, including fields the user has already completed.",
        fix: "Pass specific field names: this.resetForm(['Section.Field1', 'Section.Field2'])"
    },
    {
        id: "CODE-FLAT-NAMING",
        pattern: /this\s*\.\s*getField\s*\(\s*["'](?:txt|chk|cmb|lst|btn|rad)[A-Z]/,
        title: "Hungarian/flat field naming convention (legacy pattern)",
        severity: "Low",
        impact: "Flat names like 'txtFirstName' prevent hierarchical operations (getField('Person.*'), getArray()). Hierarchical names enable bulk operations.",
        fix: "Prefer hierarchical: 'Person.FirstName', 'Order.Line.0.Qty'. See §6.3 for renaming migration."
    },
    {
        id: "CODE-DUPLICATE-INLINE",
        title: "Duplicated inline logic across multiple fields",
        severity: "Medium",
        impact: "The same logic copy-pasted into multiple field events is hard to maintain — fixing a bug requires editing every copy.",
        fix: "Extract to a document-level function and call it from each field: event.value = calcLineTotal.call(this, event.target.name)"
    },
    {
        id: "CODE-NO-NULLCHECK",
        pattern: /this\s*\.\s*getField\s*\(\s*[^)]+\)\s*\.\s*(?:value|type|display|readonly|required|fillColor)/,
        title: "getField() result used without null-check",
        severity: "High",
        impact: "If the field name is wrong or the field was removed, getField() returns null. Accessing .value on null throws a TypeError that crashes the script.",
        fix: "Always: var f = this.getField('name'); if (f) { f.value ... }"
    }
];

console.println("=== CODE QUALITY SCAN ===\n");

var _codeFindings = [];
var _scriptCache = {}; // for duplicate detection

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var events = ["Calculate", "Validate", "Format", "Keystroke",
                  "MouseUp", "MouseDown", "OnFocus", "OnBlur"];

    for (var e = 0; e < events.length; e++) {
        try {
            var script = f.getScript(events[e]);
            if (!script || script.replace(/\s/g, "").length === 0) continue;

            // Check pattern-based rules
            for (var r = 0; r < _codeRules.length; r++) {
                var rule = _codeRules[r];
                if (!rule.pattern) continue;
                if (rule.pattern.test(script)) {
                    _codeFindings.push({
                        id: rule.id,
                        severity: rule.severity,
                        title: rule.title,
                        location: fname + " / " + events[e],
                        fix: rule.fix
                    });
                }
            }

            // Track scripts for duplicate detection
            var normalized = script.replace(/\s+/g, " ").trim();
            if (normalized.length > 30) { // ignore trivial one-liners
                var key = events[e] + ":" + normalized;
                if (!_scriptCache[key]) {
                    _scriptCache[key] = [];
                }
                _scriptCache[key].push(fname);
            }
        } catch (ex) {}
    }
}

// Report duplicates
for (var key in _scriptCache) {
    if (_scriptCache[key].length >= 3) { // 3+ identical scripts = duplication issue
        _codeFindings.push({
            id: "CODE-DUPLICATE-INLINE",
            severity: "Medium",
            title: "Identical script duplicated across " + _scriptCache[key].length + " fields",
            location: _scriptCache[key].slice(0, 5).join(", ") +
                      (_scriptCache[key].length > 5 ? " +" + (_scriptCache[key].length - 5) + " more" : ""),
            fix: "Extract to document-level function and call from each field event"
        });
    }
}

// Report
if (_codeFindings.length === 0) {
    console.println("  No code quality issues detected.\n");
} else {
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _codeFindings.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("  Found " + _codeFindings.length + " code quality issue(s):\n");
    for (var r = 0; r < _codeFindings.length; r++) {
        var finding = _codeFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Location: " + finding.location);
        console.println("    Fix: " + finding.fix);
        console.println("");
    }
}

console.println("=== END CODE QUALITY SCAN ===");
```

---

