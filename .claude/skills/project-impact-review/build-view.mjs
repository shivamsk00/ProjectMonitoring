// Usage: node build-view.mjs <review.json> <out.html>
// Fills report-view.html with the review data and writes one self-contained HTML file.
import { readFileSync, writeFileSync } from "node:fs";

const [dataPath, outPath] = process.argv.slice(2);
if (!dataPath || !outPath) {
  console.error("usage: node build-view.mjs <review.json> <out.html>");
  process.exit(1);
}
const data = JSON.parse(readFileSync(dataPath, "utf8"));
if (!Array.isArray(data.requirements) || !data.verdict) {
  console.error("review.json needs at least: verdict, requirements[]");
  process.exit(1);
}
// "<" escaped so ticket or diff text can never close the <script> tag
const json = JSON.stringify(data).replace(/</g, "\\u003c");
const template = readFileSync(new URL("./report-view.html", import.meta.url), "utf8");
writeFileSync(outPath, template.replace("__REVIEW_DATA__", () => json));
console.log("wrote " + outPath);
