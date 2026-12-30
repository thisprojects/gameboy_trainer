// The reminder box about printing and the editor, shared by the lesson and challenge panes.
export default function ConsolePorts() {
  return (
    <section aria-label="Printing" className="rounded bg-slate-800 p-3 text-xs text-slate-300">
      <h3 className="mb-1 font-semibold text-slate-200">Printing</h3>
      <code className="block">CALL putc            prints the character in A</code>
      <code className="block">LD A,10 / CALL putc   prints a newline</code>
      <code className="block">ADD A,"0"            turns 0-9 into a digit</code>
      <p className="mt-1">putc is the serial-port routine in the starter code (it overwrites A). Copy it from any printing lesson.</p>
      <p className="mt-1">End your program with HALT. Ctrl/Cmd+Enter runs it.</p>
      <p className="mt-1">Tab adds space inside the editor; press Esc, then Tab, to move focus out of it.</p>
      <p className="mt-1">Numbers: 42, $2A, 0x2A, %101010. Text: 'A' for one character, "text" in DB.</p>
    </section>
  )
}
