import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const RAW_PATH = path.resolve('raw-assets/extracted/Leonida_Map_Poster_Printable.jpg');
const TILES_DIR = path.resolve('public/tiles');
const META_PATH = path.resolve('src/data/mapMeta.json');

await fs.mkdir(TILES_DIR, { recursive: true });
await fs.mkdir(path.dirname(META_PATH), { recursive: true });

console.log('Loading raw map and converting CMYK -> sRGB...');
const rawImg = sharp(RAW_PATH, { limitInputPixels: false }).toColourspace('srgb').removeAlpha();
const { data: srgbBuf, info } = await rawImg.raw().toBuffer({ resolveWithObject: true });
const RW = info.width;
const RH = info.height;
const ch = info.channels;

function isNotWhite(x, y) {
  const idx = (y * RW + x) * ch;
  return srgbBuf[idx] < 240 || srgbBuf[idx + 1] < 240 || srgbBuf[idx + 2] < 240;
}

const midY = Math.floor(RH / 2);
const midX = Math.floor(RW / 2);
let left = 0, right = RW - 1, top = 0, bottom = RH - 1;
while (left < RW && !isNotWhite(left, midY)) left++;
while (right > left && !isNotWhite(right, midY)) right--;
while (top < RH && !isNotWhite(midX, top)) top++;
while (bottom > top && !isNotWhite(midX, bottom)) bottom--;

left += 2; top += 2; right -= 2; bottom -= 2;
const W = right - left + 1;
const H = bottom - top + 1;
console.log(`Trimmed base master: ${W} x ${H}`);

function sampleHex(px, py) {
  const idx = (py * RW + px) * ch;
  const r = srgbBuf[idx], g = srgbBuf[idx + 1], b = srgbBuf[idx + 2];
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}
const oceanColor = sampleHex(left + 120, top + Math.floor(H * 0.45));
console.log('Sampled oceanColor:', oceanColor);

const trimmedBuf = await sharp(srgbBuf, {
  raw: { width: RW, height: RH, channels: ch },
  limitInputPixels: false,
})
  .extract({ left, top, width: W, height: H })
  .png({ compressionLevel: 2 })
  .toBuffer();

// Upscale 2x using Lanczos3 + clean cartographic sharpening & vibrancy
const UP_W = W * 2;
const UP_H = H * 2;
console.log(`Upscaling 2x -> ${UP_W} x ${UP_H} with cartographic sharpening...`);

const upscaledPng = await sharp(trimmedBuf, { limitInputPixels: false })
  .resize(UP_W, UP_H, { kernel: sharp.kernel.lanczos3 })
  .sharpen({ sigma: 1.05, m1: 1.0, m2: 2.0, x1: 2, y2: 12, y3: 22 })
  .modulate({ saturation: 1.05 })
  .png({ compressionLevel: 1 })
  .toBuffer();

// Leaflet CSS tileSize stays 256 (CRS identical!), while physical tile image is 512x512 (2x Hi-DPI)
const CSS_TILE_SIZE = 256;
const PIXEL_TILE_SIZE = 512;
const MAX_ZOOM = 5;
const SCALE_AT_MAX = 2 ** MAX_ZOOM;

const oceanRgb = {
  r: parseInt(oceanColor.slice(1, 3), 16),
  g: parseInt(oceanColor.slice(3, 5), 16),
  b: parseInt(oceanColor.slice(5, 7), 16),
};

let totalTiles = 0;
for (let z = 0; z <= MAX_ZOOM; z++) {
  const factor = 2 ** (MAX_ZOOM - z);
  const zw = Math.max(1, Math.round(UP_W / factor));
  const zh = Math.max(1, Math.round(UP_H / factor));
  const tilesX = Math.ceil(zw / PIXEL_TILE_SIZE);
  const tilesY = Math.ceil(zh / PIXEL_TILE_SIZE);
  const canvasW = tilesX * PIXEL_TILE_SIZE;
  const canvasH = tilesY * PIXEL_TILE_SIZE;

  const zoomImg = await sharp(upscaledPng, { limitInputPixels: false })
    .resize(zw, zh, { kernel: sharp.kernel.lanczos3 })
    .extend({
      top: 0,
      left: 0,
      right: canvasW - zw,
      bottom: canvasH - zh,
      background: oceanRgb,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let tx = 0; tx < tilesX; tx++) {
    const dir = path.join(TILES_DIR, String(z), String(tx));
    await fs.mkdir(dir, { recursive: true });
    for (let ty = 0; ty < tilesY; ty++) {
      const tilePath = path.join(dir, `${ty}.webp`);
      await sharp(zoomImg.data, {
        raw: { width: zoomImg.info.width, height: zoomImg.info.height, channels: zoomImg.info.channels },
      })
        .extract({
          left: tx * PIXEL_TILE_SIZE,
          top: ty * PIXEL_TILE_SIZE,
          width: PIXEL_TILE_SIZE,
          height: PIXEL_TILE_SIZE,
        })
        .webp({ quality: 90, smartSubsample: true })
        .toFile(tilePath);
      totalTiles++;
    }
  }
  console.log(`Zoom ${z}: ${zw}x${zh} -> ${tilesX}x${tilesY} (512px Hi-DPI tiles)`);
}
console.log('Total 512px Hi-DPI WebP tiles generated:', totalTiles);

const mapMeta = {
  width: W,
  height: H,
  upscaledWidth: UP_W,
  upscaledHeight: UP_H,
  tileSize: CSS_TILE_SIZE,
  pixelTileSize: PIXEL_TILE_SIZE,
  maxZoom: MAX_ZOOM,
  scaleAtMax: SCALE_AT_MAX,
  coordScale: 1000,
  oceanColor,
  crsHeight: H / SCALE_AT_MAX,
  crsWidth: W / SCALE_AT_MAX,
};
await fs.writeFile(META_PATH, JSON.stringify(mapMeta, null, 2));
console.log('Updated mapMeta:', mapMeta);
