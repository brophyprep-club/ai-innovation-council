#!/bin/sh
# edit.sh: the whole video edit. Written by Claude. Three Blender shots -> one 6.75 s cut.
F=font.ttf
ffmpeg -y -loglevel error \
  -framerate 24 -i r/shots/a_%03d.png -framerate 24 -i r/shots/b_%03d.png -framerate 24 -i r/shots/c_%03d.png \
  -filter_complex "
    [0:v][1:v][2:v]concat=n=3:v=1:a=0,
    eq=contrast=1.07:saturation=1.14:gamma_r=1.03:gamma_b=0.97,
    vignette=PI/5.5,
    drawtext=fontfile=$F:text='Desert House No. 1':fontcolor=0xEFE9DD:fontsize=62:x=64:y=h-170:alpha='clip((t-0.35)*3\,0\,1)*clip((2.1-t)*3\,0\,1)',
    drawtext=fontfile=$F:text='modelled\, lit and filmed by an AI agent':fontcolor=0xEFE9DD:fontsize=28:x=66:y=h-96:alpha='clip((t-0.6)*3\,0\,1)*clip((2.1-t)*3\,0\,1)',
    drawtext=fontfile=$F:text='0 cameras. 264 lines of Python.':fontcolor=0xEFE9DD:fontsize=50:x=(w-text_w)/2:y=h-150:alpha='clip((t-4.85)*3\,0\,1)*clip((6.55-t)*3\,0\,1)',
    format=yuv420p" \
  -c:v libx264 -crf 22 -preset slow -movflags +faststart -an ../ai-innovation-council/img/cut.mp4
