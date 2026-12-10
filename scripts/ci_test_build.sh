#!/usr/bin/env bash
# Test sürümü: Earnings sekmesini SEC EDGAR ile üretir, sec-test/ klasörüne yazar
# ve geliştirme dalına gönderir. Canlı siteyi (docs/) ve main dalını DEĞİŞTİRMEZ.
set -euo pipefail

target_branch="${GITHUB_TEST_BRANCH:-sec-edgar-gelistirme}"

python update_data.py --tabs earnings --sec on --out sec-test
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add sec-test

if ! git diff --cached --quiet; then
  git commit -m "SEC test surumu uretildi (sec-test/)"

  # Veri güncelleme workflow'u bu derleme sırasında aynı dala commit atmış olabilir.
  # Test çıktısını güncel uzak dalın üzerine alarak non-fast-forward push hatasını önle.
  git fetch origin "$target_branch"
  git rebase FETCH_HEAD
  git push origin "HEAD:$target_branch"
else
  echo "sec-test klasorunde degisiklik yok."
fi
