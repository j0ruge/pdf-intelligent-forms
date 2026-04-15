> Reference: pdf-forms → generate/templates.md

### 3.7b Page Templates

Page templates enable dynamic content in AcroForms — spawning new pages with pre-designed field layouts (the AcroForms alternative to XFA dynamic forms). OCG (Optional Content Groups) provide layer-based visibility control.

#### Template.spawn Pattern

A hidden page in the PDF serves as a template. `Template.spawn()` creates a copy with all fields, annotations, and layout intact. With `bRename=true`, spawned fields are prefixed with `P<pageNum>.` to avoid name collisions.

```javascript
// ================================================
// Purpose: Spawn a new row/page from a hidden template
// Event: Mouse Up on "Add Row" button
// Placement: AddRow.Button field > Mouse Up tab
// Privilege: Non-privileged
// Dependencies: Template page named "RowTemplate" (hidden)
// ================================================

// WHY: Template.spawn is the AcroForms way to add dynamic content.
// Unlike XFA (which Acrobat no longer supports well), this works
// across all viewers and maintains AcroForms compatibility.

// --- Setup: Hide the template page and get a reference ---
// (This runs once at document level or is already set in the PDF)
// var tmpl = this.getTemplate("RowTemplate");
// tmpl.hidden = true;

// --- Spawn a new page ---
// WHY (NAME-06): bRename=true causes Acrobat to prefix all field names
// on the spawned page with P<pageNumber>. For page 2, a field named
// "Line.Qty" becomes "P2.Line.Qty". Code MUST account for this prefix.

var tmpl = this.getTemplate("RowTemplate");
if (!tmpl) {
    app.alert("Template 'RowTemplate' not found.");
} else {
    // Track row count in a document-level variable or hidden field
    var counterField = this.getField("Meta.RowCount");
    if (!counterField) {
        app.alert("Counter field 'Meta.RowCount' not found.");
    } else {
        var currentCount = Number(counterField.value) || 0;
        var newPage = this.numPages; // spawn at end

        // WHY: nPage = -1 means "append after last page".
        // bRename = true adds P<n> prefix to avoid field name collisions.
        // bOverlay = false means "replace page content" — use true to overlay.
        tmpl.spawn({
            nPage: newPage,
            bRename: true,
            bOverlay: false
        });

        currentCount++;
        counterField.value = currentCount;

        debugLog("Spawned row " + currentCount + " on page " + newPage);
    }
}
```

#### Dynamic Row Add/Remove Button Scripts

```javascript
// ================================================
// Purpose: Remove the last spawned row/page
// Event: Mouse Up on "Remove Row" button
// Placement: RemoveRow.Button field > Mouse Up tab
// Privilege: Non-privileged
// Dependencies: Meta.RowCount field, spawned pages
// ================================================

var counterField = this.getField("Meta.RowCount");
if (!counterField) return;

var currentCount = Number(counterField.value) || 0;
if (currentCount <= 0) {
    app.alert("No rows to remove.");
} else {
    // WHY: deletePage removes the page and all its fields. The page
    // index is 0-based. The last page is (numPages - 1).
    var pageToDelete = this.numPages - 1;

    // Safety: don't delete the first page (base form) or template page
    if (pageToDelete < 2) {
        app.alert("Cannot remove base form pages.");
    } else {
        this.deletePages({ nStart: pageToDelete, nEnd: pageToDelete });
        currentCount--;
        counterField.value = currentCount;

        // Recalculate after removing a row
        this.calculateNow();
    }
}
```

#### Spawned Field Value Collection for Calculations

When spawned pages use `bRename=true`, field names get a `P<n>.` prefix. Calculations that sum across spawned rows must iterate using this prefix pattern.

```javascript
// ================================================
// Purpose: Sum a field across all spawned rows
// Event: Calculate event on GrandTotal field (or document-level function)
// Placement: GrandTotal field > Calculate tab, or Document JavaScripts
// Privilege: Non-privileged
// Dependencies: Meta.RowCount, spawned pages with P<n> prefix
// ================================================

// WHY: With bRename=true, page 2's fields are "P2.Line.Qty",
// page 3's are "P3.Line.Qty", etc. Page 0 and 1 (base form and
// template) use unprefixed names.

function sumSpawnedField(fieldSuffix) {
    var total = 0;
    var counter = this.getField("Meta.RowCount");
    var rowCount = counter ? Number(counter.value) || 0 : 0;

    // Sum the base form field (page 0/1, no prefix)
    var baseField = this.getField(fieldSuffix);
    if (baseField) {
        var baseVal = Number(baseField.value);
        if (!isNaN(baseVal)) total += baseVal;
    }

    // Sum spawned page fields (P2, P3, P4, ...)
    // WHY: Spawned pages start at page 2 (page 0 = form, page 1 = template).
    // The prefix is P<pageNum> where pageNum is the 0-based page index.
    for (var p = 2; p < 2 + rowCount; p++) {
        var spawnedName = "P" + p + "." + fieldSuffix;
        var sf = this.getField(spawnedName);
        if (sf) {
            var val = Number(sf.value);
            if (!isNaN(val)) total += val;
        }
    }

    return total;
}

// Usage in Calculate event:
// event.value = sumSpawnedField.call(this, "Line.Total");
```

