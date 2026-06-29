"use strict";

const assert = require("assert");
const childProcess = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { convertVectorDrawableDetailed } = require("../convert");
const { ResourceRegistry } = require("../lib/converter");
const { trimPathData } = require("../lib/path");
const { parseXml } = require("../lib/xml");

function vector(contents, attributes = "") {
  return `<vector xmlns:android="http://schemas.android.com/apk/res/android" xmlns:aapt="http://schemas.android.com/aapt" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24" ${attributes}>${contents}</vector>`;
}

function convert(xml, options) {
  return convertVectorDrawableDetailed(xml, options);
}

let tests = 0;
function test(name, callback) {
  callback();
  tests += 1;
  console.log(`ok ${tests} - ${name}`);
}

test("parses namespaces, single quotes, comments, and XML entities", () => {
  const root = parseXml("<?xml version='1.0'?><!--x--><vector android:name='a&amp;b'><path android:pathData='M0,0'/></vector>");
  assert.equal(root.localName, "vector");
  assert.equal(root.attributes["android:name"], "a&b");
});

test("preserves transparent fill and complete stroke styling", () => {
  const result = convert(vector(`<path android:fillColor="@android:color/transparent" android:strokeColor="#80FFFFFF" android:strokeAlpha="0.5" android:strokeWidth="2.4" android:strokeLineCap="round" android:strokeLineJoin="bevel" android:strokeMiterLimit="6" android:pathData="M1,1 L23,23"/>`));
  assert.match(result.svg, /fill="none"/);
  assert.match(result.svg, /stroke="#FFFFFF"/);
  assert.match(result.svg, /stroke-opacity="0\.251"/);
  assert.match(result.svg, /stroke-width="2\.4"/);
  assert.match(result.svg, /stroke-linecap="round"/);
  assert.match(result.svg, /stroke-linejoin="bevel"/);
  assert.match(result.svg, /stroke-miterlimit="6"/);
});

test("does not invent a fill when fillColor is absent", () => {
  assert.match(convert(vector(`<path android:pathData="M0,0 L1,1"/>`)).svg, /fill="none"/);
});

test("maps names, root alpha, and nested group transforms", () => {
  const result = convert(vector(`<group android:name="layer" android:pivotX="12" android:pivotY="10" android:scaleX="2" android:scaleY="0.5" android:rotation="30" android:translateX="3" android:translateY="4"><path android:name="shape" android:fillColor="#f00" android:pathData="M0,0L1,1"/></group>`, `android:name="icon" android:alpha="0.75"`));
  assert.match(result.svg, /id="icon" opacity="0\.75"/);
  assert.match(result.svg, /id="layer" transform="translate\(3 4\) rotate\(30 12 10\) translate\(12 10\) scale\(2 0\.5\) translate\(-12 -10\)"/);
  assert.match(result.svg, /id="shape"/);
});

test("applies clip paths only to following siblings", () => {
  const result = convert(vector(`<path android:name="before" android:fillColor="#000" android:pathData="M0,0H24V24H0Z"/><clip-path android:name="cut" android:pathData="M0,0H12V12H0Z"/><path android:name="after" android:fillColor="#fff" android:pathData="M0,0H24V24H0Z"/>`));
  const before = result.svg.indexOf(`id="before"`);
  const clipGroup = result.svg.indexOf(`<g clip-path="url(#cut)">`);
  const after = result.svg.indexOf(`id="after"`);
  assert(before < clipGroup && clipGroup < after);
  assert.match(result.svg, /<clipPath id="cut"/);
});

