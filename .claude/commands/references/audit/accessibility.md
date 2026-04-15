> Reference: pdf-forms → audit/accessibility.md

### 4.6 Accessibility Gap Detector

> **Purpose**: Detect accessibility gaps that prevent screen readers, keyboard-only users, and assistive technologies from using the form correctly. References WCAG 2.1 AA and PDF/UA (ISO 14289-1).

#### Accessibility Gap Detection Script Template

```javascript
// ================================================
// Purpose: Audit form accessibility compliance
// Event: Console (Ctrl+J)
// Privilege: Console (privileged)
// Output: Accessibility findings by WCAG/PDF/UA criteria
// ================================================

console.println("=== ACCESSIBILITY GAP SCAN ===\n");

var _a11yFindings = [];

// --- 1. Check userName (tooltip) on every field ---
console.println("--- Checking field tooltips (userName) ---");
var missingTooltipCount = 0;
var missingTooltipFields = [];

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    // Skip hidden fields (display.hidden or display.noView)
    if (f.display === display.hidden || f.display === display.noView) continue;

    if (!f.userName || f.userName.replace(/\s/g, "").length === 0) {
        missingTooltipCount++;
        missingTooltipFields.push(fname + " [" + f.type + "]");
        _a11yFindings.push({
            id: "A11Y-TOOLTIP",
            severity: "High",
            field: fname,
            title: "Missing userName (tooltip) — screen readers announce field name as tooltip",
            fix: "Set field.userName to a human-readable description: e.g., 'First Name', 'Email Address'"
        });
    }
}
console.println("  Fields missing tooltip: " + missingTooltipCount + " of " + this.numFields);
if (missingTooltipFields.length > 0 && missingTooltipFields.length <= 20) {
    for (var t = 0; t < missingTooltipFields.length; t++) {
        console.println("    - " + missingTooltipFields[t]);
    }
} else if (missingTooltipFields.length > 20) {
    for (var t = 0; t < 10; t++) {
        console.println("    - " + missingTooltipFields[t]);
    }
    console.println("    ... and " + (missingTooltipFields.length - 10) + " more");
}

// --- 2. Required fields indicated by color alone ---
console.println("\n--- Checking required field indicators ---");
var colorOnlyRequired = 0;

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f) continue;

    if (f.required) {
        var hasTextIndicator = f.userName && /required|mandatory|\*/i.test(f.userName);
        var hasColorChange = !color.equal(f.fillColor, color.transparent) &&
                             !color.equal(f.fillColor, color.white);

        if (hasColorChange && !hasTextIndicator) {
            colorOnlyRequired++;
            _a11yFindings.push({
                id: "A11Y-COLOR-ONLY",
                severity: "High",
                field: fname,
                title: "Required field uses color indicator only — no text cue",
                fix: "Add '(required)' suffix to userName tooltip: field.userName = 'Field Label (required)'"
            });
        }
    }
}
console.println("  Required fields with color-only indicator: " + colorOnlyRequired);

// --- 3. Document language ---
console.println("\n--- Checking document metadata ---");
try {
    var lang = this.language;
    if (!lang || lang === "" || lang === "null") {
        console.println("  [HIGH] Missing document language");
        _a11yFindings.push({
            id: "A11Y-LANG",
            severity: "High",
            field: "Document",
            title: "Missing document language — screen readers cannot determine pronunciation",
            fix: "Set via Acrobat Pro: File > Properties > Advanced > Language. Or programmatically (privileged)."
        });
    } else {
        console.println("  Document language: " + lang + " (OK)");
    }
} catch (e) {
    console.println("  Could not check document language: " + e.message);
}

// --- 4. Document title ---
try {
    var title = this.info.Title;
    if (!title || title.replace(/\s/g, "").length === 0) {
        console.println("  [HIGH] Missing document title");
        _a11yFindings.push({
            id: "A11Y-TITLE",
            severity: "High",
            field: "Document",
            title: "Missing document title — assistive technologies use this to identify the document",
            fix: "Set this.info.Title = 'Form Title' in document-level script or via File > Properties > Description."
        });
    } else {
        console.println("  Document title: " + title + " (OK)");
    }
} catch (e) {
    console.println("  Could not check document title: " + e.message);
}

// --- 5. Tab order ---
console.println("\n--- Checking tab order ---");
try {
    for (var p = 0; p < this.numPages; p++) {
        var tabOrder = this.getPageTabOrder(p);
        if (tabOrder !== "structure" && tabOrder !== "S") {
            _a11yFindings.push({
                id: "A11Y-TABORDER",
                severity: "Medium",
                field: "Page " + p,
                title: "Tab order is not set to 'Structure' (current: '" + tabOrder + "')",
                fix: "Set via Acrobat Pro: Page Thumbnails > right-click page > Page Properties > Tab Order > Use Document Structure. Or: this.setPageTabOrder(p, 'structure')"
            });
        }
    }
} catch (e) {
    console.println("  Could not check tab order: " + e.message);
}

// --- 6. Radio groups with missing export values ---
console.println("\n--- Checking radio button export values ---");
var radioIssues = 0;

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f || f.type !== "radiobutton") continue;

    try {
        var widgets = f.getArray();
        for (var w = 0; w < widgets.length; w++) {
            var ev = widgets[w].exportValues;
            if (!ev || ev === "Off" || ev === "") {
                radioIssues++;
                _a11yFindings.push({
                    id: "A11Y-RADIO-EXPORT",
                    severity: "Medium",
                    field: fname + " (widget " + w + ")",
                    title: "Radio button missing meaningful export value",
                    fix: "Set unique, descriptive export values for each radio widget (e.g., 'Yes', 'No', 'Maybe')"
                });
            }
        }
    } catch (e) {}
}
console.println("  Radio buttons with missing export values: " + radioIssues);

// --- 7. Checkbox export values ---
console.println("\n--- Checking checkbox export values ---");
var checkboxIssues = 0;

for (var i = 0; i < this.numFields; i++) {
    var fname = this.getNthFieldName(i);
    var f = this.getField(fname);
    if (!f || f.type !== "checkbox") continue;

    try {
        var ev = f.exportValues;
        if (!ev || ev === "" || ev === "Yes") {
            // "Yes" is the default — may be intentional but could be more descriptive
            if (ev === "Yes") {
                // Only flag if there are multiple checkboxes (likely a group)
            } else {
                checkboxIssues++;
                _a11yFindings.push({
                    id: "A11Y-CHECKBOX-EXPORT",
                    severity: "Low",
                    field: fname,
                    title: "Checkbox with empty export value",
                    fix: "Set a descriptive export value reflecting what the checkbox represents"
                });
            }
        }
    } catch (e) {}
}

// --- Summary ---
console.println("\n=== ACCESSIBILITY SUMMARY ===");
console.println("Total findings: " + _a11yFindings.length);

var sevCounts = { "Critical": 0, "High": 0, "Medium": 0, "Low": 0 };
for (var f = 0; f < _a11yFindings.length; f++) {
    sevCounts[_a11yFindings[f].severity]++;
}
console.println("  Critical: " + sevCounts["Critical"]);
console.println("  High: " + sevCounts["High"]);
console.println("  Medium: " + sevCounts["Medium"]);
console.println("  Low: " + sevCounts["Low"]);

if (_a11yFindings.length > 0) {
    console.println("\nDetailed findings:");
    for (var f = 0; f < _a11yFindings.length; f++) {
        var finding = _a11yFindings[f];
        console.println("  [" + finding.severity.toUpperCase() + "] " + finding.id + ": " + finding.title);
        console.println("    Field: " + finding.field);
        console.println("    Fix: " + finding.fix);
        console.println("");
    }
}

console.println("=== END ACCESSIBILITY SCAN ===");
```

#### Accessibility Checks Reference

| Check | WCAG Criterion | What It Verifies | Severity |
|---|---|---|---|
| userName (tooltip) | 1.3.1, 4.1.2 | Every visible field has a human-readable label | High |
| Color-only indicators | 1.4.1 | Required/error states use text + color (not color alone) | High |
| Document language | 3.1.1 | Document has a language tag for screen readers | High |
| Document title | 2.4.2 | Document has a descriptive title | High |
| Tab order | 2.4.3 | Pages use "Structure" tab order (not row/column) | Medium |
| Radio export values | 4.1.2 | Radio buttons have meaningful export values | Medium |
| Checkbox export values | 4.1.2 | Checkboxes have descriptive export values | Low |

#### Recommended External Tools

| Tool | Purpose | Cost |
|---|---|---|
| **PAC (PDF Accessibility Checker)** | Full PDF/UA compliance check | Free |
| **Acrobat Pro Accessibility Checker** | Built-in automated + manual checks | Included with Acrobat Pro |
| **NVDA** | Screen reader testing | Free |
| **WebAIM Contrast Checker** | Color contrast validation (4.5:1 AA) | Free |

