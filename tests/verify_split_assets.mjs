#!/usr/bin/env node
/**
 * Verifies 100% bit-exact equivalence between the offline single-file build
 * and the lazy-loaded web split build across all 50 LZ4 meshes (31 labs +
 * 19 knowledge rigs) and all 94 WebP images, plus security & bundle-size gates.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SPLIT_DIR = path.join(REPO, 'dist');
const OFFLINE_DIR = path.join(REPO, 'dist-offline');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

// Load real offline-mesh.js into a clean VM sandbox
const sandbox = {
  modules: Object.create(null),
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  TextDecoder,
  Uint8Array,
  Number,
  Map,
  Set,
  Promise,
  JSON,
  Error,
  Math,
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(REPO, 'src/modules/offline-mesh.js'), 'utf8'), sandbox);
const { readEmbeddedMesh, resolveRemoteMesh } = sandbox.modules['offline-mesh.js'];

// 1. Verify split HTML bundle size, asset meta, SW, and CSP headers
const splitHtml = fs.readFileSync(path.join(SPLIT_DIR, 'index.html'), 'utf8');
const splitBytes = Buffer.byteLength(splitHtml, 'utf8');
const splitGz = zlib.gzipSync(splitHtml, { level: 9 }).length;
const splitBr = zlib.brotliCompressSync(Buffer.from(splitHtml, 'utf8')).length;
console.log(
  `Split index.html: ${(splitBytes / 1024).toFixed(1)} KiB raw | ${(splitGz / 1024).toFixed(1)} KiB gzip | ${(splitBr / 1024).toFixed(1)} KiB brotli`
);
if (splitBytes > 1.8 * 1024 * 1024) throw new Error(`Split index.html too large: ${splitBytes}`);
if (splitGz > 550 * 1024) throw new Error(`Split index.html gzip exceeds 550 KiB: ${splitGz}`);
if (splitBr > 450 * 1024) throw new Error(`Split index.html brotli exceeds 450 KiB: ${splitBr}`);
if (/[\u4e00-\u9fff]/.test(splitHtml)) throw new Error('CJK found in split index.html');

const assetMeta = splitHtml.match(/<meta name="physlab-assets" content="\.\/(assets\/[a-f0-9]+)">/);
if (!assetMeta) throw new Error('Missing physlab-assets meta tag in split index.html');
const assetRoot = path.join(SPLIT_DIR, assetMeta[1]);

const swText = fs.readFileSync(path.join(SPLIT_DIR, 'sw.js'), 'utf8');
if (!swText.includes(assetMeta[1])) throw new Error('sw.js asset hash mismatch');

const splitHeaders = fs.readFileSync(path.join(SPLIT_DIR, '_headers'), 'utf8');
const scriptSrc = splitHeaders.split('script-src')[1].split(';')[0];
if (scriptSrc.includes('unsafe-inline') || scriptSrc.includes('unsafe-eval')) {
  throw new Error('Forbidden unsafe directive in script-src');
}
const hashes = scriptSrc.match(/'sha256-[A-Za-z0-9+/=]{43,44}'/g) || [];
if (hashes.length !== 2) throw new Error(`Expected 2 SHA-256 script hashes, got ${hashes.length}`);

// 2. Parse offline single-file HTML blocks for ground-truth comparison
const offlineHtml = fs.readFileSync(path.join(OFFLINE_DIR, 'index.html'), 'utf8');
const blockMap = new Map();
const meshEntries = [];
const photoEntries = [];
const blockRx = /<script\s+([^>]*)>([\s\S]*?)<\/script>/g;
let m;
while ((m = blockRx.exec(offlineHtml)) !== null) {
  const attrs = m[1];
  const body = m[2];
  const idMatch = attrs.match(/id="([^"]+)"/);
  if (!idMatch) continue;
  const id = idMatch[1];
  const bytesMatch = attrs.match(/data-bytes="(\d+)"/);
  blockMap.set(id, { id, bytes: bytesMatch ? Number(bytesMatch[1]) : 0, textContent: body });
  if (id.startsWith('physlab-mesh-') || id.startsWith('physlab-kmesh-')) meshEntries.push(id);
  if (id.startsWith('physlab-photo-')) photoEntries.push(id);
}

if (meshEntries.length !== 50) throw new Error(`Expected 50 meshes in offline bundle, found ${meshEntries.length}`);
if (photoEntries.length !== 94) throw new Error(`Expected 94 photos in offline bundle, found ${photoEntries.length}`);

const fakeDoc = {
  getElementById(id) {
    const entry = blockMap.get(id);
    if (!entry) return null;
    return {
      dataset: entry.bytes ? { bytes: String(entry.bytes) } : {},
      textContent: entry.textContent,
      ownerDocument: fakeDoc,
    };
  },
};

// 3. Bit-exact 50/50 mesh decode comparison (Offline DOM vs Split Remote JSON + Consolidated Pool)
const poolRaw = fs.readFileSync(path.join(assetRoot, 'fields-pool.json'));
const poolBr = zlib.brotliCompressSync(poolRaw).length;
const fieldPool = JSON.parse(poolRaw.toString('utf8'));
if (!Array.isArray(fieldPool) || fieldPool.length !== 61) {
  throw new Error(`Expected 61 shared pages in fields-pool.json, found ${fieldPool?.length}`);
}
console.log(`Consolidated fields-pool.json: ${(poolRaw.length / 1024).toFixed(1)} KiB raw | ${(poolBr / 1024).toFixed(1)} KiB brotli`);

const meshDir = path.join(assetRoot, 'meshes');
let maxPagesPerMesh = 0;
let totalPagesFetched = 0;

for (const meshId of meshEntries) {
  const offlineModel = readEmbeddedMesh(fakeDoc.getElementById(meshId));
  const pkt = JSON.parse(fs.readFileSync(path.join(meshDir, `${meshId}.json`), 'utf8'));
  const usedPages = new Set();
  const splitModel = await resolveRemoteMesh(pkt.lz4, pkt.bytes, async (page) => {
    usedPages.add(page);
    if (typeof fieldPool[page] !== 'string') throw new Error(`Missing pool page ${page}`);
    return fieldPool[page];
  });
  maxPagesPerMesh = Math.max(maxPagesPerMesh, usedPages.size);
  totalPagesFetched += usedPages.size;
  const hOffline = sha256(JSON.stringify(offlineModel));
  const hSplit = sha256(JSON.stringify(splitModel));
  if (hOffline !== hSplit) {
    throw new Error(`Mesh mismatch for ${meshId}: offline=${hOffline} vs split=${hSplit}`);
  }
}

// 4. Bit-exact 94/94 WebP photo verification
const photoDir = path.join(assetRoot, 'photos');
for (const photoId of photoEntries) {
  const key = photoId.slice('physlab-photo-'.length);
  const dataUri = blockMap.get(photoId).textContent;
  const expectedBuf = Buffer.from(dataUri.slice('data:image/webp;base64,'.length), 'base64');
  const splitBuf = fs.readFileSync(path.join(photoDir, `${key}.webp`));
  if (!expectedBuf.equals(splitBuf)) {
    throw new Error(`Photo mismatch for ${photoId}`);
  }
}

// 5. Bit-exact audio sample verification
const soundSandbox = { modules: Object.create(null) };
vm.createContext(soundSandbox);
vm.runInContext(fs.readFileSync(path.join(REPO, 'src/modules/sound-samples.js'), 'utf8'), soundSandbox);
const expectedAudio = soundSandbox.modules['sound-samples.js'];
const splitAudio = JSON.parse(fs.readFileSync(path.join(assetRoot, 'audio/sound-samples.json'), 'utf8'));
if (splitAudio.sampleRate !== expectedAudio.sampleRate) throw new Error('Audio sampleRate mismatch');
if (sha256(JSON.stringify(splitAudio.samples)) !== sha256(JSON.stringify(expectedAudio.samples))) {
  throw new Error('Audio samples payload mismatch');
}

// 6. Bit-exact i18n pack verification across all 7 non-English languages
const i18nLangs = ['zh', 'ja', 'ko', 'es', 'fr', 'de', 'pt'];
const i18nDir = path.join(assetRoot, 'i18n');
for (const lang of i18nLangs) {
  const splitPack = JSON.parse(fs.readFileSync(path.join(i18nDir, `${lang}.json`), 'utf8'));
  const offlineBlock = blockMap.get(`physlab-i18n-${lang}`);
  if (!offlineBlock) throw new Error(`Missing physlab-i18n-${lang} in offline bundle`);
  const offlinePack = JSON.parse(offlineBlock.textContent);
  if (sha256(JSON.stringify(splitPack)) !== sha256(JSON.stringify(offlinePack))) {
    throw new Error(`i18n pack mismatch for ${lang}`);
  }
  if (Object.keys(splitPack.strings || {}).length < 700) {
    throw new Error(`i18n pack ${lang} has too few entries`);
  }
}

console.log(
  `SPLIT_EQUIVALENCE_PASSED: 50/50 meshes bit-exact (avg ${(totalPagesFetched / 50).toFixed(1)} pages/mesh, max ${maxPagesPerMesh}), 94/94 WebP photos bit-exact, ${Object.keys(splitAudio.samples).length}/${Object.keys(expectedAudio.samples).length} audio samples bit-exact, ${i18nLangs.length}/${i18nLangs.length} i18n packs bit-exact!`
);
