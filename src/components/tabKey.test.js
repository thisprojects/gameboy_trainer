import { describe, it, expect } from 'vitest'
import { EditorSelection, EditorState } from '@codemirror/state'
import { insertSpaces } from './tabKey.js'

// Presses Tab with the cursor at `|` and returns the text, with `|` at the new cursor.
function press(before) {
  let state = EditorState.create({ doc: before.replace('|', ''), selection: { anchor: before.indexOf('|') } })
  insertSpaces({ state, dispatch: (tr) => { state = tr.state } })
  const doc = state.doc.toString()
  const at = state.selection.main.head
  return `${doc.slice(0, at)}|${doc.slice(at)}`
}

describe('Tab in the editor', () => {
  it('leaves a word before the cursor where it is', () => {
    expect(press('LD|')).toBe('LD      |')
  })

  it('moves only what follows the cursor', () => {
    expect(press('start:  LD |A,1')).toBe('start:  LD      |A,1')
    expect(press('|HALT')).toBe('        |HALT')
  })

  it('counts columns from the start of the current line', () => {
    expect(press('        HALT\nab|')).toBe('        HALT\nab      |')
  })

  it('leaves a selection to the default indent', () => {
    const state = EditorState.create({ doc: 'HALT', selection: EditorSelection.single(0, 4) })
    expect(insertSpaces({ state, dispatch: () => { throw new Error('changed') } })).toBe(false)
  })
})
