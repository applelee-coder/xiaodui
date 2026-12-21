// Build the macOS icon family with a shared rounded tile and optical inset.
// Keep the approved source artwork untouched in icons/AppIcon.png.
import Foundation
import CoreGraphics
import ImageIO
let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let input = root.appendingPathComponent("icons/AppIcon.png")
let output = root.appendingPathComponent("Build/MacTile.png")
guard let source = CGImageSourceCreateWithURL(input as CFURL,nil),
      let artwork = CGImageSourceCreateImageAtIndex(source,0,nil),
      let space = CGColorSpace(name:CGColorSpace.sRGB),
      let ctx = CGContext(data:nil,width:1024,height:1024,bitsPerComponent:8,bytesPerRow:0,space:space,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)
      else {fatalError("Missing app icon resource")}
ctx.interpolationQuality = .high
ctx.setShouldAntialias(true)
ctx.clear(CGRect(x:0,y:0,width:1024,height:1024))
let frame = CGRect(x:100,y:100,width:824,height:824)
let clip = CGPath(roundedRect:frame,cornerWidth:185,cornerHeight:185,transform:nil)
ctx.addPath(clip)
ctx.clip()
ctx.draw(artwork,in:CGRect(x:-17,y:-3,width:1024,height:1024))
guard let rendered = ctx.makeImage(),
      let dest = CGImageDestinationCreateWithURL(output as CFURL, "public.png" as CFString,1,nil)
      else {fatalError("Cannot generate Mac tile resource")}
CGImageDestinationAddImage(dest,rendered,nil)
precondition(CGImageDestinationFinalize(dest))
