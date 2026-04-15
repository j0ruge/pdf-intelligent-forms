> Reference: pdf-forms → generate/dynamic.md

### 3.3 Dynamic Behavior

Dynamic behavior in Acrobat PDF forms covers conditional visibility, cascading dropdowns, and runtime property changes driven by user interaction. All dynamic logic is placed in **Mouse Up** events on the controlling field (checkbox, radio, dropdown) — never in Calculate events.

#### Event Architecture for Dynamic Behavior

Understanding which event to use for visibility toggling and property changes is critical. The controlling field drives the change; the target fields receive it.

```
User clicks checkbox → Mouse Up fires on checkbox → script sets display/readonly/fillColor on target fields
User selects dropdown → Keystroke (willCommit) fires → script updates dependent dropdown items
```

<!-- WHY: Dynamic behavior (visibility, readonly, required) belongs in MouseUp on the
     TRIGGER field, not in Calculate. Calculate fires on EVERY field change across the
     entire form's calculation order. If you placed visibility logic in Calculate, it
     would re-evaluate on every keystroke in every field — wasting cycles and potentially
     causing flicker. MouseUp fires only when the user explicitly interacts with the
     controlling field, which is exactly when the dynamic behavior should respond. -->

#### Conditional Visibility — Checkbox Toggle

The most common dynamic behavior: a checkbox shows or hides a section of the form. The `display` property controls visibility using named constants.

```javascript
// ================================================
// Purpose: Show/hide the Payment section based on checkbox state
// Event: Mouse Up
// Placement: Field "Form.Options.ShowPayment" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY (EVT-01): This logic is in Mouse Up (not Calculate) because it responds
// to a specific user action — clicking the checkbox. Calculate fires on EVERY
// field change across the form, which would re-evaluate visibility constantly
// and wastefully. Mouse Up fires only when the user clicks THIS checkbox.

var cbField = this.getField("Form.Options.ShowPayment");
if (!cbField) {
    console.println("ERROR: Field Form.Options.ShowPayment not found.");
    return;
}

// WHY: For checkboxes, comparing to "Off" is the standard way to test unchecked
// state in Acrobat. A checked checkbox returns its export value (e.g., "Yes"),
// while an unchecked checkbox always returns "Off".
var isChecked = cbField.value !== "Off";

// WHY (CODE-02): Use display.visible and display.hidden named constants — NEVER
// use raw numbers (0, 1, 2). Named constants are self-documenting and prevent
// bugs from transposing numbers. display.visible = 0, display.hidden = 1,
// display.noPrint = 2, display.noView = 3.
var targetFields = [
    "Form.Payment.Method",
    "Form.Payment.CardNumber",
    "Form.Payment.Expiry",
    "Form.Payment.CVV"
];

// WHY (PERF-02): Updating 4+ fields at once — use this.delay to batch all
// visual changes into a single screen repaint.
try {
    this.delay = true;

    for (var i = 0; i < targetFields.length; i++) {
        var f = this.getField(targetFields[i]);
        if (f) {
            f.display = isChecked ? display.visible : display.hidden;
        } else {
            console.println("WARN: Field not found — " + targetFields[i]);
        }
    }
} finally {
    // WHY (ERR-04): Always restore this.delay in a finally block. If an error
    // occurs mid-loop and this.delay is never reset, the screen freezes —
    // no visual updates will appear until the PDF is closed and reopened.
    this.delay = false;
}
```

#### Conditional Visibility — Radio Button Selection

Radio buttons return the export value of the selected option. Use string comparison to determine which section to show.

```javascript
// ================================================
// Purpose: Show the correct detail section based on payment type selection
// Event: Mouse Up
// Placement: Field "Form.Payment.Type" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: Radio buttons share a field name. When any button in the group is
// clicked, Mouse Up fires on that field. The value property returns the
// export value of the selected radio (e.g., "Credit", "Check", "Wire").

var paymentType = this.getField("Form.Payment.Type");
if (!paymentType) {
    console.println("ERROR: Field Form.Payment.Type not found.");
    return;
}

var selected = paymentType.value;

// WHY: Define section-to-value mapping for clarity and maintainability.
// Adding a new payment type requires only adding a row here.
var sections = [
    { value: "Credit", fieldPrefix: "Form.Payment.Credit" },
    { value: "Check",  fieldPrefix: "Form.Payment.Check" },
    { value: "Wire",   fieldPrefix: "Form.Payment.Wire" }
];

try {
    this.delay = true;

    for (var i = 0; i < sections.length; i++) {
        var sectionField = this.getField(sections[i].fieldPrefix);
        if (sectionField) {
            // WHY (PERF-09): Using hierarchical field names here enables
            // single-call bulk operations. Setting display on a parent field
            // (e.g., "Form.Payment.Credit") hides ALL children underneath
            // (e.g., "Form.Payment.Credit.CardNum", "Form.Payment.Credit.Expiry").
            // This is N times more efficient than iterating each child field.
            sectionField.display = (selected === sections[i].value)
                ? display.visible
                : display.hidden;
        }
    }
} finally {
    this.delay = false;
}
```

