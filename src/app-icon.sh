#!/bin/bash
set -eu
cd "$(dirname "$0")"
setdir="$PWD/Build/XiaoduiCloud.iconset"
mkdir -p "$setdir"
swiftc -target arm64-apple-macosx14.0 -module-cache-path "${HEGAO_CACHE:-$PWD/Build/Modules}" IconResources.swift -o Build/MakeIcons
Build/MakeIcons
for points in 16 32 128 256 512; do
  for multiplier in 1 2; do
    dimension=$((points * multiplier))
    suffix=""
    if [ "$multiplier" = 2 ]; then suffix="@2x"; fi
    sips -s format png -z "$dimension" "$dimension" Build/MacTile.png --out "$setdir/icon_${points}x${points}${suffix}.png" >/dev/null
  done
done
# Pack the PNG representations into a single Apple icon family.
node - <<'JS'
const fs=require('node:fs')
const sizes={'icp4':16,'ic11':32,'icp5':32,'ic12':64,'ic07':128,'ic13':256,'ic08':256,'ic14':512,'ic09':512,'ic10':1024}
function chunk(key,bytes) {
 const header=Buffer.alloc(8)
 header.write(key,0,4,'ascii')
 header.writeUInt32BE(bytes.length+8,4)
 return Buffer.concat([header,bytes])
}
const files=Object.entries(sizes).map(([key,px])=>{
 const retina=['ic11','ic12','ic13','ic14','ic10'].includes(key)
 const n=retina?px/2:px
 const file='Build/XiaoduiCloud.iconset/icon_'+n+'x'+n+(retina?'@2x':'')+'.png'
 const data=fs.readFileSync(file)
 if (data.readUInt32BE(16)!==px||data.readUInt32BE(20)!==px)throw Error(file)
 return chunk(key,data)
})
fs.writeFileSync('Build/XiaoduiCloud.icns',chunk('icns',Buffer.concat(files)))
JS
cp "$setdir/icon_128x128.png" icons/Brand.png
