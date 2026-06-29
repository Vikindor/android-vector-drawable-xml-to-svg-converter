// Android Vector Drawable XML to SVG Converter v2.0.0
"use strict";

const fs = require("fs");
const path = require("path");
const { ResourceRegistry, convertVectorDrawable: convertRoot } = require("./lib/converter");
const { parseXml } = require("./lib/xml");

const scriptDir = __dirname;

function usage() {
  return [
    "Android Vector Drawable XML to SVG Converter",
    "",
    "Usage:",
    "  node convert.js [input-file-or-directory] [--output path] [--resources path] [--rtl] [--strict]",
    "",
    "With no arguments, XML files next to convert.js are written to ./output.",
    "",
    "Options:",
    "  -o, --output <path>  Output file or directory",
    "  -r, --resources <dir> Recursively scan an Android res directory for colors and dimensions",
    "  --rtl               Mirror vectors with android:autoMirrored=\"true\"",
    "  --strict            Return a non-zero exit code when warnings are produced",
    "  -h, --help          Show this help",
  ].join("\n");
}

function parseArguments(argv) {
  const options = { input: scriptDir, output: null, resources: null, rtl: false, strict: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "-h" || argument === "--help") options.help = true;
    else if (argument === "--rtl") options.rtl = true;
    else if (argument === "--strict") options.strict = true;
    else if (argument === "-o" || argument === "--output") {
      if (!argv[index + 1]) throw new Error(`${argument} requires a path`);
      options.output = path.resolve(argv[++index]);
    } else if (argument === "-r" || argument === "--resources") {
      if (!argv[index + 1]) throw new Error(`${argument} requires a path`);
      options.resources = path.resolve(argv[++index]);
    } else if (argument.startsWith("-")) throw new Error(`Unknown option: ${argument}`);
    else if (options.input === scriptDir) options.input = path.resolve(argument);
    else throw new Error(`Unexpected argument: ${argument}`);
  }
  return options;
}

function readXmlDocument(file) {
  return parseXml(fs.readFileSync(file, "utf8"));
}

function collectXmlFiles(directory, recursive = false) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory() && recursive) files.push(...collectXmlFiles(entryPath, true));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".xml")) files.push(entryPath);
  }
  return files;
}

function collectDocuments(directory, recursive = false) {
  return collectXmlFiles(directory, recursive).map((file) => {
    try {
      return { file, root: readXmlDocument(file) };
    } catch (error) {
      return { file, error };
    }
  });
}

function convertVectorDrawable(xml, options = {}) {
  const root = parseXml(xml);
  return convertRoot(root, options).svg;
}

function convertVectorDrawableDetailed(xml, options = {}) {
  return convertRoot(parseXml(xml), options);
}

function main(argv = process.argv.slice(2)) {
  const options = parseArguments(argv);
  if (options.help) {
    console.log(usage());
    return 0;
  }

  if (!fs.existsSync(options.input)) throw new Error(`Input does not exist: ${options.input}`);
  if (options.resources && (!fs.existsSync(options.resources) || !fs.statSync(options.resources).isDirectory())) {
    throw new Error(`Resource directory does not exist: ${options.resources}`);
  }
  const inputIsFile = fs.statSync(options.input).isFile();
  const inputDirectory = inputIsFile ? path.dirname(options.input) : options.input;
  const documents = collectDocuments(inputDirectory);
  const selected = inputIsFile
    ? documents.filter((document) => path.resolve(document.file) === path.resolve(options.input))
    : documents;

  const registryDocuments = options.resources ? collectDocuments(options.resources, true) : documents;
  const registry = new ResourceRegistry();
  for (const document of registryDocuments) {
    if (document.root) registry.register(document.root, path.basename(document.file, path.extname(document.file)));
  }

  const vectors = selected.filter((document) => document.root?.localName === "vector");
  const parseErrors = selected.filter((document) => document.error);
  for (const document of parseErrors) console.error(`Skipped ${path.basename(document.file)}: ${document.error.message}`);
  if (inputIsFile && vectors.length === 0 && parseErrors.length === 0) {
    throw new Error(`Input root must be <vector>: ${options.input}`);
  }
  if (vectors.length === 0) {
    console.log("No VectorDrawable XML files found.");
    return parseErrors.length ? 1 : 0;
  }

  const outputDirectory = inputIsFile && options.output && path.extname(options.output).toLowerCase() === ".svg"
    ? path.dirname(options.output)
    : options.output || path.join(inputDirectory, "output");
  fs.mkdirSync(outputDirectory, { recursive: true });

  let converted = 0;
  let warningCount = 0;
  for (const document of vectors) {
    const defaultName = `${path.basename(document.file, path.extname(document.file))}.svg`;
    const outputFile = inputIsFile && options.output && path.extname(options.output).toLowerCase() === ".svg"
      ? options.output
      : path.join(outputDirectory, defaultName);
    try {
      const result = convertRoot(document.root, { registry, rtl: options.rtl });
      fs.writeFileSync(outputFile, result.svg, "utf8");
      console.log(`Converted ${path.basename(document.file)} -> ${path.basename(outputFile)}`);
      for (const warning of result.warnings) console.warn(`  Warning: ${warning}`);
      warningCount += result.warnings.length;
      converted += 1;
    } catch (error) {
      console.error(`Skipped ${path.basename(document.file)}: ${error.message}`);
    }
  }

  console.log(`Done. Converted ${converted} file(s)${warningCount ? ` with ${warningCount} warning(s)` : ""}.`);
  return converted === vectors.length && (!options.strict || warningCount === 0) ? 0 : 1;
}

if (require.main === module) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { convertVectorDrawable, convertVectorDrawableDetailed, main };
