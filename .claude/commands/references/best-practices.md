> Reference: pdf-forms → best-practices.md

## 7. BEST PRACTICES CHECKLIST

> **73 items** across **9 categories**. Each item has a coded ID for precise citation in audit reports (§4), code reviews, and educational comments. When generating code, cite relevant IDs. When auditing, reference violated IDs.

### 7.9 Field Flags (FLD-01 through FLD-05)

**FLD-01: Enabling Edit flag on script-populated comboboxes helps single-field persistence bugs**
- **Rationale**: Non-editable comboboxes require `/V` to be present in `/Opt` at open time. When `/Opt` is rebuilt by a script on a single field at open, display can revert to the first `/Opt` item even though `/V` on disk is correct. Edit flag bypasses the constraint. **Scope note**: this fix applies to the single-field failure mode. For cascading multi-row loaders where only the last row displays, Edit flag does NOT help — see FLD-05.
- **Good**: `dropdown.enableEditing();` during builder setup, or patch `/Ff |= 0x40000` on existing PDFs, when diagnosis points at a single field.
- **Bad**: Blanket-applying Edit flag across all comboboxes as a cargo-culted "defensive" pattern. Flag changes ideally match the specific failure mode.
- **Source**: `knowledge/combobox-persistence.md` (single-field section).

**FLD-02: Do NOT combine `CommitOnSelChange` + non-Edit + script-driven `setItems()` on a single field**
- **Rationale**: This specific combination creates an inconsistent restore path at reopen time for single-field loaders — `/V` persists on disk but display reverts to first `/Opt` item. If a field needs CommitOnSelChange for UX, also enable Edit. (Does not apply to cascading multi-row bugs — those require FLD-05.)
- **Good**: `dropdown.disableSelectOnClick();` when the field is script-populated, OR pair with `enableEditing()`.
- **Bad**: Copy-pasting flag patterns across form rows without understanding which failure mode you're fixing.
- **Source**: Session diagnosis.

