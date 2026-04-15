> Reference: pdf-forms → audit/calc-order.md

### 4.8 Calculation Order Auditor

> **Purpose**: Analyze calculation order dependencies, detect circular references, identify `calcOrderIndex` gaps, and verify that chained calculations execute in the correct sequence.

#### Calculation Order Audit Script Template

```javascript
// ================================================
// Purpose: Audit calculation order and detect dependency issues
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Dependency map, order analysis, circular ref detection
// ================================================

console.println("=== CALCULATION ORDER AUDIT ===\n");

var _calcFields = [];
var _dependencies = {}; // fieldName → [dependent field names]
var _calcOrderIssues = [];

// --- 1. Collect all fields with Calculate events ---
console.println("--- Collecting Calculate fields ---");
for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    try {
        var calcScript = f.getScript("Calculate");
        if (!calcScript || calcScript.replace(/\s/g, "").length === 0) continue;

        _calcFields.push({
            name: fname,
            calcOrderIndex: f.calcOrderIndex,
            script: calcScript,
            dependencies: []
        });

        // Parse script to find field dependencies (getField references)
        var depPattern = /(?:this\s*\.\s*)?getField\s*\(\s*["']([^"']+)["']\s*\)/g;
        var match;
        var deps = [];
        while ((match = depPattern.exec(calcScript)) !== null) {
            if (match[1] !== fname) { // exclude self-reference
                deps.push(match[1]);
            }
        }

        // Also check for AFSimple_Calculate field references
        var afPattern = /AFSimple_Calculate\s*\(\s*["'][^"']+["']\s*,\s*\[([^\]]+)\]/g;
        while ((match = afPattern.exec(calcScript)) !== null) {
            var fieldList = match[1].replace(/["'\s]/g, "").split(",");
            for (var fl = 0; fl < fieldList.length; fl++) {
                if (fieldList[fl] !== fname) deps.push(fieldList[fl]);
            }
        }

        _dependencies[fname] = deps;
        _calcFields[_calcFields.length - 1].dependencies = deps;
    } catch (ex) {}
}

console.println("  Fields with Calculate events: " + _calcFields.length + "\n");

// --- 2. Sort by calcOrderIndex and display ---
_calcFields.sort(function(a, b) { return a.calcOrderIndex - b.calcOrderIndex; });

console.println("--- Calculation Order ---");
console.println("  Index | Field Name | Dependencies");
console.println("  ------|------------|-------------");
for (var c = 0; c < _calcFields.length; c++) {
    var cf = _calcFields[c];
    var depStr = cf.dependencies.length > 0 ? cf.dependencies.join(", ") : "(none detected)";
    console.println("  " + cf.calcOrderIndex + " | " + cf.name + " | reads: " + depStr);
}

// --- 3. Detect calcOrderIndex gaps ---
console.println("\n--- Checking for calcOrderIndex issues ---");
var prevIndex = -1;
for (var c = 0; c < _calcFields.length; c++) {
    var cf = _calcFields[c];
    if (cf.calcOrderIndex === prevIndex) {
        _calcOrderIssues.push({
            id: "CALC-DUPLICATE-INDEX",
            severity: "Medium",
            title: "Duplicate calcOrderIndex: " + cf.calcOrderIndex,
            fields: cf.name + " (and previous field)",
            fix: "Assign unique calcOrderIndex values to ensure deterministic order"
        });
    }
    prevIndex = cf.calcOrderIndex;
}

// --- 4. Detect order violations (field reads from a later-calculated field) ---
var calcOrder = {};
for (var c = 0; c < _calcFields.length; c++) {
    calcOrder[_calcFields[c].name] = _calcFields[c].calcOrderIndex;
}

for (var c = 0; c < _calcFields.length; c++) {
    var cf = _calcFields[c];
    for (var d = 0; d < cf.dependencies.length; d++) {
        var depName = cf.dependencies[d];
        if (calcOrder[depName] !== undefined && calcOrder[depName] >= cf.calcOrderIndex) {
            _calcOrderIssues.push({
                id: "CALC-ORDER-VIOLATION",
                severity: "High",
                title: "Field '" + cf.name + "' (index " + cf.calcOrderIndex +
                       ") reads from '" + depName + "' (index " + calcOrder[depName] + ")",
                fields: cf.name + " → " + depName,
                fix: "Ensure " + depName + " calculates BEFORE " + cf.name +
                     ". Set " + depName + ".calcOrderIndex < " + cf.calcOrderIndex
            });
        }
    }
}

// --- 5. Detect circular dependencies ---
console.println("\n--- Checking for circular dependencies ---");
var _visited = {};
var _inStack = {};
var _cycles = [];

function detectCycle(fieldName, path) {
    if (_inStack[fieldName]) {
        var cycleStart = path.indexOf(fieldName);
        _cycles.push(path.slice(cycleStart).concat(fieldName).join(" → "));
        return;
    }
    if (_visited[fieldName]) return;
    _visited[fieldName] = true;
    _inStack[fieldName] = true;
    path.push(fieldName);

    var deps = _dependencies[fieldName] || [];
    for (var d = 0; d < deps.length; d++) {
        if (_dependencies[deps[d]]) { // only follow calc-fields
            detectCycle(deps[d], path.slice());
        }
    }
    _inStack[fieldName] = false;
}

for (var fname in _dependencies) {
    _visited = {};
    _inStack = {};
    detectCycle(fname, []);
}

// Deduplicate cycles
var uniqueCycles = [];
var cycleSet = {};
for (var cy = 0; cy < _cycles.length; cy++) {
    var sortedCycle = _cycles[cy].split(" → ").sort().join(",");
    if (!cycleSet[sortedCycle]) {
        cycleSet[sortedCycle] = true;
        uniqueCycles.push(_cycles[cy]);
    }
}

if (uniqueCycles.length > 0) {
    for (var cy = 0; cy < uniqueCycles.length; cy++) {
        console.println("  [CRITICAL] Circular dependency: " + uniqueCycles[cy]);
        _calcOrderIssues.push({
            id: "CALC-CIRCULAR",
            severity: "Critical",
            title: "Circular dependency detected: " + uniqueCycles[cy],
            fields: uniqueCycles[cy],
            fix: "Break the cycle by removing one dependency or restructuring the calculation chain"
        });
    }
} else {
    console.println("  No circular dependencies detected.");
}

// --- 6. Report ---
console.println("\n=== CALCULATION ORDER SUMMARY ===");
console.println("Fields with Calculate: " + _calcFields.length);
console.println("Issues found: " + _calcOrderIssues.length);

if (_calcOrderIssues.length > 0) {
    var sevOrder = { "Critical": 0, "High": 1, "Medium": 2, "Low": 3 };
    _calcOrderIssues.sort(function(a, b) {
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
    });

    console.println("\nDetailed findings:");
    for (var r = 0; r < _calcOrderIssues.length; r++) {
        var issue = _calcOrderIssues[r];
        console.println("  [" + issue.severity.toUpperCase() + "] " + issue.id + ": " + issue.title);
        console.println("    Fields: " + issue.fields);
        console.println("    Fix: " + issue.fix);
        console.println("");
    }
}

console.println("=== END CALCULATION ORDER AUDIT ===");
```

#### Calculation Order Concepts

| Concept | Description |
|---|---|
| **calcOrderIndex** | Integer property on each field controlling execution order. Lower values execute first. |
| **Dependency** | Field A depends on Field B if A's Calculate script reads B's value. B must calculate first. |
| **Circular dependency** | A reads B, B reads A — creates infinite recalculation or stale values |
| **Order violation** | A reads B, but A.calcOrderIndex < B.calcOrderIndex — A sees B's OLD value |
| **Duplicate index** | Two fields share the same calcOrderIndex — execution order is non-deterministic |

#### Common Calculation Order Fixes

| Issue | Fix |
|---|---|
| Line totals calculate after grand total | Set line total `calcOrderIndex` < grand total `calcOrderIndex` |
| Tax calculates before subtotal | Set subtotal `calcOrderIndex` < tax `calcOrderIndex` |
| Circular: A reads B, B reads A | Restructure: create an intermediate field C that both read, or combine into one calculation |
| Non-deterministic order after field rename | Renaming fields resets `calcOrderIndex` — reassign all indices after rename |

---

