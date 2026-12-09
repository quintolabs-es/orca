import AppKit
// Usage: swift add-fork-badge.swift <in.png> <out.png>
// Draws the Quintolabs red dot (#e53935) in the tile's top-left corner so the fork is told apart from Orca.
// Coordinates assume the Icon Composer tile with its safe-area inset (sizes 128 px and up).
let args = CommandLine.arguments
guard let image = NSImage(contentsOfFile: args[1]),
      let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else { exit(1) }
let w = cg.width, h = cg.height
let s = CGFloat(w) / 1024
let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
// Center in Core Graphics coordinates (origin bottom-left); top-left of the tile.
let center = CGPoint(x: 250 * s, y: CGFloat(h) - 250 * s)
let r: CGFloat = 62 * s
let space = CGColorSpace(name: CGColorSpace.sRGB)!
ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -4 * s), blur: 10 * s,
              color: CGColor(srgbRed: 0, green: 0, blue: 0, alpha: 0.45))
ctx.setFillColor(CGColor(srgbRed: 0.898, green: 0.224, blue: 0.208, alpha: 1)) // #e53935
ctx.fillEllipse(in: CGRect(x: center.x - r, y: center.y - r, width: 2 * r, height: 2 * r))
ctx.restoreGState()
// Gloss: lighter top-left, darker bottom-right, like the Quintolabs dot.
ctx.saveGState()
ctx.addEllipse(in: CGRect(x: center.x - r, y: center.y - r, width: 2 * r, height: 2 * r))
ctx.clip()
let gradient = CGGradient(colorsSpace: space, colors: [
  CGColor(srgbRed: 1, green: 0.45, blue: 0.42, alpha: 1),
  CGColor(srgbRed: 0.898, green: 0.224, blue: 0.208, alpha: 1),
  CGColor(srgbRed: 0.72, green: 0.12, blue: 0.11, alpha: 1)
] as CFArray, locations: [0, 0.55, 1])!
ctx.drawRadialGradient(gradient, startCenter: CGPoint(x: center.x - r * 0.35, y: center.y + r * 0.35),
                       startRadius: 0, endCenter: center, endRadius: r * 1.05, options: [])
ctx.restoreGState()
let out = NSBitmapImageRep(cgImage: ctx.makeImage()!)
try! out.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: args[2]))
