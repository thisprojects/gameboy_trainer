import { useEffect, useId, useRef } from 'react'
import { WIDTH, HEIGHT } from '../sm83/ppu.js'

// The four shades of the original Game Boy's green-grey screen, lightest first.
const SHADES = [[155, 188, 15], [139, 172, 15], [48, 98, 48], [15, 56, 15]]

// Draws a finished frame ({ on, pixels }) from renderFrame: 160 x 144 pixels, shown at twice the size.
export default function LcdScreen({ frame }) {
  const canvas = useRef(null)
  const descriptionId = useId() // several screens can be on the page at once, so the id must be unique
  useEffect(() => {
    const ctx = canvas.current?.getContext?.('2d')
    if (!ctx || !frame) return
    const image = ctx.createImageData(WIDTH, HEIGHT)
    for (let i = 0; i < frame.pixels.length; i++) {
      const [r, g, b] = frame.on ? SHADES[frame.pixels[i]] : SHADES[0]
      image.data.set([r, g, b, 255], i * 4)
    }
    ctx.putImageData(image, 0, 0)
  }, [frame])
  if (!frame) return null
  // a short text description for people who cannot see the picture
  let drawn = 0
  for (const p of frame.pixels) if (p) drawn++
  const description = frame.on
    ? `The Game Boy screen is on. ${drawn} of ${frame.pixels.length} pixels are in a darker shade than the lightest.`
    : 'The Game Boy screen is off, so it is blank.'
  return (
    <>
      <span id={descriptionId} className="sr-only">{description}</span>
    <canvas
      ref={canvas}
      width={WIDTH}
      height={HEIGHT}
      role="img"
      aria-describedby={descriptionId}
      aria-label={frame.on ? 'Game Boy screen' : 'Game Boy screen (the LCD is off)'}
      className="rounded border border-slate-600"
      style={{ width: WIDTH * 2, height: HEIGHT * 2, imageRendering: 'pixelated', maxWidth: '100%' }}
    />
    </>
  )
}
