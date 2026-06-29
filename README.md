<h1 align="center">
Android Vector Drawable XML to SVG Converter
</h1>

A dependency-free Node.js converter for static Android `VectorDrawable` XML files. It keeps the simple drag-and-run workflow while supporting the full drawable tree instead of only extracting path data.

## Features

- Converts every `<vector>` XML file in a directory, or one explicitly selected file.
- Uses a real XML parser with namespace, entity, comment, CDATA, and single-quote support.
- Preserves `width`, `height`, viewport, names/IDs, root alpha, and path drawing order.
- Supports nested `<group>` elements with pivot, scale, rotation, and translation.
- Supports ordered `<clip-path>` elements.
- Supports fill and stroke colors, alpha, width, line caps, line joins, miter limit, and fill rules.
- Supports `trimPathStart`, `trimPathEnd`, and `trimPathOffset` for lines, curves, arcs, and multiple contours.
- Supports linear, radial, and sweep gradients, gradient stops, and tile modes.
- Supports color resources, dimension resources, and the default state of color selectors.
- Supports vector tint modes: `src_in`, `src_over`, `src_atop`, `multiply`, `screen`, and `add`.
- Supports `autoMirrored` through the `--rtl` option.
- Converts Android `#RGB`, `#ARGB`, `#RRGGBB`, and `#AARRGGBB` colors correctly.
- Has no npm dependencies and does not execute DTDs or external XML entities.

## Requirements

- Windows for `convert.bat`, or macOS/Linux for `convert.sh`
- [Node.js](https://nodejs.org/)

## Quick usage

1. Extract `script.zip` and put drawable XML files inside the `script` directory.
2. Run `convert.bat` on Windows or `sh convert.sh` on macOS/Linux.
3. Find the converted SVG files in `script/output`.

## Command line

Run the following commands from the `script` directory. When running from the repository root, use `node script\convert.js` instead.

```text
node convert.js [input-file-or-directory] [--output path] [--resources path] [--rtl] [--strict]
```

| Option | Description |
|---|---|
| `-o, --output <path>` | Output SVG file for one input file, or output directory. |
| `-r, --resources <dir>` | Recursively scans an Android `res` directory for color, selector, gradient, and dimension resources. |
| `--rtl` | Mirrors vectors whose `android:autoMirrored` value is `true`. |
| `--strict` | Returns a non-zero exit code if a conversion warning is produced. |
| `-h, --help` | Prints command help. |

Examples:

```bat
node convert.js icon.xml --output icon.svg
node convert.js drawable --output svg
node convert.js icon.xml --resources ..\res --rtl
```

The platform launchers forward the same command-line arguments:

```bat
convert.bat "D:\project\app\src\main\res\drawable" --resources "D:\project\app\src\main\res"
```

```sh
sh convert.sh "/home/user/project/app/src/main/res/drawable" --resources "/home/user/project/app/src/main/res"
```

On macOS/Linux, `chmod +x convert.sh` enables direct startup through `./convert.sh`.

## Resource behavior

- Literal Android colors and built-in `@android:color/...` constants are converted directly.
- Local `@color/...` and `@dimen/...` references are resolved from XML files in the input directory.
- Use `--resources` when references live elsewhere in an Android project.
- A `ColorStateList` is static while SVG has no Android UI state model, so its default item is used and a warning is printed.
- Theme attributes such as `?attr/colorControlNormal` become CSS custom properties with a `currentColor` fallback. For example, they can be supplied by setting the corresponding CSS variable around an inline SVG.

## Format notes

- All visual attributes documented for a static Android `VectorDrawable` are handled.
- Sweep gradients have no native SVG paint server, so the converter emits a high-resolution vector approximation made from gradient wedges.
- Trimmed curves and arcs are converted to a fine polyline approximation; untrimmed `pathData` is preserved exactly.
- `autoMirrored` depends on Android layout direction. Normal output is LTR; pass `--rtl` when an RTL asset is required.
- `AnimatedVectorDrawable` is a separate animated resource format and is not treated as a static `<vector>`. Export a desired animation frame before conversion.

Warnings are explicit rather than silently replacing unsupported or unresolved values with black. Use `--strict` in automated workflows to make warnings fail the command.

## Project files

```text
android-vector-drawable-xml-to-svg-converter/
├─ README.md
├─ LICENSE
└─ script/
   ├─ convert.bat
   ├─ convert.sh
   ├─ convert.js
   ├─ lib/
   │  ├─ converter.js
   │  ├─ path.js
   │  └─ xml.js
   └─ test/
      └─ run.js
```

| File | Purpose |
|---|---|
| `README.md` | Complete usage and format documentation. |
| `LICENSE` | Project license. |
| `script/convert.bat` | Windows launcher. It changes to the correct directory, forwards arguments, and keeps the console open. |
| `script/convert.sh` | macOS/Linux launcher with equivalent argument forwarding and interactive pause behavior. |
| `script/convert.js` | CLI and common entry point. |
| `script/lib/xml.js` | Safe XML parser. |
| `script/lib/converter.js` | VectorDrawable-to-SVG renderer and resource resolver. |
| `script/lib/path.js` | Path parsing and trim-path geometry. |
| `script/test/run.js` | Dependency-free regression tests. |

## Tests

Run tests from the repository root with:

```bat
node script\test\run.js
```
