#!/usr/bin/env python3
"""Self-contained zero-dependency single-file builder for PhysLab Global."""
from __future__ import annotations

import base64
import hashlib
import json
import pathlib
import re
import shutil
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parent.parent
SRC = REPO / "src"
ASSETS = REPO / "assets" / "embedded_assets.part"
PUBLIC = REPO / "public"
DIST = REPO / "dist"
CJK_RX = re.compile(r"[\u4e00-\u9fff]")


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


def main() -> None:
    DIST.mkdir(parents=True, exist_ok=True)
    man = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))
    head = (SRC / "prefix_head.html").read_text(encoding="utf-8")
    css0 = strip_exam_css((SRC / "styles/style_0.css").read_text(encoding="utf-8"))
    css1 = (SRC / "styles/style_1.css").read_text(encoding="utf-8")
    suffix = (SRC / "suffix.part").read_text(encoding="utf-8")
    assets = ASSETS.read_text(encoding="utf-8")

    js_chunks = [(SRC / "modules" / name).read_text(encoding="utf-8") for name in man["modules"]]
    raw_js = '(()=>{\n"use strict";\nconst modules=Object.create(null);\n' + "".join(js_chunks) + '\n})();\n'

    # Optional esbuild minification if available in PATH
    final_js = raw_js
    esbuild = shutil.which("esbuild")
    if esbuild:
        m = subprocess.run([esbuild, "--loader=js", "--minify", "--target=es2020"], input=raw_js, text=True, capture_output=True)
        if m.returncode == 0 and m.stdout.strip():
            final_js = m.stdout.strip()
            print(f"Minified JS via esbuild: {len(raw_js.encode()):,} B -> {len(final_js.encode()):,} B")

    final_js = re.sub(r"</script", r"<\\/script", final_js, flags=re.I)
    assert "__STYLE_SLOT_0__" in head and "__STYLE_SLOT_1__" in head
    assembled_head = head.replace("__STYLE_SLOT_0__", css0, 1).replace("__STYLE_SLOT_1__", css1, 1)
    full_html = assembled_head + assets + "<script>" + final_js + "</script>\n" + suffix

    assert full_html.count("<script") == full_html.count("</script>"), "Unbalanced <script> tags!"
    assert not CJK_RX.search(full_html), "Unexpected CJK characters found in English build!"

    out_html = DIST / "index.html"
    out_html.write_text(full_html, encoding="utf-8")

    # Compute exact W3C CSP3 SHA-256 hashes for every executable inline <script> block
    # (ignoring inert data blocks like <script type="text/plain">).
    script_hashes: list[str] = []
    for m in re.finditer(r"<script(\b[^>]*)>(.*?)</script>", full_html, flags=re.I | re.S):
        attrs = m.group(1) or ""
        type_m = re.search(r"""\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", attrs, flags=re.I)
        stype = (type_m.group(1) or type_m.group(2) or type_m.group(3) or "").strip().lower() if type_m else ""
        if stype and stype not in ("text/javascript", "application/javascript", "module"):
            continue
        script_body = m.group(2).replace("\r\n", "\n").replace("\r", "\n")
        digest = base64.b64encode(hashlib.sha256(script_body.encode("utf-8")).digest()).decode("ascii")
        script_hashes.append(f"'sha256-{digest}'")
    assert len(script_hashes) == 2, f"Expected 2 executable scripts, found {len(script_hashes)}"

    headers_tpl = (PUBLIC / "_headers").read_text(encoding="utf-8")
    assert "__SCRIPT_CSP_HASHES__" in headers_tpl
    rendered_headers = headers_tpl.replace("__SCRIPT_CSP_HASHES__", " ".join(script_hashes), 1)
    assert "'unsafe-inline'" not in rendered_headers.split("script-src", 1)[1].split(";", 1)[0]
    (DIST / "_headers").write_text(rendered_headers, encoding="utf-8")

    robots = PUBLIC / "robots.txt"
    if robots.exists():
        shutil.copy2(robots, DIST / "robots.txt")

    raw = out_html.read_bytes()
    print(f"BUILD_OK: {out_html} | {len(raw):,} B ({len(raw)/1048576:.2f} MiB) | sha256={hashlib.sha256(raw).hexdigest()[:16]}...")
    print(f"CSP_SCRIPT_HASHES: {' '.join(script_hashes)}")


if __name__ == "__main__":
    main()
