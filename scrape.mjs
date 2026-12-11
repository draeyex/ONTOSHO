import https from "https";
import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const BASE = "https://nafizfuad.qzz.io/";
const ASSETS = path.join(__dirname, "assets");
const urlsVisited = new Set();
const imagesSaved = [];

function mkdirIfNeeded(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}
mkdirIfNeeded(ASSETS);

function fetchHtml(url) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const lib = parsed.protocol === "https:" ? https : http;
    const req = lib.get(
      url,
      { headers: { "User-Agent": "Mozilla/5.0 (compatible; NFSiteSync/1.0)" } },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          resolve(fetchHtml(new URL(res.headers.location, url).href));
          return;
        }
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve(data));
      }
    );
    req.on("error", reject);
    req.setTimeout(20000, () => req.destroy(new Error("timeout")));
  });
}

function downloadImage(url, saveName) {
  return new Promise((resolve, reject) => {
    try {
      const parsed = new URL(url);
      const lib = parsed.protocol === "https:" ? https : http;
      const outPath = path.join(ASSETS, saveName);
      const file = fs.createWriteStream(outPath);
      const req = lib.get(
        url,
        { headers: { "User-Agent": "Mozilla/5.0 (compatible; NFSiteSync/1.0)" } },
        (res) => {
          if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            file.close();
            try { fs.unlinkSync(outPath); } catch (_) {}
            resolve(downloadImage(new URL(res.headers.location, url).href, saveName));
            return;
          }
          res.pipe(file);
          file.on("finish", () => {
            const size = fs.statSync(outPath).size;
            file.close();
            if (size < 200) {
              try { fs.unlinkSync(outPath); } catch (_) {}
              reject(new Error("file too small: " + size + " bytes"));
            } else {
              imagesSaved.push({ src: url, file: saveName, size });
              resolve(saveName);
            }
          });
        }
      );
      req.on("error", (e) => {
        try { file.close(); } catch (_) {}
        try { fs.unlinkSync(outPath); } catch (_) {}
        reject(e);
      });
      req.setTimeout(30000, () => req.destroy(new Error("timeout")));
    } catch (e) {
      reject(e);
    }
  });
}

function slug(s) {
  return String(s)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0980-\u09FF]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "image";
}

function extFromUrl(url) {
  try {
    const p = new URL(url).pathname;
    const m = p.match(/\.(png|jpe?g|webp|avif|gif|svg)$/i);
    return m ? m[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
  } catch (_) {
    return "jpg";
  }
}

async function main() {
  const pages = ["", "home", "projects/", "awards", "services", "films-walkthroughs", "contact"];
  const allHtml = [];
  for (const p of pages) {
    try {
      const u = BASE + p;
      if (urlsVisited.has(u)) continue;
      urlsVisited.add(u);
      console.log("GET", u);
      const html = await fetchHtml(u);
      allHtml.push({ page: p || "home", html });
    } catch (e) {
      console.error("fail page", p, e.message);
    }
  }

  const combined = allHtml.map((h) => h.html).join("\n");
  fs.writeFileSync(path.join(ASSETS, "scraped.html"), combined);

  const srcRegex = /<img[^>]+src=["']([^"']+)["']/gi;
  const srcSetRegex = /srcset=["']([^"']+)["']/gi;
  const ogRegex = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/gi;
  const bgRegex = /background(?:-image)?\s*:\s*url\(["']?([^"')]+)["']?\)/gi;

  const found = new Set();
  let m;
  while ((m = srcRegex.exec(combined))) found.add(m[1]);
  while ((m = srcSetRegex.exec(combined))) {
    m[1].split(",").forEach((part) => {
      const u = part.trim().split(/\s+/)[0];
      if (u) found.add(u);
    });
  }
  while ((m = ogRegex.exec(combined))) found.add(m[1]);
  while ((m = bgRegex.exec(combined))) found.add(m[1]);

  const imgUrls = [...found]
    .map((u) => {
      try {
        return new URL(u, BASE).href;
      } catch (_) {
        return null;
      }
    })
    .filter(Boolean)
    .filter((u) =>
      /\.(png|jpe?g|webp|avif|gif|svg)/i.test(u) ||
      /qzz\.io|nafizfuad|cloudinary|unsplash|cdn|storage|image|photo/i.test(u)
    );

  console.log("Found", imgUrls.length, "image URLs");

  let counter = 0;
  for (const url of imgUrls) {
    counter++;
    const ext = extFromUrl(url);
    const base = slug(url.replace(/^https?:\/\//, ""));
    const name = `${String(counter).padStart(3, "0")}-${base}.${ext}`;
    try {
      const short = url.length > 95 ? url.slice(0, 95) + "..." : url;
      console.log(`[${counter}/${imgUrls.length}] DL ${short}`);
      await downloadImage(url, name);
    } catch (e) {
      console.error("  x", e.message);
    }
  }

  const report = {
    timestamp: new Date().toISOString(),
    pagesScanned: pages.length,
    urlsVisited: [...urlsVisited],
    imagesFound: imgUrls.length,
    imagesSaved: imagesSaved.length,
    files: imagesSaved,
  };
  fs.writeFileSync(path.join(ASSETS, "import-report.json"), JSON.stringify(report, null, 2));
  console.log("\nDONE. Saved", imagesSaved.length, "images.");
  console.log("Report:", JSON.stringify(report, null, 2).slice(0, 2500));
}

main().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
