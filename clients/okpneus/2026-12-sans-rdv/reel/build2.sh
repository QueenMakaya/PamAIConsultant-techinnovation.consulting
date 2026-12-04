set -e
R=raw; O=reel2; mkdir -p $O/seg
P="scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920"
# seg name clip start dur speed overlay vf
seg(){ n=$1; c=$2; ss=$3; d=$4; sp=$5; ov=$6; vf=$7
  src=$(python3 -c "print($d*$sp)")
  ffmpeg -v error -y -ss $ss -t $src -i $R/$c.mp4 -i $O/$ov.png -f lavfi -t $d -i anullsrc=r=44100:cl=stereo \
   -filter_complex "[0:v]setpts=PTS/$sp,$vf,fps=30,setsar=1[v];[v][1:v]overlay=0:0,format=yuv420p,trim=duration=$d[o];[0:a]atempo=$sp,volume=0.35,apad,atrim=duration=$d,afade=t=in:d=0.08,afade=t=out:st=$(python3 -c "print($d-0.1)"):d=0.1,aformat=sample_rates=44100:channel_layouts=stereo[a]" \
   -map "[o]" -map "[a]" -c:v libx264 -preset medium -crf 20 -c:a aac -b:a 128k $O/seg/$n.mp4; }
card(){ n=$1; img=$2; d=$3
  ffmpeg -v error -y -loop 1 -t $d -i $img -f lavfi -t $d -i anullsrc=r=44100:cl=stereo -vf "scale=1080:1920,fps=30,format=yuv420p,setsar=1" -c:v libx264 -preset medium -crf 20 -c:a aac -b:a 128k -shortest $O/seg/$n.mp4; }
card  01 reel/reel_intro.png 1.6
seg   02 c140011 0.0 1.6 1.0  sign    "$P"
seg   03 c135929 4.0 2.4 1.4  arrive  "$P"
seg   04 c135422 6.3 2.0 1.0  entre   "$P"
seg   05 c135422 8.6 1.8 1.0  entre   "$P"
seg   06 c152310 0.0 3.0 1.0  accueil "crop=608:1080:560:0,scale=1080:1920"
seg   07 c141810 0.0 2.4 1.0  auto    "$P"
seg   08 c141505 15.0 2.4 1.0 auto2   "$P"
seg   09 c141244 8.0 2.6 1.6  pneus   "$P"
seg   10 c141916 0.0 2.6 1.0  bays    "$P"
card  11 reel/reel_outro.png 3.2
ls $O/seg/*.mp4 | sed "s|^$O/seg/|file '|; s|$|'|" > $O/seg/list.txt
ffmpeg -v error -y -f concat -safe 0 -i $O/seg/list.txt -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart $O/OKPneus_reel_sans-rdv_long.mp4
ffprobe -v error -show_entries format=duration,size -of csv=p=0 $O/OKPneus_reel_sans-rdv_long.mp4
