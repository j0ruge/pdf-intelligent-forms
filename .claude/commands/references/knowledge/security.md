> Reference: pdf-forms → knowledge/security.md

### 2.3 Security Model

#### Privilege Hierarchy

| Rank | Context | Privileged? | Script Location |
|------|---------|-------------|-----------------|
| 1 | Folder-level script | Yes | `%AppData%\Adobe\Acrobat\DC\JavaScripts\` |
| 2 | Console (Ctrl+J) | Yes | Interactive console session |
| 3 | Batch / Action sequence | Yes | Acrobat Action Wizard |
| 4 | Certified document script | Partial | Embedded in PDF with trusted certificate |
| 5 | Document-level script | No | Document Properties → JavaScript |
| 6 | Field-level event script | No | Field Properties → event tabs |

Ranks 5–6 are where virtually all form logic lives. They cannot call restricted methods unless delegated to a `trustedFunction` defined in a rank-1 folder-level script.

#### Restricted Methods

| Method | Min Privilege | Reader Support |
|--------|--------------|----------------|
| `doc.saveAs()` | Folder-level | No (requires save rights) |
| `doc.exportAsFDF()` / `exportAsXFDF()` | Folder-level | No (requires form rights) |
| `this.mailDoc({bUI: false})` | Folder-level | Partial |
| `this.addField()` / `removeField()` | Folder-level | No (Acrobat Pro only) |
| `this.extractPages()` / `deletePages()` | Folder-level | No |
| `app.openDoc()` / `app.newDoc()` | Folder-level | No |
| `this.importAnFDF()` / `importAnXFDF()` | Folder-level | Partial |
| `this.print({bUI: false})` | Folder-level | Partial |

#### trustedFunction Pattern

`app.trustedFunction` MUST be defined in a folder-level script — definitions in document-level scripts are silently ignored. Every `beginPriv()` MUST be paired with `endPriv()`, including error paths.

```javascript
// FILE: %AppData%\Adobe\Acrobat\DC\JavaScripts\trustedOps.js
// PRIVILEGE: Folder-level (rank 1)

app.ExportFormAsFDF = app.trustedFunction(function(cPath) {
    if (!cPath || typeof cPath !== "string") {
        app.alert("ExportFormAsFDF: invalid path.", 1);
        return;
    }
    app.beginPriv();
    try {
        this.exportAsFDF({ cPath: cPath });
    } catch (e) {
        app.alert("FDF export failed: " + e.message, 1);
        console.println("ExportFormAsFDF ERROR: " + e.message);
    } finally {
        app.endPriv();  // ALWAYS called — even on exception
    }
});
```

Calling from a field-level Mouse Up script (rank 6):

```javascript
// Field: Submit.Button — Mouse Up event
if (typeof app.ExportFormAsFDF === "function") {
    app.ExportFormAsFDF("/C/FormArchive/submission.fdf");
} else {
    app.alert("Export not available. Folder-level scripts not installed.", 1);
}
```

#### Folder-Level Scripts

| Product | Path |
|---------|------|
| Acrobat DC / Reader DC | `%AppData%\Adobe\Acrobat\DC\JavaScripts\` |
| Acrobat XI / Reader XI | `%AppData%\Adobe\Acrobat\11.0\JavaScripts\` |
| Mac OS (all DC) | `~/Library/Application Support/Adobe/Acrobat/DC/JavaScripts/` |

Rules: file MUST have `.js` extension, no spaces in filename, changes require Acrobat restart, MUST NOT store credentials in these files (plain text on disk).

#### NotAllowedError Handling

When a restricted method is called from non-privileged context, Acrobat throws `NotAllowedError`. Always check `e.name === "NotAllowedError"` — the error message varies across versions.

```javascript
function SaveWithFallback(cPath) {
    if (typeof app.SaveFormAs === "function") {
        app.SaveFormAs(cPath);
        return;
    }
    try {
        this.saveAs(cPath);
    } catch (e) {
        if (e.name === "NotAllowedError") {
            app.alert(
                "This action requires elevated privileges.\n"
                + "Install support scripts in: %AppData%\\Adobe\\Acrobat\\DC\\JavaScripts\\",
                1, 0, "Privilege Required"
            );
        } else {
            app.alert("Save failed: " + e.message, 1);
            console.println("ERROR: " + e.message + " at " + e.fileName + ":" + e.lineNumber);
        }
    }
}
```

#### Certified Document Trust

Certified PDFs execute at rank 4 (semi-privileged). Trust levels: 1=no changes, 2=form fill+sign, 3=annotations+fill+sign. Certified trust is end-user-configurable — scripts MUST NOT assume it is active. Always use `trustedFunction` + folder-level scripts for operations requiring guaranteed privilege.

