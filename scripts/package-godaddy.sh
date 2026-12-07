#!/usr/bin/env bash
# Builds the two upload files for GoDaddy:
#   vipin-app.zip    → Node.js app (website + API)   [GoDaddy → Node.js Apps → Upload a zip]
#   vipin-videos.zip → full-length videos            [cPanel → File Manager → public_html/vipin-videos/]
set -euo pipefail
cd "$(dirname "$0")/.."

npm run build
rm -rf .pkg vipin-app.zip vipin-videos.zip
mkdir -p .pkg/app/public .pkg/videos

cp server/app.js server/package.json server/package-lock.json .pkg/app/
cp -r dist/. .pkg/app/public/
# keep posters + short previews in the app, move full videos out
find .pkg/app/public/videos -name '*.mp4' ! -name '*-preview.mp4' -exec mv {} .pkg/videos/ \;

(cd .pkg/app && zip -qr ../../vipin-app.zip .)
(cd .pkg/videos && zip -q0r ../../vipin-videos.zip .)
rm -rf .pkg
ls -lh vipin-app.zip vipin-videos.zip
