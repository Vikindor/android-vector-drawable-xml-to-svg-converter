const fs = require("fs");
const path = require("path");

const sourceDir = __dirname;
const outputDir = path.join(__dirname, "output");

function readAttributes(tag) {
  const attrs = {};
  const attrPattern = /(?:android:)?([A-Za-z_][\w.-]*)\s*=\s*"([^"]*)"/g;
  let match;
  while ((match = attrPattern.exec(tag)) !== null) {
    attrs[match[1]] = match[2];
  }
  return attrs;
}

function dpToNumber(value, fallback) {
  if (!value) return fallback;
  const match = value.match(/-?\d+(?:\.\d+)?/);
  return match ? match[0] : fallback;
}

function colorToSvg(value) {
  if (!value || value === "@color/black" || value === "@android:color/black") {
    return { fill: "#000000" };
  }
  if (value === "@android:color/white" || value === "@color/white") {
    return { fill: "#FFFFFF" };
  }
  if (!value.startsWith("#")) {
    return { fill: "#000000" };
  }

  const hex = value.slice(1);
  if (hex.length === 8) {
    const alpha = parseInt(hex.slice(0, 2), 16) / 255;
    return {
      fill: `#${hex.slice(2)}`,
      opacity: alpha < 1 ? Number(alpha.toFixed(3)).toString() : undefined,
    };
  }
  return { fill: value };
}

function convertVectorDrawable(xml) {
  const vectorMatch = xml.match(/<vector\b[\s\S]*?>/);
  if (!vectorMatch) {
    throw new Error("No <vector> root found");
  }

  const vectorAttrs = readAttributes(vectorMatch[0]);
  const viewportWidth = vectorAttrs.viewportWidth || dpToNumber(vectorAttrs.width, "24");
  const viewportHeight = vectorAttrs.viewportHeight || dpToNumber(vectorAttrs.height, "24");
  const width = dpToNumber(vectorAttrs.width, viewportWidth);
  const height = dpToNumber(vectorAttrs.height, viewportHeight);

  const paths = [...xml.matchAll(/<path\b[\s\S]*?(?:\/>|><\/path>)/g)].map((match) => {
    const attrs = readAttributes(match[0]);
    const data = attrs.pathData;
    if (!data) return null;

    const color = colorToSvg(attrs.fillColor);
    const fillType = attrs.fillType === "evenOdd" ? ' fill-rule="evenodd" clip-rule="evenodd"' : "";
    const opacity = color.opacity ? ` fill-opacity="${color.opacity}"` : "";
    return `  <path fill="${color.fill}"${opacity}${fillType} d="${data}" />`;
  }).filter(Boolean);

  if (paths.length === 0) {
    throw new Error("No drawable <path android:pathData=\"...\"> found");
  }

  return [
    `<svg width="${width}" height="${height}" viewBox="0 0 ${viewportWidth} ${viewportHeight}" xmlns="http://www.w3.org/2000/svg">`,
    ...paths,
    "</svg>",
    "",
  ].join("\n");
}

const files = fs.readdirSync(sourceDir)
  .filter((file) => file.toLowerCase().endsWith(".xml"));

if (files.length === 0) {
  console.log("No XML files found next to convert.js.");
  process.exit(0);
}

fs.mkdirSync(outputDir, { recursive: true });

let converted = 0;
for (const file of files) {
  const inputPath = path.join(sourceDir, file);
  const outputPath = path.join(outputDir, `${path.basename(file, ".xml")}.svg`);

  try {
    const xml = fs.readFileSync(inputPath, "utf8");
    const svg = convertVectorDrawable(xml);
    fs.writeFileSync(outputPath, svg, "utf8");
    console.log(`Converted ${file} -> ${path.basename(outputPath)}`);
    converted += 1;
  } catch (error) {
    console.error(`Skipped ${file}: ${error.message}`);
  }
}

console.log(`Done. Converted ${converted} file(s).`);
