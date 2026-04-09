#!/usr/bin/env python3
"""
藤優真.psd などのレイヤー階層をテキストに出す（Live2D Cubism 用の分割チェック用）。
依存: pip install psd-tools
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path


def walk(layer, depth: int = 0) -> list[str]:
    lines: list[str] = []
    ind = "  " * depth
    vis = "" if getattr(layer, "visible", True) else " [hidden]"
    kind = getattr(layer, "kind", type(layer).__name__)
    name = getattr(layer, "name", "?")
    lines.append(f"{ind}{name} ({kind}){vis}")
    if getattr(layer, "is_group", lambda: False)():
        for child in layer:
            lines.extend(walk(child, depth + 1))
    return lines


def main() -> int:
    p = argparse.ArgumentParser(description="PSD レイヤー一覧を出力")
    p.add_argument("psd", type=Path, help="PSD ファイルパス")
    p.add_argument(
        "-o",
        "--output",
        type=Path,
        default=None,
        help="出力ファイル（未指定なら標準出力）",
    )
    args = p.parse_args()

    try:
        from psd_tools import PSDImage
    except ImportError:
        print("psd-tools が必要です: py -3 -m pip install psd-tools", file=sys.stderr)
        return 1

    if not args.psd.is_file():
        print(f"ファイルが見つかりません: {args.psd}", file=sys.stderr)
        return 1

    psd = PSDImage.open(args.psd)
    out_lines: list[str] = [
        f"# Source: {args.psd.name}",
        f"# Size: {psd.width} x {psd.height} px",
        "",
    ]
    for layer in psd:
        out_lines.extend(walk(layer, 0))

    text = "\n".join(out_lines) + "\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(text, encoding="utf-8")
        print(f"Wrote {args.output} ({len(out_lines)} lines)", file=sys.stderr)
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
