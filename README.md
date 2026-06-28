<h1 align="center">
Android Vector Drawable XML to SVG Converter
</h1>

A compact Node.js script to **convert Android Vector Drawable XML files into SVG files**.

Put your `.xml` vector drawables next to `convert.js`, run the .bat file, and the converted `.svg` files will be written to the `output` folder.

## ✨ Features

- Converts Android Vector Drawable `.xml` files to `.svg`.
- Reads all `.xml` files from the script folder automatically.
- Creates an `output` folder if it does not exist.
- Preserves vector size, viewport, path data, fill colors, opacity, and `evenOdd` fill rules.
- Handles common Android color references like `@color/black`, `@android:color/black`, `@color/white`, and `@android:color/white`.
- Clear console output for converted and skipped files.
- Safe to move between folders; paths are resolved relative to the script location.

## 🧩 Requirements

- Windows
- <a href="https://nodejs.org/" target="_blank" rel="noopener noreferrer">Node.js</a>

## 📁 Files

| File | Description |
|------|-------------|
| `convert.js` | Main converter script. Reads Android Vector Drawable XML files from the current folder and writes SVG files to `output`. |
| `convert.bat` | Batch wrapper that opens the script folder, runs `node convert.js`, and keeps the console window open after completion. |

> Keep both files in the same folder. Add your Android Vector Drawable `.xml` files to that same folder before running the converter.

## 🚀 Usage

Place your Android Vector Drawable XML files next to the scripts:

```text
folder/
├─ convert.js
├─ convert.bat
├─ ic_example.xml
└─ ic_another_example.xml
```

Run:

```bat
convert.bat
```

The script will:

- Search for all `.xml` files next to `convert.js`.
- Convert every valid Android Vector Drawable file.
- Save each result as `.svg` inside the `output` folder.
- Keep the original file name, changing only the extension.

Example output:

```text
folder/
└─ output/
   ├─ ic_example.svg
   └─ ic_another_example.svg
```

## ❗ Notes

- The script expects Android Vector Drawable files with a `<vector>` root and at least one `<path android:pathData="...">` entry.
- Files without a valid `<vector>` root are skipped.
- Files without drawable path data are skipped.
- Unsupported color references fall back to black.
- The converter is intentionally simple and focused on path-based vector drawables.
