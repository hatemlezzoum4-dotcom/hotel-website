// Extracts the 13 photos embedded in the earlier concept file into ./legacy-photos/
// so the hotel can REVIEW them. The concept file states they came from Google Maps:
// do not publish them unless the hotel owns or has licensed them. Upload approved
// photos through the dashboard (Galerie / Chambres), which compresses them.
import { readFileSync, mkdirSync, writeFileSync, readdirSync } from "node:fs";

const src = readdirSync(".").find((f) => f.endsWith(".html") && f.includes("El Sahel"));
if (!src) { console.error("Concept HTML file not found in the project root."); process.exit(1); }
const html = readFileSync(src, "utf8");
mkdirSync("legacy-photos", { recursive: true });
const re = /data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"[^>]*?alt="([^"]*)"/g;
let i = 0;
for (const m of html.matchAll(re)) {
  const name = `legacy-photos/${String(++i).padStart(2, "0")}-${m[2].normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase().slice(0, 50)}.jpg`;
  writeFileSync(name, Buffer.from(m[1], "base64"));
  console.log(name);
}
console.log(`${i} photo(s) extracted. Check usage rights before publishing.`);
