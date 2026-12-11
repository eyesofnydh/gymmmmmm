import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "dist");

// Embed the two small previews so the ring has photos on its first painted frame.
const stylesheet = "assets/css/styles.css";
let css = await readFile(path.join(root, stylesheet), "utf8");
for (const name of ["ring", "campaign-strength"]) {
  const preview = await readFile(path.join(root, "assets/images/previews", name + ".webp"));
  css = css.replace(`url(../images/previews/${name}.webp)`, `url(data:image/webp;base64,${preview.toString("base64")})`);
}

await rm(output, { recursive: true, force: true });
await mkdir(output);
await cp(path.join(root, "assets"), path.join(output, "assets"), { recursive: true });
await cp(path.join(root, "index.html"), path.join(output, "index.html"));
await writeFile(path.join(output, stylesheet), css);
