> Reference: pdf-forms → test/performance.md

### 5.3 Performance Benchmarks

#### Calculation Cycle Timing

Measure how long a full `calculateNow()` cycle takes. Runs multiple iterations and reports the average, minimum, and maximum. Use this to establish baseline performance and detect regressions.

```javascript
// === Performance Benchmark: Calculation Cycle Timing ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Measure the time required for a full calculation cycle.
// Reports average, min, and max over multiple iterations.
//
// WHY: Acrobat recalculates ALL calculated fields every time any field
// value changes. If the calculation cycle exceeds ~200ms, users will
// perceive noticeable lag when typing. This benchmark quantifies that.

console.println("=== Performance Benchmark: Calculation Cycle ===");
console.println("");

var ITERATIONS = 10;
var times = [];

// --- Warm-up pass (not measured) ---
// WHY: The first calculateNow() after opening a PDF may be slower due to
// JIT compilation, field property caching, and initial script parsing.
// A warm-up pass ensures the benchmark measures steady-state performance.
this.calculateNow();

// --- Timed iterations ---
for (var i = 0; i < ITERATIONS; i++) {
    var start = new Date().getTime();
    this.calculateNow();
    var end = new Date().getTime();
    times.push(end - start);
}

// --- Calculate statistics ---
var sum = 0;
var min = times[0];
var max = times[0];

for (var j = 0; j < times.length; j++) {
    sum += times[j];
    if (times[j] < min) { min = times[j]; }
    if (times[j] > max) { max = times[j]; }
}

var avg = Math.round(sum / times.length);

console.println("  Iterations: " + ITERATIONS);
console.println("  Average:    " + avg + " ms");
console.println("  Min:        " + min + " ms");
console.println("  Max:        " + max + " ms");
console.println("  Raw times:  [" + times.join(", ") + "] ms");
console.println("");

// --- Performance targets ---
// WHY: These thresholds are based on user-perceived responsiveness.
// Under 50ms feels instant. 50-200ms is acceptable but noticeable.
// Over 500ms feels sluggish and may cause users to think the form is broken.
if (avg < 50) {
    console.println("  VERDICT: EXCELLENT (<50ms) — form feels instant");
} else if (avg < 200) {
    console.println("  VERDICT: ACCEPTABLE (50-200ms) — minor lag possible");
} else if (avg < 500) {
    console.println("  VERDICT: SLOW (200-500ms) — user may notice lag");
    console.println("  RECOMMENDATION: Review Section 3.2 Master Calculation Pattern (PERF-04)");
} else {
    console.println("  VERDICT: CRITICAL (>500ms) — form feels unresponsive");
    console.println("  RECOMMENDATION: Implement this.calculate = false/true batching");
    console.println("  RECOMMENDATION: Reduce number of Calculate events (consolidate into master calc)");
}

console.println("");
console.println("========================================");
```

#### Field Count and Complexity Report

Count total fields, fields with Calculate events, and fields by type. This provides context for interpreting performance numbers and identifies forms that may benefit from the master calculation pattern.

```javascript
// === Performance Benchmark: Field Count & Complexity Report ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Report the form's structural complexity — total fields, field
// types, and which fields have Calculate events. This contextualizes
// the performance benchmark results.

console.println("=== Field Count & Complexity Report ===");
console.println("");

var totalFields = this.numFields;
var typeCount = {};
var calcFields = [];
var scriptedFields = 0;

// WHY: We iterate all fields by index rather than by name because
// this.numFields + this.getNthFieldName() is the standard enumeration
// pattern. There is no getAllFields() method in Acrobat JavaScript.

for (var i = 0; i < totalFields; i++) {
    var name = this.getNthFieldName(i);
    var f = this.getField(name);
    if (!f) { continue; }

    // Count by type
    var t = f.type;
    if (!typeCount[t]) { typeCount[t] = 0; }
    typeCount[t]++;

    // Check for Calculate event
    // WHY: getScript("Calculate") returns the script text if a Calculate
    // event is assigned, or "" if none is set.
    try {
        var calcScript = f.getScript("Calculate");
        if (calcScript && calcScript.length > 0) {
            calcFields.push(name);
        }
    } catch (e) {
        // WHY: getScript may throw for certain field types (buttons)
        // or event types not applicable to that field. Ignore silently.
    }

    // Check for any scripted event
    var eventNames = ["Calculate", "Validate", "Format",
        "Keystroke", "MouseUp", "MouseDown", "OnFocus", "OnBlur"];
    for (var k = 0; k < eventNames.length; k++) {
        try {
            var script = f.getScript(eventNames[k]);
            if (script && script.length > 0) {
                scriptedFields++;
                break;  // count each field only once
            }
        } catch (e2) { /* ignore */ }
    }
}

// --- Report ---
console.println("  Total fields:           " + totalFields);
console.println("  Fields with scripts:    " + scriptedFields);
console.println("  Fields with Calculate:  " + calcFields.length);
console.println("");

console.println("  Fields by type:");
for (var typeName in typeCount) {
    if (typeCount.hasOwnProperty(typeName)) {
        console.println("    " + typeName + ": " + typeCount[typeName]);
    }
}

console.println("");

// --- Performance guidance ---
if (totalFields < 50) {
    console.println("  GUIDANCE: Small form (<50 fields) — performance concerns unlikely");
    console.println("  TARGET: <50ms per calculateNow() cycle");
} else if (totalFields < 200) {
    console.println("  GUIDANCE: Medium form (50-200 fields) — monitor calc cycle time");
    console.println("  TARGET: <200ms per calculateNow() cycle");
} else {
    console.println("  GUIDANCE: Large form (200+ fields) — consider master calculation pattern");
    console.println("  TARGET: <500ms per calculateNow() cycle");
    console.println("  SEE: Section 3.2 Master Calculation Pattern (PERF-04)");
}

if (calcFields.length > 30) {
    console.println("");
    console.println("  WARNING: " + calcFields.length
        + " Calculate events detected.");
    console.println("  RECOMMENDATION: Consider consolidating into a master Calculate");
    console.println("  function on a single hub field (see PERF-04 in Section 3.2).");
}

console.println("");

// --- List calculated fields and their calcOrderIndex ---
if (calcFields.length > 0) {
    console.println("  Calculated fields (sorted by calcOrderIndex):");
    // Build sortable array
    var calcInfo = [];
    for (var c = 0; c < calcFields.length; c++) {
        var cf = this.getField(calcFields[c]);
        if (cf) {
            calcInfo.push({
                name: calcFields[c],
                idx: cf.calcOrderIndex
            });
        }
    }
    // Sort by calcOrderIndex
    calcInfo.sort(function(a, b) { return a.idx - b.idx; });
    for (var s = 0; s < calcInfo.length; s++) {
        console.println("    [" + calcInfo[s].idx + "] "
            + calcInfo[s].name);
    }
}

console.println("");
console.println("========================================");
```

