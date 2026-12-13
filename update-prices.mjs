import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_PRICES } from "../src/data/prices.js";

const WATCHLIST_PATH = path.resolve("scripts/supplier-urls.json");

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function getNested(obj, dottedKey) {
  return dottedKey.split(".").reduce((acc, part) => acc?.[part], obj);
}

function setNested(obj, dottedKey, value) {
  const parts = dottedKey.split(".");
  let cursor = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!cursor[parts[i]] || typeof cursor[parts[i]] !== "object") {
      cursor[parts[i]] = {};
    }
    cursor = cursor[parts[i]];
  }
  cursor[parts[parts.length - 1]] = value;
}

function parseZarNumber(raw) {
  const cleaned = String(raw || "")
    .replace(/[^\d.,]/g, "")
    .replace(/\s+/g, "");
  if (!cleaned) return null;

  // Handle "1 234,50" (comma decimal) vs "1,234.50" (dot decimal)
  const normalized =
    cleaned.includes(",") && !cleaned.includes(".")
      ? cleaned.replace(",", ".")
      : cleaned.replace(/,/g, "");

  const num = Number(normalized);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function findOfferPrice(node) {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findOfferPrice(item);
      if (found !== null) return found;
    }
    return null;
  }

  if (node.offers) {
    const offers = Array.isArray(node.offers) ? node.offers : [node.offers];
    for (const offer of offers) {
      const candidate = offer?.price ?? offer?.lowPrice ?? offer?.priceSpecification?.price;
      const parsed = parseZarNumber(candidate);
      if (parsed !== null) return parsed;
    }
  }

  for (const val of Object.values(node)) {
    if (val && typeof val === "object") {
      const found = findOfferPrice(val);
      if (found !== null) return found;
    }
  }
  return null;
}

function extractPriceFromHtml(html) {
  // 1. Prefer structured JSON-LD product schema
  const ldMatches = html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const match of ldMatches) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const found = findOfferPrice(parsed);
      if (found !== null) return found;
    } catch {
      // Skip malformed JSON-LD blocks
    }
  }

  // 2. Fallback to OpenGraph / meta price tags
  const metaMatch = html.match(
    /<meta[^>]+(?:property|name)=["'](?:product:price:amount|og:price:amount|twitter:data1)["'][^>]+content=["']([^"']+)["']/i
  );
  if (metaMatch) {
    const found = parseZarNumber(metaMatch[1]);
    if (found !== null) return found;
  }

  // 3. Last-resort Rand text match (e.g. R119.00 or R 1 250.00)
  const randMatch = html.match(/R\s?(\d{1,3}(?:[ ,]\d{3})*(?:[.,]\d{2})|\d+(?:[.,]\d{2}))/);
  return randMatch ? parseZarNumber(randMatch[1]) : null;
}

async function run() {
  const rawList = await fs.readFile(WATCHLIST_PATH, "utf8");
  const watchlist = JSON.parse(rawList);
  const nextPrices = clone(DEFAULT_PRICES);
  const updatedAt = new Date().toISOString().slice(0, 10);

  let updatedCount = 0;

  for (const item of watchlist) {
    const url = (item.url || "").trim();
    if (!url) {
      console.log(`SKIP  ${item.key} (${item.label}) — no URL set yet`);
      continue;
    }

    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/537.36",
          Accept: "text/html,application/xhtml+xml",
        },
      });
      if (!res.ok) {
        console.log(`WARN  ${item.key} — HTTP ${res.status}`);
        continue;
      }

      const html = await res.text();
      const shelfPrice = extractPriceFromHtml(html);
      if (shelfPrice === null) {
        console.log(`WARN  ${item.key} — price not readable in HTML (may load via JS)`);
        continue;
      }

      const divisor = Math.max(0.001, Number(item.packDivisor) || 1);
      const unitPrice = +(shelfPrice / divisor).toFixed(2);
      const previous = getNested(nextPrices, item.key);

      setNested(nextPrices, item.key, unitPrice);
      updatedCount += 1;
      console.log(`OK    ${item.key}: R ${previous} -> R ${unitPrice} (${item.label})`);
    } catch (err) {
      console.log(`WARN  ${item.key} — ${err.message}`);
    }
  }

  const outFile = `sa-qs-prices-${updatedAt}.json`;
  await fs.writeFile(
    outFile,
    JSON.stringify({ updatedAt, currency: "ZAR", prices: nextPrices }, null, 2),
    "utf8"
  );
  console.log(`\nSaved ${outFile} (${updatedCount} updated item(s)).`);
  console.log("Click 'Import Prices JSON' in the app and pick that file.");
}

run();
