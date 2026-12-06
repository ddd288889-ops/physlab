#!/usr/bin/env python3
"""Non-destructive builder for the National New-Curriculum Offline Delivery Package (delivery_hsy/).

Produces a 100% air-gapped, zero-external-link, zero-regional-exam, single-file HTML
defaulting to English with full 8-language switching (including 3,160+ entry Simplified Chinese).
Does NOT modify any upstream source files.
"""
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
I18N_DIR = SRC / "i18n"
I18N_LANGS = ("zh", "ja", "ko", "es", "fr", "de", "pt")
ASSETS = REPO / "assets" / "embedded_assets.part"
DELIVERY_DIR = REPO / "delivery_hsy"
STAGE_DIR = DELIVERY_DIR / "_staging"

sys.path.insert(0, str(REPO / "tools"))
import build as base_build  # noqa: E402

FORBIDDEN_DELIVERY_RX = re.compile(
    r"\u5e7f\u897f|\u6842\u6797|\u9ad8\u8003|gx2027|gxeea|jyt\.gxzf|scnu\.edu|"
    r"pages\.dev|vphys\.com|github\.com|freesound\.org|creativecommons\.org|"
    r"\u4eba\u6559\u7248|\u6559\u79d1\u7248|\u9c81\u79d1\u7248|\u7ca4\u6559\u7248|\u6caa\u79d1\u7248",
    re.I,
)

# Pure offline zero-external-link credits module (replaces outbound <a> tags with plain-text attribution)
OFFLINE_CREDITS_JS = r'''modules["credits.js"]=(()=>{
const recordings=[
  ['Small_Flashlight_Click_on_01.wav','Rudmer_Rotteveel','Knob detents & mechanical clicks'],
  ['Light Switch On Off.flac','qubodup','Switch toggling & relay contacts'],
  ['water drop','florianreichelt','Liquid droplet impact'],
  ['Copper and Metal pieces dropping on hardwood surface','Rvgerxini','Metal apparatus contact'],
  ['Marbles_Rolling on wooden floor 2.wav','KaleidacousticsAudio','Sphere rolling & collision']
];
const designReferences=[
  {name:'Ray Optics Simulation',author:'Ray Optics Simulation Contributors',license:'Apache-2.0',
   lesson:'Spatial irradiance binning across a finite detector window inspired PhysLab\'s double-slit intensity sampling.'},
  {name:'myPhysicsLab',author:'Erik Neumann',license:'Apache-2.0',
   lesson:'Aligned energy bar charts informed PhysLab\'s unified kinetic/potential energy scale with adjustable zero-level.'},
  {name:'CircuitJS1',author:'Paul Falstad & Iain Sharp',license:'GPL-2.0-or-later (pedagogical study only; zero code copied)',
   lesson:'Time-windowed electrical threshold scopes informed PhysLab\'s light-sensor comparator & relay waveform view.'},
  {name:'Lab · MD2D',author:'Concord Consortium',license:'MIT',
   lesson:'Wall-collision impulse accounting informed PhysLab\'s kinetic-theory gas pressure observer.'}
];
function mountCredits(root){
  const doc=root.ownerDocument;
  const el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
  const card=title=>{const a=el('article');a.className='card credit-card';a.append(el('h2',title));return a;};

  const copyright=card('Copyright & License');
  copyright.append(
    el('h3','Original Work & License'),
    el('p','© 2026 PhysLab · Interactive 3D Physics Laboratory (MIT License). All 31 interactive 3D apparatuses, 19 conceptual rigs, real-time physics solvers, WebGL1 GGX PBR renderer, studio renders, and user interface are independently built for offline classroom teaching and inquiry.'),
    el('h3','Pure Offline Zero-External-Link Edition'),
    el('p','This standalone single-file HTML operates 100% offline with zero external network requests, zero tracking scripts, zero accounts, and zero advertisements. All physics simulations are computed in real time from underlying physical equations rather than pre-rendered animations.')
  );

  const own=card('3D Modeling & Rendering');
  own.append(
    el('p','All 31 laboratory apparatuses and 19 conceptual visualization rigs were modeled in Blender and packed into lossless LZ4 geometry blocks with real-time WebGL1 PBR rendering and 2D CPU fallback.')
  );

  const sound=card('Field Recordings (CC0 1.0)');
  sound.append(el('p','Five CC0 1.0 public-domain field recordings (trimmed into seven 22.05 kHz mono PCM samples) provide tactile apparatus clicks; all remaining audio is synthesized procedurally via Web Audio.'));
  const ul=el('ul');
  for(const [title,author,use] of recordings){
    ul.append(el('li',title+' · '+author+' · '+use+' · CC0 1.0 Public Domain'));
  }
  sound.append(ul);

  const research=card('Open-Source Pedagogy References');
  research.append(el('p','Pedagogical visualization concepts were studied from the following open-source projects (offline plain-text attribution; zero external links, zero third-party code copied):'));
  for(const item of designReferences){
    research.append(el('h3',item.name),el('p',item.lesson),el('p',item.author+' · '+item.license));
  }

  root.replaceChildren(copyright,own,research,sound);
  const print=doc.getElementById('creditsPrint');
  if(print)print.onclick=()=>doc.defaultView.print();
}
return {mountCredits};
})();
'''

