import { readFile, writeFile, rename } from "node:fs/promises";

if (process.env.GITHUB_PAGES_BUILD !== "true") throw new Error("Pages build only");
for (const file of ["src/app/globals.css", "src/app/studio-theme.css"]) {
  const css = (await readFile(file, "utf8"))
    .replace(/@font-face\s*\{[^}]*\}/g, "")
    .replace(/"(Hellshunx|Coherent Relations|Eclipsed Blazzing|Ravenwing)"/g, "Georgia")
    .replace(/url\(['"]\//g, (match) => match.replace("/", "/robpress/"));
  await writeFile(file, css);
}
for (const file of ["src/app/page.tsx", "src/app/photo-collage.tsx", "src/app/music-player.tsx"]) {
  const source = (await readFile(file, "utf8"))
    .replaceAll("`/metric-", "`/robpress/metric-")
    .replaceAll('"/nutrition-banner.webp"', '"/robpress/nutrition-banner.webp"')
    .replaceAll("`/collage/", "`/robpress/collage/")
    .replaceAll('"/music/', '"/robpress/music/');
  await writeFile(file, source);
}
await rename("public/fonts", ".pages-fonts");
