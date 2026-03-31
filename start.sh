#!/bin/bash
export PORT="${PORT:-8089}"
python3 -m http.server "$PORT"
