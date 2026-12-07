// A listing that fits a narrow pane. A line too long for the box wraps instead of being cut off, and
// what wraps stays lined up under the comment (or indented past the instruction).
// Each line keeps its own newline, so the text copies out exactly as written.
function hang(line) {
  const comment = line.indexOf(';')
  return comment >= 0 ? comment + 2 : line.search(/\S|$/) + 4
}

export default function CodeBlock({ code }) {
  const lines = code.split('\n')
  return (
    <pre className="whitespace-pre-wrap break-words [container-type:inline-size] rounded bg-slate-950 p-2 font-mono text-xs leading-relaxed text-slate-200">
      {lines.map((line, i) => {
        // Cap the indent at a share of the box itself (cqw): the box can be far narrower than the window.
        // No percentages here: padding and text-indent resolve them against different widths, which would
        // move the whole line instead of only what wraps.
        const indent = `min(${hang(line)}ch, 35cqw)`
        return (
          <span key={i} className="block" style={{ paddingLeft: indent, textIndent: `calc(-1 * ${indent})` }}>
            {i < lines.length - 1 ? `${line}\n` : line || ' '}
          </span>
        )
      })}
    </pre>
  )
}
