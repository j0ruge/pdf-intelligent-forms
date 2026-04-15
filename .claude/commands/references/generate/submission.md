> Reference: pdf-forms → generate/submission.md

### 3.4 Form Submission

Form submission in Acrobat PDF forms covers sending form data to a server, emailing the form or its data, and exporting form data to files. All submission logic belongs in **Mouse Up** events on submit buttons — never in Calculate events. Pre-submission validation (Section 3.1) must run before any submission call.

#### Event Architecture for Submission

```
User clicks Submit button → Mouse Up fires → validate all required fields →
    if valid: submitForm / mailForm / mailDoc
    if invalid: highlight errors, show summary alert, block submission
```

<!-- WHY: Submission belongs in Mouse Up because:
     1. It is a user-initiated action — the user explicitly clicks "Submit".
     2. Calculate fires on every field change — placing submitForm there
        would attempt to submit the form on every keystroke (EVT-01).
     3. Mouse Up provides a natural pre-submission validation checkpoint.
     4. Mouse Up fires after the field event pipeline is complete, so all
        field values are finalized and validated. -->

#### submitForm Template — Server Submission

`this.submitForm()` sends form data to a URL. It works in **both Acrobat Pro and Adobe Reader** without special rights — this is the primary Reader-compatible submission method.

```javascript
// ================================================
// Purpose: Submit form data to a server endpoint as XFDF
// Event: Mouse Up
// Placement: Button "Form.Actions.Submit" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: Document-level scripts "ErrorFeedback", "ValidationPatterns" (for pre-validation)
// ================================================

// WHY (COMPAT-02): submitForm works in Adobe Reader without extended rights
// or trustedFunction wrappers. It is the most universally compatible method
// for sending form data from a PDF. No folder-level script needed.

// --- Step 1: Pre-submission validation (reuses Section 3.1 pattern) ---
var requiredFields = [
    { name: "Form.Contact.Name",  label: "Name" },
    { name: "Form.Contact.Email", label: "Email" },
    { name: "Form.Order.Total",   label: "Order Total" }
];

var errors = [];
var firstErrorField = null;

try {
    this.delay = true;

    for (var i = 0; i < requiredFields.length; i++) {
        var entry = requiredFields[i];
        var f = this.getField(entry.name);

        if (!f) {
            console.println("WARN: Required field not found — " + entry.name);
            continue;
        }

        var val = f.valueAsString.replace(/^\s+|\s+$/g, "");

        if (val === "" || val === f.defaultValue) {
            errors.push(entry.label);
            SetFieldError.call(this, entry.name, entry.label + " is required.");
            if (!firstErrorField) {
                firstErrorField = entry.name;
            }
        } else {
            ClearFieldError.call(this, entry.name, entry.label);
        }
    }
} finally {
    this.delay = false;
}

if (errors.length > 0) {
    // WHY: Block submission and show summary. Never submit invalid data.
    app.alert(
        "Please complete the following required fields:\n\n\u2022 " +
        errors.join("\n\u2022 ") +
        "\n\nFields with errors are highlighted in red.",
        1
    );

    var firstField = this.getField(firstErrorField);
    if (firstField) { firstField.setFocus(); }
    return;
}

// --- Step 2: Submit the form ---
try {
    this.submitForm({
        // WHY: cURL is the server endpoint that will receive the form data.
        // Use HTTPS in production to protect form data in transit (SEC-04).
        cURL: "https://example.com/api/form-submit",

        // WHY: cSubmitAs controls the data format:
        //   "XFDF" — XML-based, lightweight, widely supported (RECOMMENDED)
        //   "FDF"  — binary, compact, older format
        //   "PDF"  — sends the entire PDF file (large)
        //   "HTML" — URL-encoded name=value pairs (simple, limited)
        cSubmitAs: "XFDF",

        // WHY: aFields limits which fields are submitted. Omit this parameter
        // to submit ALL form fields. Use it to exclude sensitive fields or
        // send only relevant sections.
        // aFields: ["Form.Contact.Name", "Form.Contact.Email", "Form.Order.Total"],

        // WHY: bEmpty controls whether empty fields are included.
        // true = include empty fields (server gets a complete snapshot)
        // false = omit empty fields (smaller payload)
        bEmpty: false
    });
} catch (e) {
    // WHY (ERR-05): submitForm can fail due to network issues, blocked URLs,
    // or security restrictions. Always catch and inform the user.
    app.alert("Submission failed: " + e.message + "\n\nPlease try again or contact support.", 0);
    console.println("Submit error: " + e.message);
}
```

**Submission format comparison**:

