// Usage: node export-summary.mjs <summary.json> <out.html | out.pdf | out.xlsx>
// Writes a manager-friendly summary of one review. See SKILL.md step 8 for the summary.json shape.
// No dependencies: HTML is plain markup, PDF is printed by an installed Chrome/Edge, XLSX is written by hand.
import { readFileSync, writeFileSync, mkdtempSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const fail = (m) => { console.error(m); process.exit(1); };
const [inPath, outPath] = process.argv.slice(2);
if (!inPath || !outPath) fail("usage: node export-summary.mjs <summary.json> <out.html|out.pdf|out.xlsx>");

const d = JSON.parse(readFileSync(inPath, "utf8"));
const need = (ok, m) => { if (!ok) fail("summary.json: " + m); };
need(d.project && d.verdict && d.headline, "needs project, verdict, headline");
need(Array.isArray(d.asked) && d.asked.length, "needs asked[] with at least one item");
const STATUS = { fixed: ["Fixed", "ok"], partly: ["Partly fixed", "warn"], not: ["Not fixed", "bad"] };
for (const a of d.asked) need(STATUS[a.status] && a.ask && a.done && a.result, 'each asked[] item needs ask, status (fixed|partly|not), done, result');
const list = (k) => (Array.isArray(d[k]) ? d[k] : []);
const files = list("files"), improved = list("improved"), worse = list("worse"), next = list("next");
for (const f of files) need(f.file && f.change && f.impact, "each files[] item needs file, change, impact");
const devs = list("developers").join(", ");
const showDev = new Set(files.map((f) => f.developer).filter(Boolean)).size > 1; // one author: the header already says who
const n = (s) => d.asked.filter((a) => a.status === s).length;
const [V_LABEL, V_TEXT, V_TONE] =
  /^satisfies/i.test(d.verdict) ? ["Ready", "All of the client's requests are fixed", "ok"]
  : /^partially/i.test(d.verdict) ? ["Needs more work", "Some requests are fixed and some are not", "warn"]
  : /^does not/i.test(d.verdict) ? ["Not ready", "Key requests are still not fixed, or the change added new problems", "bad"]
  : ["Cannot judge yet", "There is not enough evidence", ""];
const NOTE = "This summary compares the work with what the client asked for. It comes from reading the code and history, not from lines written or hours spent. Tests were not run unless stated.";
const meta = [d.issue, d.scope, d.date].filter(Boolean);

// ---------------- HTML ----------------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function html() {
  const tile = (num, label, tone = "") => `<div class="tile ${tone}"><b>${esc(num)}</b><span>${esc(label)}</span></div>`;
  const seg = (s, tone) => `<span class="seg ${tone}" style="width:${(n(s) / d.asked.length) * 100}%" title="${n(s)} ${STATUS[s][0]}"></span>`;
  const ul = (items, empty) => (items.length ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : `<p class="muted">${empty}</p>`);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d.project)} - Contribution summary</title>
