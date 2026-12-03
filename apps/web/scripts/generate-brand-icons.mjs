import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { encodeIco } from '../../../scripts/brand/encode-ico.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.resolve(__dirname, '../public/icons');
const publicDir = path.resolve(__dirname, '../public');
const svgPath = path.join(iconsDir, 'icon-app.svg');

async function main() {
  await mkdir(iconsDir, { recursive: true });
  const svg = await readFile(svgPath);

  const sizes = [
    { name: 'icon-192.png', size: 192 },
    { name: 'icon-512.png', size: 512 },
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'favicon-48.png', size: 48 },
    { name: 'favicon-32.png', size: 32 },
  ];

  for (const { name, size } of sizes) {
    const buffer = await sharp(svg).resize(size, size).png().toBuffer();
    await writeFile(path.join(iconsDir, name), buffer);
    console.log(`Wrote ${name}`);
  }

  const favicon48 = await sharp(svg).resize(48, 48).png().toBuffer();
  await writeFile(path.resolve(__dirname, '../src/app/icon.png'), favicon48);

  const faviconIco = encodeIco(
    await Promise.all([16, 32, 48].map((size) => rgbaSquare(svg, size))),
  );
  await writeFile(path.join(publicDir, 'favicon.ico'), faviconIco);
  await writeFile(path.join(iconsDir, 'favicon.ico'), faviconIco);
  console.log('Wrote favicon.ico (16, 32, 48) + app/icon.png');
}

async function rgbaSquare(svg, size) {
  const { data, info } = await sharp(svg)
    .resize(size, size)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== size || info.height !== size || info.channels !== 4) {
    throw new Error(`Expected ${size}x${size} RGBA, got ${info.width}x${info.height}x${info.channels}`);
  }
  return { size, rgba: data };
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