| Format | `cSubmitAs` | Size | Reader | Best For |
|--------|-------------|------|--------|----------|
| XFDF | `"XFDF"` | Small | Yes | Server processing, XML-based workflows |
| FDF | `"FDF"` | Small | Yes | Legacy systems, Acrobat interop |
| PDF | `"PDF"` | Large | Yes | Full document archival with annotations |
| HTML | `"HTML"` | Smallest | Yes | Simple web form backends (CGI, PHP) |

#### mailForm Template — Email Form Data (Reader-Compatible)

`this.mailForm()` opens the user's default email client with form data attached. It works in **Adobe Reader** without special rights. The `bUI: true` parameter ensures the user sees the email before sending (required in Reader).

```javascript
// ================================================
// Purpose: Email form data as FDF attachment via user's email client
// Event: Mouse Up
// Placement: Button "Form.Actions.EmailData" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: Pre-submission validation (optional but recommended)
// ================================================

// WHY (COMPAT-02): mailForm works in Adobe Reader without extended rights.
// It opens the system's default email client with the form data attached
// as an FDF file. The user must manually click Send — this is by design
// for security (the PDF cannot silently send email).

// WHY: bUI MUST be true. When bUI is false, the email is sent silently
// without user interaction — this requires trustedFunction privileges
// and is NOT available in Reader. Always use bUI: true for Reader
// compatibility.

try {
    this.mailForm({
        bUI: true,
        cTo: "forms@example.com",
        cCc: "",
        cBcc: "",
        cSubject: "Form Submission — " + this.info.Title,
        cMsg: "Please find the attached form data.\n\nSubmitted: " +
              util.printd("yyyy-mm-dd HH:MM:ss", new Date())
    });
} catch (e) {
    app.alert("Could not open email client: " + e.message, 0);
    console.println("mailForm error: " + e.message);
}
```

#### mailDoc Template — Email Entire PDF (Reader-Compatible)

`this.mailDoc()` emails the entire PDF document (not just the data). Like `mailForm()`, it works in Reader with `bUI: true`.

```javascript
// ================================================
// Purpose: Email the complete PDF document via user's email client
// Event: Mouse Up
// Placement: Button "Form.Actions.EmailPDF" → Mouse Up event
// Privilege: Non-privileged (with bUI: true)
// Dependencies: Pre-submission validation (optional but recommended)
// ================================================

// WHY: mailDoc sends the ENTIRE PDF file as an attachment, including all
// form data, annotations, and the visual layout. Use this when the
// recipient needs to see the completed form exactly as it appears.
// Use mailForm instead when only the data values are needed.

// WHY: bUI: true is required for Reader compatibility. With bUI: false,
// Acrobat sends the email silently — this requires a trustedFunction
// wrapper and does NOT work in Reader.

try {
    this.mailDoc({
        bUI: true,
        cTo: "forms@example.com",
        cCc: "",
        cBcc: "",
        cSubject: "Completed Form — " + this.info.Title,
        cMsg: "Please find the completed form attached.\n\nSubmitted: " +
              util.printd("yyyy-mm-dd HH:MM:ss", new Date())
    });
} catch (e) {
    app.alert("Could not open email client: " + e.message, 0);
    console.println("mailDoc error: " + e.message);
}
```

#### FDF/XFDF Export Template — Disk Export (Privileged)

Exporting form data to a file on disk (`exportAsFDF`, `exportAsXFDF`) is a **security-restricted** operation. It requires a `trustedFunction` wrapper defined in a **folder-level script** (NOT a document-level script).

<!-- WHY: exportAsFDF/exportAsXFDF writes to the local file system. Acrobat
     restricts this to prevent malicious PDFs from silently writing files.
     Document-level scripts are non-privileged — they cannot perform file
     I/O. Only folder-level scripts (stored in the user's JavaScripts
     folder) have the privilege level required. The trustedFunction wrapper
     elevates a document-level call to folder-level privilege for the
     duration of the beginPriv/endPriv block. -->

**Step 1: Folder-level script** (install in `%AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\exportHelper.js`):