#### Hierarchical Bulk Visibility

Acrobat's hierarchical field naming enables powerful bulk operations. Setting `display` on a parent field name automatically applies to ALL child fields underneath it. This is the most efficient approach for showing/hiding entire form sections.

```javascript
// ================================================
// Purpose: Show/hide an entire form section with one call using hierarchy
// Event: Mouse Up
// Placement: Field "Form.Options.ShowDetails" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY (PERF-09): When fields use hierarchical naming like:
//   Section.Detail.Name
//   Section.Detail.Address
//   Section.Detail.Phone
//   Section.Detail.Email
// Setting display on the PARENT "Section.Detail" hides ALL children
// in a single call. This replaces iterating and hiding each child
// individually — one getField + one property set vs N getField + N sets.

var cbField = this.getField("Form.Options.ShowDetails");
if (!cbField) { return; }

var isChecked = cbField.value !== "Off";

// WHY: One call hides/shows the entire section and all its child fields.
// No loop, no field array, no delay needed for a single property change.
var sectionParent = this.getField("Section.Detail");
if (sectionParent) {
    sectionParent.display = isChecked ? display.visible : display.hidden;
} else {
    console.println("ERROR: Parent field Section.Detail not found.");
}
```

#### Cascading Dropdown Template

Cascading dropdowns are a common requirement: selecting a value in a parent dropdown populates a dependent child dropdown with a filtered set of options. The data mapping lives **either** in a document-level script (for static, rarely-changing data) **or** in a JSON file embedded as a PDF attachment (for data that gets updated periodically by a non-developer — see "Data-Driven Dropdowns from PDF Attachments" below). The cascading logic runs in the parent's **Keystroke** event when `event.willCommit` is true.

**Step 1: Document-level data structure**

```javascript
// ================================================
// Purpose: Data mapping for cascading Country → State dropdowns
// Placement: Document-level script named "CascadeData"
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: Storing the cascade data in a document-level script keeps it
// centralized, maintainable, and separate from the event logic. Adding
// a new country or state requires editing only this data structure.

var CASCADE_DATA = {
    "Country": {
        "United States": ["Alabama", "Alaska", "Arizona", "Arkansas", "California",
                          "Colorado", "Connecticut", "Delaware", "Florida", "Georgia"],
        "Canada": ["Alberta", "British Columbia", "Manitoba", "New Brunswick",
                   "Newfoundland", "Nova Scotia", "Ontario", "Quebec", "Saskatchewan"],
        "Brazil": ["Acre", "Alagoas", "Amazonas", "Bahia", "Ceara",
                   "Distrito Federal", "Goias", "Minas Gerais", "Parana", "Rio de Janeiro",
                   "Rio Grande do Sul", "Santa Catarina", "Sao Paulo"]
    }
};

/**
 * GetCascadeOptions — Return the child options for a given parent value.
 * @param {string} cascadeKey  The cascade data key (e.g., "Country")
 * @param {string} parentValue The selected parent value
 * @returns {Array} Array of child option strings, or empty array if no match
 */
function GetCascadeOptions(cascadeKey, parentValue) {
    if (!CASCADE_DATA[cascadeKey]) {
        console.println("WARN: Cascade key not found — " + cascadeKey);
        return [];
    }
    return CASCADE_DATA[cascadeKey][parentValue] || [];
}
```

**Step 2: Parent dropdown Keystroke event (cascading logic)**