# Neutralize textbook book-sequence tags into national curriculum discipline modules
COURSE_NEUTRAL_MAP = [
    ("'Required Physics I'", "'High School Physics · Mechanics'"),
    ('"Required Physics I"', '"High School Physics · Mechanics"'),
    ("'Required Physics II'", "'High School Physics · Energy & Motion'"),
    ('"Required Physics II"', '"High School Physics · Energy & Motion"'),
    ("'Required Physics III'", "'High School Physics · Electricity'"),
    ('"Required Physics III"', '"High School Physics · Electricity"'),
    ("'Elective Physics I'", "'High School Physics · Waves & Optics'"),
    ('"Elective Physics I"', '"High School Physics · Waves & Optics"'),
    ("'Elective Physics II'", "'High School Physics · Electromagnetism'"),
    ('"Elective Physics II"', '"High School Physics · Electromagnetism"'),
    ("'Elective Physics III'", "'High School Physics · Thermal & Modern'"),
    ('"Elective Physics III"', '"High School Physics · Thermal & Modern"'),
    ("'Elective I'", "'High School Physics · Waves & Optics'"),
    ("'Elective II'", "'High School Physics · Electromagnetism'"),
    ("'Elective III'", "'High School Physics · Thermal & Modern'"),
]


def neutralize_module_source(name: str, src: str) -> str:
    if name == "credits.js":
        return OFFLINE_CREDITS_JS
    out = src
    for old, new in COURSE_NEUTRAL_MAP:
        if old in out:
            out = out.replace(old, new)
    # Strip any remaining external URLs except SVG XML namespace
    out = re.sub(r"https?://(?!www\.w3\.org/2000/svg)[^\s\"'<>`)]+", "", out)
    return out


