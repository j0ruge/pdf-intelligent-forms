> Reference: pdf-forms → knowledge/api.md

### 2.1 Acrobat JS API Reference

#### Quick Reference Table

| Object | Access Pattern | Privilege | Reader | Key Members |
|--------|---------------|-----------|--------|-------------|
| `Doc` (`this`) | `this` in any script | All (some methods restricted) | Full | `getField`, `numFields`, `numPages`, `submitForm`, `mailDoc`, `resetForm`, `calculateNow`, `exportAsFDF`, `addField`, `getTemplate`, `getOCGs`, `print`, `saveAs`, `info`, `delay`, `dirty` |
| `app` | Global | Mixed | Partial | `alert`, `response`, `setTimeOut`, `clearTimeOut`, `trustedFunction`, `beginPriv`, `endPriv`, `launchURL`, `openDoc`, `viewerType`, `viewerVersion`, `formsVersion`, `platform`, `language`, `thermometer` |
| `event` | Global in event handlers | All | Full | `value`, `target`, `targetName`, `name`, `type`, `change`, `rc`, `willCommit`, `selStart`, `selEnd`, `source`, `commitKey` |
| `Field` | `this.getField("name")` | All (some methods restricted) | Full | `value`, `valueAsString`, `type`, `name`, `display`, `readonly`, `required`, `fillColor`, `strokeColor`, `textColor`, `userName`, `calcOrderIndex`, `setFocus`, `setAction`, `getArray`, `setItems`, `clearItems`, `checkThisBox`, `isBoxChecked`, `buttonSetCaption`, `signatureSign` |
| `util` | Global | All | Full | `printf`, `printd`, `scand`, `printx`, `crackURL` |
| `color` | Global | All | Full | `transparent`, `black`, `white`, `red`, `green`, `blue`, `yellow`, `cyan`, `magenta`, `gray`, `ltGray`, `dkGray`, `convert`, `equal` |
| `console` | Global | All | Partial* | `println`, `show`, `hide`, `clear` |
| `global` | Global | All | Full | `setPersistent`, `subscribe`, arbitrary named properties |
| `identity` | Global | All | Full | `name`, `email`, `corporation`, `loginName` |
| `Bookmark` | `this.bookmarkRoot` | All | Partial | `name`, `children`, `execute`, `createChild` |
| `Annotation` | `this.getAnnot(nPage, cName)` | All | Partial | `contents`, `author`, `rect`, `type`, `fillColor` |
| `OCG` | `this.getOCGs()` | All | Partial | `name`, `state`, `initState`, `locked` |
| `security` | Global | Privileged | None | `getHandler`, `chooseSecurityPolicy` |
| `search` | Global | All | Partial | `query`, `addIndex`, `matchCase` |
| `spell` | Global | All | None | `checkWord`, `checkText` |
| `Report` | `new Report()` | Privileged | None | `writeText`, `open`, `save`, `mail` |
| `SOAP`/`Net.HTTP` | Global / `new Net.HTTP()` | Privileged | None | `connect`, `request`, `response` |
| `Thermometer` | `app.thermometer` | All | Full | `begin`, `end`, `value`, `text`, `duration`, `cancelled` |
| `Template` | `this.getTemplate("name")` | All | None | `spawn`, `hidden`, `name` |
| `FDF` | `this.exportAsFDF()` | Privileged | None | `addEmbeddedFile`, `save`, `mail` |
| `Data` | `this.dataObjects[i]` | All | Partial | `name`, `size`, `MIMEType`, `path` |

\* `console.println()` works in Reader DC but the console has no default shortcut. Never use console for end-user feedback.

#### Doc / `this` — Current PDF Document

The primary gateway for all field access, page navigation, and document operations. `this` always refers to the Doc object in document-level and field-level scripts.

**Key properties**: `numFields` (total fields), `numPages`, `pageNum` (writable — navigate), `delay` (batch rendering), `dirty` (unsaved changes), `info` (metadata: title, author, subject), `URL`, `path`

**Key methods**:

| Method | Privilege | Description |
|--------|-----------|-------------|
| `getField(cName)` | All | Returns Field or `null` — ALWAYS null-check |
| `getNthFieldName(n)` | All | Field name at index n (0-based) |
| `resetForm(aFields)` | All | Reset fields to defaults; MUST pass field array |
| `calculateNow()` | All | Force recalculation outside normal event flow |
| `submitForm(oArgs)` | All | Submit form data — Reader-compatible |
| `mailForm(oArgs)` / `mailDoc(oArgs)` | All | Email form/document — Reader-compatible with `bUI:true` |
| `exportAsFDF(oArgs)` / `exportAsXFDF()` | Privileged | Export field data to file |
| `saveAs(cPath)` | Privileged | Save document to path |
| `addField(cName, cType, nPage, oCoords)` | Acrobat Pro only | Create field dynamically |
| `removeField(cName)` | Acrobat Pro only | Delete a field |
| `getTemplate(cName)` | All | Get Template object for page spawning |
| `getOCGs(nPage)` | All | Get OCG (layer) objects |
| `print(oArgs)` | All | Print the document |