**FLD-03: Audit BOTH field flags AND the doc-level JS tail before suspecting save-time bugs**
- **Rationale**: When a combobox value appears not to persist, first verify `/V`/`/Opt`/`/I` on disk via pdf-lib (they're usually correct — bug is at display restore, not save). Then count how many fields are affected: one field → flag interaction; many cascading rows with only-last-survives pattern → auto-exec interaction. Extract the doc-level JS and look for a trailing loader call.
- **How to apply**: Run the one-liner diagnostic from `audit/field-flag-diagnostic.md`; then grep the doc-level JS for lines matching `/^\s*load[A-Z]\w*\(.+\);\s*$/` near the end of the script.
- **Source**: DSR debugging session (2026-04-15).

**FLD-04: Builder code MUST configure flags explicitly — do not rely on defaults**
- **Rationale**: pdf-lib's `createDropdown()` defaults do not set any combobox-specific flags. Forms regenerated without explicit configuration will regress any `/Ff` patches applied to earlier versions of the template. Match flags to the failure mode you're guarding against — don't enable Edit everywhere by reflex.
- **Good**:
  ```js
  const field = form.createDropdown(name);
  // If this field is a single script-populated combobox that needs
  // display restore on reopen:
  field.enableEditing();
  field.disableSelectOnClick();
  if (isRequired) field.enableRequired();
  ```
- **Bad**: `form.createDropdown(name)` for a field whose persistence requirements aren't considered. Worse: applying `enableEditing()` to every combobox as a universal rule — for cascading multi-row fields the script is the problem, not the flags.
- **Source**: Builder fix generalized from the DSR project.

**FLD-05: Do NOT auto-execute `setItems()+value=` loaders at document open for cascading multi-row fields**
- **Rationale**: When a doc-level JS loader iterates N rows and runs cascaded `setItems()+value=` on multiple fields per row (e.g., Type→Model→Serial), auto-executing the loader at open corrupts the display pipeline — `/V` stays correct on disk for every row, but only the last-processed row displays it. `this.delay`, `app.setTimeOut`, flag tweaking (Edit, CommitOnSelChange), and "Maker-pattern" reductions all fail to fix this in practice. The reliable fix is to not run the loader at open at all. Acrobat correctly displays persisted `/V` + `/Opt` from disk with no script assistance when the data shape hasn't changed. Keep the loader callable manually (Ctrl+J console) for the rare case where the underlying dataset is updated and existing templates need a refresh.
- **Good**:
  ```js
  // Loader definition stays; Keystroke handlers for typing stay active.
  function loadTestEquipments(N) { /* cascade setItems per row */ }
  
  // Manual-only utility: call from Acrobat console (Ctrl+J) after updating
  // TEST_EQUIPMENT_DATA. Do NOT auto-execute — breaks display on reopen.
  // loadTestEquipments(TEST_EQUIPMENT_LINES);
  ```
- **Bad**:
  ```js
  function loadTestEquipments(N) { /* cascade setItems per row */ }
  
  loadTestEquipments(TEST_EQUIPMENT_LINES);  // <-- breaks rows 0..N-2 on reopen
  ```
- **Scope note**: Safe to auto-execute *single-field* loaders (Makers, UF, Clients — one `setItems+value=` per row on one field). The failure is specific to multi-level cascades at open.
- **Source**: DSR v3.7 debugging session; full evidence table in `knowledge/combobox-persistence.md` → "Failure mode: cascading multi-row auto-loader".

---


### 7.1 Security (SEC-01 through SEC-10)

**SEC-01: Never hardcode credentials in document-level scripts**
- **Rationale**: PDF JavaScript is stored in plain text within the PDF — anyone who opens the file can read all scripts.
- **Good**: Store credentials in folder-level scripts or use HTTPS authentication
- **Bad**: `var apiKey = "sk-abc123def456";` in document-level script
- **Source**: Adobe Security Guide, Principle II

**SEC-02: Define trustedFunction only in folder-level scripts**
- **Rationale**: `app.trustedFunction` in document-level scripts is a privilege escalation vector — malicious PDFs could abuse it.
- **Good**: `app.trustedFunction(...)` in `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\myTrusted.js`
- **Bad**: `app.trustedFunction(...)` in Document JavaScript
- **Source**: Adobe SDK, Principle II

**SEC-03: Pair every beginPriv() with endPriv() in try/finally**
- **Rationale**: If an exception occurs between `beginPriv()` and `endPriv()`, the privileged context remains open.
- **Good**: `app.beginPriv(); try { ... } finally { app.endPriv(); }`
- **Bad**: `app.beginPriv(); doSomething(); app.endPriv();` (no try/finally)
- **Source**: Adobe SDK

**SEC-04: Use HTTPS for all form submission URLs**
- **Rationale**: HTTP transmits form data (including personal information) in cleartext, vulnerable to interception.
- **Good**: `this.submitForm({cURL: "https://example.com/submit"})`
- **Bad**: `this.submitForm({cURL: "http://example.com/submit"})`
- **Source**: OWASP, Principle II

**SEC-05: Validate URLs before passing to launchURL()**
- **Rationale**: If URL is derived from field input, users could be redirected to malicious sites.
- **Good**: Validate against an allowlist: `if (allowedDomains.indexOf(domain) >= 0) app.launchURL(url);`
- **Bad**: `app.launchURL(this.getField("URL").value);`
- **Source**: OWASP

**SEC-06: Never use eval() in form scripts**
- **Rationale**: `eval()` executes arbitrary code strings, enabling injection if input is user-controlled.
- **Good**: Use lookup tables, switch statements, or direct function calls
- **Bad**: `eval("this.getField('" + fieldName + "').value = " + newValue);`
- **Source**: CWE-95

**SEC-07: Handle NotAllowedError for security-restricted methods**
- **Rationale**: Security-restricted methods throw `NotAllowedError` when called from non-privileged contexts. Unhandled, this crashes the script.
- **Good**: `try { this.saveAs(...); } catch(e) { if (e.name === "NotAllowedError") app.alert("Save requires Acrobat Pro."); }`
- **Bad**: `this.saveAs(...)` without try/catch
- **Source**: Adobe SDK, Principle II

**SEC-08: Validate file paths as safe paths**
- **Rationale**: Unrestricted file paths could target system-critical directories.
- **Good**: Check path starts with user's documents folder; reject absolute system paths
- **Bad**: `app.openDoc("/etc/passwd")` or user-controlled path without validation
- **Source**: Adobe Security Guide

**SEC-09: Do not store sensitive data in global persistence**
- **Rationale**: `global.setPersistent` writes to JSCache directory on disk — accessible to all PDFs and visible to anyone with filesystem access.
- **Good**: Session-only variables in folder-level scripts; server-side token management
- **Bad**: `global.authToken = "bearer xyz"; global.setPersistent("authToken", true);`
- **Source**: Adobe SDK

**SEC-10: Remove debug output before deployment**
- **Rationale**: `console.println` statements may expose internal field names, calculation logic, and data values to anyone who opens the console.
- **Good**: Gate behind DEBUG flag: `if (DEBUG) console.println(...);` — set `DEBUG = false` before deploy
- **Bad**: `console.println("Password field value: " + f.value);` in production
- **Source**: Principle VIII

---

### 7.2 Performance (PERF-01 through PERF-10)

**PERF-01: Cache getField() references — never call inside loops**
- **Rationale**: `getField()` performs a field name lookup on each call. In loops, cache the reference.
- **Good**: `var f = this.getField("X"); for (...) { use f.value; }`
- **Bad**: `for (var i=0; i<100; i++) { this.getField("Line."+i+".Qty").value ... }`
- **Source**: Adobe Community, Principle IV

**PERF-02: Use this.delay = true for 5+ field updates**
- **Rationale**: Each property change triggers an immediate UI repaint. Delay batches all repaints into one.
- **Good**: `this.delay = true; try { /* updates */ } finally { this.delay = false; }`
- **Bad**: Updating 20 field colors individually without delay
- **Source**: Adobe SDK, Principle IV

**PERF-03: Suspend calculations during bulk value changes**
- **Rationale**: Each `field.value = x` triggers a full recalculation cycle. Setting 20 values triggers 20 cycles.
- **Good**: `this.calculate = false; try { /* set values */ } finally { this.calculate = true; this.calculateNow(); }`
- **Bad**: Setting 20 field values in a loop without suspending
- **Source**: Adobe Community

**PERF-04: Use master calculation pattern for 50+ calculated fields**
- **Rationale**: Each field with a Calculate event runs on every value change. Consolidating into 1-3 hub fields reduces overhead.
- **Good**: Single hub field with `MasterCalc.call(this)` and high `calcOrderIndex`
- **Bad**: 50 individual Calculate events each reading multiple fields
- **Source**: pdfscripting.com

**PERF-05: Never call calculateNow() inside a loop**
- **Rationale**: `calculateNow()` triggers a full recalculation. Inside a loop, this means n full cycles instead of 1.
- **Good**: Set all values first, then call `this.calculateNow()` once after the loop
- **Bad**: `for (...) { f.value = x; this.calculateNow(); }`
- **Source**: Adobe Community

**PERF-06: Avoid numFields/getNthFieldName in Calculate events**
- **Rationale**: Calculate fires for every field on every change. Iterating all fields inside Calculate creates O(n²) per edit.
- **Good**: Move iteration to document-level function called from MouseUp; cache field references
- **Bad**: `for (var i=0; i<this.numFields; i++) { ... }` inside a Calculate event
- **Source**: Adobe SDK

**PERF-07: Avoid app.setTimeOut polling loops**
- **Rationale**: Acrobat is single-threaded. Polling loops consume CPU continuously and block UI.
- **Good**: Event-driven patterns — Calculate for value changes, MouseUp for user actions
- **Bad**: `app.setTimeOut("checkStatus()", 500);` with recursive re-scheduling
- **Source**: Adobe Community

**PERF-08: Keep scripts under 32KB per field event**
- **Rationale**: Acrobat has a 32KB limit per script. Large scripts also parse slower on every event fire.
- **Good**: Extract logic to document-level functions; keep field events as short callers
- **Bad**: 20KB of inline logic in a single Calculate event
- **Source**: Adobe SDK

**PERF-09: Use AFSimple_Calculate for simple aggregations**
- **Rationale**: AFSimple_Calculate is a native built-in — faster than custom JavaScript loops for SUM/AVG/MIN/MAX.
- **Good**: `AFSimple_Calculate("SUM", ["Line.0.Total", "Line.1.Total", "Line.2.Total"])`
- **Bad**: Manual `for` loop summing the same fields
- **Source**: Adobe SDK, Principle V

**PERF-10: Minimize script in Keystroke events**
- **Rationale**: Keystroke fires on every key press. Heavy logic here causes typing lag.
- **Good**: Simple character filter (regex test on `event.change`) — move complex validation to Validate event
- **Bad**: Field iteration, getField loops, or calculations inside Keystroke
- **Source**: Adobe Community

---

### 7.3 Accessibility (A11Y-01 through A11Y-12)

**A11Y-01: Set userName (tooltip) on every visible form field**
- **Rationale**: Screen readers (JAWS, NVDA) announce the tooltip as the field label. Without it, the field is unlabeled.
- **Good**: `f.userName = "First Name";`
- **Bad**: Empty tooltip — screen reader announces raw field name
- **Source**: WCAG 1.3.1, 4.1.2; PDF/UA

**A11Y-02: Never convey information by color alone**
- **Rationale**: Users with color vision deficiency cannot distinguish color-only indicators.
- **Good**: Red background + "(required)" in tooltip + app.alert text
- **Bad**: Only setting `fillColor = color.red` to indicate error
- **Source**: WCAG 1.4.1

**A11Y-03: Mark required fields with both visual and text indicators**
- **Rationale**: Required fields need both a visual cue (color) AND a text cue (tooltip suffix, asterisk in label).
- **Good**: `f.fillColor = ["RGB",1,0.9,0.9]; f.userName = "Email Address (required)";`
- **Bad**: Only changing the background color
- **Source**: WCAG 3.3.2

**A11Y-04: Set document language**
- **Rationale**: Screen readers use the document language to determine pronunciation rules.
- **Good**: Set via File > Properties > Advanced > Language (e.g., "en-US")
- **Source**: WCAG 3.1.1; PDF/UA

**A11Y-05: Set document title and display in title bar**
- **Rationale**: Assistive technologies use the document title for identification, not the filename.
- **Good**: `this.info.Title = "Employee Expense Report Form";`
- **Source**: WCAG 2.4.2; PDF/UA

**A11Y-06: Use "Structure" tab order on all pages**
- **Rationale**: Keyboard navigation must follow logical reading order, not visual layout (row/column).
- **Good**: `this.setPageTabOrder(pageNum, "structure");`
- **Bad**: Default "Unspecified" or "Row Order" tab order
- **Source**: WCAG 2.4.3; PDF/UA

**A11Y-07: Provide descriptive export values for radio buttons**
- **Rationale**: Export values are submitted with form data. "Choice1"/"Choice2" is meaningless; "Yes"/"No"/"Maybe" is clear.
- **Good**: Export values: "Full-time", "Part-time", "Contractor"
- **Bad**: Export values: "Choice1", "Choice2", "Choice3"
- **Source**: PDF/UA

**A11Y-08: Provide descriptive export values for checkboxes**
- **Rationale**: Default "Yes" export value gives no context in exported data.
- **Good**: Export value: "AcceptTerms" for a terms checkbox
- **Source**: PDF/UA

**A11Y-09: Pair error alerts with field identification**
- **Rationale**: "Invalid input" alone doesn't help — include which field and what's expected.
- **Good**: `app.alert("Email Address: Please enter a valid email (e.g., user@example.com).");`
- **Bad**: `app.alert("Error!");`
- **Source**: WCAG 3.3.1, 3.3.3

**A11Y-10: Maintain 4.5:1 contrast ratio for text**
- **Rationale**: WCAG AA requires minimum 4.5:1 contrast for normal text, 3:1 for large text.
- **Good**: Dark text on light background (`color.black` on `color.white`)
- **Bad**: Light gray text on white background
- **Source**: WCAG 1.4.3

**A11Y-11: Use structured tag tree for complex forms**
- **Rationale**: Screen readers need the tag tree to understand form structure (sections, tables, labels).
- **Good**: Tag each field with its label in the Tags panel
- **Source**: WCAG 1.3.1; PDF/UA

**A11Y-12: Provide clear instructions before complex form sections**
- **Rationale**: Users need to understand what information is required before encountering the fields.
- **Good**: Static text: "Enter your employment history below. All fields marked * are required."
- **Source**: WCAG 3.3.2

---

### 7.4 Code Quality (CODE-01 through CODE-08)

**CODE-01: Declare all variables with var, const, or let**
- **Rationale**: Undeclared variables leak to the global scope, causing cross-script collisions.
- **Good**: `var total = 0;` or `const TAX_RATE = 0.1;`
- **Bad**: `total = 0;` (implicit global)
- **Source**: Principle VIII

**CODE-02: Use named constants for display property**
- **Rationale**: `display.visible`, `display.hidden`, `display.noPrint`, `display.noView` are self-documenting.
- **Good**: `f.display = display.hidden;`
- **Bad**: `f.display = 1;`
- **Source**: Principle IV

**CODE-03: Use color.equal() for color comparison**
- **Rationale**: Colors are arrays — `==` compares references, not values. Two identical RGB arrays will fail `==`.
- **Good**: `if (color.equal(f.fillColor, color.red)) { ... }`
- **Bad**: `if (f.fillColor == color.red) { ... }`
- **Source**: Principle VI

**CODE-04: Use resetForm() with field name array**
- **Rationale**: `resetForm()` without arguments resets the entire form, potentially wiping user data.
- **Good**: `this.resetForm(["Section.Field1", "Section.Field2"]);`
- **Bad**: `this.resetForm();`
- **Source**: Principle IV

**CODE-05: Extract duplicated logic to document-level functions**
- **Rationale**: Copy-pasted logic across fields is a maintenance nightmare — fixing a bug requires editing every copy.
- **Good**: Document-level `function calcLineTotal(lineNum) { ... }` called from each field
- **Bad**: Same 20-line calculation pasted into 15 field events
- **Source**: Principle VIII

**CODE-06: Add comment headers to document-level scripts**
- **Rationale**: Document-level scripts can accumulate — headers identify purpose, author, and dependencies.
- **Good**: `// Purpose: Calculate all line item totals and grand total\n// Dependencies: None\n// Fields affected: Line.*.Total, Subtotal, Tax, GrandTotal`
- **Source**: Principle VIII

**CODE-07: Use hierarchical field naming**
- **Rationale**: Hierarchical names (`Order.Line.0.Qty`) enable `getField("Order.Line.0.*")` and `getArray()` for bulk operations.
- **Good**: `Order.Line.0.Qty`, `Order.Line.0.Price`, `Order.Line.0.Total`
- **Bad**: `txtItem1Qty`, `txtItem1Price`, `txtItem1Total`
- **Source**: Principle IV

**CODE-08: Use strict equality (===) for value comparison**
- **Rationale**: `==` performs type coercion, leading to unexpected matches (`"0" == false` is `true`).
- **Good**: `if (f.value === "Yes") { ... }`
- **Bad**: `if (f.value == "Yes") { ... }` (may match unexpected values)
- **Source**: ES best practices

---

### 7.5 Field Naming (NAME-01 through NAME-07)

**NAME-01: Use dot notation for hierarchy**
- **Rationale**: Dots create parent-child relationships enabling `getField("Parent.*")` and `getArray()`.
- **Good**: `Person.FirstName`, `Person.LastName`, `Person.Email`
- **Bad**: `txtPersonFirstName`, `PersonFirstName`
- **Source**: Adobe SDK, Principle IV

**NAME-02: Use numeric indices for repeating items**
- **Rationale**: Consistent numeric indices enable loop-based processing: `"Line." + i + ".Qty"`.
- **Good**: `Order.Line.0.Qty`, `Order.Line.1.Qty`, `Order.Line.2.Qty`
- **Bad**: `Order.LineA.Qty`, `Order.LineB.Qty`
- **Source**: Adobe SDK

**NAME-03: Avoid spaces and special characters in field names**
- **Rationale**: Spaces require quoted access and break some API calls. Special chars may cause parsing issues.
- **Good**: `Customer.PhoneNumber`
- **Bad**: `Customer Phone Number`, `Customer/Phone#`
- **Source**: Adobe SDK

**NAME-04: Use PascalCase for name segments**
- **Rationale**: Consistent casing improves readability and prevents case-sensitivity issues.
- **Good**: `Person.FirstName`, `Order.TotalAmount`
- **Bad**: `person.firstname`, `Person.first_name`
- **Source**: Convention

**NAME-05: Group related fields under a common parent**
- **Rationale**: Enables bulk operations: `this.getField("Address").getArray()` returns all Address subfields.
- **Good**: `Address.Street`, `Address.City`, `Address.State`, `Address.Zip`
- **Bad**: `Street`, `City`, `State`, `Zip` (flat, ungrouped)
- **Source**: Adobe SDK, Principle IV

**NAME-06: Prefix template-spawned fields with page indicator**
- **Rationale**: Template.spawn with `bRename=true` prefixes fields with `P<pageNum>.` — code must handle this.
- **Good**: Access spawned field: `this.getField("P2.Line.0.Qty")`
- **Bad**: Assuming spawned fields keep original names: `this.getField("Line.0.Qty")` (wrong on page 2)
- **Source**: Adobe SDK

**NAME-07: Reserve consistent names for common form elements**
- **Rationale**: Standardized names across forms enable reusable scripts and consistent audit patterns.
- **Good**: `Submit.Button`, `Reset.Button`, `Print.Button`, `Subtotal`, `Tax`, `GrandTotal`
- **Source**: Convention

---

### 7.6 Event Architecture (EVT-01 through EVT-07)

**EVT-01: Place calculations in Calculate event only**
- **Rationale**: Calculate fires automatically on any form change. MouseUp only fires on click — calculations miss tab/paste changes.
- **Good**: Calculate event: `event.value = Number(qty.value) * Number(price.value);`
- **Bad**: MouseUp: `this.getField("Total").value = qty * price;`
- **Source**: Principle III, §4.4

**EVT-02: Place validation in Validate event (field-level) or MouseUp (form-level)**
- **Rationale**: Validate fires after field loses focus — appropriate for single-field validation. Form-wide validation belongs in a Submit button's MouseUp.
- **Good**: Validate event: `if (event.value < 0) { event.rc = false; app.alert("Must be positive."); }`
- **Bad**: Calculate event: `if (f.value < 0) app.alert("Error");`
- **Source**: Principle III

**EVT-03: Never use app.alert() in Calculate events**
- **Rationale**: Calculate fires on every form change. Blocking dialogs in Calculate make the form unusable.
- **Good**: Use `event.rc = false` in Validate, or visual feedback (fillColor) in Calculate
- **Bad**: `app.alert("Invalid!")` inside Calculate
- **Source**: Principle III, §4.4

**EVT-04: Use Format event for display transformation only**
- **Rationale**: Format transforms the display value (`event.value`) without changing the underlying stored value.
- **Good**: Format: `event.value = util.printf("$%,0.2f", event.value);`
- **Bad**: Format: `this.getField("Other").value = event.value;` (side effect)
- **Source**: Principle III

**EVT-05: Always check event.willCommit in Keystroke events**
- **Rationale**: Keystroke fires per-key AND on commit (Tab/Enter). Without branching, per-key logic runs at commit or commit logic runs per-key.
- **Good**: `if (event.willCommit) { /* commit validation */ } else { /* per-key filter */ }`
- **Bad**: Keystroke without any `event.willCommit` check
- **Source**: Principle III, §3.1

**EVT-06: Do not set other field values inside Calculate**
- **Rationale**: Setting `fieldB.value` inside `fieldA`'s Calculate triggers a recalculation cascade. Use `event.value` for the field's OWN value only.
- **Good**: `event.value = Number(a.value) + Number(b.value);`
- **Bad**: `this.getField("Other").value = event.value * 2;` inside Calculate
- **Source**: Principle III, §4.4

**EVT-07: Do not place format logic in Keystroke event**
- **Rationale**: Keystroke fires per-keypress. Formatting mid-input causes cursor jumps and mangled text.
- **Good**: Format event: `AFNumber_Format(2, 2, 0, 0, "", false);`
- **Bad**: Keystroke: `event.value = util.printf("$%,0.2f", Number(event.value));`
- **Source**: Principle III

---

### 7.7 Error Handling (ERR-01 through ERR-07)

**ERR-01: Null-check every getField() call**
- **Rationale**: `getField()` returns `null` if the field doesn't exist. Accessing properties on `null` crashes the script.
- **Good**: `var f = this.getField("X"); if (f) { f.value = "test"; }`
- **Bad**: `this.getField("X").value = "test";`
- **Source**: Principle IV

**ERR-02: Wrap complex operations in try/catch**
- **Rationale**: Unhandled exceptions crash the script silently. try/catch enables logging and graceful degradation.
- **Good**: `try { /* complex op */ } catch(e) { console.println("Error: " + e.message); }`
- **Bad**: Multi-step operation without any error handling
- **Source**: Principle VIII

**ERR-03: Include error details in catch blocks**
- **Rationale**: `e.message`, `e.fileName`, `e.lineNumber` help identify the exact failure point.
- **Good**: `catch(e) { console.println("Error in " + e.fileName + ":" + e.lineNumber + " — " + e.message); }`
- **Bad**: `catch(e) { /* silently ignore */ }`
- **Source**: Principle VIII

**ERR-04: Use try/finally to restore this.delay**
- **Rationale**: If an exception occurs while `this.delay = true`, the UI never repaints until the next `delay = false`.
- **Good**: `this.delay = true; try { /* updates */ } finally { this.delay = false; }`
- **Bad**: `this.delay = true; /* updates */ this.delay = false;` (exception skips restoration)
- **Source**: Principle IV

**ERR-05: Handle NaN from Number() coercion**
- **Rationale**: `Number("")` returns `0`, but `Number("abc")` returns `NaN`. NaN propagates through all arithmetic.
- **Good**: `var n = Number(f.value); if (isNaN(n)) n = 0;`
- **Bad**: `var total = Number(a.value) + Number(b.value);` (NaN if either is non-numeric)
- **Source**: §3.2

**ERR-06: Validate util.scand() return before using result**
- **Rationale**: `util.scand()` returns `null` for invalid date strings. Using null as a Date crashes.
- **Good**: `var d = util.scand("yyyy-mm-dd", val); if (d !== null) { /* use d */ }`
- **Bad**: `var days = util.scand("yyyy-mm-dd", val).getTime();`
- **Source**: Principle V

**ERR-07: Provide user-friendly error messages**
- **Rationale**: Technical error messages confuse end users. Alert messages should explain what's wrong and how to fix it.
- **Good**: `app.alert("Please enter a valid date in YYYY-MM-DD format (e.g., 2026-01-15).");`
- **Bad**: `app.alert("TypeError: Cannot read property 'getTime' of null");`
- **Source**: WCAG 3.3.1

---

### 7.8 Cross-Viewer Compatibility (COMPAT-01 through COMPAT-08)

**COMPAT-01: Check app.viewerType before Pro-only features**
- **Rationale**: "Exchange" = Acrobat Pro/Standard; "Reader" = Adobe Reader. Pro-only calls crash in Reader.
- **Good**: `if (app.viewerType === "Exchange") { this.addField(...); } else { app.alert("Requires Acrobat Pro."); }`
- **Bad**: `this.addField(...)` without viewer check
- **Source**: Principle VII

**COMPAT-02: Use submitForm/mailForm for Reader-compatible submission**
- **Rationale**: `submitForm()` and `mailForm()` work in Reader without special rights. `exportAsFDF` does not.
- **Good**: `this.submitForm({cURL: "https://...", cSubmitAs: "XFDF"});`
- **Bad**: `this.exportAsFDF(...)` in a form distributed to Reader users
- **Source**: Principle VII

**COMPAT-03: Provide fallbacks for Reader-restricted operations**
- **Rationale**: When a Pro-only feature is needed, provide an alternative workflow for Reader users.
- **Good**: `if (app.viewerType === "Reader") { this.mailDoc(true); } else { this.saveAs(...); }`
- **Bad**: No fallback — Reader users get a cryptic error
- **Source**: Principle VII

**COMPAT-04: Check app.viewerVersion for version-specific APIs**
- **Rationale**: Newer APIs may not exist in older Acrobat versions. Version check prevents undefined method errors.
- **Good**: `if (typeof app.formsVersion !== "undefined" && app.formsVersion >= 8.0) { /* DC feature */ }`
- **Bad**: Calling DC-only methods without version check
- **Source**: Principle VII

**COMPAT-05: Use ES5 features only for DC; ES3 for XI compatibility**
- **Rationale**: Acrobat DC supports ES5 (`forEach`, `const`, `let`). XI supports ES3 only (`var`, `for` loops).
- **Good**: DC: `fields.forEach(function(f) { ... });` — XI: `for (var i=0; i<fields.length; i++) { ... }`
- **Bad**: Using `forEach` in a form targeting Acrobat XI
- **Source**: Research R2, R10

**COMPAT-06: Never use arrow functions in Acrobat JavaScript**
- **Rationale**: Arrow functions capture `this` from the lexical scope, which may not be the Doc object in Acrobat's event model.
- **Good**: `function(e) { return e.value; }` or `fields.map(function(f) { return f.value; })`
- **Bad**: `fields.map(f => f.value)` (unreliable `this` binding)
- **Source**: Research R10

**COMPAT-07: Use string arguments for app.setTimeOut**
- **Rationale**: `app.setTimeOut` in Acrobat requires a string argument (code to eval), NOT a function reference.
- **Good**: `app.setTimeOut("myFunction();", 1000);`
- **Bad**: `app.setTimeOut(myFunction, 1000);` (may not work in all versions)
- **Source**: Adobe SDK

**COMPAT-08: Test in both Acrobat Pro DC and Adobe Reader DC**
- **Rationale**: Scripts may work in Pro but fail in Reader due to privilege restrictions, missing APIs, or different behavior.
- **Good**: Test in both viewers before distribution; document which features require Pro
- **Source**: Principle VII

---

