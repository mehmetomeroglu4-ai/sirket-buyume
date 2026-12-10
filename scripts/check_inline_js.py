#!/usr/bin/env python3
"""Extract and syntax-check the inline browser JavaScript in template.html."""
import re
import subprocess
from pathlib import Path

html = Path("template.html").read_text(encoding="utf-8")
scripts = re.findall(r"<script\\b[^>]*>(.*?)</script>", html, flags=re.S | re.I)
if not scripts:
    raise SystemExit("No inline script found in template.html")
Path("/tmp/company-growth-inline.js").write_text("\\n".join(scripts), encoding="utf-8")
subprocess.run(["node", "--check", "/tmp/company-growth-inline.js"], check=True)
print("Inline JavaScript syntax: OK")
