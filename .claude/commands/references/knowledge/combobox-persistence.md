> Reference: pdf-forms → knowledge/combobox-persistence.md

# Combobox /V Persistence — Field Flag & Script Interactions

A common and subtle bug class in AcroForm combobox fields: the user selects a value, saves the PDF, reopens, and the displayed value reverts to the first `/Opt` item (or the placeholder `-`) even though `/V` on disk is correct.

There are **two distinct failure modes** with different fixes. Diagnose which one you have before patching anything:

| Symptom | Failure mode | Fix section |
|---|---|---|
| Single isolated combobox fails to restore display after save/reopen | **Flag interaction** (single-field) | "Recommended flag combination" below |
| Multiple cascading rows (N rows × Type→Model→Serial), **only the last row** displays correctly on reopen; earlier rows all show the first `/Opt` item | **Auto-executed loader running setItems+value= in a loop at open** | "Failure mode: cascading multi-row auto-loader" below |

If you're debugging the cascading case, **skip the flag patches** and go directly to the cascading-multi-row section. Flag patches do not fix that case (evidence table documented below).

## Symptom

- User fills a combobox that gets populated dynamically (e.g., via a cascade driven by another field's Keystroke event calling `setItems()` on the target).
- Save → reopen.
- Display shows the first item of `/Opt` (often the placeholder `-`) instead of the saved value.
- Inspection of the saved PDF with pdf-lib confirms `/V`, `/Opt`, and `/I` are all correct on disk — the bug is purely display/restoration at open time.

## Root cause

Non-editable comboboxes have an implicit "value must be in /Opt" requirement. When a document-level script with auto-execution (e.g., a State Preservation function) runs on open and does:

```js
serialField.setItems(serials);   // rebuild options
serialField.value = savedSerial; // restore value
```

the sequence can interact poorly with certain field flag combinations — specifically `CommitOnSelChange` (bit 27, `0x4000000`) combined with the absence of `Edit` (bit 19, `0x40000`). The `value =` assignment after `setItems()` silently does not stick for display (although `/V` persists correctly on the next save cycle, the initial display on reopen shows the first item).

**The asymmetry that reveals the bug**: in a form with multiple rows of the same cascading pattern, rows configured identically fail identically. If row 0 has different flags from rows 1–N (a common template authoring mistake), only row 0 fails — making the bug appear intermittent.

## Field flag bit reference

Decomposition of `/Ff` for Choice (combobox) fields:

| Bit | Hex | Name | Effect |
|-----|-----|------|--------|
| 2 | `0x2` | Required | Field must be filled before submit/print |
| 18 | `0x20000` | Combo | Choice is rendered as combobox (not listbox) |
| 19 | `0x40000` | **Edit** | Combobox accepts any value, not just `/Opt` items |
| 20 | `0x80000` | Sort | Display items alphabetically (authoring intent only) |
| 22 | `0x200000` | MultiSelect | Listbox allows multi-select (choice only) |
| 23 | `0x400000` | DoNotSpellCheck | Disable spellcheck |
| 27 | `0x4000000` | CommitOnSelChange | Commit on click instead of on blur/Tab |

## Recommended flag combination for script-populated comboboxes

For any combobox whose `/Opt` is populated dynamically via `setItems()` from another field's Keystroke event (cascades):

- **Edit (bit 19)** — **ON**. Bypasses the "/V must be in /Opt" constraint; `/V` persistence becomes independent of `/Opt` timing.
- **CommitOnSelChange (bit 27)** — **OFF**. Avoids the problematic interaction with post-setItems `value =`.
- **Required (bit 2)** — on the specific rows where needed (e.g., row 0 for print validation). Safe with or without Edit.

Target `/Ff` for script-populated combobox: `0x60000` (Combo + Edit); or `0x60002` if Required.

## Diagnostic workflow (without opening Acrobat)

1. **Reproduce**: fill the suspect field(s), tab out to commit, Save As.
2. **Inspect `/V`, `/I`, `/Opt`, `/Ff`** via pdf-lib (no Acrobat needed):
   ```js
   import('pdf-lib').then(async ({PDFDocument, PDFName}) => {
     const fs = await import('fs');
     const doc = await PDFDocument.load(fs.readFileSync('file.pdf'));
     const form = doc.getForm();
     for (const n of ['fieldname_0', 'fieldname_1']) {
       const d = form.getField(n).acroField.dict;
       const V = d.lookup(PDFName.of('V'));
       const I = d.lookup(PDFName.of('I'));
       const Opt = d.lookup(PDFName.of('Opt'));
       const Ff = d.lookup(PDFName.of('Ff'));
       console.log(n, 'Ff=0x'+Number(Ff?.toString()||0).toString(16),
         'V=', V?.decodeText?.(),
         'I=', I?.size && [...Array(I.size())].map((_,j)=>I.lookup(j).toString()));
     }
   });
   ```
3. **Compare flags across rows** of the same logical field family. Flag asymmetry between rows is a strong signal of a template authoring error.
4. **Decompose `/Ff`** into the bit table above to see what is actually set.
5. If `/V` is correct on disk but display is wrong on reopen, suspect flag interaction — see the recommended combination above.

## Fix options (in order of preference)

**A. Patch `/Ff` directly** (when the template is already generated and you want a minimal change):

```js
import('pdf-lib').then(async ({PDFDocument, PDFName, PDFNumber}) => {
  const fs = await import('fs');
  const doc = await PDFDocument.load(fs.readFileSync('template.pdf'));
  const form = doc.getForm();
  for (let i = 0; i <= N; i++) {
    const f = form.getField('fieldname_' + i).acroField.dict;
    const cur = Number(f.lookup(PDFName.of('Ff'))?.toString() ?? 0);
    const next = (cur | 0x40000) & ~0x4000000;  // Edit ON, CommitOnSelChange OFF
    f.set(PDFName.of('Ff'), PDFNumber.of(next));
  }
  fs.writeFileSync('template.pdf', await doc.save({updateFieldAppearances: false}));
});
```

**B. Configure in the builder** (when regenerating the PDF from code) — pdf-lib `PDFDropdown` API:

```js
const field = form.createDropdown('fieldname_0');
field.enableEditing();        // Edit ON (bit 19)
field.disableSelectOnClick(); // CommitOnSelChange OFF (bit 27)
field.enableRequired();       // Required ON (bit 2) — only if needed
```

**C. Preserve script approach** — for single-field loaders, the `loadX` pattern (snapshot `field.value` → `setItems()` → reassign `field.value`) is correct and does not need changes. The script is usually innocent in single-field cases; flags are the bug.

**This is not true for cascading multi-row loaders** — see the next section.

## Failure mode: cascading multi-row auto-loader

A distinct and harder-to-diagnose failure mode. Pattern:

- Doc-level JS defines a loader that iterates N rows of a repeating section and, for each row, runs a chain of `setItems()+value=` calls across cascading fields (e.g., Type → Model → Serial).
- The loader is auto-executed at document open (trailing `loadX(N);` call at the bottom of the doc-level JS).
- On save/reopen: only the **last row processed by the loader** displays its `/V`. Every earlier row displays `-` (or the first `/Opt` item). The more fields cascaded per row, the worse the corruption: rows may lose the deepest cascade level (Serial) first while Type and Model still display.
- `/V`, `/I`, `/Opt` are all correct on disk for every row — verify via pdf-lib. The bug is purely in what the auto-executed open-time script does to Acrobat's display pipeline.

### Why flag patches don't fix this

This is the critical departure from the single-field case. The flag-level recommendations (Edit ON + CommitOnSelChange OFF, matching sibling flags, etc.) **do not fix the cascading-multi-row symptom**. Evidence, from a real debugging session (DSR project, 2026-04-15, 5 rows of Type→Model→Serial):

| Attempted fix | Result |
|---|---|
| Edit ON (`0x40000`) + CommitOnSelChange OFF (`0x4000000`) on Serial rows (this doc's own recommendation) | Only last row displays. Rows 0–3 show `-` |
| Normalize Serial flags to match Type/Model sibling flags (`0x4420000`) | Same: only last row displays |
| `this.delay = true/false` batched around the loop | Partial: 2/5 rows display |
| `app.setTimeOut('doRestore()', 200)` to defer restore past initial render | Worse: 0/5 rows display |
| "Maker pattern" — only repopulate top level (Type), leave Model/Serial untouched | Only Type persists; Model+Serial lost display (even though /V/Opt intact on disk) |
| **Remove the auto-exec entirely** (comment out the trailing `loadX(N);` call) | **All 5 rows persist correctly ✓** |

The pattern is consistent: anything that runs `setItems()` in a loop at open corrupts display for all but the last-touched row, regardless of flag configuration.

### Root cause (working theory)

`setItems()` replaces `/Opt` on a field and queues a display recomputation. When called in a tight loop across many fields at document-open time, Acrobat's display pipeline appears to only fully commit the *last* `setItems+value=` pair per iteration — earlier fields' `/V` is still correct on disk but the on-screen annotation shows the first `/Opt` item instead. `this.delay` and `app.setTimeOut` do not reliably work around this; neither does aligning flags.

### The fix

Do not auto-execute the loader at open. On reopen Acrobat correctly displays `/V` from disk using the `/Opt` that was already persisted from the prior session — **no script is needed on open when the data shape has not changed**.

Convert the tail of the doc-level script from:

```js
// BAD — auto-executes at every open, corrupts display for rows 0..N-2
loadTestEquipments(TEST_EQUIPMENT_LINES);
```

to:

```js
// GOOD — only run manually (Acrobat console Ctrl+J) when TEST_EQUIPMENT_DATA
// actually changed and you need to refresh /Opt across the template.
// loadTestEquipments(TEST_EQUIPMENT_LINES);
```

The `setModels`/`setSerials` Keystroke handlers remain active — they still cascade correctly when the user types. The loss is only: "if the dataset changes and I want existing templates to pick up new items at open time, they won't." In practice that's a rare maintenance event; manual invocation from the console is an acceptable tradeoff.

### Diagnostic rule

When a user reports a combobox display-on-reopen bug:

1. Count affected fields. **One** field → flag issue, follow "Recommended flag combination" above.
2. **Many** fields in a cascading/repeating-row pattern, all but the last row failing → auto-exec issue, follow this section. Do not spend time on flag permutations; the evidence table above shows they don't work.
3. Always verify `/V` and `/Opt` on disk via pdf-lib first — if they're wrong, it's neither of these; it's a save-time bug.

## When in doubt, check flags AND the doc-level JS tail

Before changing any script to fix a combobox persistence bug: inspect `/Ff`, `/V`, `/Opt`, `/I` via pdf-lib **and** extract the doc-level JS and look for a trailing auto-exec call. The two failure modes have different fixes and the symptoms overlap enough that checking both is cheap insurance.

## Cross-references

- Full diagnostic workflow: `audit/field-flag-diagnostic.md`
- Best practice IDs: `best-practices.md` → FLD-01 through FLD-05 (FLD-05 covers the auto-exec rule)
- Field type fundamentals: `knowledge/fields.md`
- Auto-exec placement guidance (when it IS safe): `generate/dynamic.md` Step 4
