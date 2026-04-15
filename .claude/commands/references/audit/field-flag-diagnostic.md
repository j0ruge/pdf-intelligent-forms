> Reference: pdf-forms → audit/field-flag-diagnostic.md

# Field Flag Diagnostic — When Display ≠ Saved Value

A systematic workflow for diagnosing AcroForm fields that save correctly but display incorrectly on reopen. The key idea: inspect the PDF from **outside** Acrobat using pdf-lib, so the diagnosis is not clouded by scripts running on open.

## When to use this

Trigger this workflow when any of these symptoms appear:

- User fills a combobox/dropdown, saves, reopens — the displayed value is different from what they typed/selected.
- Some rows of a repeating field family persist correctly and others do not, despite being filled the same way.
- A document-level "State Preservation" script auto-executes on open but fails to restore some values.
- The bug is reported as "value not persisting" but re-saving and re-inspecting shows `/V` is actually correct on disk.

## The one-liner toolkit

Use these from the project root (or wherever `pdf-lib` is installed). They require only Node and `pdf-lib`.

### 1. Dump `/V`, `/I`, `/Opt`, `/Ff` for a set of fields

```js
import('pdf-lib').then(async ({PDFDocument, PDFName}) => {
  const fs = await import('fs');
  const doc = await PDFDocument.load(fs.readFileSync(PDF_PATH));
  const form = doc.getForm();
  for (const n of FIELD_NAMES) {
    const d = form.getField(n).acroField.dict;
    const V = d.lookup(PDFName.of('V'));
    const I = d.lookup(PDFName.of('I'));
    const Opt = d.lookup(PDFName.of('Opt'));
    const Ff = d.lookup(PDFName.of('Ff'));
    let optStr = '-';
    if (Opt?.size) {
      const items = [];
      for (let j = 0; j < Opt.size(); j++) {
        const it = Opt.lookup(j);
        items.push(it.decodeText?.() ?? 'array');
      }
      optStr = '[' + items.join(', ') + ']';
    }
    let iStr = '-';
    if (I?.size) {
      const idx = [];
      for (let j = 0; j < I.size(); j++) idx.push(I.lookup(j).toString());
      iStr = '[' + idx.join(',') + ']';
    }
    console.log(n,
      '| Ff=0x' + Number(Ff?.toString() || 0).toString(16),
      '| V=' + JSON.stringify(V?.decodeText?.() ?? null),
      '| I=' + iStr,
      '| Opt=' + optStr);
  }
});
```

### 2. Decompose `/Ff` into named flags

For Choice (combobox/listbox) fields:

| Bit | Hex | Flag |
|-----|-----|------|
| 2 | `0x2` | Required |
| 3 | `0x4` | NoExport |
| 18 | `0x20000` | Combo |
| 19 | `0x40000` | Edit |
| 20 | `0x80000` | Sort |
| 22 | `0x200000` | MultiSelect |
| 23 | `0x400000` | DoNotSpellCheck |
| 27 | `0x4000000` | CommitOnSelChange |

Quick decomposition in Node:

```js
const Ff = 0x44A0002; // example
const flags = { Required:0x2, Combo:0x20000, Edit:0x40000, Sort:0x80000,
                MultiSelect:0x200000, DoNotSpellCheck:0x400000, CommitOnSelChange:0x4000000 };
console.log(Object.keys(flags).filter(k => Ff & flags[k]));
// => [ 'Required', 'Combo', 'Sort', 'DoNotSpellCheck', 'CommitOnSelChange' ]
```

### 3. Extract the embedded document-level script

When you need to verify which version of a script is in the PDF (crucial after reinjection):

```js
import('pdf-lib').then(async ({PDFDocument, PDFName, PDFString, PDFHexString, PDFRawStream}) => {
  const fs = await import('fs');
  const zlib = await import('zlib');
  const doc = await PDFDocument.load(fs.readFileSync(PDF_PATH));
  const arr = doc.catalog.lookup(PDFName.of('Names'))
    .lookup(PDFName.of('JavaScript')).lookup(PDFName.of('Names'));
  for (let i = 0; i < arr.size(); i += 2) {
    const k = arr.lookup(i);
    const name = (k instanceof PDFString || k instanceof PDFHexString) ? k.decodeText() : '';
    if (name !== SCRIPT_NAME) continue;
    const jsObj = arr.lookup(i + 1).lookup(PDFName.of('JS'));
    let text;
    if (jsObj instanceof PDFRawStream) {
      let bytes = jsObj.getContents();
      const filter = jsObj.dict.lookup(PDFName.of('Filter'));
      if (filter && String(filter).includes('FlateDecode')) bytes = zlib.inflateSync(Buffer.from(bytes));
      text = Buffer.from(bytes).toString('utf-8');
    } else {
      text = jsObj.decodeText();
    }
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    console.log('LEN:', text.length);
    console.log(text);
  }
});
```

