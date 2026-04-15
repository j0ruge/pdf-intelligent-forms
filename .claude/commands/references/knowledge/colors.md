> Reference: pdf-forms → knowledge/colors.md

### 2.6 Color System

The Acrobat `color` object provides color constants, comparison, and conversion utilities. All visual feedback in AcroForms MUST use explicit color-space arrays or named `color` constants — raw CSS strings and hex codes are not valid in the Acrobat JavaScript API.

#### Color Space Formats

| Format | Syntax | Component Range | Notes |
|--------|--------|-----------------|-------|
| Transparent | `["T"]` | — | No fill; field background shows through |
| Grayscale | `["G", value]` | 0.0 (white) – 1.0 (black) | Single luminance channel |
| RGB | `["RGB", r, g, b]` | 0.0 – 1.0 each | Standard screen color space |
| CMYK | `["CMYK", c, m, y, k]` | 0.0 – 1.0 each | Print color space; all four channels required |

> Note: RGB `1.0` equals 255 in 8-bit notation. For example, pure red is `["RGB", 1, 0, 0]`, not `["RGB", 255, 0, 0]`.

#### Predefined Constants

| Constant | Color Space | Equivalent Array |
|----------|-------------|------------------|
| `color.transparent` | Transparent | `["T"]` |
| `color.black` | Grayscale | `["G", 0]` |
| `color.white` | Grayscale | `["G", 1]` |
| `color.red` | RGB | `["RGB", 1, 0, 0]` |
| `color.green` | RGB | `["RGB", 0, 1, 0]` |
| `color.blue` | RGB | `["RGB", 0, 0, 1]` |
| `color.cyan` | CMYK | `["CMYK", 1, 0, 0, 0]` |
| `color.magenta` | CMYK | `["CMYK", 0, 1, 0, 0]` |
| `color.yellow` | CMYK | `["CMYK", 0, 0, 1, 0]` |
| `color.dkGray` | Grayscale | `["G", 0.25]` |
| `color.gray` | Grayscale | `["G", 0.5]` |
| `color.ltGray` | Grayscale | `["G", 0.75]` |

#### Custom Named Colors

Project-specific colors MUST be defined as named properties on the `color` object in a document-level or folder-level script.

```javascript
// Document-level script: ColorConstants.js
// Purpose: Define project-specific color constants for all form scripts.
color.errorBg      = ["RGB", 1, 0.9, 0.9];
color.requiredBg   = ["RGB", 1, 0.9, 0.9];
color.focusBg      = ["RGB", 1, 1, 0.8];
color.successTxt   = ["RGB", 0, 0.5, 0];
color.errorBorder  = color.red;
color.readonlyBg   = color.ltGray;
```

#### color.equal() and color.convert()

**Comparison — always use `color.equal()`**. The `==` operator compares references, not values, and will always return `false` even for identical colors.

```javascript
// CORRECT — use color.equal() for comparison
var f = this.getField("Order.Status");
if (f && color.equal(f.fillColor, color.errorBg)) {
    app.alert("Please correct the highlighted field.");
}

// WRONG — never use == to compare colors
// if (f.fillColor == color.red) { ... }  // Always false
```

**Conversion — use `color.convert()`** to convert between color spaces (`"T"`, `"G"`, `"RGB"`, `"CMYK"`).

```javascript
var cmykColor = ["CMYK", 0, 1, 1, 0];
var rgbEquiv  = color.convert(cmykColor, "RGB");
```

#### Visual State Definitions

| State | fillColor | strokeColor | textColor | tooltipSuffix |
|-------|-----------|-------------|-----------|---------------|
| `error` | `["RGB", 1, 0.9, 0.9]` | `color.red` | _(inherit)_ | `" (error — please correct)"` |
| `required` | `["RGB", 1, 0.95, 0.95]` | `color.black` | _(inherit)_ | `" (required)"` |
| `readonly` | `color.ltGray` | `color.black` | `color.dkGray` | `" (read-only)"` |
| `focus` | `["RGB", 1, 1, 0.8]` | `color.black` | _(inherit)_ | _(none)_ |
| `success` | `["RGB", 0.9, 1, 0.9]` | `color.black` | `["RGB", 0, 0.5, 0]` | `" (valid)"` |

```javascript
// Document-level: centralized visual state function
function SetFieldState(fieldName, state) {
    var f = this.getField(fieldName);
    if (!f) { return; }
    if (state === "error") {
        f.fillColor = ["RGB", 1, 0.9, 0.9]; f.strokeColor = color.red;
    } else if (state === "required") {
        f.fillColor = ["RGB", 1, 0.9, 0.9]; f.strokeColor = color.red;
    } else if (state === "readonly") {
        f.fillColor = color.ltGray; f.strokeColor = color.gray; f.textColor = color.dkGray;
    } else if (state === "focus") {
        f.fillColor = ["RGB", 1, 1, 0.8]; f.strokeColor = color.blue;
    } else if (state === "success") {
        f.fillColor = color.transparent; f.strokeColor = color.gray; f.textColor = ["RGB", 0, 0.5, 0];
    } else {
        f.fillColor = color.white; f.strokeColor = color.black; f.textColor = color.black;
    }
}
```

#### Accessibility Rule

**Color MUST NEVER be the sole means of conveying information** (WCAG 2.1 SC 1.4.1). Every visual state MUST pair color with at least one additional indicator: tooltip text (`field.userName`), alert dialog (`app.alert`), or label text change.

```javascript
// CORRECT — color AND tooltip AND alert
function MarkFieldError(fieldName, message) {
    var f = this.getField(fieldName);
    if (!f) { return; }
    f.fillColor = ["RGB", 1, 0.9, 0.9];
    f.strokeColor = color.red;
    var baseTooltip = f.userName || fieldName;
    f.userName = baseTooltip + " (invalid — please correct)";
    app.alert(fieldName + ": " + message, 0);
}

// When clearing, restore the tooltip too
function ClearFieldError(fieldName) {
    var f = this.getField(fieldName);
    if (!f) { return; }
    f.fillColor = color.white;
    f.strokeColor = color.black;
    var tip = f.userName || "";
    var idx = tip.indexOf(" (invalid");
    if (idx !== -1) { f.userName = tip.substring(0, idx); }
}
```

