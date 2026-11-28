#!/bin/sh
cd "$(dirname "$0")" && chromium --headless --no-sandbox --no-pdf-header-footer --print-to-pdf=Munshi-pitch-deck.pdf "file://$PWD/deck.html"
