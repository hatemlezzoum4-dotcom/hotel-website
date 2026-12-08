#!/usr/bin/env bash
# After `npm run build`, assembles a self-contained deployable folder in .next/standalone
# (server.js + node_modules subset + static assets + public/). Upload that folder to Hostinger.
set -euo pipefail
cd "$(dirname "$0")/.."
cp -r public .next/standalone/ 2>/dev/null || true
mkdir -p .next/standalone/.next
# Drop runtime data cached by a previous run of this folder (it may come from another configuration).
rm -rf .next/standalone/.next/cache/fetch-cache
cp -r .next/static .next/standalone/.next/
cp ecosystem.config.cjs .next/standalone/ 2>/dev/null || true
echo "Standalone bundle ready in .next/standalone (start with: node server.js)"