def build_hsy_offline() -> pathlib.Path:
    DELIVERY_DIR.mkdir(parents=True, exist_ok=True)
    STAGE_DIR.mkdir(parents=True, exist_ok=True)

    man = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))
    head = (SRC / "prefix_head.html").read_text(encoding="utf-8")
    css0 = base_build.compact_css(base_build.strip_exam_css((SRC / "styles/style_0.css").read_text(encoding="utf-8")))
    css1 = base_build.compact_css((SRC / "styles/style_1.css").read_text(encoding="utf-8"))
    suffix = (SRC / "suffix.part").read_text(encoding="utf-8")
    assets_text = ASSETS.read_text(encoding="utf-8")

    # Neutralize any course label in prefix_head.html & remove external-link mentions
    head = head.replace("Elective Physics I", "High School Physics · Mechanics")
    head = head.replace(
        "Only external reference links on the Credits page require internet access.",
        "Pure offline zero-external-link edition: zero external requests required.",
    )

    # Load all 7 i18n packs and ensure HSY neutralized English keys are mapped cleanly in zh.json
    zh_extra_course_map = {
        "High School Physics · Mechanics": "高中物理新课标 · 力学",
        "High School Physics · Energy & Motion": "高中物理新课标 · 运动与能量",
        "High School Physics · Electricity": "高中物理新课标 · 恒定电流与电场",
        "High School Physics · Waves & Optics": "高中物理新课标 · 振动波动与光学",
        "High School Physics · Electromagnetism": "高中物理新课标 · 电磁感应",
        "High School Physics · Thermal & Modern": "高中物理新课标 · 热学与近代物理",
        "Pure Offline Zero-External-Link Edition": "纯离线零外链版本",
        "This standalone single-file HTML operates 100% offline with zero external network requests, zero tracking scripts, zero accounts, and zero advertisements. All physics simulations are computed in real time from underlying physical equations rather than pre-rendered animations.": "本单文件离线版 100% 断网运行，零外部网络请求、零统计脚本、零账号门槛、零广告。全部物理实验均由底层物理方程实时数值求解，并非预制动画。",
        "Pure offline zero-external-link edition: zero external requests required.": "纯离线零外链版本：无需任何外部网络请求，教室断网即可完整运行。",
        "All 31 laboratory apparatuses and 19 conceptual visualization rigs were modeled in Blender and packed into lossless LZ4 geometry blocks with real-time WebGL1 PBR rendering and 2D CPU fallback.": "全部 31 套交互实验装置与 19 套三维概念教具均采用 Blender 建模并封装为无损 LZ4 几何数据，支持 WebGL1 PBR 实时渲染与 2D CPU 自动回退。",
        "Five CC0 1.0 public-domain field recordings (trimmed into seven 22.05 kHz mono PCM samples) provide tactile apparatus clicks; all remaining audio is synthesized procedurally via Web Audio.": "内置五份 CC0 1.0 公共领域器材录音（剪辑为七段 22.05 kHz 单声道采样）用于旋钮与开关触感反馈，其余音效均由 Web Audio 实时合成。",
        "Pedagogical visualization concepts were studied from the following open-source projects (offline plain-text attribution; zero external links, zero third-party code copied):": "部分教学图示思路参考了以下开源物理教育项目（纯离线文本致谢，无任何外部跳转链接，未拷贝任何第三方代码）：",
        "© 2026 PhysLab · Interactive 3D Physics Laboratory (MIT License). All 31 interactive 3D apparatuses, 19 conceptual rigs, real-time physics solvers, WebGL1 GGX PBR renderer, studio renders, and user interface are independently built for offline classroom teaching and inquiry.": "© 2026 PhysLab · 交互式 3D 物理实验室（MIT 开源许可）。全部 31 套交互三维实验装置、19 套三维概念教具、实时物理求解器、WebGL1 GGX PBR 渲染器、棚拍参考图与交互界面均独立构建，供一线课堂离线演示与探究使用。",
    }

    i18n_blocks: list[str] = []
    for lang in I18N_LANGS:
        data = json.loads((I18N_DIR / f"{lang}.json").read_text(encoding="utf-8"))
        if lang == "zh":
            data["strings"].update(zh_extra_course_map)
        # Strip any forbidden URL/domain tokens inside i18n strings just in case
        cleaned_strings = {}
        for k, v in data["strings"].items():
            if FORBIDDEN_DELIVERY_RX.search(k) or FORBIDDEN_DELIVERY_RX.search(v):
                continue
            cleaned_strings[k] = v
        data["strings"] = cleaned_strings
        compact = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        assert not FORBIDDEN_DELIVERY_RX.search(compact), f"Forbidden term in {lang}"
        i18n_blocks.append(
            f'<script type="application/json" id="physlab-i18n-{lang}">'
            + re.sub(r"</script", r"<\\/script", compact, flags=re.I)
            + "</script>"
        )

    js_chunks = [
        neutralize_module_source(name, (SRC / "modules" / name).read_text(encoding="utf-8"))
        for name in man["modules"]
    ]
    raw_js = '(()=>{\n"use strict";\nconst modules=Object.create(null);\n' + "".join(js_chunks) + "\n})();\n"
    final_js = raw_js
    esbuild = shutil.which("esbuild")
    if esbuild:
        m = subprocess.run([esbuild, "--loader=js", "--minify", "--target=es2020"], input=raw_js, text=True, capture_output=True)
        if m.returncode == 0 and m.stdout.strip():
            final_js = m.stdout.strip()
    final_js = re.sub(r"</script", r"<\\/script", final_js, flags=re.I)

    assembled_head = (
        head.replace("__STYLE_SLOT_0__", css0, 1)
            .replace("__STYLE_SLOT_1__", css1, 1)
            .replace("__ASSET_META__", "", 1)
    )
    pre_html = assembled_head + assets_text + "\n" + "\n".join(i18n_blocks) + "\n<script>" + final_js + "</script>\n" + suffix

    script_hashes = base_build.executable_script_hashes(pre_html)
    assert len(script_hashes) == 2, f"Expected 2 executable scripts, found {len(script_hashes)}"
    hash_list = " ".join(script_hashes)
    meta_csp = (
        f"default-src 'none'; script-src {hash_list}; style-src 'unsafe-inline'; "
        "img-src data: blob:; font-src 'none'; media-src data: blob:; "
        "connect-src 'none'; object-src 'none'; base-uri 'none'"
    )
    full_html = pre_html.replace("__META_CSP__", meta_csp, 1)

    # Strict audit gates on the final delivery HTML
    assert full_html.count("<script") == full_html.count("</script>"), "Unbalanced <script> tags!"
    assert base_build.executable_script_hashes(full_html) == script_hashes, "CSP hash drift!"
    # Check ZERO external HTTP/HTTPS URLs anywhere (excluding SVG XML namespace)
    ext_urls = [u for u in re.findall(r"https?://[^\s\"'<>`)]+", full_html) if u != "http://www.w3.org/2000/svg"]
    assert not ext_urls, f"External URLs leaked: {ext_urls[:10]}"
    forb = FORBIDDEN_DELIVERY_RX.findall(full_html)
    assert not forb, f"Forbidden terms leaked: {set(forb)}"

    out_html = STAGE_DIR / "PhysLab离线版（双击浏览器打开）.html"
    out_html.write_text(full_html, encoding="utf-8")
    raw = out_html.read_bytes()
    print(f"HSY_OFFLINE_BUILD_OK: {out_html}")
    print(f"  Size: {len(raw):,} B ({len(raw)/1048576:.2f} MiB) | SHA-256: {hashlib.sha256(raw).hexdigest()[:16]}...")
    print(f"  External URLs (excl. SVG ns): 0 | Forbidden regional/textbook/domain terms: 0")
    print(f"  CSP Meta: connect-src 'none' | script-src {hash_list}")
    return out_html


if __name__ == "__main__":
    build_hsy_offline()