#### Stress Test — Full Cycle Under Load

Set all input fields to various states (empty, zero, valid values) and measure the calculation cycle for each state. This reveals whether performance varies with data content.

```javascript
// === Performance Benchmark: Stress Test ===
// Run in Acrobat Pro JavaScript Console (Ctrl+J)
// Select all code → Ctrl+Enter to execute
//
// PURPOSE: Measure calculation performance under three data states —
// all empty, all zero, and all valid — to detect content-dependent
// performance issues.
//
// IMPORTANT: Customize the inputFields array with YOUR form's input
// field names before running.

console.println("=== Performance Benchmark: Stress Test ===");
console.println("");

// --- Customize: List all INPUT (non-calculated) fields ---
var inputFields = [
    "Order.Line1.Qty", "Order.Line1.UnitPrice",
    "Order.Line2.Qty", "Order.Line2.UnitPrice",
    "Order.Line3.Qty", "Order.Line3.UnitPrice",
    "Order.Line4.Qty", "Order.Line4.UnitPrice",
    "Order.Line5.Qty", "Order.Line5.UnitPrice",
    "Order.TaxRate", "Order.DiscountPercent"
];

var ITERATIONS = 5;

/**
 * setAllFields - Set all input fields to a given value.
 * @param {string} val - The value to assign
 */
function setAllFields(val) {
    for (var i = 0; i < inputFields.length; i++) {
        var f = this.getField(inputFields[i]);
        if (f) { f.value = val; }
    }
}

/**
 * benchmarkCycle - Measure average calculateNow() time.
 * @param {number} iters - Number of iterations
 * @returns {number} Average time in ms
 */
function benchmarkCycle(iters) {
    var total = 0;
    for (var i = 0; i < iters; i++) {
        var s = new Date().getTime();
        this.calculateNow();
        var e = new Date().getTime();
        total += (e - s);
    }
    return Math.round(total / iters);
}

// --- Test 1: All empty ---
setAllFields.call(this, "");
var emptyAvg = benchmarkCycle.call(this, ITERATIONS);
console.println("  All empty:  " + emptyAvg + " ms avg ("
    + ITERATIONS + " iterations)");

// --- Test 2: All zero ---
setAllFields.call(this, "0");
var zeroAvg = benchmarkCycle.call(this, ITERATIONS);
console.println("  All zero:   " + zeroAvg + " ms avg ("
    + ITERATIONS + " iterations)");

// --- Test 3: All valid values ---
// WHY: Valid values exercise more code paths in calculations (e.g.,
// the non-zero branches of if/else, division operations, formatting).
for (var i = 0; i < inputFields.length; i++) {
    var f = this.getField(inputFields[i]);
    if (f) {
        // Assign incrementing values to create variety
        f.value = String((i + 1) * 10);
    }
}
var validAvg = benchmarkCycle.call(this, ITERATIONS);
console.println("  All valid:  " + validAvg + " ms avg ("
    + ITERATIONS + " iterations)");

// --- Summary ---
console.println("");
var worst = Math.max(emptyAvg, zeroAvg, validAvg);
if (worst < 50) {
    console.println("  VERDICT: All states under 50ms — EXCELLENT");
} else if (worst < 200) {
    console.println("  VERDICT: Worst case " + worst + "ms — ACCEPTABLE");
} else if (worst < 500) {
    console.println("  VERDICT: Worst case " + worst + "ms — SLOW");
    console.println("  RECOMMENDATION: Profile which Calculate events are slowest");
} else {
    console.println("  VERDICT: Worst case " + worst + "ms — CRITICAL");
    console.println("  RECOMMENDATION: Implement master calculation pattern (PERF-04)");
}

// --- Detect content-dependent variance ---
var variance = Math.abs(validAvg - emptyAvg);
if (variance > 50) {
    console.println("");
    console.println("  NOTE: " + variance + "ms variance between empty and valid data.");
    console.println("  This suggests calculations have content-dependent performance.");
    console.println("  Review Calculate events for expensive operations (loops, regex, getField in loops).");
}

console.println("");
console.println("========================================");
```

