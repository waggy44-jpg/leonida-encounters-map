import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const ICON_SVG = path.resolve('public/icon.svg');
const OUT_DIR = path.resolve('public/icons');

await fs.mkdir(OUT_DIR, { recursive: true });

const svgBuf = await fs.readFile(ICON_SVG);

// 192x192 standard icon
await sharp(svgBuf)
  .resize(192, 192)
  .png({ compressionLevel: 9 })
  .toFile(path.join(OUT_DIR, 'icon-192.png'));

// 512x512 standard icon
await sharp(svgBuf)
  .resize(512, 512)
  .png({ compressionLevel: 9 })
  .toFile(path.join(OUT_DIR, 'icon-512.png'));

// 512x512 maskable icon (inner artwork scaled to ~72% inside #0b0d17 safe zone)
const innerBuf = await sharp(svgBuf).resize(368, 368).png().toBuffer();
await sharp({
  create: {
    width: 512,
    height: 512,
    channels: 4,
    background: { r: 11, g: 13, b: 23, alpha: 1 },
  },
})
  .composite([{ input: innerBuf, gravity: 'center' }])
  .png({ compressionLevel: 9 })
  .toFile(path.join(OUT_DIR, 'icon-512-maskable.png'));

console.log('Generated PWA icons in', OUT_DIR);
