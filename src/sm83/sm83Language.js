import { StreamLanguage } from '@codemirror/language'

const MNEMONICS = new Set((
  'ld ldh ldi ldd push pop add adc sub sbc and or xor cp inc dec daa cpl ccf scf nop halt stop di ei ' +
  'rlca rla rrca rra rlc rl rrc rr sla sra srl swap bit set res jp jr call ret reti rst'
).split(' '))
const DIRECTIVES = new Set('section def equ db dw ds high low'.split(' '))
const REGISTERS = new Set('a b c d e h l af bc de hl sp'.split(' '))
const CONDITIONS = new Set('nz z nc'.split(' '))

// Tokeniser for the CodeMirror stream language.
export const sm83Parser = {
  name: 'sm83',
  startState: () => ({}),
  token(stream) {
    if (stream.eatSpace()) return null
    if (stream.match(';')) {
      stream.skipToEnd()
      return 'comment'
    }
    if (stream.match(/^"(?:[^"\\]|\\.)*"?/) || stream.match(/^'(?:[^'\\]|\\.)'?/)) return 'string'
    if (stream.match(/^(?:0x[0-9a-f]+|\$[0-9a-f]+|0b[01]+|%[01]+|[0-9]+)/i)) return 'number'
    if (stream.match(/^[A-Za-z_.][\w.]*:?/)) {
      const word = stream.current().toLowerCase()
      if (word.endsWith(':')) return 'labelName'
      if (MNEMONICS.has(word)) return 'keyword'
      if (DIRECTIVES.has(word)) return 'meta'
      if (REGISTERS.has(word)) return 'atom'
      if (CONDITIONS.has(word)) return 'atom'
      return 'variableName'
    }
    stream.next()
    return null
  },
}

export const sm83Language = StreamLanguage.define(sm83Parser)