```javascript
// ================================================
// Purpose: Trusted export helper for FDF/XFDF file export
// Placement: Folder-level script — save as exportHelper.js in:
//   Windows: %AppData%\Adobe\Acrobat\Privileged\DC\JavaScripts\
//   macOS: ~/Library/Application Support/Adobe/Acrobat/DC/JavaScripts/
// Privilege: Folder-level (privileged)
// Dependencies: None
// ================================================

// WHY (SEC-02): trustedFunction MUST be defined in a folder-level script.
// Defining it in a document-level script would be pointless — document-level
// scripts are non-privileged, and trustedFunction only works when the
// defining context is already privileged (folder-level or console).

var ExportFormData = app.trustedFunction(function(oDoc, cFilePath, bXFDF) {
    // WHY (SEC-03): beginPriv/endPriv MUST be paired inside the trusted
    // function. beginPriv elevates the execution context to privileged;
    // endPriv drops it back. Missing endPriv leaves an elevated context
    // open — a security risk.
    app.beginPriv();

    try {
        if (bXFDF) {
            oDoc.exportAsXFDF({
                cPath: cFilePath
            });
        } else {
            oDoc.exportAsFDF({
                cPath: cFilePath
            });
        }
        app.alert("Form data exported successfully to:\n" + cFilePath, 3);
    } catch (e) {
        // WHY (SEC-07): Always handle NotAllowedError — this fires when
        // the security policy blocks the operation even with trusted context
        // (e.g., enterprise lockdown, sandboxed Reader).
        app.alert("Export failed: " + e.message, 0);
        console.println("Export error: " + e.message +
            " at " + (e.fileName || "unknown") + ":" + (e.lineNumber || "?"));
    }

    app.endPriv();
});
```

