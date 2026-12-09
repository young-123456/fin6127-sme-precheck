#!/usr/bin/env python3
"""
将 index.html 与 src/products.js、src/rules.js 打包为单文件完全离线演示版 dist/demo_offline.html
运行方式：python scripts/build_offline.py
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
index_html = (ROOT / "index.html").read_text(encoding="utf-8")
products_js = (ROOT / "src" / "products.js").read_text(encoding="utf-8")
rules_js = (ROOT / "src" / "rules.js").read_text(encoding="utf-8")

target = '<script src="src/products.js"></script>\n<script src="src/rules.js"></script>'
replacement = f"<script>\n{products_js}\n</script>\n<script>\n{rules_js}\n</script>"

assert target in index_html, "index.html 中未找到预期的脚本引用标签"
offline_html = index_html.replace(target, replacement, 1)

dist_dir = ROOT / "dist"
dist_dir.mkdir(exist_ok=True)
out_path = dist_dir / "demo_offline.html"
out_path.write_text(offline_html, encoding="utf-8")
print(f"Built offline bundle: {out_path} ({len(offline_html)} chars)")
