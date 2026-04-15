> Reference: pdf-forms → audit/performance.md

### 4.5 Performance Anti-Pattern Detector

> **Purpose**: Detect performance anti-patterns that cause slow calculation cycles, UI flicker, and unresponsive forms — especially in forms with 50+ fields.

#### Performance Anti-Pattern Detection Script Template

```javascript
// ================================================
// Purpose: Detect performance anti-patterns in form scripts
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Performance findings with impact estimates and fixes
// ================================================

var _perfRules = [
    {
        id: "PERF-GETFIELD-LOOP",
        pattern: /for\s*\([^)]*\)\s*\{[\s\S]{0,500}this\s*\.\s*getField\s*\(/,
        title: "getField() called inside a loop without caching",
        impact: "getField() performs a name lookup on every call. In loops over many fields, this causes O(n×m) lookups instead of O(n).",
        fix: "Cache field references before the loop: var fields = []; for (...) { fields.push(this.getField(names[i])); } then iterate the cached array.",
        severity: "High",
        estimatedImpact: "~2-10ms per uncached getField in a 100+ field form"
    },
    {
        id: "PERF-NO-DELAY",
        pattern: /(?:\.fillColor\s*=|\.strokeColor\s*=|\.display\s*=|\.readonly\s*=|\.required\s*=)[\s\S]{0,300}(?:\.fillColor\s*=|\.strokeColor\s*=|\.display\s*=|\.readonly\s*=|\.required\s*=)/,
        title: "Multiple field property changes without this.delay",
        impact: "Each property change triggers an immediate UI repaint. Updating 10+ fields without delay causes visible flicker and blocks the UI thread.",
        fix: "Wrap batch updates: this.delay = true; try { /* updates */ } finally { this.delay = false; }",
        severity: "High",
        estimatedImpact: "~50-200ms flicker for 10+ field updates"
    },
    {
        id: "PERF-NUMFIELDS-IN-CALC",
        pattern: /this\s*\.\s*numFields|this\s*\.\s*getNthFieldName/,
        title: "numFields/getNthFieldName in Calculate event",
        impact: "Calculate fires for every field on every value change. Iterating all fields inside Calculate makes each edit O(n²) where n is total field count.",
        fix: "Move field iteration to a document-level function called from MouseUp, or maintain a cached field list.",
        severity: "Critical",
        estimatedImpact: ">500ms per keystroke in forms with 200+ fields"
    },
    {
        id: "PERF-SETTIMEOUT-POLL",
        pattern: /app\s*\.\s*setTimeOut\s*\([\s\S]{0,200}app\s*\.\s*setTimeOut|setInterval/,
        title: "Polling loop via setTimeOut/setInterval",
        impact: "Acrobat is single-threaded. Polling loops consume CPU continuously, making the form sluggish and draining battery on laptops.",
        fix: "Replace polling with event-driven patterns: use Calculate for value-dependent logic, MouseUp for user actions. If polling is truly needed, use long intervals (>5000ms).",
        severity: "Medium",
        estimatedImpact: "Continuous CPU usage, battery drain"
    },
    {
        id: "PERF-EXCESSIVE-CALC",
        title: "Excessive Calculate scripts (>20 fields with Calculate)",
        impact: "Every field with a Calculate event runs on every value change. With 50+ Calculate fields, a single edit triggers 50+ script executions.",
        fix: "Use master calculation pattern: one hub field runs all calculations, set calcOrderIndex to run last. Other fields use AFSimple_Calculate for simple sums or no Calculate event.",
        severity: "Medium",
        estimatedImpact: "~5-20ms per Calculate script × field count per edit"
    },
    {
        id: "PERF-CALCULATENOW-LOOP",
        pattern: /for\s*\([^)]*\)\s*\{[\s\S]{0,500}this\s*\.\s*calculateNow\s*\(\s*\)/,
        title: "calculateNow() called inside a loop",
        impact: "calculateNow() triggers a full recalculation cycle. Calling it inside a loop causes n full cycles instead of 1.",
        fix: "Set all field values first, then call this.calculateNow() once after the loop.",
        severity: "Critical",
        estimatedImpact: "Full calc cycle per iteration — exponential slowdown"
    },
    {
        id: "PERF-NO-CALC-SUSPEND",
        pattern: /for\s*\([^)]*\)\s*\{[\s\S]{0,300}\.value\s*=/,
        title: "Batch value assignment without suspending calculation",
        impact: "Each field.value assignment triggers a full recalculation cycle. Setting 20 fields triggers 20 cycles.",
        fix: "Suspend: this.calculate = false; try { /* set values */ } finally { this.calculate = true; this.calculateNow(); }",
        severity: "High",
        estimatedImpact: "20 fields × calc cycle time instead of 1 cycle"
    }
];

console.println("=== PERFORMANCE ANTI-PATTERN SCAN ===\n");

var _perfFindings = [];

// Check field scripts for pattern-based rules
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

            for (var r = 0; r < _perfRules.length; r++) {
                var rule = _perfRules[r];
                if (!rule.pattern) continue;
                // numFields check only applies in Calculate
                if (rule.id === "PERF-NUMFIELDS-IN-CALC" && events[e] !== "Calculate") continue;
                if (rule.pattern.test(script)) {
                    _perfFindings.push({
                        id: rule.id,
                        severity: rule.severity,
                        title: rule.title,
                        location: fname + " / " + events[e],
                        impact: rule.impact,
                        fix: rule.fix,
                        estimated: rule.estimatedImpact
                    });
                }
            }
        } catch (ex) {}
    }
}

// Structural check: count fields with Calculate events
var calcFieldCount = 0;
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;
    try {
        var calcScript = f.getScript("Calculate");
        if (calcScript && calcScript.replace(/\s/g, "").length > 0) {
            calcFieldCount++;
        }
    } catch (ex) {}
}
if (calcFieldCount > 20) {
    _perfFindings.push({
        id: "PERF-EXCESSIVE-CALC",
        severity: "Medium",
        title: "Excessive Calculate scripts: " + calcFieldCount + " fields with Calculate events",
        location: "Form-wide",
        impact: "Every value change triggers " + calcFieldCount + " Calculate script executions",
        fix: "Consider master calculation pattern: consolidate into 1-3 hub fields",
        estimated: "~" + (calcFieldCount * 10) + "ms per edit (estimated)"
    });
}

// Report
if (_perfFindings.length === 0) {
    console.println("  No performance anti-patterns detected.");
    console.println("  Fields with Calculate events: " + calcFieldCount + "\n");
} else {
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _perfFindings.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("  Found " + _perfFindings.length + " performance issue(s):\n");
    for (var r = 0; r < _perfFindings.length; r++) {
        var finding = _perfFindings[r];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Location: " + finding.location);
        console.println("    Impact: " + finding.impact);
        console.println("    Estimated: " + finding.estimated);
        console.println("    Fix: " + finding.fix);
        console.println("");
    }
}

console.println("=== END PERFORMANCE SCAN ===");
```

