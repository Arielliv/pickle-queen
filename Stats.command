#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:$HOME/.local/share/fnm/aliases/default/bin:$PATH"
npm run stats
open "$HOME/Library/Application Support/Pickle Queen/reports/index.html"
