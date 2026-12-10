#!/usr/bin/env python3
"""Extract and syntax-check the inline browser JavaScript in template.html."""
import subprocess
from pathlib import Path

html = Path("template.html").read_text(encoding="utf-8")
start = html.find("<script>")
end = html.rfind("</script>")
if start < 0 or end <= start:
    raise SystemExit("Inline script tags not found in template.html")
script = html[start + len("<script>"):end]
Path("/tmp/company-growth-inline.js").write_text(script, encoding="utf-8")
subprocess.run(["node", "--check", "/tmp/company-growth-inline.js"], check=True)
print("Inline JavaScript syntax: OK")
