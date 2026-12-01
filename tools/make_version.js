// node tools/make_version.js <version> [repoRoot]  → writes version.json (file lengths = JS string length, as the loader checks)
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const v = process.argv[2]; if (!v) { console.error("usage: make_version.js <ver>"); process.exit(1); }
const FILES = ["app.html", "css/style.css", "js/main.js", "jsx/host.jsx"];
const files = {}; FILES.forEach(f => files[f] = fs.readFileSync(path.join(root, f), "utf8").length);
fs.writeFileSync(path.join(root, "version.json"), JSON.stringify({ v, files, minInstalled: "1.2.0" }, null, 1));
const m = path.join(root, "CSXS/manifest.xml");
fs.writeFileSync(m, fs.readFileSync(m, "utf8").replace(/ExtensionBundleVersion="[^"]*"/, `ExtensionBundleVersion="${v}"`).replace(/(panel" Version=")[^"]*/, `$1${v}`));
// copy the release files to releases/<v>/ (what installed panels download)
const rel = process.argv[3];   // optional: repo root to write releases/<v>/ into
if (rel) {
  FILES.concat(["version.json"]).forEach(f => { const d = path.join(rel, "releases", v, f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(root, f), d); });
}
console.log("version.json", v, files);