test("emits linear, radial, and sweep gradients", () => {
  const gradientPath = (type, name, extra = "") => `<path android:name="${name}" android:pathData="M0,0H24V24H0Z"><aapt:attr name="android:fillColor"><gradient android:type="${type}" android:startColor="#f00" android:endColor="#00f" ${extra}/></aapt:attr></path>`;
  const result = convert(vector(`${gradientPath("linear", "a", `android:startX="0" android:endX="24"`)}${gradientPath("radial", "b", `android:centerX="12" android:centerY="12" android:gradientRadius="8"`)}${gradientPath("sweep", "c", `android:centerX="12" android:centerY="12"`)}`));
  assert.match(result.svg, /<linearGradient/);
  assert.match(result.svg, /<radialGradient/);
  assert.match(result.svg, /<pattern[^>]+patternUnits="userSpaceOnUse"/);
  assert.match(result.svg, /fill="url\(#linear-gradient-/);
  assert.match(result.svg, /fill="url\(#radial-gradient-/);
  assert.match(result.svg, /fill="url\(#sweep-gradient-/);
});

test("resolves color resources and ColorStateList defaults", () => {
  const registry = new ResourceRegistry();
  registry.register(parseXml(`<resources><color name="accent">#80442211</color></resources>`), "colors");
  registry.register(parseXml(`<selector xmlns:android="http://schemas.android.com/apk/res/android"><item android:state_pressed="true" android:color="#f00"/><item android:color="@color/accent"/></selector>`), "button");
  const result = convert(vector(`<path android:fillColor="@color/button" android:pathData="M0,0H1V1Z"/>`), { registry });
  assert.match(result.svg, /fill="#442211" fill-opacity="0\.502"/);
  assert.equal(result.warnings.length, 1);
});

test("trims line, curve, and arc path data", () => {
  const line = trimPathData("M0,0 L10,0", 0.25, 0.75, 0);
  assert.equal(line, "M2.5,0 L7.5,0");
  assert.doesNotThrow(() => trimPathData("M0,0 C0,10 10,10 10,0 A5,5 0 0 1 15,5", 0.1, 0.9, 0.2));
  const result = convert(vector(`<path android:strokeColor="#000" android:strokeWidth="1" android:pathData="M0,0L10,0" android:trimPathStart="0.25" android:trimPathEnd="0.75"/>`));
  assert.match(result.svg, /d="M2\.5,0 L7\.5,0"/);
});

test("creates tint filters for every Android tint mode", () => {
  for (const mode of ["src_in", "src_over", "src_atop", "multiply", "screen", "add"]) {
    const result = convert(vector(`<path android:fillColor="#fff" android:pathData="M0,0H1V1Z"/>`, `android:tint="#80ff0000" android:tintMode="${mode}"`));
    assert.match(result.svg, /<filter id="tint-/);
    assert.match(result.svg, /filter="url\(#tint-/);
  }
});

test("supports autoMirrored output through RTL mode", () => {
  const xml = vector(`<path android:fillColor="#000" android:pathData="M0,0L1,1"/>`, `android:autoMirrored="true"`);
  assert.equal(convert(xml).warnings.length, 1);
  const rtl = convert(xml, { rtl: true });
  assert.equal(rtl.warnings.length, 0);
  assert.match(rtl.svg, /transform="translate\(24 0\) scale\(-1 1\)"/);
});

test("preserves evenOdd and multiplies color and path alpha", () => {
  const result = convert(vector(`<path android:fillColor="#80800000" android:fillAlpha="0.5" android:fillType="evenOdd" android:pathData="M0,0H1V1Z"/>`));
  assert.match(result.svg, /fill-opacity="0\.251"/);
  assert.match(result.svg, /fill-rule="evenodd" clip-rule="evenodd"/);
});

test("CLI converts a file and recursively resolves an Android resource directory", () => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "vector-converter-"));
  try {
    const drawable = path.join(temporary, "drawable");
    const values = path.join(temporary, "res", "values");
    const output = path.join(temporary, "result.svg");
    fs.mkdirSync(drawable, { recursive: true });
    fs.mkdirSync(values, { recursive: true });
    const input = path.join(drawable, "icon.xml");
    fs.writeFileSync(input, vector(`<path android:fillColor="@color/accent" android:pathData="M0,0H1V1Z"/>`));
    fs.writeFileSync(path.join(values, "colors.xml"), `<resources><color name="accent">#123456</color></resources>`);
    const command = childProcess.spawnSync(process.execPath, [path.join(__dirname, "..", "convert.js"), input, "--output", output, "--resources", path.join(temporary, "res")], { encoding: "utf8" });
    assert.equal(command.status, 0, command.stderr);
    assert.match(fs.readFileSync(output, "utf8"), /fill="#123456"/);
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
});

console.log(`1..${tests}`);
