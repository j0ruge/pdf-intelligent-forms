> Reference: pdf-forms → audit/events.md

### 4.4 Event Type Misuse Detector

> **Purpose**: Detect logic placed in the wrong event type — the most common source of broken PDF forms. References event processing order from §2.2 and Principle III.

#### Event Misuse Detection Script Template

```javascript
// ================================================
// Purpose: Detect logic placed in wrong event types
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Misuse findings with correct event and explanation
// ================================================

var _evtRules = [
    {
        id: "EVT-CALC-IN-MOUSEUP",
        event: "MouseUp",
        pattern: /event\s*\.\s*value\s*=\s*(?!["'])|AFSimple_Calculate|calculateNow|Number\s*\(\s*this\.getField/,
        title: "Calculation logic in MouseUp event",
        correctEvent: "Calculate",
        explanation: "Calculate fires automatically when ANY field changes. MouseUp only fires on click — calculations will be stale when users tab between fields or paste values.",
        severity: "High"
    },
    {
        id: "EVT-VALID-IN-CALC",
        event: "Calculate",
        pattern: /event\s*\.\s*rc\s*=\s*false|app\s*\.\s*alert\s*\(\s*["'].*(?:invalid|error|required|must|cannot|please)/i,
        title: "Validation logic in Calculate event",
        correctEvent: "Validate (for field-level) or MouseUp (for form-level pre-submit)",
        explanation: "Calculate fires for ALL fields on every change across the form. Validation alerts here will interrupt the user on unrelated field edits. Use Validate event for field-level or MouseUp for pre-submit validation.",
        severity: "High"
    },
    {
        id: "EVT-ALERT-IN-CALC",
        event: "Calculate",
        pattern: /app\s*\.\s*alert\s*\(/,
        title: "app.alert() in Calculate event",
        correctEvent: "Validate or MouseUp",
        explanation: "app.alert() blocks the UI thread. In Calculate (which fires on every form change), this creates repeated blocking dialogs that make the form unusable.",
        severity: "Critical"
    },
    {
        id: "EVT-SETVALUE-IN-CALC",
        event: "Calculate",
        pattern: /this\s*\.\s*getField\s*\([^)]+\)\s*\.\s*value\s*=/,
        title: "Setting other field values inside Calculate event",
        correctEvent: "Calculate (use event.value for THIS field only)",
        explanation: "Setting another field's value inside Calculate triggers a recalculation cascade. This can cause infinite loops or unexpected calculation order. Each field should compute its OWN value via event.value.",
        severity: "High"
    },
    {
        id: "EVT-FORMAT-IN-KEYSTROKE",
        event: "Keystroke",
        pattern: /AFNumber_Format|AFDate_FormatEx|AFSpecial_Format|AFPercent_Format|util\s*\.\s*printf\s*\(|util\s*\.\s*printd\s*\(/,
        title: "Format logic in Keystroke event",
        correctEvent: "Format",
        explanation: "Keystroke fires per-keypress — applying formatting here causes cursor jumps, disrupts typing, and mangles partial input. Format fires AFTER validation, specifically to transform the display value.",
        severity: "High"
    },
    {
        id: "EVT-SUBMIT-IN-CALC",
        event: "Calculate",
        pattern: /submitForm|mailDoc|mailForm|launchURL/,
        title: "Submission/navigation in Calculate event",
        correctEvent: "MouseUp",
        explanation: "Calculate fires on every field value change across the form. Submission here would send the form on every keystroke. Use MouseUp on a dedicated Submit button.",
        severity: "Critical"
    },
    {
        id: "EVT-DISPLAY-IN-CALC",
        event: "Calculate",
        pattern: /\.display\s*=\s*(?:display\.hidden|display\.visible|display\.noPrint|display\.noView|[0-3]\s*[;,\n])/,
        title: "Visibility toggle in Calculate event",
        correctEvent: "MouseUp (button click) or Validate (conditional)",
        explanation: "Changing field visibility in Calculate fires on every form change, causing fields to flash or flicker. Use MouseUp for user-driven visibility or Validate for value-dependent conditions.",
        severity: "Medium"
    },
    {
        id: "EVT-KEYSTROKE-MISSING-WILLCOMMIT",
        event: "Keystroke",
        pattern: /^(?![\s\S]*event\s*\.\s*willCommit\b)/,
        title: "Keystroke event without willCommit check",
        correctEvent: "Keystroke (with willCommit guard)",
        explanation: "Keystroke fires BOTH per-key and on commit (Tab/Enter). Without checking event.willCommit, commit-time validation runs on every keypress, or per-key filtering runs at commit time. Always branch: if (event.willCommit) { /* commit logic */ } else { /* per-key logic */ }",
        severity: "Medium"
    }
];

console.println("=== EVENT TYPE MISUSE SCAN ===\n");

var _evtFindings = [];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    var eventsToCheck = ["Calculate", "Validate", "Format", "Keystroke",
                         "MouseUp", "MouseDown", "OnFocus", "OnBlur"];

    for (var e = 0; e < eventsToCheck.length; e++) {
        try {
            var script = f.getScript(eventsToCheck[e]);
            if (!script || script.replace(/\s/g, "").length === 0) continue;

            for (var r = 0; r < _evtRules.length; r++) {
                var rule = _evtRules[r];
                if (rule.event === eventsToCheck[e] && rule.pattern.test(script)) {
                    _evtFindings.push({
                        id: rule.id,
                        severity: rule.severity,
                        title: rule.title,
                        field: fname,
                        currentEvent: eventsToCheck[e],
                        correctEvent: rule.correctEvent,
                        explanation: rule.explanation
                    });
                }
            }
        } catch (ex) {}
    }
}

// Report
if (_evtFindings.length === 0) {
    console.println("  No event type misuse detected.\n");
} else {
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _evtFindings.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("  Found " + _evtFindings.length + " event misuse(s):\n");
    for (var r = 0; r < _evtFindings.length; r++) {
        var finding = _evtFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Field: " + finding.field);
        console.println("    Current event: " + finding.currentEvent);
        console.println("    Correct event: " + finding.correctEvent);
        console.println("    Why: " + finding.explanation);
        console.println("");
    }
}

console.println("=== END EVENT MISUSE SCAN ===");
```

