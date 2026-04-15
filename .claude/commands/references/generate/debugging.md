> Reference: pdf-forms → generate/debugging.md

### 3.7a Debugging

Debugging utilities for Acrobat PDF forms. All scripts below are designed for the JavaScript Console (Ctrl+J) or as document-level helper functions gated behind a `DEBUG` flag.

#### DEBUG Flag Pattern

Gate all debug output behind a single flag. Set to `false` before deployment (SEC-10).

```javascript
// ================================================
// Purpose: Global debug flag — gates all console output
// Event: Document-level script
// Placement: Document JavaScripts > "DebugConfig"
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: A single flag controls ALL debug output. Set to false before
// distributing the form. This avoids exposing internal field names,
// calculation logic, and data values in the console (SEC-10).
var DEBUG = false;

function debugLog(msg) {
    if (DEBUG) console.println("[DEBUG] " + msg);
}
```

#### InspectField(name) — Runtime Field Inspector

Prints all key properties of a single field. Use from the Console to diagnose issues.

```javascript
// ================================================
// Purpose: Inspect a single field's properties
// Event: Document-level script or Console one-liner
// Placement: Document JavaScripts > "DebugUtilities"
// Privilege: Non-privileged (Console for interactive use)
// Dependencies: None
// ================================================

function InspectField(name) {
    var f = this.getField(name);
    if (!f) {
        console.println("NOT FOUND: " + name);
        return;
    }

    console.println("=== InspectField: " + name + " ===");
    console.println("  type:         " + f.type);
    console.println("  value:        " + f.value);
    console.println("  valueAsString:" + f.valueAsString);
    console.println("  defaultValue: " + f.defaultValue);
    console.println("  display:      " + f.display +
        (f.display === display.visible ? " (visible)" :
         f.display === display.hidden ? " (hidden)" :
         f.display === display.noPrint ? " (noPrint)" :
         f.display === display.noView ? " (noView)" : ""));
    console.println("  readonly:     " + f.readonly);
    console.println("  required:     " + f.required);
    console.println("  page:         " + f.page);
    console.println("  userName:     " + (f.userName || "(empty)"));
    console.println("  fillColor:    " + f.fillColor);
    console.println("  strokeColor:  " + f.strokeColor);
    console.println("  textColor:    " + f.textColor);
    console.println("  textSize:     " + f.textSize);
    console.println("  alignment:    " + f.alignment);

    if (f.type === "combobox" || f.type === "listbox") {
        console.println("  numItems:     " + f.numItems);
    }
    if (f.type === "checkbox" || f.type === "radiobutton") {
        console.println("  exportValues: " + f.exportValues);
        if (f.type === "checkbox") {
            console.println("  isBoxChecked: " + f.isBoxChecked(0));
        }
    }
    if (typeof f.calcOrderIndex !== "undefined") {
        console.println("  calcOrderIdx: " + f.calcOrderIndex);
    }

    // Check for scripts on this field
    var events = ["Calculate", "Validate", "Format", "Keystroke",
                  "MouseUp", "MouseDown", "OnFocus", "OnBlur"];
    var scripts = [];
    for (var e = 0; e < events.length; e++) {
        try {
            var s = f.getScript(events[e]);
            if (s && s.replace(/\s/g, "").length > 0) {
                scripts.push(events[e] + " (" + s.length + " chars)");
            }
        } catch (ex) {}
    }
    if (scripts.length > 0) {
        console.println("  scripts:      " + scripts.join(", "));
    }
    console.println("=== End InspectField ===");
}
```

#### ListAllFields() — Complete Field Dump

Iterates every field in the form and prints name, type, value, and key properties.

```javascript
// ================================================
// Purpose: List all form fields with key properties
// Event: Console or document-level function
// Placement: Document JavaScripts > "DebugUtilities"
// Privilege: Non-privileged
// Dependencies: None
// ================================================

function ListAllFields() {
    console.println("=== All Fields (" + this.numFields + " total) ===");
    console.println("Name | Type | Value | Display | Req | RO");
    console.println("-----|------|-------|---------|-----|---");

    for (var i = 0; i < this.numFields; i++) {
        var name = this.getNthFieldName(i);
        var f = this.getField(name);
        if (!f) continue;

        var dispLabel =
            f.display === display.visible ? "visible" :
            f.display === display.hidden ? "hidden" :
            f.display === display.noPrint ? "noPrint" :
            f.display === display.noView ? "noView" : f.display;

        var val = String(f.value);
        if (val.length > 30) val = val.substring(0, 30) + "...";

        console.println(name + " | " + f.type + " | " + val +
            " | " + dispLabel + " | " + (f.required ? "Y" : "N") +
            " | " + (f.readonly ? "Y" : "N"));
    }
    console.println("=== End List ===");
}
```

#### AuditCalcOrder() — Calculation Order Inspector

Lists all fields with Calculate events sorted by `calcOrderIndex`. Essential for debugging calculation chains.