```javascript
// ================================================
// Purpose: Cascade Country selection to State dropdown
// Event: Keystroke
// Placement: Field "Form.Address.Country" → Keystroke event
// Privilege: Non-privileged
// Dependencies: Document-level script "CascadeData"
// ================================================

// WHY: Cascading logic is placed in the Keystroke event with a willCommit
// check — NOT in Calculate. Reasons:
// 1. Calculate fires on EVERY field change across the entire form, not just
//    when this dropdown changes. This would needlessly repopulate the child
//    dropdown hundreds of times during normal form filling.
// 2. Keystroke with willCommit fires only when the user actually selects
//    a new value in THIS dropdown — the exact moment cascading is needed.
// 3. Keystroke fires BEFORE the value is committed, giving us the new
//    selection in event.value to drive the cascade.

if (event.willCommit) {
    var selectedCountry = event.value;

    var stateField = this.getField("Form.Address.State");
    if (!stateField) {
        console.println("ERROR: Field Form.Address.State not found.");
        return;
    }

    // WHY: Always clear the dependent field's current value and items
    // before repopulating. If the user switches from "United States" to
    // "Canada", the previously selected US state would be invalid.
    stateField.clearItems();
    stateField.value = "";

    // WHY: Also reset any fields that cascade from the State dropdown
    // (e.g., City). When the parent changes, all downstream dependents
    // must be cleared to prevent stale selections.
    var cityField = this.getField("Form.Address.City");
    if (cityField) {
        cityField.clearItems();
        cityField.value = "";
    }

    if (selectedCountry !== "") {
        var options = GetCascadeOptions("Country", selectedCountry);

        if (options.length > 0) {
            // WHY: setItems() replaces ALL dropdown items at once. This is
            // more efficient than calling insertItemAt() in a loop, which
            // triggers a UI refresh per insertion.
            // Prepend an empty "select" prompt so the user must make an
            // explicit choice rather than defaulting to the first item.
            var items = [""];
            for (var i = 0; i < options.length; i++) {
                items.push(options[i]);
            }
            stateField.setItems(items);
        }
    }
}
```

**Step 3: Three-level cascade (State → City)**

```javascript
// ================================================
// Purpose: Cascade State selection to City dropdown (third level)
// Event: Keystroke
// Placement: Field "Form.Address.State" → Keystroke event
// Privilege: Non-privileged
// Dependencies: Document-level script "CascadeData" (with City data added)
// ================================================

// WHY: Same pattern as Country → State. Each cascade level uses the same
// willCommit check and clear-then-populate approach.

if (event.willCommit) {
    var selectedState = event.value;

    var cityField = this.getField("Form.Address.City");
    if (!cityField) {
        console.println("ERROR: Field Form.Address.City not found.");
        return;
    }

    cityField.clearItems();
    cityField.value = "";

    if (selectedState !== "") {
        // WHY: For a three-level cascade, add a "State" key to CASCADE_DATA
        // with state-to-city mappings (same structure as Country-to-State).
        var options = GetCascadeOptions("State", selectedState);

        if (options.length > 0) {
            var items = [""];
            for (var i = 0; i < options.length; i++) {
                items.push(options[i]);
            }
            cityField.setItems(items);
        }
    }
}
```

#### Data-Driven Dropdowns from PDF Attachments (JSON)

A common production scenario: the dropdown options come from a list that someone other than the form developer maintains — a customer database, a parts catalog, a list of ports updated by ops. Hardcoding the data inside a document-level script means every update requires rebuilding the PDF (or at least re-injecting the script). The alternative is to embed the data as a **JSON file attached to the PDF** and have a document-level script load it on open via `getDataObjectContents()` + `util.stringFromStream()`.

WHY pick attachment-based over hardcoded:

| Concern | Hardcoded in document script | Embedded JSON attachment |
|---|---|---|
| Update by non-developer | Requires editing JS code inside the PDF | Replace the attached file (e.g., via `pdf-lib` from a CSV/XLSX export) |
| Round-trip on data change | Re-inject script → resave PDF | Re-attach JSON → resave PDF (no script touch) |
| Auditability of changes | Buried in JS string | JSON diff in source control |
| List size limit (perf) | Acceptable up to ~200 items | Acceptable up to ~10000 items with `setItems` |
| Distribution model | Single PDF | Single PDF (data travels with the form) |

When the data changes weekly or comes from an external system, attachment-based wins. When the data is small, static, and hand-curated by the developer, hardcoded is simpler.

**Step 1: Loader function (read JSON attachment safely)**

