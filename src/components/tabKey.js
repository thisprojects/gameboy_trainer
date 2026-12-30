import { countColumn, EditorSelection, Prec } from '@codemirror/state'
import { keymap } from '@codemirror/view'

// Instructions start in column 9, so tab stops are 8 columns apart.
const TAB_WIDTH = 8

// Tab inserts spaces at the cursor, up to the next tab stop. Only what follows the cursor moves.
// With text selected it returns false, so the default binding indents the selected lines.
export function insertSpaces({ state, dispatch }) {
  if (state.selection.ranges.some((range) => !range.empty)) return false
  const changes = state.changeByRange((range) => {
    const line = state.doc.lineAt(range.head)
    const column = countColumn(line.text, state.tabSize, range.head - line.from)
    const insert = ' '.repeat(TAB_WIDTH - (column % TAB_WIDTH))
    return { changes: { from: range.head, insert }, range: EditorSelection.cursor(range.head + insert.length) }
  })
  dispatch(state.update(changes, { scrollIntoView: true, userEvent: 'input' }))
  return true
}

// High precedence, so it is tried before the editor's own Tab binding. Shift-Tab is left alone.
export const tabKey = Prec.high(keymap.of([{ key: 'Tab', run: insertSpaces }]))