```javascript
// ================================================
// Purpose: Display calculation order for all calc fields
// Event: Console or document-level function
// Placement: Document JavaScripts > "DebugUtilities"
// Privilege: Non-privileged (Console recommended for getScript)
// Dependencies: None
// ================================================

function AuditCalcOrder() {
    var calcFields = [];

    for (var i = 0; i < this.numFields; i++) {
        var name = this.getNthFieldName(i);
        var f = this.getField(name);
        if (!f) continue;

        try {
            var script = f.getScript("Calculate");
            if (script && script.replace(/\s/g, "").length > 0) {
                calcFields.push({
                    name: name,
                    index: f.calcOrderIndex,
                    scriptLen: script.length,
                    preview: script.substring(0, 60).replace(/\n/g, " ")
                });
            }
        } catch (ex) {}
    }

    // Sort by calcOrderIndex
    calcFields.sort(function(a, b) { return a.index - b.index; });

    console.println("=== Calculation Order (" + calcFields.length + " fields) ===");
    console.println("Index | Field | Script Length | Preview");
    console.println("------|-------|--------------|--------");

    for (var c = 0; c < calcFields.length; c++) {
        var cf = calcFields[c];
        console.println(cf.index + " | " + cf.name +
            " | " + cf.scriptLen + " chars | " + cf.preview + "...");
    }

    // Warn about duplicate indices
    for (var c = 1; c < calcFields.length; c++) {
        if (calcFields[c].index === calcFields[c-1].index) {
            console.println("  [WARN] Duplicate index " + calcFields[c].index +
                ": " + calcFields[c-1].name + " and " + calcFields[c].name);
        }
    }
    console.println("=== End Calc Order ===");
}
```

#### Event Tracing Template

Add to any field event to trace execution order. Useful for understanding when events fire and in what sequence.

```javascript
// ================================================
// Purpose: Trace event execution (add to any field event)
// Event: Any field event (Calculate, Validate, Keystroke, etc.)
// Placement: Prepend to any field event script
// Privilege: Non-privileged
// Dependencies: DEBUG flag (document-level)
// ================================================

// WHY: Event tracing reveals the ACTUAL firing order and values.
// This is critical when debugging cascade issues, unexpected
// recalculations, or events firing more often than expected.

if (DEBUG) {
    console.println("[TRACE] " +
        "event=" + event.name +
        " type=" + event.type +
        " target=" + event.target.name +
        " value=" + event.value +
        (typeof event.willCommit !== "undefined" ?
            " willCommit=" + event.willCommit : "") +
        (typeof event.change !== "undefined" ?
            " change=" + event.change : "") +
        (typeof event.rc !== "undefined" ?
            " rc=" + event.rc : ""));
}
```

#### console.show() Menu Item for Reader

Adobe Reader doesn't show the Console by default. Add a menu item via a folder-level script to enable it.

```javascript
// ================================================
// Purpose: Add "Show Console" menu item for Reader users
// Event: Folder-level script (auto-executes on Acrobat start)
// Placement: %AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\showConsole.js
// Privilege: Folder-level (privileged)
// Dependencies: None
// ================================================

// WHY: Adobe Reader hides the JavaScript Console by default.
// This folder-level script adds a menu item so developers/testers
// can access the console for debugging and running test scripts.

app.addMenuItem({
    cName: "Show JS Console",
    cParent: "Tools",
    cExec: "console.show();",
    nPos: 0
});
```

#### Debugging Best Practices

| Practice | Rationale |
|---|---|
| **Prefer `console.println` over Acrobat's debugger** | The built-in debugger (`app.execMenuItem("Debugger")`) has significant performance impact and can freeze the UI. `console.println` is lightweight and non-blocking. |
| **Always gate debug output behind `DEBUG` flag** | Remove or gate ALL `console.println` before deployment. Debug output exposes internal field names, logic, and data (SEC-10). |
| **Use `try/finally` to ensure `this.delay` restoration** | If debugging code throws while `this.delay = true`, the UI never repaints. Always restore in `finally` (ERR-04). |
| **Include error details in catch blocks** | `e.message` alone is insufficient. Include `e.fileName` and `e.lineNumber` for precise identification (ERR-03). |
| **Log event.target.name in traces** | Without the target field name, trace output is useless — you can't tell which field triggered the event. |
| **Remove trace scripts before production** | Trace scripts add overhead to every event fire. Even gated behind `DEBUG = false`, the `if` check still runs. Remove entirely for final deployment. |

#### Error Logging Pattern

```javascript
// WHY (ERR-02, ERR-03): The standard error logging pattern captures
// enough detail to identify the failure without exposing sensitive data.

try {
    // complex operation
} catch (e) {
    console.println("ERROR in " +
        (e.fileName || "unknown") + ":" +
        (e.lineNumber || "?") + " — " +
        e.message);
    // Optionally: log to a hidden text field for non-console access
    var logField = this.getField("Debug.ErrorLog");
    if (logField) {
        logField.value += new Date() + ": " + e.message + "\n";
    }
}

