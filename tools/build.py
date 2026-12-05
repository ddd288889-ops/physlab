#!/usr/bin/env python3
"""Dual-mode zero-dependency builder for PhysLab Global.

Modes:
  - Default (web split):  python3 tools/build.py
      Builds ultra-fast lazy-loaded web output into dist/ (<400 KB Brotli initial HTML,
      content-hashed binary WebP photos, on-demand LZ4 meshes & shared field pages,
      versioned offline Service Worker, and SHA-256 hash-locked CSP headers).
  - Offline single-file:  python3 tools/build.py --single-file [--out-dir dist-offline]
      Embeds all 50 meshes, 61 field pages, and 94 WebP views into one air-gapped
      standalone index.html with zero network calls and connect-src 'none'.
"""
from __future__ import annotations

import argparse
import base64
import gzip
import hashlib
import json
import pathlib
import re
import shutil
import subprocess

REPO = pathlib.Path(__file__).resolve().parent.parent
SRC = REPO / "src"
I18N_DIR = SRC / "i18n"
I18N_LANGS = ("zh", "ja", "ko", "es", "fr", "de", "pt")
ASSETS = REPO / "assets" / "embedded_assets.part"
PUBLIC = REPO / "public"
CJK_RX = re.compile(r"[\u4e00-\u9fff]")
FORBIDDEN_EXAM_RX = re.compile(r"\u5e7f\u897f|\u9ad8\u8003|gx2027|gxeea|jyt\.gxzf", re.I)
SCRIPT_BLOCK_RX = re.compile(r"<script(\b[^>]*)>(.*?)</script>", flags=re.I | re.S)
ASSET_BLOCK_RX = re.compile(r"<script\s+([^>]*)>(.*?)</script>", flags=re.S)


def strip_exam_css(css_text: str) -> str:
    out: list[str] = []
    i, n = 0, len(css_text)
    while i < n:
        if css_text[i].isspace():
            out.append(css_text[i]); i += 1; continue
        if css_text.startswith("/*", i):
            end = css_text.find("*/", i + 2)
            end = n if end < 0 else end + 2
            out.append(css_text[i:end]); i = end; continue
        j, in_str = i, None
        while j < n:
            ch = css_text[j]
            if in_str:
                if ch == "\\" and j + 1 < n: j += 2; continue
                if ch == in_str: in_str = None
                j += 1; continue
            if ch in ("'", '"'): in_str = ch; j += 1; continue
            if ch in ("{", ";"): break
            j += 1
        if j >= n: out.append(css_text[i:]); break
        if css_text[j] == ";": out.append(css_text[i:j + 1]); i = j + 1; continue
        prelude = css_text[i:j]
        depth, k, in_str = 1, j + 1, None
        while k < n and depth > 0:
            ch = css_text[k]
            if in_str:
                if ch == "\\" and k + 1 < n: k += 2; continue
                if ch == in_str: in_str = None
                k += 1; continue
            if ch in ("'", '"'): in_str = ch; k += 1; continue
            if ch == "{": depth += 1
            elif ch == "}": depth -= 1
            k += 1
        inner = css_text[j + 1:k - 1]
        p_strip = re.sub(r"/\*[\s\S]*?\*/", "", prelude).strip()
        if p_strip.startswith("@media") or p_strip.startswith("@supports"):
            cleaned = strip_exam_css(inner)
            if cleaned.strip(): out.append(f"{prelude}{{{cleaned}}}")
        elif p_strip.startswith("@"):
            out.append(css_text[i:k])
        else:
            sels = [s.strip() for s in p_strip.split(",") if s.strip()]
            kept = [s for s in sels if not re.search(r"\.(?:gx|mock)-|#guangxiPage|#challengePage", s)]
            if kept: out.append(", ".join(kept) + " {" + inner + "}")
        i = k
    return "".join(out)


def compact_css(css_text: str) -> str:
    """Safe zero-dependency CSS comment & newline compactor (preserves strings, calc(), media queries)."""
    out: list[str] = []
    i, n = 0, len(css_text)
    in_str: str | None = None
    while i < n:
        ch = css_text[i]
        if in_str:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(css_text[i + 1]); i += 2; continue
            if ch == in_str:
                in_str = None
            i += 1; continue
        if ch in ("'", '"'):
            in_str = ch; out.append(ch); i += 1; continue
        if css_text.startswith("/*", i):
            end = css_text.find("*/", i + 2)
            i = n if end < 0 else end + 2
            continue
        if ch.isspace():
            while i < n and css_text[i].isspace():
                i += 1
            if out and out[-1] not in "{};" and i < n and css_text[i] not in "{};":
                out.append(" ")
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def extract_sound_samples(source_text: str) -> tuple[int, dict[str, str]]:
    sr_m = re.search(r"const\s+sampleRate\s*=\s*(\d+)\s*;", source_text)
    obj_m = re.search(r"const\s+samples\s*=\s*(\{[\s\S]*?\})\s*;", source_text)
    assert sr_m and obj_m, "Unable to parse src/modules/sound-samples.js"
    return int(sr_m.group(1)), json.loads(obj_m.group(1))