#### Performance Targets

| Form Size | Target Calc Cycle | Strategy |
|---|---|---|
| < 50 fields | < 50ms | Standard Calculate events per field |
| 50–200 fields | < 200ms | Cache field refs, use `this.delay`, consider master calc |
| 200+ fields | < 500ms | Master calculation pattern, `this.calculate = false` for batch, `this.delay = true` |
| 500+ fields | Flag for review | Split into multiple PDFs or use page template spawning |

#### Master Calculation Pattern (Performance Solution)

For forms with 50+ calculated fields, consolidate into a single hub:

```javascript
// Document-level script: all calculation logic in one place
function MasterCalc() {
    this.delay = true;
    this.calculate = false;
    try {
        var subtotal = 0;
        for (var i = 0; i < 50; i++) {
            var qty = this.getField("Line." + i + ".Qty");
            var price = this.getField("Line." + i + ".Price");
            var line = this.getField("Line." + i + ".Total");
            if (qty && price && line) {
                var val = Number(qty.value) * Number(price.value);
                if (isNaN(val)) val = 0;
                line.value = val;
                subtotal += val;
            }
        }
        var tax = this.getField("Tax");
        var grand = this.getField("GrandTotal");
        if (tax) tax.value = subtotal * 0.1;
        if (grand) grand.value = subtotal + Number(tax.value);
    } finally {
        this.calculate = true;
        this.delay = false;
    }
}

// Hub field's Calculate event (calcOrderIndex = 9999):
// event.value = ""; MasterCalc.call(this);
```

