> Reference: pdf-forms → modernize/checklist.md

### 6.5 Modernization Checklist

> **Purpose**: Provide a phased, ordered modernization workflow for transforming legacy PDF forms into modern, accessible, maintainable Acrobat DC forms. Each phase builds on the previous one, with verification steps and before/after comparison format.

<!-- WHY: Modernization is a multi-step process where order matters.
     Deprecated API migration must happen before modularization (so the
     new shared functions use modern APIs). Field renaming must happen
     before script modularization (so extracted functions use the new
     names). Accessibility comes after renaming (so tooltips derive
     from the new hierarchical names). -->

#### Modernization Phases (Execute in Order)

```
Phase 1: Assessment        → Audit the current state (§4.1-§4.8)
Phase 2: Deprecated APIs   → Replace removed/deprecated APIs (§6.1)
Phase 3: Modularization    → Extract shared functions (§6.2)
Phase 4: Field Renaming    → Convert to hierarchical naming (§6.3)
Phase 5: Accessibility     → Add tooltips, tab order, metadata (§6.4)
Phase 6: Calc Order        → Verify and fix calculation order (§4.8)
Phase 7: Regression Test   → Run functional tests (§5.1-§5.2)
```

#### Phase 1: Assessment

**Goal**: Understand the current state of the form before making changes.

| Step | Action | Tool | Expected Output |
|------|--------|------|-----------------|
| 1.1 | Extract all scripts | §4.1 Script Extraction | Complete script inventory |
| 1.2 | Run deprecated API scan | §4.2 / §6.1 Migration Script | List of deprecated API usages |
| 1.3 | Run security scan | §4.3 Security Risk Scanner | Security findings with severity |
| 1.4 | Run event misuse scan | §4.4 Event Misuse Detector | Misplaced logic findings |
| 1.5 | Run performance scan | §4.5 Performance Anti-Patterns | Performance issue findings |
| 1.6 | Run accessibility scan | §4.6 Accessibility Gap Detector | Missing tooltips, tab order, etc. |
| 1.7 | Run code quality scan | §4.7 Code Quality Analyzer | Global vars, magic numbers, etc. |
| 1.8 | Run calc order audit | §4.8 Calc Order Auditor | Dependency map, circular refs |
| 1.9 | Run duplication scan | §6.2 Duplication Detector | Groups of duplicate scripts |
| 1.10 | Run rename analysis | §6.3 Rename Analyzer | Flat-to-hierarchical mapping proposal |

**Before/After Template**:
```
ASSESSMENT REPORT
=================
Document: [filename]
Date:     [yyyy-mm-dd]
Fields:   [count]
Scripts:  [count] (document-level: [n], field-level: [n], doc actions: [n])

Findings:
  Deprecated APIs:    [count] (Critical: [n], High: [n], Medium: [n], Low: [n])
  Security risks:     [count]
  Event misuse:       [count]
  Performance issues: [count]
  Accessibility gaps: [count]
  Code quality:       [count]
  Calc order issues:  [count]
  Duplicated scripts: [count] groups ([total] instances)
  Flat field names:   [count] candidates for renaming

Estimated effort: [Low/Medium/High]
```

#### Phase 2: Deprecated API Replacement

**Goal**: Replace all deprecated/removed APIs with modern equivalents before refactoring.

| Step | Action | Reference |
|------|--------|-----------|
| 2.1 | Run migration plan script | §6.1 Automated Migration Script |
| 2.2 | Replace each deprecated API per MIG-01 through MIG-09 | §6.1 Migration Reference |
| 2.3 | Remove dead code (references to eliminated features) | MIG-04, MIG-05, MIG-06 |
| 2.4 | Update folder-level script paths | MIG-08 |
| 2.5 | Add `setPersistent()` to global variables | MIG-09 |
| 2.6 | Test: verify no runtime errors from removed APIs | Console + form interaction |

**Before/After Example**:
```
BEFORE: var conn = ADBC.newConnection("myDSN", "user", "pass");
AFTER:  this.submitForm({cURL: "https://api.example.com/lookup", cSubmitAs: "XFDF"});

BEFORE: this.nocache = true;
AFTER:  [line removed — caching controlled by server HTTP headers]

BEFORE: app.execMenuItem("SaveAs");
AFTER:  mySaveAs(this, path);  // trustedFunction in folder-level script
```

#### Phase 3: Script Modularization

**Goal**: Extract duplicated inline scripts into shared document-level functions.

| Step | Action | Reference |
|------|--------|-----------|
| 3.1 | Run duplication analysis | §6.2 Duplication Detector |
| 3.2 | Create document-level script with shared functions | §6.2 Extraction Patterns |
| 3.3 | Replace inline scripts with one-liner calls | §6.2 One-Liner Replacement |
| 3.4 | Verify all field events still produce correct results | Manual test or §5.1 |
| 3.5 | Remove any remaining duplicated code | Review |