**Step 2: Document-level call** (in the PDF's Mouse Up event):

```javascript
// ================================================
// Purpose: Trigger FDF export via trusted helper
// Event: Mouse Up
// Placement: Button "Form.Actions.ExportFDF" → Mouse Up event
// Privilege: Non-privileged (calls folder-level trustedFunction)
// Dependencies: Folder-level script "exportHelper.js"
// ================================================

// WHY: This document-level script cannot call exportAsFDF directly —
// it would throw NotAllowedError. Instead, it calls the folder-level
// ExportFormData trusted function, which has the required privilege.

try {
    if (typeof ExportFormData === "function") {
        ExportFormData(this, "/c/exports/form-data.fdf", false);
    } else {
        // WHY: If the folder-level script is not installed, ExportFormData
        // will be undefined. Provide a helpful error instead of a crash.
        app.alert(
            "Export is not available.\n\n" +
            "The export helper script (exportHelper.js) must be installed in:\n" +
            "%AppData%\\Adobe\\Acrobat\\Privileged\\DC\\JavaScripts\\",
            0
        );
    }
} catch (e) {
    app.alert("Export failed: " + e.message, 0);
    console.println("ExportFDF call error: " + e.message);
}
```

#### viewerType Check + Reader Fallback Pattern

Before calling Acrobat Pro-only features, always check `app.viewerType`. Provide a graceful fallback for Reader users.

```javascript
// ================================================
// Purpose: Smart submission with viewer-appropriate method
// Event: Mouse Up
// Placement: Button "Form.Actions.SmartSubmit" → Mouse Up event
// Privilege: Non-privileged
// Dependencies: Pre-submission validation, folder-level export script (optional)
// ================================================

// WHY (COMPAT-01): app.viewerType returns:
//   "Exchange" — Acrobat Pro or Acrobat Standard (full feature set)
//   "Reader"   — Adobe Reader (restricted feature set)
// Checking this before Pro-only features prevents NotAllowedError crashes
// and provides the user with a working alternative.

// --- Pre-submission validation (abbreviated — see full pattern in Section 3.1) ---
// ... validate required fields ...
// if (errors.length > 0) { ... show errors, return; }

if (app.viewerType === "Exchange") {
    // WHY: Acrobat Pro/Standard — full feature set available.
    // Offer export to FDF file as an option.
    var choice = app.alert(
        "How would you like to submit the form?\n\n" +
        "1 = Submit to server (XFDF)\n" +
        "2 = Email form data (FDF)\n" +
        "3 = Export to file (FDF)",
        2,  // Question icon
        3   // Yes/No/Cancel buttons
    );

    if (choice === 1) {
        try {
            this.submitForm({
                cURL: "https://example.com/api/form-submit",
                cSubmitAs: "XFDF"
            });
        } catch (e) {
            app.alert("Server submission failed: " + e.message, 0);
        }
    } else if (choice === 2) {
        try {
            this.mailForm({ bUI: true, cTo: "forms@example.com",
                            cSubject: "Form Data — " + this.info.Title });
        } catch (e) {
            app.alert("Email failed: " + e.message, 0);
        }
    } else if (choice === 3) {
        // WHY: File export requires trustedFunction — call the folder-level helper.
        if (typeof ExportFormData === "function") {
            ExportFormData(this, "/c/exports/form-data.fdf", false);
        } else {
            app.alert("File export requires the export helper script to be installed.", 0);
        }
    }
} else {
    // WHY (COMPAT-03): Reader — limited feature set. Fall back to
    // Reader-compatible methods: submitForm and mailForm.
    var readerChoice = app.alert(
        "Submit form data?\n\n" +
        "Click Yes to submit to server.\n" +
        "Click No to email form data instead.",
        2,  // Question icon
        2   // Yes/No buttons (Reader-safe)
    );

    if (readerChoice === 4) {
        // WHY: app.alert with button type 2 returns 4 for "Yes".
        try {
            this.submitForm({
                cURL: "https://example.com/api/form-submit",
                cSubmitAs: "XFDF"
            });
        } catch (e) {
            app.alert("Submission failed: " + e.message, 0);
        }
    } else {
        try {
            this.mailForm({ bUI: true, cTo: "forms@example.com",
                            cSubject: "Form Data — " + this.info.Title });
        } catch (e) {
            app.alert("Email failed: " + e.message, 0);
        }
    }
}
```

#### Anti-Patterns and Common Mistakes

##### Anti-Pattern 1: submitForm in Calculate Event

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Calculate event
// Problem: Calculate fires on EVERY field change. This would attempt to
// submit the form every time the user types a character in ANY field.
// The server would receive hundreds of partial submissions.

var total = Number(this.getField("Form.Order.Total").value);
event.value = total;

if (total > 0) {
    this.submitForm({ cURL: "https://example.com/submit", cSubmitAs: "XFDF" });
    // BUG: fires on every recalculation!
}
```

**Correct approach**: Place submission logic in a **Mouse Up** event on a dedicated Submit button (EVT-01).

##### Anti-Pattern 2: Hardcoded Credentials in Document Scripts

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem (SEC-01, SEC-09): Anyone who opens this PDF can view the document
// scripts in Tools > JavaScript > Document JavaScripts. Passwords, API keys,
// and tokens are visible in plain text to any user.

this.submitForm({
    cURL: "https://api.example.com/submit?apikey=sk_live_abc123def456",
    cSubmitAs: "XFDF"
});
// BUG: API key is visible to every person who opens this PDF!
```

**Correct approach**: Never embed credentials in PDF JavaScript. The server endpoint should handle authentication independently (session tokens, OAuth, etc.). If authentication is needed, use `app.response` to prompt the user at runtime, or handle it server-side.

##### Anti-Pattern 3: exportAsFDF Without trustedFunction

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Placed in: Document-level script or field-level Mouse Up
// Problem: exportAsFDF is a security-restricted method. Calling it from
// a non-privileged context throws NotAllowedError immediately.

this.exportAsFDF({ cPath: "/c/exports/data.fdf" });
// ERROR: NotAllowedError — requires trustedFunction in folder-level script
```

**Correct approach**: Define a `trustedFunction` in a folder-level script (see FDF/XFDF Export Template above). Call it from the document-level script.

##### Anti-Pattern 4: Missing Pre-Submission Validation

```javascript
// ================================================
// BAD — DO NOT USE
// ================================================
// Problem: Submitting without validating required fields sends incomplete
// or invalid data to the server. The server must then reject it, the user
// gets a generic server error, and they don't know which fields to fix.

// Mouse Up on Submit button — goes straight to submission
this.submitForm({
    cURL: "https://example.com/submit",
    cSubmitAs: "XFDF"
});
// BUG: No validation — empty required fields are submitted
```

**Correct approach**: Always validate before submitting. Use the form-level validation pattern from Section 3.1, then call `submitForm` only if `errors.length === 0`.

#### Quick Reference Table

| Submission Need | Method | Reader | Privilege | Notes |
|---|---|---|---|---|
| Send data to server | `this.submitForm()` | Yes | Non-privileged | XFDF recommended; works without rights |
| Email form data (FDF) | `this.mailForm()` | Yes (bUI:true) | Non-privileged | Opens default email client |
| Email entire PDF | `this.mailDoc()` | Yes (bUI:true) | Non-privileged | Sends full PDF with layout |
| Email silently (no UI) | `this.mailDoc({bUI:false})` | No | trustedFunction | Requires folder-level script |
| Export FDF to disk | `this.exportAsFDF()` | No | trustedFunction | Requires folder-level script |
| Export XFDF to disk | `this.exportAsXFDF()` | No | trustedFunction | Requires folder-level script |
| Pro feature check | `app.viewerType` | N/A | Non-privileged | "Exchange" = Pro, "Reader" = Reader |

| Anti-Pattern | Problem | Correct Approach |
|---|---|---|
| submitForm in Calculate | Fires on every field change — submits constantly (EVT-01) | Use Mouse Up on Submit button |
| Hardcoded credentials | Visible to anyone who opens the PDF (SEC-01, SEC-09) | Handle auth server-side or prompt at runtime |
| exportAsFDF without trustedFunction | NotAllowedError — security restricted (SEC-02) | Define trustedFunction in folder-level script |
| Missing pre-submission validation | Sends incomplete/invalid data to server | Validate required fields before submitForm call |
| bUI: false in Reader | Silent email not allowed in Reader | Always use `bUI: true` for Reader compatibility |

