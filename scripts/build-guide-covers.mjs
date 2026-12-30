/**
 * Regenerate 1200x630 guide covers in `public/content-images/guides/`.
 * Used as page cover and share image. Run: node scripts/build-guide-covers.mjs
 * Keep artwork inside x 110-1090: cards crop the sides (16:10, object-cover).
 */
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import sharp from "sharp";

const root = resolve(import.meta.dirname, "..");
const outDir = resolve(root, "public/content-images/guides");
const line = (c, w = 14) =>
  `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const phone = `<rect x="-105" y="-195" width="210" height="390" rx="34" fill="#161625" stroke="#f0f0f5" stroke-width="12"/><path d="M-28-162h56" ${line("#f0f0f5", 8)}/>`;

const covers = [
  {
    slug: "best-earning-games-pakistan-2026",
    lines: ["Best Earning", "Games 2026"],
    sub: "A 12-point review checklist",
    color: "#f59e0b",
    art: (c) =>
      `<rect x="-140" y="-185" width="280" height="370" rx="28" fill="#161625" stroke="#f0f0f5" stroke-width="12"/>` +
      [-105, 0, 105]
        .map((y) => `<path d="M-95 ${y}l20 20 36-42" ${line(c)}/><path d="M5 ${y}h90" ${line("#a0a0b8", 12)}/>`)
        .join(""),
  },
  {
    slug: "color-prediction-apps-pakistan",
    lines: ["Color Prediction", "Apps Explained"],
    sub: "How rounds work, and the risks",
    color: "#a855f7",
    art: () =>
      `<circle cx="0" cy="-90" r="88" fill="#ef4444"/><circle cx="-92" cy="70" r="88" fill="#10b981"/><circle cx="92" cy="70" r="88" fill="#8b5cf6"/>`,
  },
  {
    slug: "earning-games-without-investment-pakistan",
    lines: ["Earning Games", "Without Investment"],
    sub: "What “no deposit” really costs",
    color: "#10b981",
    art: (c) =>
      `<circle r="165" fill="#161625" stroke="${c}" stroke-width="14"/><text y="34" text-anchor="middle" font-size="96" font-weight="700" fill="#f0f0f5">Rs 0</text><path d="M-70 78h140" ${line("#a0a0b8", 10)}/>`,
  },
  {
    slug: "fake-casino-apps-pakistan",
    lines: ["Fake Casino Apps", "in Pakistan"],
    sub: "14 scam signals to check first",
    color: "#ef4444",
    art: (c) =>
      `${phone}<path d="M0-82L78 58H-78Z" fill="${c}" stroke="${c}" stroke-width="18" stroke-linejoin="round"/><path d="M0-36v46" ${line("#fff", 15)}/><circle cy="37" r="9" fill="#fff"/>`,
  },
  {
    slug: "jazzcash-easypaisa-withdrawals",
    lines: ["Gaming Wallet", "Withdrawals"],
    sub: "JazzCash and EasyPaisa, step by step",
    color: "#3b82f6",
    art: (c) =>
      `<rect x="-165" y="-105" width="330" height="230" rx="32" fill="#161625" stroke="#f0f0f5" stroke-width="12"/><path d="M165-25H75a42 42 0 0 0 0 84h90" fill="#1e1e2e" stroke="#f0f0f5" stroke-width="12"/><circle cx="80" cy="17" r="13" fill="${c}"/><path d="M-60-60v-120m-48 48 48-48 48 48" ${line(c, 18)}/>`,
  },
  {
    slug: "safe-apk-download-pakistan",
    lines: ["Safe APK", "Download Guide"],
    sub: "Install without the malware",
    color: "#10b981",
    art: (c) =>
      `${phone}<path d="M0-98 82-66v62C82 52 46 88 0 106-46 88-82 52-82-4v-62Z" fill="${c}"/><path d="M-36 2l26 27 48-54" ${line("#fff", 16)}/>`,
  },
];

const logo = await sharp(resolve(root, "public/images/brand/hotapk-games-logo-dark.png"))
  .resize({ height: 72 })
  .toBuffer();
const font = `font-family="Space Grotesk, Helvetica Neue, Arial, sans-serif"`;

await mkdir(outDir, { recursive: true });
await Promise.all(
  covers.map(({ slug, lines, sub, color, art }) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" ${font}>
<defs><radialGradient id="g" cx="78%" cy="50%" r="55%"><stop offset="0" stop-color="${color}" stop-opacity=".38"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
<rect width="1200" height="630" fill="#0f0f1a"/><rect width="1200" height="630" fill="url(#g)"/>
<text x="186" y="140" font-size="32" font-weight="700" fill="#f0f0f5">HotAPK Games</text>
${lines.map((l, i) => `<text x="112" y="${300 + i * 78}" font-size="64" font-weight="700" fill="#fff">${l}</text>`).join("")}
<rect x="114" y="418" width="84" height="8" rx="4" fill="${color}"/>
<text x="112" y="484" font-size="32" fill="#c4c4d4">${sub}</text>
<g transform="translate(915 315)">${art(color)}</g></svg>`;
    return sharp(Buffer.from(svg))
      .composite([{ input: logo, left: 112, top: 92 }])
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(resolve(outDir, `${slug}.jpg`));
  }),
);
console.log(`Wrote ${covers.length} covers to ${outDir}`);
