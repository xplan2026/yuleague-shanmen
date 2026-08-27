// 从 仙鹤.png 提取右侧大仙鹤为透明 PNG 精灵
// 先裁剪到右侧仙鹤区域，再在裁剪区域内做连通域分析，保留最大连通域，剔除左侧仙鹤干扰
// 用法: node scripts/extract_cranes.js
const fs = require('fs');
const zlib = require('zlib');

const SRC = '仙鹤.png';
const CROP = { x0: 278, y0: 40, x1: 500, y1: 300 }; // 右侧大仙鹤区域（避开左侧仙鹤干扰）

// ---- 解析 PNG ----
const b = fs.readFileSync(SRC);
let off = 8;
const chunks = [];
while (off < b.length) {
  const len = b.readUInt32BE(off);
  const type = b.slice(off + 4, off + 8).toString('ascii');
  const data = b.slice(off + 8, off + 8 + len);
  chunks.push({ type, data });
  off += 12 + len;
}
const idat = chunks.filter((c) => c.type === 'IDAT').map((c) => c.data);
const ihdr = chunks.find((c) => c.type === 'IHDR').data;
const w = ihdr.readUInt32BE(0);
const h = ihdr.readUInt32BE(4);
const bpp = 4;
const stride = w * bpp;
const raw = zlib.inflateSync(Buffer.concat(idat));
const out = Buffer.alloc(h * stride);

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
for (let y = 0; y < h; y++) {
  const ft = raw[y * (stride + 1)];
  for (let x = 0; x < stride; x++) {
    let a = x >= bpp ? out[y * stride + x - bpp] : 0;
    let bb = y > 0 ? out[(y - 1) * stride + x] : 0;
    let c = y > 0 && x >= bpp ? out[(y - 1) * stride + x - bpp] : 0;
    let v = raw[y * (stride + 1) + 1 + x];
    if (ft === 1) v += a;
    else if (ft === 2) v += bb;
    else if (ft === 3) v += Math.floor((a + bb) / 2);
    else if (ft === 4) v += paeth(a, bb, c);
    out[y * stride + x] = v & 255;
  }
}

function isCrane(x, y) {
  const idx = y * stride + x * bpp;
  const al = out[idx + 3];
  if (al < 30) return false;
  const r = out[idx], g = out[idx + 1], bl = out[idx + 2];
  return r < 235 || g < 235 || bl < 235;
}

// 在裁剪区域内做连通域
const cw = CROP.x1 - CROP.x0, ch = CROP.y1 - CROP.y0;
const visited = new Uint8Array(cw * ch);
const comps = [];
for (let cy = 0; cy < ch; cy++) {
  for (let cx = 0; cx < cw; cx++) {
    const gx = CROP.x0 + cx, gy = CROP.y0 + cy;
    if (visited[cy * cw + cx]) continue;
    if (!isCrane(gx, gy)) continue;
    const stack = [[cx, cy]];
    visited[cy * cw + cx] = 1;
    const pixels = [];
    while (stack.length) {
      const [px, py] = stack.pop();
      pixels.push([px, py]);
      for (const [nx, ny] of [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]]) {
        if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
        if (visited[ny * cw + nx]) continue;
        if (!isCrane(CROP.x0 + nx, CROP.y0 + ny)) continue;
        visited[ny * cw + nx] = 1;
        stack.push([nx, ny]);
      }
    }
    comps.push(pixels);
  }
}
console.log('裁剪区域内连通域数量:', comps.length);
comps.forEach((c, i) => {
  let minX = cw, maxX = -1, minY = ch, maxY = -1;
  c.forEach(([x, y]) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; });
  console.log(`  域${i}: 像素数=${c.length}, bbox x[${minX},${maxX}] y[${minY},${maxY}]`);
});

const largest = comps.reduce((a, c) => (c.length > a.length ? c : a), []);
const keep = new Set(largest.map(([x, y]) => y * cw + x));
console.log('保留最大连通域，像素数:', largest.length);

// 裁剪到最大连通域
let minX = cw, maxX = -1, minY = ch, maxY = -1;
largest.forEach(([x, y]) => {
  if (x < minX) minX = x; if (x > maxX) maxX = x;
  if (y < minY) minY = y; if (y > maxY) maxY = y;
});
const nw = maxX - minX + 1, nh = maxY - minY + 1;
const buf = Buffer.alloc(nh * (nw * bpp + 1));
for (let y = 0; y < nh; y++) {
  buf[y * (nw * bpp + 1)] = 0;
  for (let x = 0; x < nw; x++) {
    const di = y * (nw * bpp + 1) + 1 + x * bpp;
    const px = minX + x, py = minY + y;
    if (keep.has(py * cw + px)) {
      const si = (CROP.y0 + py) * stride + (CROP.x0 + px) * bpp;
      buf[di] = out[si];
      buf[di + 1] = out[si + 1];
      buf[di + 2] = out[si + 2];
      buf[di + 3] = out[si + 3];
    }
  }
}

// ---- 清理底部左侧的左侧仙鹤干扰像素 ----
// 该区域为左侧小仙鹤的头部/颈部渗入，不属于右侧大仙鹤本体
// 通过裁剪区域的相对坐标定位（在裁剪后、trim 前使用）
const CLUTTER = { x0: 0, y0: 135, x1: 24, y1: 205 }; // 裁剪区域内相对坐标（底部左侧渗入的左侧仙鹤）
for (let y = CLUTTER.y0; y < CLUTTER.y1 && y < nh; y++) {
  for (let x = CLUTTER.x0; x < CLUTTER.x1 && x < nw; x++) {
    const di = y * (nw * bpp + 1) + 1 + x * bpp;
    buf[di + 3] = 0;
  }
}

function writePNG(buf, cw, ch, path) {
  const rawData = zlib.deflateSync(buf);
  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const t = Buffer.from(type, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
    return Buffer.concat([len, t, data, crc]);
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ih = Buffer.alloc(13);
  ih.writeUInt32BE(cw, 0);
  ih.writeUInt32BE(ch, 4);
  ih[8] = 8;
  ih[9] = 6;
  const png = Buffer.concat([sig, chunk('IHDR', ih), chunk('IDAT', rawData), chunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(path, png);
  console.log('wrote', path, cw + 'x' + ch);
}

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

writePNG(buf, nw, nh, 'src/assets/crane-large.png');
