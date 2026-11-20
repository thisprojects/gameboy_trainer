import { useCallback, useEffect, useRef, useState } from 'react'
import { assemble } from '../sm83/assembler.js'
import { Machine, TICKS_PER_FRAME } from '../sm83/machine.js'
import { renderFrame } from '../sm83/ppu.js'

// Live mode for the sandbox: the program runs in real time, one screen frame at a time, so animation, the vertical-blank
// interrupt and the joypad all work, and it can be paused and stepped one instruction at a time.
// status: 'idle' (nothing running), 'playing', 'paused', 'ended' (the program reached HALT or STOP) or 'error'.
const copy = (frame) => ({ on: frame.on, pixels: frame.pixels.slice() })

export function useLive() {
  const [live, setLive] = useState({ status: 'idle' })
  const machine = useRef(null)
  const frameRequest = useRef(0)
  const held = useRef(new Set())

  const publish = useCallback((status, instant, extra = {}) => {
    const m = machine.current
    // while playing, show the last finished frame; when stopped, show the picture memory describes right now
    const frame = copy(instant ? renderFrame(m.memory) : m.currentFrame())
    setLive({ status, frame, registers: m.getRegisters(), output: m.output, ticks: m.clock, ...extra })
  }, [])

  const stopLoop = useCallback(() => cancelAnimationFrame(frameRequest.current), [])

  const create = useCallback((code) => {
    const program = assemble(code)
    const m = new Machine()
    m.load(program)
    m.setButtons([...held.current])
    machine.current = m
  }, [])

  const start = useCallback((code) => {
    if (!machine.current || live.status === 'ended' || live.status === 'error') {
      try { create(code) } catch (err) { setLive({ status: 'error', error: err.message }); return false }
    }
    return true
  }, [create, live.status])

  const play = useCallback((code) => {
    if (!start(code)) return
    stopLoop()
    // one pass of the loop runs the machine for one screen frame, then asks for the next
    const frame = () => {
      const m = machine.current
      try {
        const result = m.run(100000, m.clock + TICKS_PER_FRAME)
        if (result.halted) return publish('ended', true)
        publish('playing', false)
        frameRequest.current = requestAnimationFrame(frame)
      } catch (err) {
        publish('error', true, { error: err.message })
      }
    }
    frameRequest.current = requestAnimationFrame(frame)
    setLive((l) => ({ ...l, status: 'playing', error: undefined }))
  }, [publish, start, stopLoop])

  const pause = useCallback(() => {
    stopLoop()
    if (machine.current) publish('paused', true)
  }, [publish, stopLoop])

  const step = useCallback((code) => {
    stopLoop()
    if (!start(code)) return
    try {
      const result = machine.current.run(1)
      publish(result.halted ? 'ended' : 'paused', true)
    } catch (err) {
      publish('error', true, { error: err.message })
    }
  }, [publish, start, stopLoop])

  const reset = useCallback(() => {
    stopLoop()
    machine.current = null
    setLive({ status: 'idle' })
  }, [stopLoop])

  // Press or release a button, by the names the lessons use (A, B, SELECT, START, UP, DOWN, LEFT, RIGHT).
  const hold = useCallback((name, down) => {
    if (down) held.current.add(name)
    else held.current.delete(name)
    machine.current?.setButtons([...held.current])
  }, [])

  useEffect(() => () => cancelAnimationFrame(frameRequest.current), [])

  return { live, play, pause, step, reset, hold }
}
