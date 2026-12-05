#!/bin/zsh
# Xcode Cloud runs this after cloning the repo. Pods and node_modules aren't committed, so install them here.
set -euo pipefail

cd "$CI_PRIMARY_REPOSITORY_PATH"

brew install node@22 cocoapods
brew link --overwrite node@22

# The app reads its server address from .env, which isn't committed. Use the values from .env.example.
cp .env.example .env

if [ -f package-lock.json ]; then npm ci; else npm install; fi

cd ios
pod install

# Xcode's script phases find node through this file.
echo "export NODE_BINARY=$(command -v node)" > .xcode.env.local