```javascript
// ================================================
// Purpose: Load and parse a JSON file attached to the PDF
// Placement: Document-level script "loadClients" (or named after the dataset)
// Privilege: Non-privileged
// Dependencies: A file named "clients.json" attached to the PDF
//               (Acrobat Pro: View > Show/Hide > Navigation Panes > Attachments)
// ================================================

// WHY (ERR-01, ERR-02): The loader is wrapped in try/catch and returns null
// on any failure. Callers MUST null-check the return value and abort the
// repopulate flow on null — see "Fail-Safe" pattern in Step 2. Throwing
// here would leave the dropdown in an inconsistent half-populated state.

function loadClientsJSONData() {
    try {
        // getDataObjectContents returns a ReadStream of the attached file's bytes.
        // It throws if the attachment name does not exist in the document.
        var stream = this.getDataObjectContents("clients.json");
        if (!stream) {
            console.println("loadClients: attachment 'clients.json' not found.");
            return null;
        }

        // util.stringFromStream decodes the byte stream as text in the given
        // charset. UTF-8 is correct for any modern JSON file.
        var text = util.stringFromStream(stream, "utf-8");
        return JSON.parse(text);
    } catch (e) {
        // Common failures: attachment missing, malformed JSON, encoding mismatch.
        // Logging instead of alerting keeps form-fill UX uninterrupted on open.
        console.println("loadClients: failed to load — " + e.message);
        return null;
    }
}
```

**Step 2: State Preservation — refresh items without losing the user's selection**

The naive refresh — call `setItems()` whenever the document opens — destroys any selection the user had made before saving. Acrobat does not automatically reapply the previous selection after `setItems()`. The fix is to **snapshot the current value, replace items, then restore the value**.

```javascript
// ================================================
// Purpose: Repopulate the Clients dropdown from JSON attachment, preserving
//          any selection the user had made before saving the PDF
// Placement: Document-level script (same script as loadClientsJSONData)
// Privilege: Non-privileged
// Dependencies: loadClientsJSONData() above
// ================================================

// WHY: When the user opens a partially-filled PDF, we want to refresh the
// dropdown options (in case the JSON was updated since last save) WITHOUT
// throwing away the value they previously selected. Three-step pattern:
//
//   1. SNAPSHOT — read field.value before any mutation
//   2. REPLACE  — call setItems() with the new options array
//   3. RESTORE  — write the snapshotted value back to field.value
//
// If the previously selected value is no longer present in the new items
// list, Acrobat keeps the assignment as a "free text" value on a regular
// ComboBox (or rejects it on an editable=false ComboBox). Either way the
// user is alerted by the visual mismatch, which is the correct UX — they
// know to pick again.
//
// FAIL-SAFE: If loadClientsJSONData() returns null (e.g., attachment was
// removed), we ABORT before clearing the existing items. Wiping the
// dropdown on a load failure would leave the user with no options at all.

function loadClientsToDropdown() {
    var field = this.getField("Form.Order.ClientID");
    if (!field) {
        console.println("loadClients: field 'Form.Order.ClientID' not found.");
        return;
    }
    if (field.type !== "combobox") {
        console.println("loadClients: field is not a combobox — abort.");
        return;
    }

    var clientData = loadClientsJSONData();
    if (!clientData) return;  // FAIL-SAFE: keep existing items intact

    // 1. SNAPSHOT
    var savedValue = field.value;

    // 2. REPLACE — build [displayText, exportValue] pairs.
    //    The leading "-" placeholder gives the user a way to "unselect"
    //    without typing free text.
    var items = [["-", "null"]];
    for (var i = 0; i < clientData.length; i++) {
        var c = clientData[i];
        if (c.label && c.value) {
            items.push([c.label, c.value]);
        }
    }
    field.setItems(items);

    // 3. RESTORE — only re-apply if the user actually had a meaningful
    //    selection. Skipping the placeholder avoids re-selecting "-" on
    //    every open of a fresh form.
    if (savedValue && savedValue !== "null") {
        field.value = savedValue;
    }
}
```

**Step 3: State Preservation across a cascade (parent + child restoration)**

When the loader runs at open time on a cascade (Maker → Model, Country → State, Type → Model → Serial), it must restore BOTH the parent and the child — otherwise restoring the parent triggers the cascade's "clear child" behavior and the user loses the child selection.

