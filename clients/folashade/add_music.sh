#!/usr/bin/env bash
# Mix a music track under a Folashade Reel: fade in/out, -14 LUFS-ish, trimmed to the video.
# Usage: ./add_music.sh <reel.mp4> <track.mp3> [start_seconds_in_track]
# Writes <reel>-music.mp4 (full quality) and <reel>-music-web.mp4 (< 7 MB, for Drive/Airtable).
set -euo pipefail
V="$1"; A="$2"; SS="${3:-0}"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
FO=$(python3 -c "print(max(0,$D-1.5))")
OUT="${V%.mp4}-music.mp4"
ffmpeg -v error -y -i "$V" -ss "$SS" -i "$A" -filter_complex \
  "[1:a]atrim=0:$D,asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=$FO:d=1.5,loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
ffmpeg -v error -y -i "$OUT" -c:v libx264 -preset slow -b:v 2000k -maxrate 2400k -bufsize 4800k \
  -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "${OUT%.mp4}-web.mp4"
ls -la "$OUT" "${OUT%.mp4}-web.mp4"
