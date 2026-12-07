#!/bin/sh
# raw/sN.glb -> opt/sN.glb: weld, simplify to ~50%, meshopt compression
G=${G:-tools_node/node_modules/.bin/gltf-transform}
for f in raw/s*.glb; do
  n=$(basename $f)
  $G weld $f /tmp/w_$n >/dev/null && $G simplify /tmp/w_$n /tmp/s_$n --ratio 0.5 --error 0.0005 >/dev/null && $G meshopt /tmp/s_$n opt/$n --level medium >/dev/null && echo "$n $(du -h opt/$n | cut -f1)"
done