## Diagnostic protocol

### Step 1: Reproduce with a controlled save

Have the user fill the suspect field(s) with known values. Critically, have them **tab or click outside the field before saving** — otherwise the commit may not fire and you will diagnose a different bug (no-commit).

Save As → a fresh file so the template remains unmodified.

### Step 2: Inspect the saved file

Run the `/V`/`/I`/`/Opt`/`/Ff` dump on the reproduction file. Three outcomes:

| Outcome | Meaning | Where to look next |
|---------|---------|--------------------|
| `/V` undefined / empty string | Commit never happened | Check Keystroke/Validate scripts; check `CommitOnSelChange`; check that the user actually tabbed out |
| `/V` correct, `/Opt` does not contain `/V` | Items list diverged from value — non-editable combobox will reject value at reopen | Fix: either add Edit flag (see `knowledge/combobox-persistence.md`) or ensure `setItems()` persists the correct list |
| `/V` correct, `/Opt` contains `/V`, `/I` consistent | On-disk state is correct; bug is at **reopen display time** | Next step |

### Step 3: Compare flags across equivalent rows

If the form has repeating rows (e.g., `field_0`, `field_1`, …`field_N`), inspect `/Ff` for ALL of them. Flag asymmetry between rows is the single most common template authoring error and manifests as "intermittent" bugs.

Example from a real case (all rows should behave identically — they did not):

```
serial_number_0  Ff=0x44A0002  — Required + Combo + Sort + DoNotSpellCheck + CommitOnSelChange
serial_number_1  Ff=0x4A0000   — Combo + Sort + DoNotSpellCheck (no Required, no CommitOnSelChange)
serial_number_2  Ff=0x4A0000   — same as row 1
serial_number_3  Ff=0x4A0000   — same as row 1
serial_number_4  Ff=0x4A0000   — same as row 1
```

Row 0 was authored separately and had different flags. Rows 1–4 worked; row 0 exhibited the display bug.

### Step 4: Branch by scope — is this one field, or many?

The fix path depends on how many fields exhibit the symptom. Count them before patching anything.

**4a. Single isolated field (or one field per independent form section)**

If `/V` is correct on disk, `/Opt` contains `/V`, and the field has:

- **Edit flag OFF** (bit 19 not set), AND
- An auto-executing script that calls `setItems()` then `field.value = saved` on the field at open time

…you are seeing the single-field flag interaction. Fix per `knowledge/combobox-persistence.md`: enable Edit, optionally disable `CommitOnSelChange`.

**4b. Many fields in a cascading/repeating-row pattern, and *only the last row processed by the loader* displays correctly**

This is the cascading-multi-row failure mode, and **flag patches do not fix it** — confirmed by the evidence table in `knowledge/combobox-persistence.md`. The real fix is to disable the auto-exec at the bottom of the doc-level JS. Extract the doc-level JS (`audit/extraction.md`) and look for a trailing line like:

```js
loadX(N);   // or loadTestEquipments(TEST_EQUIPMENT_LINES);
```

If present, this is almost certainly the cause. Comment it out (convert to a manual-run utility) and retest. Do not burn time on flag permutations in this mode.

A cheap heuristic: if the user says "only the last row works" or "only row N-1 persists", skip straight to 4b. If they say "this one field doesn't persist", stay with 4a.

### Step 5: Verify the fix

- After a flag patch (4a): save, close all instances of Acrobat, reopen. Inspect `/V`/`/I`/`/Ff` again after a subsequent Acrobat save (not just after the patch) to confirm the fix survives a round-trip.
- After disabling auto-exec (4b): have the user fill all rows, save, close, reopen. All rows should display `/V` correctly. If not, re-verify `/V`/`/Opt` on disk — if they're wrong, the bug is at save time, not open time.

## Builder-time prevention

For PDFs generated from code (`pdf-lib`), configure combobox flags explicitly at creation time instead of relying on defaults. See `knowledge/combobox-persistence.md` for the recommended combination, and `best-practices.md` → FLD-04.

## Related references

- `knowledge/combobox-persistence.md` — Full explanation of the interaction and fix options.
- `knowledge/fields.md` — Field type properties and accessors.
- `audit/extraction.md` — Scripts to extract all JavaScript and field structure.
- `best-practices.md` — FLD-01..FLD-04 (combobox flag rules).
