> Reference: pdf-forms → knowledge/formatting.md

### 2.5 Formatting Utilities

> All data formatting MUST use the Acrobat `util` object and built-in AF* functions. No manual string manipulation for dates, numbers, or masks when a built-in function exists.

#### AF* Function Reference

AF* functions are globally available. Every Format function has a paired Keystroke counterpart — **always deploy both together**.

##### AFNumber_Format / AFNumber_Keystroke

```
AFNumber_Format(nDec, sepStyle, negStyle, currStyle, strCurrency, bCurrencyPrepend)
AFNumber_Keystroke(nDec, sepStyle, negStyle, currStyle, strCurrency, bCurrencyPrepend)
```

| Parameter | Type | Description |
|---|---|---|
| `nDec` | int | Decimal places (0–20) |
| `sepStyle` | int | 0=`1,234.56` (US), 1=`1.234,56` (BR/EU), **2=`1234.56` (ISO DEFAULT)**, 3=`1234,56` |
| `negStyle` | int | 0=`-123`, 1=`(123)`, 2=`123-`, 3=`(123)` red |
| `currStyle` | int | Pass 0 (reserved) |
| `strCurrency` | string | Currency symbol (`"$"`, `"R$"`, `"€"`, `""` = none) |
| `bCurrencyPrepend` | bool | `true` = symbol before number |

##### AFDate_FormatEx / AFDate_KeystrokeEx

```
AFDate_FormatEx(cFormat)    AFDate_KeystrokeEx(cFormat)
```

**Common format strings**: `"yyyy-mm-dd"` (ISO DEFAULT), `"mm/dd/yyyy"` (US), `"dd/mm/yyyy"` (BR/UK), `"dd.mm.yyyy"` (EU), `"mmmm dd, yyyy"` (long English)

**Date tokens**: `yyyy`=4-digit year, `mm`=2-digit month, `dd`=2-digit day, `HH`=24h hours, `MM`=minutes, `ss`=seconds, `tt`=AM/PM, `mmmm`=full month name

##### AFSpecial_Format / AFSpecial_Keystroke

| psf | Format | Example |
|-----|--------|---------|
| 0 | Zip Code | `90210` |
| 1 | Zip+4 | `90210-1234` |
| 2 | Phone | `(800) 555-1234` |
| 3 | SSN | `123-45-6789` |

##### AFPercent_Format / AFPercent_Keystroke

`AFPercent_Format(nDec, sepStyle)` — value `0.75` displays as `75.00%`.

##### AFRange_Validate

`AFRange_Validate(bGreaterThan, nGreaterThan, bLessThan, nLessThan)` — place in **Validate** event.

```javascript
AFRange_Validate(true, 0, true, 100);   // 0 <= value <= 100
```

##### AFSimple_Calculate

`AFSimple_Calculate(cFunction, aFields)` — place in **Calculate** event. Functions: `"SUM"`, `"PRD"`, `"AVG"`, `"MIN"`, `"MAX"`.

```javascript
AFSimple_Calculate("SUM", ["Order.Line1.Amount", "Order.Line2.Amount", "Order.Line3.Amount"]);
```

#### util Function Reference

##### util.printf — C-style number/string formatting

`util.printf(cFormat, value, ...)`

| Specifier | Description | Example |
|---|---|---|
| `"%.2f"` | 2 decimal float | `3.14159` → `"3.14"` |
| `"%,0.2f"` | Comma-separated currency | `1234.5` → `"1,234.50"` |
| `"%05d"` | Zero-padded integer | `42` → `"00042"` |
| `"%s"` | String | `"hello"` → `"hello"` |

##### util.printd — Date to formatted string

`util.printd(cFormat, oDate)` — uses same tokens as AFDate_FormatEx.

```javascript
var d = new Date();
util.printd("yyyy-mm-dd", d);        // "2026-03-02"
util.printd("mmmm dd, yyyy", d);     // "March 02, 2026"
```

##### util.scand — String to Date (returns null on failure)

`util.scand(cFormat, cString)` — **ALWAYS null-check the return value**.

```javascript
var d = util.scand("yyyy-mm-dd", raw);
if (d === null) {
    app.alert("Invalid date. Use yyyy-mm-dd format.");
    event.rc = false;
}
```

##### util.printx — Mask formatting

`util.printx(cMask, cValue)` — mask chars: `9`=digit, `A`=alpha, `O`=alphanumeric, `X`=any, `?`=optional.

```javascript
util.printx("(999) 999-9999", "8005551234");   // "(800) 555-1234"
util.printx("999-99-9999", "123456789");        // "123-45-6789"
```

#### Default Locale (ISO/International)

| Setting | Default | Rationale |
|---------|---------|-----------|
| Date format | `"yyyy-mm-dd"` | ISO 8601 — universally unambiguous |
| `sepStyle` | `2` | No thousands separator, period decimal |
| Currency | `""` (none) | Locale-neutral |
| `negStyle` | `0` | Minus sign prefix |

#### Locale Override Quick Reference

| Locale | Date | sepStyle | Currency | Prepend | Example |
|--------|------|----------|----------|---------|---------|
| **ISO (default)** | `"yyyy-mm-dd"` | 2 | `""` | true | `1234.56` |
| **US** | `"mm/dd/yyyy"` | 0 | `"$"` | true | `$1,234.56` |
| **Brazilian** | `"dd/mm/yyyy"` | 1 | `"R$"` | true | `R$1.234,56` |
| **European** | `"dd.mm.yyyy"` | 1 | `"€"` | false | `1.234,56€` |

```javascript
// US locale example
AFNumber_Format(2, 0, 0, 0, "$", true);      // Format event
AFNumber_Keystroke(2, 0, 0, 0, "$", true);    // Keystroke event
AFDate_FormatEx("mm/dd/yyyy");                // Format event
AFDate_KeystrokeEx("mm/dd/yyyy");             // Keystroke event
```

