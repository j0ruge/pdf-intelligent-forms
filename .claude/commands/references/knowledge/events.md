> Reference: pdf-forms → knowledge/events.md

### 2.2 Event Architecture

#### Event Processing Order

Every field interaction triggers a deterministic sequence of 11 events:

```
1.  MouseEnter         — pointer enters field boundary
2.  MouseDown          — mouse button pressed
3.  Focus              — field receives input focus
4.  Keystroke          — fires once PER KEY as the user types
5.  Keystroke          — fires ONCE more with willCommit=true on Tab/Enter/click-away
6.  Validate           — accept or reject the committed value (event.rc)
7.  Calculate          — ALL fields with a Calculate script fire in calc-order
                         (entire form, not just this field)
8.  Format             — transform the stored value for display only
9.  Blur               — field loses input focus
10. MouseUp            — mouse button released
11. MouseExit          — pointer leaves field boundary
```

**Critical**: Calculate (step 7) runs for EVERY field that has a Calculate script, in `calcOrderIndex` order — a change to one field can recalculate dozens of derived fields. Never place side-effects in Calculate beyond setting `event.value`.

#### Event Purpose Matrix

| Event | Scope | Correct Purpose | `event.rc` Meaningful? |
|-------|-------|-----------------|------------------------|
| `Calculate` | Form-wide | Derive value from other fields; assign `event.value` | No |
| `Validate` | Field | Accept/reject input; `event.rc = false` to reject | YES |
| `Format` | Field | Transform stored value for display (currency, date mask) | No |
| `Keystroke` | Field | Filter characters per-key; final validation at `willCommit` | YES |
| `MouseUp` | Field/Button | Trigger actions: submit, navigate, toggle visibility | No |
| `Focus` | Field | Visual highlight; show contextual help | No |
| `Blur` | Field | Remove highlight; hide help text | No |
| `PageOpen` | Page | Initialize page-specific UI state | No |
| `PageClose` | Page | Clean up page-specific state | No |
| `DocOpen` | Document | Initialize globals; check viewer type; set defaults | No |
| `WillSave`/`DidSave` | Document | Pre/post-save hooks (validate, stamp, lock) | No |
| `WillPrint`/`DidPrint` | Document | Show/hide print-only fields | No |
| `WillClose` | Document | Final cleanup; warn on unsaved changes | No |

#### Available Properties by Event

| `event` Property | Calculate | Validate | Format | Keystroke | MouseUp | Focus/Blur |
|-----------------|-----------|----------|--------|-----------|---------|------------|
| `event.value` | R/W — set computed result | R/W — committed value | R/W — display string | R/W — current value | R | R |
| `event.rc` | — | W — `false` to reject | — | W — `false` to reject | — | — |
| `event.change` | — | — | — | R — character(s) typed | — | — |
| `event.willCommit` | — | — | — | R — `true` on final commit | — | — |
| `event.target` | R — Field object | R — Field object | R — Field object | R — Field object | R — Field object | R — Field object |
| `event.targetName` | R — field name | R — field name | R — field name | R — field name | R — field name | R — field name |
| `event.selStart/End` | — | — | — | R — selection range | — | — |
| `event.commitKey` | — | R — 0=tab, 1=enter | — | R — commit mechanism | — | — |

#### Anti-Patterns

| Anti-Pattern | Wrong Event | Why It Is Wrong | Correct Placement |
|--------------|-------------|-----------------|-------------------|
| Calculation logic | `MouseUp` | Does not fire when user tabs; value goes stale | `Calculate` |
| `app.alert` or `event.rc = false` | `Calculate` | Calculate fires for every calc-order field on every change | `Validate` |
| Setting `field.value` directly | `Calculate` | Triggers another Calculate cycle → infinite recursion | Use `event.value` |
| Validation without `willCommit` guard | `Keystroke` | Fires per-key; partial input always appears invalid | Wrap in `if (event.willCommit)` |
| `this.submitForm()` | `Calculate`/`Validate` | Fires automatically during editing without user intent | `MouseUp` on Submit button |
| Visibility toggle | `Calculate` | Runs for all calc-order fields unpredictably | `MouseUp` on controlling field |
| Form initialization | `Calculate` | Resets values on every recalculation cycle | `DocOpen` or document-level auto-execute |

#### Critical Rules

**Rule 1: Always set `event.value`, never `field.value`, inside Calculate.**

```javascript
// Calculate event on "Order.Total"
var qty   = Number(this.getField("Order.Qty").value);
var price = Number(this.getField("Order.Price").value);
// WHY event.value: avoids retriggering the Calculate cycle
event.value = qty * price;
```

**Rule 2: Always guard final-value logic in Keystroke with `event.willCommit`.**

```javascript
// Keystroke event on "Invoice.Amount"
if (event.willCommit) {
    var amount = Number(event.value);
    if (amount < 0) {
        event.rc = false;
        app.alert("Amount cannot be negative.");
    }
}
```

**Rule 3: Calculate fires for ALL calc-order fields — design accordingly.**

```javascript
// Calculate event on "Summary.SubTotal"
var lines = ["Line1.Amount", "Line2.Amount", "Line3.Amount"];
var total = 0;
for (var i = 0; i < lines.length; i++) {
    var f = this.getField(lines[i]);
    if (f) { total += Number(f.value); }
}
event.value = total;
```

**Rule 4: Use `event.rc = false` to reject in Validate, never in Calculate or Format.**

```javascript
// Validate event on "Employee.StartDate"
var d = util.scand("mm/dd/yyyy", event.value);
if (d === null) {
    event.rc = false;
    app.alert("Enter a date in mm/dd/yyyy format.");
}
```

**Rule 5: Use `this.calculateNow()` when programmatic value changes need to trigger recalculation.**

```javascript
// MouseUp event on "Btn.ApplyDiscount"
this.delay = true;
var discount = this.getField("Discount.Pct");
if (discount) {
    discount.value = "10";
    this.calculateNow();
}
this.delay = false;
```