SPLIT_SOUND_STUB = """modules["sound-samples.js"]=(()=>{
const sampleRate=__SAMPLE_RATE__;
const samples=Object.create(null);
let done=false;
async function ensureSamples(){
  if(done)return false;
  const loader=modules["mesh-source.js"];
  if(!loader||typeof loader.fetchAssetJson!=='function')return false;
  const data=await loader.fetchAssetJson('audio/sound-samples.json');
  if(!data||!data.samples)return false;
  Object.assign(samples,data.samples);
  done=true;
  return true;
}
return {sampleRate, samples, ensureSamples};
})();
"""


def executable_script_hashes(html: str) -> list[str]:
    hashes: list[str] = []
    for m in SCRIPT_BLOCK_RX.finditer(html):
        attrs = m.group(1) or ""
        type_m = re.search(r"""\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", attrs, flags=re.I)
        stype = (type_m.group(1) or type_m.group(2) or type_m.group(3) or "").strip().lower() if type_m else ""
        if stype and stype not in ("text/javascript", "application/javascript", "module"):
            continue
        body = m.group(2).replace("\r\n", "\n").replace("\r", "\n")
        digest = base64.b64encode(hashlib.sha256(body.encode("utf-8")).digest()).decode("ascii")
        hashes.append(f"'sha256-{digest}'")
    return hashes


def extract_split_assets(assets_text: str, asset_root: pathlib.Path) -> dict[str, int]:
    photos_dir = asset_root / "photos"
    meshes_dir = asset_root / "meshes"
    for d in (photos_dir, meshes_dir):
        d.mkdir(parents=True, exist_ok=True)

    counts = {"photos": 0, "meshes": 0, "fields": 0}
    field_pages: dict[int, str] = {}
    for attrs, body in ASSET_BLOCK_RX.findall(assets_text):
        id_m = re.search(r'id="([^"]+)"', attrs)
        assert id_m, f"Asset block missing id: {attrs}"
        tid = id_m.group(1)
        if tid.startswith("physlab-photo-"):
            key = tid[len("physlab-photo-"):]
            prefix = "data:image/webp;base64,"
            assert body.startswith(prefix), f"Unexpected MIME prefix for {tid}: {body[:40]}"
            raw_webp = base64.b64decode(body[len(prefix):])
            assert raw_webp[:4] == b"RIFF" and raw_webp[8:12] == b"WEBP", f"Invalid WebP magic in {tid}"
            (photos_dir / f"{key}.webp").write_bytes(raw_webp)
            counts["photos"] += 1
        elif tid.startswith("physlab-mesh-") or tid.startswith("physlab-kmesh-"):
            bytes_m = re.search(r'data-bytes="(\d+)"', attrs)
            pkt = {"bytes": int(bytes_m.group(1)) if bytes_m else 0, "lz4": body}
            (meshes_dir / f"{tid}.json").write_text(json.dumps(pkt, separators=(",", ":")), encoding="utf-8")
            counts["meshes"] += 1
        elif tid.startswith("physlab-field-"):
            page_num = tid[len("physlab-field-"):]
            assert page_num.isdigit(), f"Unexpected field id: {tid}"
            field_pages[int(page_num)] = body
            counts["fields"] += 1
        else:
            raise AssertionError(f"Unknown asset block id: {tid}")

    assert counts == {"photos": 94, "meshes": 50, "fields": 61}, f"Unexpected asset counts: {counts}"
    ordered_pages = [field_pages[i] for i in range(counts["fields"])]
    (asset_root / "fields-pool.json").write_text(json.dumps(ordered_pages, separators=(",", ":")), encoding="utf-8")
    return counts


def render_service_worker(shell_hash: str, asset_hash: str) -> str:
    return f"""'use strict';
const SHELL_CACHE = 'physlab-shell-{shell_hash}';
const ASSET_CACHE = 'physlab-assets-{asset_hash}';
const ASSET_PREFIX = '/assets/{asset_hash}/';

self.addEventListener('install', (event) => {{
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(['./', './index.html'])).then(() => self.skipWaiting())
  );
}});