```javascript
// ================================================
// Purpose: Repopulate Maker dropdowns and restore Maker + Model cascade
// Placement: Document-level script "loadEquipments"
// Privilege: Non-privileged
// Dependencies: loadEquipmentsJSONData() (same pattern as Step 1),
//               equipments.json attached with structure:
//                 { "MAKER_NAME": ["MODEL1", "MODEL2", ...], ... }
// ================================================

// WHY: The trick is that we do NOT call the cascade's normal "Keystroke
// (willCommit)" handler — that would clear the child. Instead we:
//   1. Snapshot BOTH parent (Maker) and child (Model) values
//   2. setItems() on the parent with the fresh list
//   3. Re-assign the saved parent value
//   4. MANUALLY repopulate the child's items list from the data, including
//      its own state preservation (if the saved Model still exists in the
//      new data, restore it; otherwise leave the child empty for the user
//      to pick again)
// This avoids triggering the cascade event mid-restore, which would race
// against the value assignment and either clear the child or leave it
// stale depending on Acrobat version.

function loadMakersToDropdown(linesQuantity) {
    var data = loadEquipmentsJSONData();
    if (!data) return;  // FAIL-SAFE

    // Build the makers list once (same for every row).
    var makers = [];
    for (var key in data) {
        if (data.hasOwnProperty(key)) makers.push(key);
    }

    for (var i = 0; i < linesQuantity; i++) {
        var makerField = this.getField("Equipment." + i + ".Maker");
        var modelField = this.getField("Equipment." + i + ".Model");
        if (!makerField || makerField.type !== "combobox") continue;

        // SNAPSHOT both parent and child
        var savedMaker = makerField.value;
        var savedModel = modelField ? modelField.value : null;

        // REPLACE parent items
        makerField.setItems(makers);

        // Nothing more to do if the user had not selected a Maker yet.
        if (!savedMaker || savedMaker === " ") continue;

        // RESTORE parent
        makerField.value = savedMaker;

        // RESTORE child by repopulating its items from the new data and
        // re-assigning the saved Model if still present.
        if (modelField && data[savedMaker]) {
            var models = ["-"].concat(data[savedMaker]);
            modelField.setItems(models);

            if (savedModel && savedModel !== "-" &&
                data[savedMaker].indexOf(savedModel) >= 0) {
                modelField.value = savedModel;
            }
        }
    }
}
```

For three-level cascades (Type → Model → Serial), apply the same pattern recursively: snapshot all three, restore parent, repopulate model and check if savedModel still exists, restore model, repopulate serial and check if savedSerial still exists, restore serial.

**Step 4: Auto-execute on document open — conditionally**

Auto-execution is safe for **single-field loaders** (one `setItems()+value=` per row on one field — e.g., Makers, UF, Clients). Place a single function call at the **bottom** of the document-level script:

```javascript
// SAFE — single-field loader, one setItems per row
loadClientsToDropdown();
loadMakersToDropdown(3);
```

WHY at the bottom of a document-level script (not in a Doc/Open action):
- Document-level scripts execute exactly once per open, in the order they appear in the Document JavaScripts dialog. Putting the call at the bottom guarantees the function is defined before being invoked.
- Doc/Open actions are stored separately and may run before all document scripts are parsed in older Reader versions, causing `ReferenceError` race conditions.
- The bottom-of-script call also runs when the developer manually invokes the script from the Acrobat Pro Document JavaScripts dialog ("OK" button) — useful for testing without reopening the PDF.

