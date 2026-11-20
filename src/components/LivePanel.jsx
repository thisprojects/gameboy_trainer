import { hex as formatHex } from '../sm83/format.js'
import LcdScreen from './LcdScreen.jsx'
import Screen from './Screen.jsx'

const hex = (n, w) => formatHex(n, w, '$')
const flags = (f) => `${f & 0x80 ? 'Z' : '-'}${f & 0x40 ? 'N' : '-'}${f & 0x20 ? 'H' : '-'}${f & 0x10 ? 'C' : '-'}`

// Keys that work while the controls have focus, in the style of an emulator.
const KEYS = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', z: 'A', Z: 'A', x: 'B', X: 'B', Enter: 'START', Backspace: 'SELECT' }

function PadButton({ name, label, onHold }) {
  const down = (e) => { e.preventDefault(); onHold(name, true) }
  const up = () => onHold(name, false)
  return (
    <button
      type="button"
      aria-label={`${label} button`}
      onPointerDown={down}
      onPointerUp={up}
      onPointerLeave={up}
      onPointerCancel={up}
      className="rounded border border-slate-600 bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-100 hover:bg-slate-700 active:bg-emerald-800"
    >
      {label}
    </button>
  )
}

// The live view of a running program: the screen, the joypad, the registers and the serial output.
export default function LivePanel({ live, onHold }) {
  const key = (down) => (e) => {
    const name = KEYS[e.key]
    if (!name) return
    e.preventDefault()
    onHold(name, down)
  }
  const r = live.registers
  return (
    <div className="space-y-2">
      <div role="group" aria-label="Game Boy controls" tabIndex={0} onKeyDown={key(true)} onKeyUp={key(false)} className="flex flex-wrap items-start gap-3 rounded outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
        {live.frame && <LcdScreen frame={live.frame} />}
        <div className="space-y-1">
          <p className="text-xs text-slate-400">Click here, then use the arrow keys, Z (A), X (B), Enter (Start) and Backspace (Select), or the buttons:</p>
          <div className="flex gap-1">
            <PadButton name="LEFT" label="Left" onHold={onHold} />
            <PadButton name="UP" label="Up" onHold={onHold} />
            <PadButton name="DOWN" label="Down" onHold={onHold} />
            <PadButton name="RIGHT" label="Right" onHold={onHold} />
          </div>
          <div className="flex gap-1">
            <PadButton name="B" label="B" onHold={onHold} />
            <PadButton name="A" label="A" onHold={onHold} />
            <PadButton name="SELECT" label="Select" onHold={onHold} />
            <PadButton name="START" label="Start" onHold={onHold} />
          </div>
        </div>
      </div>
      {live.status === 'error' && <p role="alert" className="font-mono text-sm text-red-300">{live.error}</p>}
      {live.status === 'ended' && <p className="text-sm text-slate-300">Finished (HALT or STOP). Press Play to start again.</p>}
      {r && (
        <table aria-label="CPU registers" className="font-mono text-xs text-slate-300">
          <tbody>
            <tr>
              <td className="pr-3">A={hex(r.A, 2)}</td><td className="pr-3">F={flags(r.F)}</td><td className="pr-3">BC={hex(r.BC, 4)}</td>
              <td className="pr-3">DE={hex(r.DE, 4)}</td><td className="pr-3">HL={hex(r.HL, 4)}</td><td className="pr-3">SP={hex(r.SP, 4)}</td><td>PC={hex(r.PC, 4)}</td>
            </tr>
          </tbody>
        </table>
      )}
      {live.output && <Screen output={live.output} />}
    </div>
  )
}