self.addEventListener('activate', (event) => {{
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((k) => k.startsWith('physlab-') && k !== SHELL_CACHE && k !== ASSET_CACHE)
        .map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
}});

self.addEventListener('fetch', (event) => {{
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes(ASSET_PREFIX)) {{
    event.respondWith(
      caches.open(ASSET_CACHE).then((cache) =>
        cache.match(req).then((hit) => hit || fetch(req).then((res) => {{
          if (res.ok && res.type === 'basic') cache.put(req, res.clone());
          return res;
        }}))
      )
    );
    return;
  }}

  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html')) {{
    event.respondWith(
      fetch(req).then((res) => {{
        if (res.ok && res.type === 'basic') {{
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy));
        }}
        return res;
      }}).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
  }}
}});
"""


def build(single_file: bool, out_dir: pathlib.Path) -> None:
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    man = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))
    head = (SRC / "prefix_head.html").read_text(encoding="utf-8")
    css0 = compact_css(strip_exam_css((SRC / "styles/style_0.css").read_text(encoding="utf-8")))
    css1 = compact_css((SRC / "styles/style_1.css").read_text(encoding="utf-8"))
    suffix = (SRC / "suffix.part").read_text(encoding="utf-8")
    assets_bytes = ASSETS.read_bytes()
    assets_text = assets_bytes.decode("utf-8")
    sound_src_bytes = (SRC / "modules" / "sound-samples.js").read_bytes()
    sound_rate, sound_map = extract_sound_samples(sound_src_bytes.decode("utf-8"))

    # Load and validate all 7 i18n language packs
    i18n_packs: dict[str, str] = {}
    i18n_hash_parts: list[bytes] = []
    for lang in I18N_LANGS:
        p = I18N_DIR / f"{lang}.json"
        assert p.exists(), f"Missing i18n language pack: {p}"
        data = json.loads(p.read_text(encoding="utf-8"))
        assert data.get("lang") == lang and isinstance(data.get("strings"), dict) and len(data["strings"]) >= 700
        compact = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        assert not FORBIDDEN_EXAM_RX.search(compact), f"Forbidden regional exam term in {p}"
        i18n_packs[lang] = compact
        i18n_hash_parts.append(compact.encode("utf-8"))

    asset_hash = hashlib.sha256(assets_bytes + sound_src_bytes + b"".join(i18n_hash_parts)).hexdigest()[:12]

    js_chunks: list[str] = []
    for name in man["modules"]:
        if not single_file and name == "sound-samples.js":
            js_chunks.append(SPLIT_SOUND_STUB.replace("__SAMPLE_RATE__", str(sound_rate)))
        else:
            js_chunks.append((SRC / "modules" / name).read_text(encoding="utf-8"))
    raw_js = '(()=>{\n"use strict";\nconst modules=Object.create(null);\n' + "".join(js_chunks) + '\n})();\n'

    final_js = raw_js
    esbuild = shutil.which("esbuild")
    if esbuild:
        m = subprocess.run([esbuild, "--loader=js", "--minify", "--target=es2020"], input=raw_js, text=True, capture_output=True)
        if m.returncode == 0 and m.stdout.strip():
            final_js = m.stdout.strip()
            print(f"Minified JS via esbuild: {len(raw_js.encode()):,} B -> {len(final_js.encode()):,} B")

    final_js = re.sub(r"</script", r"<\\/script", final_js, flags=re.I)
    assert "__STYLE_SLOT_0__" in head and "__STYLE_SLOT_1__" in head
    assert "__META_CSP__" in head and "__ASSET_META__" in head

    asset_meta = "" if single_file else f'\n<meta name="physlab-assets" content="./assets/{asset_hash}">'
    inline_i18n = ""
    if single_file:
        inline_i18n = "\n".join(
            f'<script type="application/json" id="physlab-i18n-{lang}">'
            + re.sub(r"</script", r"<\\/script", body, flags=re.I)
            + "</script>"
            for lang, body in i18n_packs.items()
        ) + "\n"
    inline_assets = (assets_text + "\n" + inline_i18n) if single_file else ""
    assembled_head = (
        head.replace("__STYLE_SLOT_0__", css0, 1)
            .replace("__STYLE_SLOT_1__", css1, 1)
            .replace("__ASSET_META__", asset_meta, 1)
    )
    pre_html = assembled_head + inline_assets + "<script>" + final_js + "</script>\n" + suffix

    script_hashes = executable_script_hashes(pre_html)
    assert len(script_hashes) == 2, f"Expected 2 executable scripts, found {len(script_hashes)}"
    hash_list = " ".join(script_hashes)

    if single_file:
        meta_csp = (
            f"default-src 'none'; script-src {hash_list}; style-src 'unsafe-inline'; "
            "img-src data: blob:; font-src 'none'; media-src data: blob:; "
            "connect-src 'none'; object-src 'none'; base-uri 'none'"
        )
        http_csp = meta_csp + "; frame-ancestors 'none'; form-action 'none'; upgrade-insecure-requests"
    else:
        meta_csp = (
            f"default-src 'none'; script-src {hash_list}; style-src 'unsafe-inline'; "
            "img-src 'self' data: blob:; font-src 'self'; media-src 'self' data: blob:; "
            "connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'"
        )
        http_csp = meta_csp + "; frame-ancestors 'none'; form-action 'none'; upgrade-insecure-requests"

    full_html = pre_html.replace("__META_CSP__", meta_csp, 1)
    assert full_html.count("<script") == full_html.count("</script>"), "Unbalanced <script> tags!"
    # Default English UI shell and JS code must keep zero raw CJK characters in both build modes.
    assert not CJK_RX.search(assembled_head + final_js + suffix), "Unexpected CJK found in English UI shell/JS!"
    if not single_file:
        assert not CJK_RX.search(full_html), "Unexpected CJK found in Web Split index.html!"
    assert not FORBIDDEN_EXAM_RX.search(full_html), "Forbidden regional exam term in build!"
    assert executable_script_hashes(full_html) == script_hashes, "CSP script hashes drifted after substitution!"

    out_html = out_dir / "index.html"
    out_html.write_text(full_html, encoding="utf-8")

    headers_tpl = (PUBLIC / "_headers").read_text(encoding="utf-8")
    assert "__HTTP_CSP__" in headers_tpl
    rendered_headers = headers_tpl.replace("__HTTP_CSP__", http_csp, 1)
    assert "'unsafe-inline'" not in rendered_headers.split("script-src", 1)[1].split(";", 1)[0]
    (out_dir / "_headers").write_text(rendered_headers, encoding="utf-8")

    robots = PUBLIC / "robots.txt"
    if robots.exists():
        shutil.copy2(robots, out_dir / "robots.txt")

    raw = out_html.read_bytes()
    gz_len = len(gzip.compress(raw, compresslevel=9))
    shell_hash = hashlib.sha256(raw).hexdigest()[:12]

    if not single_file:
        counts = extract_split_assets(assets_text, out_dir / "assets" / asset_hash)
        audio_dir = out_dir / "assets" / asset_hash / "audio"
        audio_dir.mkdir(parents=True, exist_ok=True)
        (audio_dir / "sound-samples.json").write_text(
            json.dumps({"sampleRate": sound_rate, "samples": sound_map}, separators=(",", ":")),
            encoding="utf-8",
        )
        i18n_out = out_dir / "assets" / asset_hash / "i18n"
        i18n_out.mkdir(parents=True, exist_ok=True)
        for lang, compact in i18n_packs.items():
            (i18n_out / f"{lang}.json").write_text(compact, encoding="utf-8")
        (out_dir / "sw.js").write_text(render_service_worker(shell_hash, asset_hash), encoding="utf-8")
        print(
            f"SPLIT_ASSETS_OK: assets/{asset_hash} | "
            f"{counts['photos']} WebP photos, {counts['meshes']} LZ4 meshes, "
            f"{counts['fields']} shared pages, {len(sound_map)} audio samples, "
            f"{len(i18n_packs)} i18n packs + sw.js"
        )

    mode_label = "SINGLE_FILE" if single_file else "WEB_SPLIT"
    print(
        f"BUILD_OK [{mode_label}]: {out_html} | raw={len(raw):,} B ({len(raw)/1048576:.2f} MiB) | "
        f"gzip={gz_len:,} B ({gz_len/1024:.1f} KiB) | sha256={shell_hash}..."
    )
    print(f"CSP_SCRIPT_HASHES: {hash_list}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build PhysLab Global (web split or offline single-file).")
    parser.add_argument("--single-file", action="store_true", help="Embed all assets into a single air-gapped index.html.")
    parser.add_argument("--out-dir", type=pathlib.Path, default=None, help="Output directory (default: dist or dist-offline).")
    args = parser.parse_args()
    out_dir = args.out_dir if args.out_dir else (REPO / ("dist-offline" if args.single_file else "dist"))
    build(single_file=args.single_file, out_dir=out_dir)


if __name__ == "__main__":
    main()