#### Event-to-Purpose Matrix (Quick Reference)

| Event | Correct Purpose | Common Misuse | Rule ID |
|---|---|---|---|
| **Calculate** | Derive `event.value` from other fields | Validation alerts, field.value assignment, submitForm, visibility toggle | EVT-VALID-IN-CALC, EVT-ALERT-IN-CALC, EVT-SETVALUE-IN-CALC, EVT-SUBMIT-IN-CALC, EVT-DISPLAY-IN-CALC |
| **Validate** | Accept/reject with `event.rc`, show errors | — (rarely misused) | — |
| **Format** | Transform display via `event.value` | — (rarely misused) | — |
| **Keystroke** | Filter per-key input; commit-time check | Format logic, missing willCommit branch | EVT-FORMAT-IN-KEYSTROKE, EVT-KEYSTROKE-MISSING-WILLCOMMIT |
| **MouseUp** | Actions: submit, navigate, toggle | — (correct for actions) | — |

#### Why Calculate Is the Most Misused Event

Calculate fires for **every field** in the form's calculation order whenever **any** field value changes. Developers often treat it as a "general update" event. This leads to:

1. **Blocking dialogs** — `app.alert()` in Calculate interrupts every keystroke in any field
2. **Cascade loops** — Setting `fieldB.value` inside `fieldA`'s Calculate retriggers all calculations
3. **Premature submission** — `submitForm()` in Calculate sends data on every edit
4. **Flickering UI** — Visibility changes in Calculate cause fields to appear/disappear on every edit

**Correct approach**: Calculate should ONLY set `event.value` for the field it belongs to. All side effects belong in other events.