> **⚠️ DO NOT auto-execute multi-row cascade loaders** (Type→Model→Serial across N rows). Auto-executing `setItems()+value=` in a loop across multiple cascading fields corrupts Acrobat's display pipeline at open — only the *last-processed* row displays its `/V` on reopen; earlier rows all show the first `/Opt` item, even though `/V` is correct on disk.
>
> This is a confirmed behavior that is **not fixed** by:
> - Edit flag ON + CommitOnSelChange OFF
> - `this.delay = true/false` batching
> - `app.setTimeOut` deferral
> - Flag normalization to match sibling fields
>
> The fix is to **not auto-execute the loader**. Keep the function defined (so it's callable manually via Acrobat console Ctrl+J when the dataset actually changes) but leave the trailing `loadX(N);` commented out:
>
> ```javascript
> // Cascade loader: manual only (Ctrl+J). Do NOT auto-execute —
> // breaks display for all but the last row on reopen. See
> // best-practices.md → FLD-05 and knowledge/combobox-persistence.md
> // → "Failure mode: cascading multi-row auto-loader".
> // loadTestEquipments(TEST_EQUIPMENT_LINES);
> ```
>
> Acrobat correctly displays `/V` + `/Opt` from disk without the script when the data shape hasn't changed. The Keystroke handlers (`setModels`, `setSerials`) remain active and still cascade correctly when the user types.
>
> Decision rule: if your loader touches more than one combobox per row in a chain, it's a cascade loader — treat it as manual-run only.

**Step 5: ComboBox field configuration (the part everyone forgets)**

For the cascade event handler (`setEquipmentModels()` in the parent's Keystroke) to fire **immediately** when the user picks a value from the dropdown list — instead of only on Tab-out or focus change — the field MUST be configured this way in Acrobat Pro:

| Properties tab | Setting | Value |
|---|---|---|
| **Format** | Select format category | **Custom** |
| **Format** | Custom Keystroke Script | `setEquipmentModels();` (or your handler name) |
| **Options** | **Commit selected value immediately** | ☑ **Checked** (mandatory) |

Without "Commit selected value immediately", the Keystroke event for ComboBox does fire — but only when focus leaves the field. The user picks "JRC" from the dropdown, the Model dropdown stays empty, they click on Model, and only then the cascade runs. This is invariably reported as a bug. **Always include this configuration in placement instructions for cascading ComboBox handlers.**

#### Anti-Pattern: Static Hardcoded Items Without Auto-Execute

The single most common cause of "I added a new option to my data and it's not showing up" is this combination:

1. The dropdown's items were set **once** by manually running a populate function from the Document JavaScripts dialog ("OK" button) at form-build time.
2. The data lives in a `var FOO_DATA = { ... }` at the top of the script.
3. The script has **no call** at the bottom (no auto-execute), or the call is commented out (e.g., `//loadFoo(4);`).

When the developer later edits `FOO_DATA` and saves the script, the dropdown items are NOT updated — they were baked into the field at the moment `setItems()` ran, and `setItems()` never ran again. The dropdown is essentially a stale cache.

**Diagnosis checklist** when a user reports "my new dropdown option doesn't appear":

1. Open the Document JavaScripts dialog (Acrobat Pro: Tools > JavaScript > Document JavaScripts).
2. Look at the relevant script. Is there an unconditional call to the populate function at the bottom (not inside a function definition, not commented out)?
3. If no — the dropdown is stale. Either (a) add the auto-execute line at the bottom, or (b) instruct the user to run `populateFoo(N)` once in the JS console (Ctrl+J).
4. If yes — check the data structure for the missing entry, then verify the loader function is iterating it correctly.

**Fix template:** Convert the script to the State Preservation pattern in Steps 2–4 above. After applying the fix, the dropdown self-heals on every open — no manual re-run needed when the data changes.

#### Maintenance Workflow: Updating Live Data Without Rebuilding the PDF

When the JSON attachment OR the document-level script needs to change in a deployed PDF, the typical workflow is to use a small Node script with `pdf-lib` (run outside Acrobat, on the developer's machine or in CI):

| Change | Tool | Effect |
|---|---|---|
| Update JSON content (e.g., new client added) | `pdf-lib` script that re-attaches the file via `pdfDoc.attach(bytes, "clients.json", { ... })` after clearing the old entry from the `EmbeddedFiles` Names array | Acrobat reopens; loader script runs; State Preservation kicks in; user's existing selections survive |
| Update document-level JavaScript | `pdf-lib` script that walks `Catalog → Names → JavaScript → Names`, finds `[scriptName, actionRef]`, and replaces the `/JS` value in the action dict with the new code | Acrobat reopens; new script runs on next open; old script is orphaned in the PDF body (pdf-lib does not GC) |

These external maintenance scripts complement the on-document JavaScript. The document-level loader (Steps 1–4) handles the runtime side; the external script handles the build/maintenance side. Together they enable a workflow where data updates do not require Acrobat Pro at all — just `node update-clients.mjs` from CI.

> **Verification tip**: After replacing an attachment or script, extract it back from the saved PDF (pdf-lib's `PDFRawStream.getContents()` plus `zlib.inflateSync` if `Filter == FlateDecode`) and grep for a known string from your update. The most common bug in these tooling scripts is forgetting to flush a stream or pointing at a stale ref — confirming the round-trip end-to-end catches it immediately.

---

#### Conditional Visibility — Dropdown-Driven

```javascript
// ================================================
// Purpose: Show/hide form sections based on dropdown selection
// Event: Keystroke
// Placement: Field "Form.Type.Category" → Keystroke event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

// WHY: For dropdowns, use Keystroke with willCommit (not Mouse Up).
// Mouse Up on a combobox fires when the dropdown list OPENS, not when
// the user selects a value. Keystroke with willCommit fires when the
// user actually commits a selection.

if (event.willCommit) {
    var selected = event.value;

    // WHY: Map each dropdown value to the parent field name of its section.
    // Using hierarchical parent names means one display change hides all
    // children — no need to list every individual field.
    var sectionMap = {
        "Individual": "Form.Section.Individual",
        "Business":   "Form.Section.Business",
        "Government": "Form.Section.Government"
    };

    try {
        this.delay = true;

        // WHY: Iterate all sections. Show the one matching the selected
        // value; hide all others. This approach scales to any number of
        // sections without if/else chains.
        for (var key in sectionMap) {
            if (sectionMap.hasOwnProperty(key)) {
                var sectionField = this.getField(sectionMap[key]);
                if (sectionField) {
                    sectionField.display = (selected === key)
                        ? display.visible
                        : display.hidden;
                }
            }
        }
    } finally {
        this.delay = false;
    }
}
```

#### Dynamic Property Changes — Readonly, Required, and FillColor

Beyond visibility, dynamic behavior includes changing field properties based on conditions. Common patterns: a checkbox that makes a section editable, a dropdown that marks fields as required, or a condition that highlights fields.

```javascript
// ================================================
// Purpose: Enable/disable payment fields based on checkbox + mark as required
// Event: Mouse Up
// Placement: Field "Form.Options.PaymentRequired" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: None
// ================================================

var cbField = this.getField("Form.Options.PaymentRequired");
if (!cbField) { return; }

var isRequired = cbField.value !== "Off";

var paymentFields = [
    { name: "Form.Payment.CardNumber", label: "Card Number" },
    { name: "Form.Payment.Expiry",     label: "Expiry Date" },
    { name: "Form.Payment.CVV",        label: "CVV" }
];

// WHY (PERF-02): Updating readonly, required, fillColor, and userName
// across 3 fields = 12+ property changes. Use this.delay to batch them.
try {
    this.delay = true;

    for (var i = 0; i < paymentFields.length; i++) {
        var f = this.getField(paymentFields[i].name);
        if (!f) {
            console.println("WARN: Field not found — " + paymentFields[i].name);
            continue;
        }

        // WHY: readonly = true makes the field non-editable but still visible.
        // This is different from display.hidden (which removes the field from
        // view entirely). Use readonly when the field should be seen but not
        // changed; use display.hidden when it should disappear completely.
        f.readonly = !isRequired;

        // WHY: required = true tells Acrobat this field must be filled before
        // the form can be submitted. Acrobat enforces this in its own
        // submission checks, and we also enforce it in our pre-submission
        // validation (Section 3.1).
        f.required = isRequired;

        // WHY (A11Y-03): Visual feedback PLUS text. The fillColor change is
        // visible to sighted users; the userName tooltip is accessible to
        // screen readers and appears on hover for everyone.
        if (isRequired) {
            f.fillColor = color.white;
            f.userName = paymentFields[i].label + " (required)";
        } else {
            f.fillColor = color.ltGray;
            f.userName = paymentFields[i].label + " (not applicable)";
        }
    }
} finally {
    this.delay = false;
}
```

#### Anti-Patterns and Common Mistakes

##### Anti-Pattern 1: Using Magic Numbers for Display Property

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: display = 1 is a magic number. Other developers (and your future
// self) must memorize that 1 = hidden, 0 = visible, 2 = noPrint, 3 = noView.
// This is error-prone and violates CODE-02.

var f = this.getField("Form.Section.Payment");
if (f) {
    f.display = 1;  // What does 1 mean? hidden? noPrint? noView?
}
```

**Correct approach**:

```javascript
// GOOD — named constants are self-documenting (CODE-02)
var f = this.getField("Form.Section.Payment");
if (f) {
    f.display = display.hidden;  // Unambiguous
}
```

##### Anti-Pattern 2: Visibility Logic in Calculate Event

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Calculate event of some field
// Problem: Calculate fires on EVERY change to ANY field in the calculation
// order. This means visibility toggling runs constantly while the user is
// filling in unrelated fields — wasting CPU and potentially causing flicker
// as fields appear and disappear during typing.

var cb = this.getField("Form.Options.ShowPayment");
if (cb && cb.value !== "Off") {
    this.getField("Form.Payment.Method").display = display.visible;
} else {
    this.getField("Form.Payment.Method").display = display.hidden;
}

event.value = ""; // Pretending this is a "calculation"
```

**Correct approach**: Place visibility logic in the **Mouse Up** event on the controlling checkbox. It fires only when the user clicks the checkbox.

##### Anti-Pattern 3: Cascading Dropdown Logic in Calculate Event

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Calculate event
// Problem: Every time ANY field in the form changes, this code clears and
// repopulates the State dropdown. This means:
// 1. While typing in a Name field, the State dropdown flickers.
// 2. The user's State selection gets cleared on every unrelated field change.
// 3. Performance degrades as the form grows.

var country = this.getField("Form.Address.Country").value;
var stateField = this.getField("Form.Address.State");
stateField.clearItems();  // Fires on EVERY field change!
// ... repopulate logic
event.value = "";
```

**Correct approach**: Place cascading logic in the parent dropdown's **Keystroke** event with `event.willCommit` check. It fires only when the user commits a new selection in the parent dropdown.

##### Anti-Pattern 4: Missing this.delay for Batch Visual Updates

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: Without this.delay, Acrobat repaints the screen after EACH
// individual display change. For 10 fields, that is 10 separate repaints.
// The user sees fields appearing one-by-one in a visible cascade.

var fields = ["Field.1", "Field.2", "Field.3", "Field.4", "Field.5",
              "Field.6", "Field.7", "Field.8", "Field.9", "Field.10"];

for (var i = 0; i < fields.length; i++) {
    var f = this.getField(fields[i]);
    if (f) {
        f.display = display.visible;  // Screen repaints here — 10 times!
    }
}
```

**Correct approach**: Wrap in `this.delay = true` / `false` with `try/finally` (PERF-02, ERR-04).

##### Anti-Pattern 5: Missing Dependent Field Reset in Cascading Dropdowns

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: When the user changes Country from "United States" to "Canada",
// the State dropdown is repopulated, but the previously selected US state
// value remains in the field. The user now appears to have selected
// "California" from the Canadian provinces list.

if (event.willCommit) {
    var options = GetCascadeOptions("Country", event.value);
    var stateField = this.getField("Form.Address.State");
    stateField.setItems(options);  // Items updated, but old value persists!
    // BUG: stateField.value is still "California"
}
```

**Correct approach**: Always clear dependent field values AND items before repopulating. Clear ALL downstream dependents (State clears City, City clears Neighborhood, etc.).

#### Quick Reference Table

| Dynamic Need | Event | Pattern |
|---|---|---|
| Checkbox → show/hide section | Mouse Up (checkbox) | `field.display = display.visible/hidden` |
| Radio → show/hide sections | Mouse Up (radio) | Iterate section map, show match, hide others |
| Dropdown → show/hide sections | Keystroke (willCommit) | Section map with hierarchical parent names |
| Dropdown → cascade child dropdown | Keystroke (willCommit) | `clearItems()` + `setItems()` on child |
| Checkbox → enable/disable section | Mouse Up (checkbox) | `field.readonly = true/false` |
| Condition → mark fields required | Mouse Up (trigger) | `field.required = true/false` + userName |
| Bulk show/hide via parent name | Mouse Up or Keystroke | `parentField.display = display.hidden` |
| 5+ field visual updates | Any | Wrap in `this.delay = true/false` with `try/finally` |

| Anti-Pattern | Problem | Correct Approach |
|---|---|---|
| `display = 1` instead of `display.hidden` | Magic number — unreadable, error-prone (CODE-02) | Use `display.visible`, `display.hidden`, `display.noPrint`, `display.noView` |
| Visibility logic in Calculate event | Fires on every field change — wasteful, causes flicker (EVT-01) | Use Mouse Up on the trigger field |
| Cascading dropdown in Calculate | Clears/repopulates child on every form change (EVT-01) | Use Keystroke with `event.willCommit` on parent dropdown |
| Missing `this.delay` for 5+ updates | Visible flicker from per-field repaints (PERF-02) | Wrap in `this.delay = true/false` with `try/finally` |
| Not resetting dependent values | Stale child selections after parent change | Clear value AND items on ALL downstream dependents |

