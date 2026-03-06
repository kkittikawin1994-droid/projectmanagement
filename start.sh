#!/bin/zsh

cd "/Users/kittikawin/Downloads/project mangement" || exit 1
echo "Serving Project Activity Tracker at http://localhost:4173"
python3 -m http.server 4173
