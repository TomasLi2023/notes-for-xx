"""Rebuild the tiny, self-hosted WOFF2 subsets from the source text.

Run: python tools/build-fonts.py
Source faces:
  - Smiley Sans (OFL-1.1), https://github.com/atelier-anchor/smiley-sans
  - Noto Sans SC / Noto Serif SC (OFL-1.1), installed variable faces on Windows
  - DM Mono (OFL-1.1), from @fontsource/dm-mono
"""
from __future__ import annotations

import shutil
import string
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "assets" / "fonts"
SRC = ROOT / "tools" / "font-src"
OUT.mkdir(parents=True, exist_ok=True)


def used_text() -> str:
    chars = set(string.printable)
    chars.update("，。！？、；：…—·「」『』（）《》【】“”‘’￥→←↑↓×÷≤≥℃")
    scan = [ROOT / "index.html", *(ROOT / "src").rglob("*.js"), *(ROOT / "src").rglob("*.css"), *(ROOT / "src").rglob("*.html")]
    for path in scan:
        if not path.exists():
            continue
        for ch in path.read_text(encoding="utf-8"):
            code = ord(ch)
            if code > 127 and (0x3000 <= code <= 0x30FF or 0x4E00 <= code <= 0x9FFF or 0xFF00 <= code <= 0xFFEF or 0x2000 <= code <= 0x2BFF):
                chars.add(ch)
    # Characters that may be assembled dynamically by scene copy.
    chars.update("一二三四五六七八九十百千万壹贰叁肆伍陆柒捌玖拾零年月日时分秒")
    return "".join(sorted(chars))


def subset(font: Path, out: Path, text_file: Path) -> None:
    if not font.exists():
        raise SystemExit(f"missing source font: {font}")
    cmd = [
        sys.executable, "-m", "fontTools.subset", str(font),
        f"--text-file={text_file}",
        f"--output-file={out}",
        "--flavor=woff2",
        "--layout-features=*",
        "--name-IDs=*",
        "--no-hinting",
        "--desubroutinize",
        "--drop-tables+=DSIG",
    ]
    subprocess.run(cmd, check=True)
    print(f"{out.name}: {out.stat().st_size:,} bytes")


def main() -> None:
    text = used_text()
    tmp = ROOT / "tools" / "font-src" / "charset.txt"
    tmp.write_text(text, encoding="utf-8")
    print(f"charset: {len(text)} code points")
    subset(SRC / "smiley" / "SmileySans-Oblique.ttf", OUT / "smiley-sans.woff2", tmp)
    subset(Path(r"C:\Windows\Fonts\NotoSansSC-VF.ttf"), OUT / "noto-sans-sc.woff2", tmp)
    subset(Path(r"C:\Windows\Fonts\NotoSerifSC-VF.ttf"), OUT / "noto-serif-sc.woff2", tmp)
    dm = ROOT / "node_modules" / "@fontsource" / "dm-mono" / "files" / "dm-mono-latin-400-normal.woff2"
    shutil.copyfile(dm, OUT / "dm-mono.woff2")
    print(f"dm-mono.woff2: {(OUT / 'dm-mono.woff2').stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