**Before/After Example**:
```
BEFORE (20 fields, each with 8-line Calculate script):
  var qty = this.getField("txtItem1Qty");
  var price = this.getField("txtItem1Price");
  if (!qty || !price) { event.value = ""; return; }
  var q = Number(qty.value) || 0;
  var p = Number(price.value) || 0;
  event.value = q * p;

AFTER (1 document-level function + 20 one-liners):
  Document-level: function CalcLineSubtotal(prefix) { ... }
  Each field:     event.value = CalcLineSubtotal.call(this, "Invoice.Line.0");
```

#### Phase 4: Field Renaming

**Goal**: Convert flat field names to hierarchical dot-notation.

| Step | Action | Reference |
|------|--------|-----------|
| 4.1 | Generate rename mapping | §6.3 Rename Mapping Generator |
| 4.2 | Review and adjust proposed names | Manual review |
| 4.3 | **BACKUP the PDF** | Save As → different filename |
| 4.4 | Run bulk rename script | §6.3 Bulk Rename Script |
| 4.5 | Update all script references | §6.3 Stale Reference Scanner |
| 4.6 | Update document-level function parameters | Manual |
| 4.7 | Handle Template.spawn field prefixes | §6.3 Template Spawn Handling |

**Before/After Example**:
```
BEFORE: txtCustomerName, txtItem1Qty, txtItem1Price, txtItem1Subtotal
AFTER:  Customer.Name, Invoice.Line.0.Qty, Invoice.Line.0.Price, Invoice.Line.0.Subtotal
```

#### Phase 5: Accessibility Remediation

**Goal**: Add all required accessibility attributes.

| Step | Action | Reference |
|------|--------|-----------|
| 5.1 | Run bulk tooltip generation | §6.4 Bulk Tooltip Generation |
| 5.2 | Review and refine generated tooltips | Manual review |
| 5.3 | Mark required fields | §6.4 Required Field Marking |
| 5.4 | Set tab order on all pages | §6.4 Tab Order Configuration |
| 5.5 | Set document metadata | §6.4 Document Metadata Script |
| 5.6 | Run Acrobat Accessibility Checker | Advanced → Accessibility → Full Check |
| 5.7 | Test with screen reader (NVDA/JAWS) | Manual testing |

**Before/After Example**:
```
BEFORE: Field "Invoice.Line.0.Qty" — no tooltip, no required indicator
AFTER:  Field "Invoice.Line.0.Qty" — tooltip: "Invoice Line 1 Quantity (Required)",
        required=true, fillColor=light red, tab order=Structure
```

#### Phase 6: Calculation Order Verification

**Goal**: Ensure calculation chain executes in the correct order after all changes.

| Step | Action | Reference |
|------|--------|-----------|
| 6.1 | Run calc order audit | §4.8 / §6.3 Post-Rename Calc Audit |
| 6.2 | Fix duplicate `calcOrderIndex` values | Set unique indices with gaps (10, 20, 30) |
| 6.3 | Verify dependency chain | Inputs calculated before outputs |
| 6.4 | Test with known values | Set inputs → calculateNow → check outputs |

#### Phase 7: Regression Testing

**Goal**: Verify all form functionality still works after modernization.

| Step | Action | Reference |
|------|--------|-----------|
| 7.1 | Generate functional tests | §5.1 Functional Test Generation |
| 7.2 | Generate edge case tests | §5.2 Edge Case Test Generation |
| 7.3 | Run all tests in Console | Copy/paste → Ctrl+J → Enter |
| 7.4 | Run performance benchmark | §5.3 Performance Benchmark |
| 7.5 | Fix any failing tests | Debug and correct |
| 7.6 | Run full audit again | §4.1-§4.8 (should show 0 findings) |

#### Modernization Summary Report Template

Generate this report after completing all phases:

```
MODERNIZATION REPORT
====================
Document: [filename]
Date:     [yyyy-mm-dd]

Phase 1 — Assessment:
  Total findings: [n] → [n] remaining after modernization

Phase 2 — Deprecated API Migration:
  APIs migrated: [n] / [n]
  Status: [COMPLETE / PARTIAL]

Phase 3 — Script Modularization:
  Functions extracted: [n]
  Inline scripts replaced: [n]
  Lines of code reduced: [n] → [n] (XX% reduction)
  Status: [COMPLETE / PARTIAL]

Phase 4 — Field Renaming:
  Fields renamed: [n] / [n]
  Stale references fixed: [n]
  Status: [COMPLETE / PARTIAL]

Phase 5 — Accessibility:
  Tooltips added: [n]
  Required fields marked: [n]
  Tab order set: [n] pages
  Document metadata: [set / missing]
  Status: [COMPLETE / PARTIAL]

Phase 6 — Calculation Order:
  Calc fields verified: [n]
  Order issues fixed: [n]
  Status: [COMPLETE / PARTIAL]

Phase 7 — Regression Testing:
  Tests run: [n]
  Tests passed: [n]
  Tests failed: [n]
  Performance: [<50ms / <200ms / >500ms flagged]
  Status: [PASS / FAIL]

Overall: [MODERNIZATION COMPLETE / NEEDS ATTENTION]
```

---

