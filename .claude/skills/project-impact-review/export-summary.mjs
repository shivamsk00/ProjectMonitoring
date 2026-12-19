// Usage: node export-summary.mjs <summary.json> <out.html | out.pdf | out.xlsx>
// summary.json: { "project": "...", "rows": [ { "file", "issue", "change", "impact" } ] }
// No dependencies: HTML is plain markup, PDF is printed by an installed Chrome/Edge, XLSX is written by hand.
import { readFileSync, writeFileSync, mkdtempSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const COLS = [["File", "file"], ["Issue", "issue"], ["What changed", "change"], ["Impact / problem solved", "impact"]];
const fail = (m) => { console.error(m); process.exit(1); };

const [inPath, outPath] = process.argv.slice(2);
if (!inPath || !outPath) fail("usage: node export-summary.mjs <summary.json> <out.html|out.pdf|out.xlsx>");
const { project, rows } = JSON.parse(readFileSync(inPath, "utf8"));
if (!project || !Array.isArray(rows) || !rows.length) fail("summary.json needs: project, rows[] (at least one row)");
for (const r of rows) for (const [, k] of COLS) if (typeof r[k] !== "string" || !r[k]) fail(`every row needs a text "${k}"`);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const tone = (t) => (/^fixed/i.test(t) ? "ok" : /^partly/i.test(t) ? "warn" : /^(not fixed|side effect)/i.test(t) ? "bad" : "");

function html() {
  const head = COLS.map(([h]) => `<th>${h}</th>`).join("");
  const body = rows.map((r) => `<tr><td class="f">${esc(r.file)}</td><td>${esc(r.issue)}</td><td>${esc(r.change)}</td><td class="${tone(r.impact)}">${esc(r.impact)}</td></tr>`).join("\n");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(project)} - Impact summary</title>
<style>
@page{size:A4 landscape;margin:12mm}
body{font:14px/1.45 system-ui,Segoe UI,Roboto,sans-serif;margin:24px;color:#1c2430}
h1{font-size:20px;margin:0 0 4px}
table{border-collapse:collapse;width:100%;margin-top:14px}
th,td{border:1px solid #cfd6de;padding:8px 10px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
th{background:#eef1f5}
tr{break-inside:avoid}
.f{font:13px Consolas,ui-monospace,monospace;width:22%}
.ok{color:#1a7f4b}.warn{color:#a66a00}.bad{color:#c0392b}
</style></head><body>
<h1>${esc(project)}</h1>
<table><tr>${head}</tr>
${body}
</table></body></html>
`;
}

function pdf(out) {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
  ].filter(Boolean);
  const browser = candidates.find((p) => existsSync(p));
  if (!browser) fail("No Chrome or Edge found for PDF. Set CHROME_PATH, or choose HTML or Excel instead.");
  const dir = mkdtempSync(join(tmpdir(), "impact-"));
  try {
    writeFileSync(join(dir, "summary.html"), html());
    execFileSync(browser, [
      "--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--user-data-dir=${join(dir, "profile")}`,
      `--print-to-pdf=${resolve(out)}`, pathToFileURL(join(dir, "summary.html")).href,
    ], { stdio: "ignore", timeout: 60000 });
  } finally { rmSync(dir, { recursive: true, force: true }); }
  if (!existsSync(out)) fail("PDF was not created.");
}

// ---- minimal .xlsx (zip with stored entries, inline strings) ----
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

function zip(files) {
  const parts = [], central = [];
  let offset = 0;
  for (const { name, data } of files) {
    const n = Buffer.from(name), crc = crc32(data);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(0, 8);
    lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(n.length, 26); lh.writeUInt16LE(0, 28);
    parts.push(lh, n, data);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0, 8); ch.writeUInt16LE(0, 10);
    ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20);
    ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(n.length, 28); ch.writeUInt32LE(offset, 42);
    central.push(ch, n);
    offset += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cd, end]);
}

function xlsx() {
  const x = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const cell = (ref, text, style) => `<c r="${ref}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${x(text)}</t></is></c>`;
  const L = "ABCD";
  const sheetRows = [
    `<row r="1">${cell("A1", "Project", 1)}${cell("B1", project, 1)}</row>`,
    `<row r="3">${COLS.map(([h], i) => cell(L[i] + "3", h, 2)).join("")}</row>`,
    ...rows.map((r, n) => `<row r="${n + 4}">${COLS.map(([, k], i) => cell(L[i] + (n + 4), r[k], 3)).join("")}</row>`),
  ].join("");
  const widths = [36, 36, 52, 60];
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const files = {
    "[Content_Types].xml": `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${X}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Impact summary" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `${X}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF1F5"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFCFD6DE"/></left><right style="thin"><color rgb="FFCFD6DE"/></right><top style="thin"><color rgb="FFCFD6DE"/></top><bottom style="thin"><color rgb="FFCFD6DE"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    "xl/worksheets/sheet1.xml": `${X}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${sheetRows}</sheetData></worksheet>`,
  };
  return zip(Object.entries(files).map(([name, s]) => ({ name, data: Buffer.from(s) })));
}

const ext = extname(outPath).toLowerCase();
if (ext === ".html") writeFileSync(outPath, html());
else if (ext === ".xlsx") writeFileSync(outPath, xlsx());
else if (ext === ".pdf") pdf(outPath);
else fail("output must end in .html, .pdf or .xlsx");
console.log("wrote " + outPath);