<style>
@page{size:A4;margin:12mm}
*{box-sizing:border-box}
body{font:14px/1.5 system-ui,Segoe UI,Roboto,sans-serif;color:#1c2430;margin:0;padding:24px;max-width:900px;margin:0 auto}
h1{font-size:22px;margin:0}h2{font-size:15px;margin:22px 0 8px;text-transform:uppercase;letter-spacing:.04em;color:#5d6877}
.sub{color:#5d6877;margin:4px 0 14px}
.banner{border-left:10px solid #6b7280;background:#f3f4f6;border-radius:8px;padding:14px 18px}
.banner.ok{border-color:#1a7f4b;background:#e8f6ee}.banner.warn{border-color:#a66a00;background:#fff4dc}.banner.bad{border-color:#c0392b;background:#fdeceb}
.banner .v{font-size:22px;font-weight:700}.banner .t{color:#3a4452;margin-bottom:6px}
.ok .v{color:#1a7f4b}.warn .v{color:#a66a00}.bad .v{color:#c0392b}
.short{font-size:15px;margin-top:8px}
.tiles{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:14px 0 8px}
.tile{border:1px solid #dde2e8;border-radius:8px;padding:10px 6px;text-align:center}
.tile b{display:block;font-size:26px;line-height:1.1}.tile span{font-size:12px;color:#5d6877}
.tile.ok b{color:#1a7f4b}.tile.warn b{color:#a66a00}.tile.bad b{color:#c0392b}
.bar{display:flex;height:12px;border-radius:6px;overflow:hidden;background:#e5e8ec}
.seg.ok{background:#1a7f4b}.seg.warn{background:#d79a1c}.seg.bad{background:#c0392b}
table{border-collapse:collapse;width:100%}
th,td{border:1px solid #cfd6de;padding:7px 9px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
th{background:#eef1f5;font-size:12px;text-transform:uppercase;color:#5d6877}
tr{break-inside:avoid}
.badge{display:inline-block;padding:1px 9px;border-radius:999px;font-weight:600;font-size:12px;white-space:nowrap;border:1px solid}
.badge.ok{color:#1a7f4b;background:#e8f6ee}.badge.warn{color:#a66a00;background:#fff4dc}.badge.bad{color:#c0392b;background:#fdeceb}
.cols{display:flex;gap:14px;break-inside:avoid}.cols>div{flex:1;border-radius:8px;padding:4px 16px 8px}
.cols .good{background:#e8f6ee}.cols .risk{background:#fdeceb}
.cols h2{margin-top:10px}ul,ol{margin:4px 0;padding-left:20px}li{margin:3px 0}
.f{font:12px Consolas,ui-monospace,monospace;width:27%}
.dev{white-space:nowrap;width:14%}
.muted{color:#5d6877}.note{margin-top:14px;font-size:12px;color:#5d6877;border-top:1px solid #dde2e8;padding-top:8px}
@media(max-width:640px){.cols{flex-direction:column}.tiles{grid-template-columns:repeat(3,1fr)}}
</style></head><body>
<h1>${esc(d.project)}</h1>
<div class="sub">${[devs && "Developer: " + devs, ...meta].filter(Boolean).map(esc).join("  ·  ")}</div>
<div class="banner ${V_TONE}"><div class="v">${esc(V_LABEL)}</div><div class="t">${esc(V_TEXT)}</div><div class="short"><b>In short:</b> ${esc(d.headline)}</div></div>
<div class="tiles">${tile(d.asked.length, "Client asked for")}${tile(n("fixed"), "Fixed", "ok")}${tile(n("partly"), "Partly fixed", "warn")}${tile(n("not"), "Not fixed", "bad")}${tile(worse.length, "New problems / risks", worse.length ? "bad" : "ok")}${tile(improved.length, "Improvements", "ok")}</div>
<div class="bar" role="img" aria-label="${n("fixed")} fixed, ${n("partly")} partly fixed, ${n("not")} not fixed">${seg("fixed", "ok")}${seg("partly", "warn")}${seg("not", "bad")}</div>
${d.tests ? `<p><b>Tests:</b> ${esc(d.tests)}</p>` : ""}
<h2>What the client asked, and what happened</h2>
<table><tr><th>Client asked</th><th>Status</th><th>What the developer did</th><th>Result for the project</th></tr>
${d.asked.map((a) => `<tr><td>${esc(a.ask)}</td><td><span class="badge ${STATUS[a.status][1]}">${STATUS[a.status][0]}</span></td><td>${esc(a.done)}</td><td>${esc(a.result)}</td></tr>`).join("\n")}
</table>
<div class="cols"><div class="good"><h2>Better after this change</h2>${ul(improved, "Nothing improved yet.")}</div><div class="risk"><h2>Worse, or at risk</h2>${ul(worse, "No new problems found.")}</div></div>
<h2>Next steps</h2>${next.length ? `<ol>${next.map((i) => `<li>${esc(i)}</li>`).join("")}</ol>` : `<p class="muted">Nothing left to do.</p>`}
${files.length ? `<h2>Files changed (detail)</h2><table><tr><th>File</th>${showDev ? '<th class="dev">Developer</th>' : ""}<th>What changed</th><th>Impact</th></tr>
${files.map((f) => `<tr><td class="f">${esc(f.file)}</td>${showDev ? `<td class="dev">${esc(f.developer || "")}</td>` : ""}<td>${esc(f.change)}</td><td>${esc(f.impact)}</td></tr>`).join("\n")}</table>` : ""}
<div class="note">${esc(NOTE)}</div>
</body></html>
`;
}

// ---------------- PDF (printed from the HTML by Chrome or Edge) ----------------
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

// ---------------- XLSX (zip with stored entries, inline strings) ----------------
const crcTable = Array.from({ length: 256 }, (_, k) => { let c = k; for (let j = 0; j < 8; j++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

function zip(entries) {
  const parts = [], central = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nb = Buffer.from(name), crc = crc32(data);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(0, 8);
    lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26); lh.writeUInt16LE(0, 28);
    parts.push(lh, nb, data);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0, 8); ch.writeUInt16LE(0, 10);
    ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20);
    ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(offset, 42);
    central.push(ch, nb);
    offset += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cd, end]);
}

// Cell styles (index into cellXfs below)
const S = { title: 1, label: 2, text: 3, section: 4, head: 5, cell: 6, ok: 7, warn: 8, bad: 9, gray: 10 };
const tone = (t) => S[t] || S.gray;

function sheet(rows, widths) {
  const x = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const L = "ABCDEFGH";
  const merges = [];
  let xml = "";
  rows.forEach((cells, i) => {
    const r = i + 1;
    if (!cells.length) return;
    let col = 0, lines = 1, out = "";
    for (const c of cells) {
      const span = c.span || 1, ref = L[col] + r;
      const width = widths.slice(col, col + span).reduce((a, b) => a + b, 0);
      const text = String(c.t ?? "");
      lines = Math.max(lines, text.split("\n").reduce((a, p) => a + Math.max(1, Math.ceil(p.length / (width * 0.95))), 0));
      out += typeof c.t === "number"
        ? `<c r="${ref}" s="${c.s}"><v>${c.t}</v></c>`
        : `<c r="${ref}" t="inlineStr" s="${c.s}"><is><t xml:space="preserve">${x(text)}</t></is></c>`;
      if (span > 1) merges.push(`${ref}:${L[col + span - 1]}${r}`);
      col += span;
    }
    const big = cells.some((c) => c.s === S.title) ? 24 : 0;
    xml += `<row r="${r}" ht="${big || lines * 15 + 4}" customHeight="1">${out}</row>`;
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${xml}</sheetData>${merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : ""}</worksheet>`;
}

function xlsx() {
  const B = (t) => ({ t, s: S.label }), T = (t, span = 3) => ({ t, s: S.text, span });
  const section = (t) => [{ t, s: S.section, span: 4 }];
  const bullets = (items, empty, fmt) => (items.length ? items : [empty]).map((t, i) => [{ t: items.length ? fmt(t, i) : t, s: S.text, span: 4 }]);
  const summary = [
    [{ t: d.project, s: S.title, span: 4 }],
    ...(d.issue ? [[B("Issue"), T(d.issue)]] : []),
    ...(devs ? [[B("Developer"), T(devs)]] : []),
    ...(d.scope || d.date ? [[B("Scope / date"), T([d.scope, d.date].filter(Boolean).join("  ·  "))]] : []),
    [],
    [B("Result"), { t: `${V_LABEL}: ${V_TEXT}`, s: tone(V_TONE), span: 3 }],
    [B("In short"), T(d.headline)],
    [],
    section("At a glance"),
    [B("Client asked for"), { t: d.asked.length, s: S.cell }],
    [B("Fixed"), { t: n("fixed"), s: S.ok }],
    [B("Partly fixed"), { t: n("partly"), s: S.warn }],
    [B("Not fixed"), { t: n("not"), s: S.bad }],
    [B("New problems / risks"), { t: worse.length, s: worse.length ? S.bad : S.ok }],
    [B("Improvements"), { t: improved.length, s: S.ok }],
    ...(d.tests ? [[B("Tests"), T(d.tests)]] : []),
    [],
    section("What the client asked, and what happened"),
    ["Client asked", "Status", "What the developer did", "Result for the project"].map((t) => ({ t, s: S.head })),
    ...d.asked.map((a) => [{ t: a.ask, s: S.cell }, { t: STATUS[a.status][0], s: tone(STATUS[a.status][1]) }, { t: a.done, s: S.cell }, { t: a.result, s: S.cell }]),
    [],
    section("Better after this change"), ...bullets(improved, "Nothing improved yet.", (t) => "• " + t),
    [],
    section("Worse, or at risk"), ...bullets(worse, "No new problems found.", (t) => "• " + t),
    [],
    section("Next steps"), ...bullets(next, "Nothing left to do.", (t, i) => `${i + 1}. ${t}`),
    [],
    [T(NOTE, 4)].map((c) => ({ ...c, span: 4 })),
  ];
  const detail = [
    (showDev ? ["File", "Developer", "What changed", "Impact"] : ["File", "What changed", "Impact"]).map((t) => ({ t, s: S.head })),
    ...files.map((f) => (showDev ? [f.file, f.developer || "", f.change, f.impact] : [f.file, f.change, f.impact]).map((t) => ({ t, s: S.cell }))),
  ];
  const sheets = [["Summary", sheet(summary, [28, 16, 52, 52])]];
  if (files.length) sheets.push(["Files changed", sheet(detail, showDev ? [40, 18, 50, 56] : [44, 56, 56])]);

  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const fill = (rgb) => `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/></patternFill></fill>`;
  const font = (extra, sz = 11, rgb) => `<font>${extra}<sz val="${sz}"/>${rgb ? `<color rgb="${rgb}"/>` : ""}<name val="Calibri"/></font>`;
  const xf = (f, fl, b, wrap = true) => `<xf numFmtId="0" fontId="${f}" fillId="${fl}" borderId="${b}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"${wrap ? ' wrapText="1"' : ""}/></xf>`;
  const styles = `${X}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="8">${font("")}${font("<b/>")}${font("<b/>", 16)}${font("<b/>", 11, "FFFFFFFF")}${font("<b/>", 11, "FF1A7F4B")}${font("<b/>", 11, "FFA66A00")}${font("<b/>", 11, "FFC0392B")}${font("<b/>", 11, "FF6B7280")}</fonts><fills count="8"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill("FFEEF1F5")}${fill("FF1F3A5F")}${fill("FFE3F4EA")}${fill("FFFFF3D6")}${fill("FFFBE4E1")}${fill("FFEDEFF2")}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFCFD6DE"/></left><right style="thin"><color rgb="FFCFD6DE"/></right><top style="thin"><color rgb="FFCFD6DE"/></top><bottom style="thin"><color rgb="FFCFD6DE"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="11">${xf(0, 0, 0, false)}${xf(2, 0, 0, false)}${xf(1, 0, 0)}${xf(0, 0, 0)}${xf(3, 3, 0)}${xf(1, 2, 1)}${xf(0, 0, 1)}${xf(4, 4, 1)}${xf(5, 5, 1)}${xf(6, 6, 1)}${xf(7, 7, 1)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const entries = {
    "[Content_Types].xml": `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${X}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map(([name], i) => `<sheet name="${name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": styles,
    ...Object.fromEntries(sheets.map(([, xml], i) => [`xl/worksheets/sheet${i + 1}.xml`, xml])),
  };
  return zip(Object.entries(entries).map(([name, s]) => ({ name, data: Buffer.from(s) })));
}

const ext = extname(outPath).toLowerCase();
if (ext === ".html") writeFileSync(outPath, html());
else if (ext === ".xlsx") writeFileSync(outPath, xlsx());
else if (ext === ".pdf") pdf(outPath);
else fail("output must end in .html, .pdf or .xlsx");
console.log("wrote " + outPath);
