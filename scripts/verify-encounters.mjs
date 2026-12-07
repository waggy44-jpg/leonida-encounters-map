import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const ENCOUNTERS_PATH = path.resolve('src/data/encounters.json');
const RAW_PATH = path.resolve('raw-assets/extracted/Leonida_Map_Poster_Printable.jpg');
const META_PATH = path.resolve('src/data/mapMeta.json');
const OUT_IMG = path.resolve('raw-assets/pins-verification.jpg');

const encounters = JSON.parse(await fs.readFile(ENCOUNTERS_PATH, 'utf8'));
const meta = JSON.parse(await fs.readFile(META_PATH, 'utf8'));

const DIRECT_YOUTUBE_RE = /^https:\/\/(?:www\.youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/;

let errors = 0;
let writtenGuides = 0;
let directVideos = 0;
const byId = new Map();
for (let i = 0; i < encounters.length; i++) {
  const e = encounters[i];
  if (e.id !== i + 1) {
    console.error(`ID mismatch at index ${i}: expected ${i + 1}, got ${e.id}`);
    errors++;
  }
  byId.set(e.id, e);
  const [x, y] = e.coords;
  if (x < 0 || x > 1000 || y < 0 || y > 1000) {
    console.error(`Out of bounds coords on #${e.id}: ${e.coords}`);
    errors++;
  }
  if (!e.followUpNote || !e.followUpNote.trim()) {
    console.error(`Missing followUpNote on #${e.id}`);
    errors++;
  }
  if (!e.guideUrl && !e.videoUrl) {
    console.error(`Missing direct guideUrl or videoUrl on #${e.id}`);
    errors++;
  }
  if (e.guideUrl !== undefined) {
    if (typeof e.guideUrl !== 'string' || !e.guideUrl.startsWith('https://')) {
      console.error(`Invalid guideUrl on #${e.id}: ${e.guideUrl}`);
      errors++;
    }
    if (typeof e.guideLabel !== 'string' || !e.guideLabel.trim()) {
      console.error(`Missing guideLabel for guideUrl on #${e.id}`);
      errors++;
    }
    writtenGuides++;
  }
  if (e.videoUrl !== undefined) {
    if (typeof e.videoUrl !== 'string' || !DIRECT_YOUTUBE_RE.test(e.videoUrl)) {
      console.error(`Invalid direct videoUrl on #${e.id}: ${e.videoUrl}`);
      errors++;
    }
    if (typeof e.videoLabel !== 'string' || !e.videoLabel.trim()) {
      console.error(`Missing videoLabel for videoUrl on #${e.id}`);
      errors++;
    }
    if (!e.guideUrl) {
      directVideos++;
    }
  }
}

for (const e of encounters) {
  for (const fid of e.followUpIds) {
    if (!byId.has(fid)) {
      console.error(`Invalid followUpId ${fid} on #${e.id}`);
      errors++;
    }
    if (!e.followUpNote.includes(`#${fid}`)) {
      console.error(`followUpNote on #${e.id} does not mention #${fid}: "${e.followUpNote}"`);
      errors++;
    }
  }
  if (e.prerequisiteId !== undefined && !byId.has(e.prerequisiteId)) {
    console.error(`Invalid prerequisiteId ${e.prerequisiteId} on #${e.id}`);
    errors++;
  }
}

console.log(`Validated ${encounters.length} encounters. Errors: ${errors}`);
console.log(`Direct written guides: ${writtenGuides}, Direct YouTube videos: ${directVideos}`);
if (errors > 0) process.exit(1);

// Render pins onto trimmed map for visual inspection
const rawImg = sharp(RAW_PATH, { limitInputPixels: false }).toColourspace('srgb');
const { data: srgbBuf, info } = await rawImg.raw().toBuffer({ resolveWithObject: true });
const RW = info.width, RH = info.height, ch = info.channels;
const midY = Math.floor(RH / 2), midX = Math.floor(RW / 2);
const isNotWhite = (x, y) => {
  const idx = (y * RW + x) * ch;
  return srgbBuf[idx] < 240 || srgbBuf[idx + 1] < 240 || srgbBuf[idx + 2] < 240;
};
let left = 0, right = RW - 1, top = 0, bottom = RH - 1;
while (left < RW && !isNotWhite(left, midY)) left++;
while (right > left && !isNotWhite(right, midY)) right--;
while (top < RH && !isNotWhite(midX, top)) top++;
while (bottom > top && !isNotWhite(midX, bottom)) bottom--;
left += 2; top += 2;

const outH = 1800;
const outW = Math.round((meta.width / meta.height) * outH);

const colorMap = {
  stranger: '#ff2e93',
  event: '#00e5ff',
  random: '#ffb020',
};
const textColorMap = {
  stranger: '#ffffff',
  event: '#06141f',
  random: '#161002',
};

const markersSvg = encounters.map((e) => {
  const px = (e.coords[0] / 1000) * outW;
  const py = (e.coords[1] / 1000) * outH;
  const fill = colorMap[e.category];
  const tfill = textColorMap[e.category];
  return `
    <circle cx="${px}" cy="${py}" r="11" fill="${fill}" stroke="#0b0d17" stroke-width="2" />
    <text x="${px}" y="${py + 3.5}" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="800" fill="${tfill}">${e.id}</text>
  `;
}).join('\n');

const svgOverlay = Buffer.from(`<svg width="${outW}" height="${outH}" xmlns="http://www.w3.org/2000/svg">${markersSvg}</svg>`);

await sharp(srgbBuf, { raw: { width: RW, height: RH, channels: ch }, limitInputPixels: false })
  .extract({ left, top, width: meta.width, height: meta.height })
  .resize(outW, outH)
  .composite([{ input: svgOverlay }])
  .jpeg({ quality: 90 })
  .toFile(OUT_IMG);

console.log('Rendered pins verification image:', OUT_IMG);