```javascript
// Batch update pattern
this.delay = true;
try {
    this.getField("Section.A").display = display.hidden;
    this.getField("Section.B").display = display.visible;
} finally {
    this.delay = false;  // flush all changes in one redraw
}

// Iterate all fields
for (var i = 0; i < this.numFields; i++) {
    var name = this.getNthFieldName(i);
    var f = this.getField(name);
    if (f && f.type === "text") { f.readonly = true; }
}
```

#### app — Acrobat Application

**Key properties**: `viewerType` (`"Exchange"`=Pro/Standard, `"Reader"`=Reader), `viewerVersion` (float, e.g. `20.0`), `formsVersion` (JS engine version), `platform` (`"WIN"`/`"MAC"`/`"UNIX"`), `language` (e.g. `"ENU"`), `thermometer` (progress bar)

**Key methods**:

| Method | Privilege | Description |
|--------|-----------|-------------|
| `alert(cMsg, nIcon, nType, cTitle)` | All | Modal dialog; nIcon: 0=error, 1=warning, 2=question |
| `response(cQuestion, cTitle, cDefault)` | All | Text input dialog; returns string or `null` |
| `setTimeOut(cExpr, nMs)` | All | Deferred exec — **string argument only** |
| `clearTimeOut(nID)` | All | Cancel pending timeout |
| `launchURL(cURL, bNewFrame)` | All | Open URL in browser |
| `trustedFunction(oFunc)` | Folder-level | Wrap function for elevated privilege |
| `beginPriv()` / `endPriv()` | Inside trusted | Privilege block — always pair |
| `openDoc(cPath)` | Privileged | Open another PDF |

```javascript
// Viewer detection
if (app.viewerType === "Exchange") {
    this.exportAsFDF({ bAllFields: true });
} else {
    app.alert("Export requires Acrobat. Use email instead.", 1);
}

// Feature detection
if (typeof app.formsVersion !== "undefined" && app.formsVersion >= 8.0) {
    // DC-era features available
}
```

#### event — Current Event Context

Injected into every event handler. Properties vary by event type — see §2.2 for full matrix.

| Property | Writable | Key Events | Description |
|----------|----------|-----------|-------------|
| `value` | Yes | Calculate, Format, Keystroke | Current/computed value |
| `rc` | Yes | Validate, Keystroke | `false` to reject |
| `change` | No | Keystroke | Character(s) being typed |
| `willCommit` | No | Keystroke | `true` on final commit |
| `target` | No | All | Field object reference |
| `targetName` | No | All | Field name string |
| `name` | No | All | Event name (`"Calculate"`, etc.) |

```javascript
// Calculate: set derived value
event.value = Number(this.getField("Qty").value) * Number(this.getField("Price").value);

// Validate: reject invalid
if (Number(event.value) < 0) { event.rc = false; app.alert("Must be positive."); }

// Keystroke: guard final commit
if (event.willCommit && isNaN(Number(event.value))) {
    event.rc = false; app.alert("Enter a valid number.");
}
```

#### Supporting Objects

**`global`** — Cross-session persistent storage. Set arbitrary properties; call `global.setPersistent("key", true)` to survive restarts.

```javascript
global.lastDept = "ENG";
global.setPersistent("lastDept", true);
```

**`identity`** — Read-only user info: `name`, `email`, `corporation`, `loginName`. Pre-populate author fields.

**`Template`** — Page spawning: `this.getTemplate("tmpl").spawn({nPage, bRename: true})`. With `bRename=true`, spawned fields get `P<n>.` prefix for uniqueness.

**`OCG`** — Layers: `this.getOCGs()` returns array. Toggle with `ocg.state = true/false`. Read `ocg.name` to identify.

**`Thermometer`** — Progress bar for long ops: `app.thermometer.begin()` ... `therm.end()` in `finally`.

**`security`** — Digital signature handlers. `security.getHandler("Adobe.PPKLite")`. Privileged-only.

**`Bookmark`** — Document outline via `this.bookmarkRoot.children[]`. Navigate with `bookmark.execute()`.

**`Annotation`** — PDF annotations via `this.getAnnot(nPage, cName)`. Set `contents`, `fillColor`.

**`Report`** — Generate PDF from script (privileged): `new Report()`, `writeText()`, `save()`.

**`SOAP`/`Net.HTTP`** — Web services (privileged, synchronous). `SOAP.connect(url)`, `Net.HTTP.request()`.