#### OCG Layer Visibility Toggle Pattern

Optional Content Groups (OCG / layers) provide page-level visibility control without field manipulation. Useful for showing/hiding entire sections of content including static text and graphics.

```javascript
// ================================================
// Purpose: Toggle OCG layer visibility
// Event: Mouse Up on toggle button
// Placement: LayerToggle.Button field > Mouse Up tab
// Privilege: Non-privileged
// Dependencies: OCG layers defined in the PDF
// ================================================

// WHY: OCG layers control visibility of static content (text, images,
// graphics) that is NOT a form field. For form field visibility,
// use field.display. For page section visibility including both
// static content AND fields, combine OCG toggle with field.display.

// --- List all OCG layers ---
var ocgs = this.getOCGs();
if (!ocgs || ocgs.length === 0) {
    app.alert("No layers found in this document.");
} else {
    // Toggle a specific layer by name
    var targetLayerName = "DetailSection";
    for (var i = 0; i < ocgs.length; i++) {
        if (ocgs[i].name === targetLayerName) {
            // Toggle: if visible, hide; if hidden, show
            ocgs[i].state = !ocgs[i].state;
            debugLog("Layer '" + targetLayerName + "' state: " + ocgs[i].state);
            break;
        }
    }
}
```

```javascript
// ================================================
// Purpose: Show/hide layer based on checkbox state
// Event: Mouse Up on controlling checkbox
// Placement: ShowDetails.Checkbox field > Mouse Up tab
// Privilege: Non-privileged
// Dependencies: OCG layer named "DetailLayer"
// ================================================

var isChecked = (event.target.value !== "Off");
var ocgs = this.getOCGs();

if (ocgs) {
    for (var i = 0; i < ocgs.length; i++) {
        if (ocgs[i].name === "DetailLayer") {
            ocgs[i].state = isChecked;
        }
    }
}

// Also toggle any form fields in the detail section
// WHY: OCG only controls static content visibility. Form fields
// on that layer need their display property set separately.
this.delay = true;
try {
    var detailFields = ["Detail.Field1", "Detail.Field2", "Detail.Field3"];
    for (var f = 0; f < detailFields.length; f++) {
        var field = this.getField(detailFields[f]);
        if (field) {
            field.display = isChecked ? display.visible : display.hidden;
        }
    }
} finally {
    this.delay = false;
}
```

#### ListOCGs() — Debug Helper

```javascript
// Console utility: list all OCG layers with current state
function ListOCGs() {
    var ocgs = this.getOCGs();
    if (!ocgs || ocgs.length === 0) {
        console.println("No OCG layers found.");
        return;
    }
    console.println("=== OCG Layers (" + ocgs.length + ") ===");
    for (var i = 0; i < ocgs.length; i++) {
        console.println("  " + ocgs[i].name +
            " | state=" + ocgs[i].state +
            " | initState=" + ocgs[i].initState +
            " | locked=" + ocgs[i].locked);
    }
}
```

#### Quick Reference Table

| Dynamic Need | Pattern | Key Considerations |
|---|---|---|
| Add repeating rows | `Template.spawn({bRename:true})` | Fields get `P<pageNum>.` prefix; track count in hidden field |
| Remove last row | `this.deletePages({nStart:n, nEnd:n})` | Never delete base form or template page |
| Sum across spawned rows | Iterate `P2.`, `P3.`, ... with field suffix | Use `Meta.RowCount` to know how many pages exist |
| Toggle static content | `this.getOCGs()` → set `.state` | OCG controls static content only; combine with `field.display` for form fields |
| Show/hide section with fields + static | OCG toggle + field.display loop | Wrap field updates in `this.delay` for performance |

| Anti-Pattern | Problem | Correct Approach |
|---|---|---|
| Spawning with `bRename=false` | All spawned fields share names — values collide | Always use `bRename: true` for multi-row spawning |
| Hardcoding page numbers for spawned fields | Breaks when pages are added/removed | Use `Meta.RowCount` counter and iterate dynamically |
| Forgetting OCG + field.display pairing | Static content hides but form fields remain visible (or vice versa) | Toggle both OCG layer state AND field display property |
| Deleting template page | Can no longer spawn new rows | Keep template hidden (`tmpl.hidden = true`) but never delete it |

---

