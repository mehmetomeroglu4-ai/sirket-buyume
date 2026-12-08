#!/usr/bin/env bash
# Test sürümü: Earnings sekmesini SEC EDGAR ile üretir, sec-test/ klasörüne yazar
# ve geliştirme dalına gönderir. Canlı siteyi (docs/) ve main dalını DEĞİŞTİRMEZ.
set -euo pipefail
python update_data.py --tabs earnings --sec on --out sec-test
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add sec-test
if ! git diff --cached --quiet; then
  git commit -m "SEC test surumu uretildi (sec-test/)"
  git push origin "HEAD:${GITHUB_TEST_BRANCH:-sec-edgar-gelistirme}"
else
  echo "sec-test klasorunde degisiklik yok."
fi
