// يفشل البناء إذا كُتب لون أو مقاس خارج lib/core/themes
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["app", "components", "lib"];
const SKIP = ["lib/core/themes", "__tests__"];
const RULES = [
  ["لون مكتوب باليد", /#[0-9a-fA-F]{6}\b|rgba?\(\s*\d/],
  ["مقاس خط مكتوب باليد", /text-\[[\d.]+(px|rem)\]/],
  ["أيقونة من الحزمة مباشرة", /^(?!\s*import type).*from ["']@solar-icons\/react["']/],
];

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (SKIP.some((s) => path.includes(s))) return [];
    return e.isDirectory() ? walk(path) : /\.(tsx?|css)$/.test(e.name) ? [path] : [];
  });

let found = 0;
for (const file of ROOTS.flatMap(walk)) {
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    for (const [name, rule] of RULES) {
      if (rule.test(line)) { found++; console.log(`${file}:${i + 1}  ${name}`); }
    }
  });
}
console.log(found ? `${found} مخالفة` : "الثيم سليم");
process.exit(found ? 1 : 0);
