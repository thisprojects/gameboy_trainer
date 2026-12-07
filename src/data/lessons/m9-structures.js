import { startWith, hints, PUTC } from './helpers.js'

export default [
  {
    id: 'records',
    title: 'Records: fields at fixed offsets',
    module: 'Data structures',
    intro: 'A record groups different values in consecutive bytes. Each field sits at a fixed offset from the start.',
    content: [
      { type: 'text', text: 'To store a player you might keep health, ammo and score together as three bytes. That is a record (a "struct" in other languages). Field 0 is at the start, field 1 one byte later and so on. Name the offsets with `EQU` so the code reads like `player.score`. A record you change lives in work RAM, so it is reserved with `DS`:' },
      { type: 'compare', high: 'player.score = player.score + 5', asm: 'DEF SCORE   EQU 2\n        LD HL,player\n        LD DE,SCORE\n        ADD HL,DE\n        LD A,[HL]\n        ADD A,5\n        LD [HL],A\n        HALT\nSECTION "vars", WRAM0\nplayer: DS 3' },
      {
        type: 'code',
        code: `DEF HEALTH  EQU 0           ; offsets of each field
DEF AMMO    EQU 1
DEF SCORE   EQU 2
        LD HL,player
        LD [HL],9       ; health
        INC HL
        LD [HL],5       ; ammo
        INC HL
        LD [HL],7       ; score
        LD HL,player
        LD DE,SCORE
        ADD HL,DE       ; HL = address of the score field
        LD A,[HL]
        ADD A,'0'
        CALL putc       ; prints 7
        HALT

${PUTC}

SECTION "vars", WRAM0
player: DS 3            ; health, ammo, score`,
        prints: '7',
      },
      { type: 'tip', text: 'An array of records works the same way: element `i` starts at `base + i * record_size`.' },
    ],
    task: ['Create a record called player of three bytes in work RAM: health, ammo and score. It already holds values when the program starts.', 'Take 1 away from the ammo field and add 10 to the score field. Leave health alone.'],
    starterCode: startWith('define the record player in work RAM after HALT (DS 3: health, ammo, score)'),
    hints: hints(
      ['Put the record after HALT under SECTION "vars", WRAM0: the label player, then DS 3.', 'Point HL at player, then step past the health byte to reach ammo, and past ammo to reach score.', 'Work on each field with a read, a change and a write back, e.g. DEC [HL] works directly on memory.'],
      'Define the record, DEC [HL] on the ammo byte, ADD to the score byte.',
      `        LD HL,player
        INC HL          ; HL -> ammo
        DEC [HL]        ; ammo = ammo - 1
        INC HL          ; HL -> score
        LD A,[HL]
        ADD A,10
        LD [HL],A       ; score = score + 10
        HALT

SECTION "vars", WRAM0
player: DS 3            ; health, ammo, score`,
    ),
    tests: [
      { name: 'typical player', setup: { memory: { player: [100, 5, 20] } }, expect: { memory: { player: [100, 4, 30] } } },
      { name: 'last bullet', setup: { memory: { player: [50, 1, 0] } }, expect: { memory: { player: [50, 0, 10] } } },
      { name: 'score reaches 255', setup: { memory: { player: [1, 9, 245] } }, expect: { memory: { player: [1, 8, 255] } } },
    ],
  },
  {
    id: 'field-addresses',
    title: 'Fields by name: label arithmetic',
    module: 'Data structures',
    intro: 'The assembler can add an offset to a label for you, so any field can be reached directly.',
    content: [
      { type: 'text', text: 'Stepping HL through a record is fiddly. The assembler does arithmetic on addresses while it builds the program, so `player+SCORE` is simply the address of the score field, worked out at assembly time. That means `LD A,[player+SCORE]` reads a field directly, with no pointer to move, and `LD HL,player+SCORE` gives you a pointer to it.' },
      { type: 'text', text: 'The Z80 has index registers (`IX` and `IY`) that read `(IX+d)` for any field. The Game Boy does not, but when the record is at a fixed place, label arithmetic does the same job and reads like a field name.' },
      { type: 'compare', high: 'player.score = player.score + 5', asm: 'DEF SCORE   EQU 2\n        LD A,[player+SCORE]\n        ADD A,5\n        LD [player+SCORE],A\n        HALT\nSECTION "vars", WRAM0\nplayer: DS 3' },
      {
        type: 'code',
        code: `DEF AMMO    EQU 1
DEF SCORE   EQU 2
        LD A,20
        LD [player+SCORE],A
        LD A,[player+SCORE]
        ADD A,5
        LD [player+SCORE],A ; score = 25
        LD A,5
        LD [player+AMMO],A
        LD A,[player+AMMO]
        ADD A,'0'
        CALL putc       ; prints 5
        HALT

${PUTC}

SECTION "vars", WRAM0
player: DS 3`,
        prints: '5',
      },
      { type: 'tip', text: 'Only A can be loaded from or stored to an address like this. For a field you need to change in place (`INC`, `DEC`, `SET`, `RES`), use `LD HL,player+SCORE` and then `INC [HL]`.' },
    ],
    task: ['Create a record called point of three bytes in work RAM: x, y and total. It already holds values when the program starts.', 'Set total (offset 2) to x + y, and double y (offset 1) in place. Leave x alone.'],
    starterCode: startWith('define the record point in work RAM after HALT (DS 3: x, y, total)', 'use label arithmetic such as point+1 to reach a field'),
    hints: hints(
      ['Define point after HALT with DS 3 under SECTION "vars", WRAM0. x is point, y is point+1 and total is point+2.', 'Read x with LD A,[point], add y with ADD A,B after loading it into B, and store the sum with LD [point+2],A. Then double y: read it, ADD A,A, write it back.'],
      'Define the record, compute the total first, then double y.',
      `        LD A,[point+1]  ; y
        LD B,A
        LD A,[point]    ; x
        ADD A,B         ; x + y
        LD [point+2],A  ; total
        LD A,B
        ADD A,A         ; y * 2
        LD [point+1],A
        HALT

SECTION "vars", WRAM0
point:  DS 3            ; x, y, total`,
    ),
    tests: [
      { name: '3, 4', setup: { memory: { point: [3, 4, 0] } }, expect: { memory: { point: [3, 8, 7] } } },
      { name: '10, 20, stale total', setup: { memory: { point: [10, 20, 99] } }, expect: { memory: { point: [10, 40, 30] } } },
      { name: 'zeros', setup: { memory: { point: [0, 0, 5] } }, expect: { memory: { point: [0, 0, 0] } } },
    ],
  },
  {
    id: 'record-lists',
    title: 'Stepping through a list of records',
    module: 'Data structures',
    intro: 'Move HL on by the record size to visit each record in a list.',
    content: [
      { type: 'text', text: 'A list of records is an array whose elements are records, so the record size is the step. `ADD HL,DE` adds a 16-bit amount to HL, so with the record size in DE you can step from one record to the next. If you read or write every field in order, `[HL+]` steps along for you and leaves HL on the next record by itself.' },
      {
        type: 'code',
        code: `        LD HL,players
        LD DE,3         ; each record is three bytes
        ADD HL,DE       ; HL now points at the second record
        INC HL
        INC HL          ; and at its third field
        LD A,[HL]
        ADD A,'0'
        CALL putc       ; prints 6
        HALT

${PUTC}

players: DB 1,2,3,4,5,6`,
        prints: '6',
      },
      { type: 'tip', text: 'Loop over a list of records with a counter in B: do the work on each field with `[HL+]`, and let `DEC B` and `JR NZ` count the records.' },
    ],
    task: ['Create a list called items of three records in work RAM, each three bytes: a, b and total. The records already hold values when the program starts.', 'In every record set total (offset 2) to a + b.'],
    starterCode: startWith('define the list items in work RAM after HALT (DS 9: three records of a, b and total)'),
    hints: hints(
      ['Define items after HALT with DS 9 under SECTION "vars", WRAM0: three records of three bytes.', 'Point HL at items and put the number of records in B. Each pass reads a with LD A,[HL+], adds b, steps to the total field and writes it with LD [HL+],A. That leaves HL on the next record.'],
      'A loop of three passes, each filling in one total and stepping HL on by three.',
      `        LD HL,items
        LD B,3          ; three records
loop:   LD A,[HL+]      ; a, then HL -> b
        ADD A,[HL]      ; + b
        INC HL          ; HL -> total
        LD [HL+],A      ; store it; HL -> next record
        DEC B
        JR NZ,loop
        HALT

SECTION "vars", WRAM0
items:  DS 9`,
    ),
    tests: [
      { name: 'the given records', setup: { memory: { items: [1, 2, 0, 3, 4, 0, 5, 6, 0] } }, expect: { memory: { items: [1, 2, 3, 3, 4, 7, 5, 6, 11] } } },
      { name: 'other values and stale totals', setup: { memory: { items: [10, 20, 99, 0, 0, 5, 100, 55, 7] } }, expect: { memory: { items: [10, 20, 30, 0, 0, 0, 100, 55, 155] } } },
    ],
  },
  {
    id: 'lookup-tables',
    title: 'Lookup tables',
    module: 'Data structures',
    intro: 'Instead of computing an answer, store all the answers in a table and index it.',
    content: [
      { type: 'text', text: 'When there is no instruction for what you want, or a calculation would be slow, write the answers out with `DB` and look them up. A table never changes, so it lives in ROM. The input becomes the index: the table address plus the input is where its answer lives. Put the index in `DE` (with D = 0), add it to the table address in HL, and read `[HL]`.' },
      { type: 'compare', high: 'powers = [1, 2, 4, 8, 16]\nresult = powers[i]', asm: '        LD HL,powers\n        LD E,A\n        LD D,0\n        ADD HL,DE\n        LD A,[HL]\npowers: DB 1,2,4,8,16' },
      {
        type: 'code',
        code: `        LD A,3          ; which entry
        LD HL,powers
        LD E,A
        LD D,0
        ADD HL,DE       ; HL = powers + 3
        LD A,[HL]
        ADD A,'0'
        CALL putc       ; prints 8
        HALT

${PUTC}

powers:    DB 1,2,4,8,16`,
        prints: '8',
      },
    ],
    task: ['A holds a digit from 0 to 9.', 'Replace A with its square using a lookup table. Write the table yourself with DB and give it the label squares.'],
    starterCode: startWith('A contains a digit 0-9', 'define the table after HALT'),
    hints: hints(
      ['The table needs ten entries: 0, 1, 4, 9, 16, 25, 36, 49, 64, 81.', 'Use A as the index: copy it to E, clear D, and add the table address to it.'],
      'Index the table with A and read the answer.',
      `        LD HL,squares
        LD E,A
        LD D,0
        ADD HL,DE       ; point at the entry for A
        LD A,[HL]
        HALT
squares: DB 0,1,4,9,16,25,36,49,64,81`,
    ),
    tests: [
      { name: '0', setup: { registers: { A: 0 } }, expect: { registers: { A: 0 } } },
      { name: '3', setup: { registers: { A: 3 } }, expect: { registers: { A: 9 } } },
      { name: '7', setup: { registers: { A: 7 } }, expect: { registers: { A: 49 } } },
      { name: '9', setup: { registers: { A: 9 } }, expect: { registers: { A: 81 } } },
    ],
  },
  {
    id: 'linked-queue',
    title: 'A queue as a linked list',
    module: 'Data structures',
    intro: 'Let each item say where the next one is, and you can remove the first without moving the others.',
    content: [
      { type: 'text', text: 'In an array, removing the first element means shifting all the rest. A linked list stores in each item, called a node, the address of the next one. Here a node is a two-byte link followed by one byte of data, and a link of 0 means there is no next node. A queue keeps two addresses: `queue_head`, the first node, and `queue_tail`, the last. New items join at the tail and leave from the head.' },
      { type: 'text', text: 'This program walks a list held in ROM and prints each job number. `LD A,H` then `OR L` tests an address for 0:' },
      {
        type: 'code',
        code: `        LD HL,job_a     ; the front of the list
next:   LD A,H
        OR L            ; is the link 0?
        JR Z,done
        LD A,[HL+]
        LD E,A
        LD A,[HL+]
        LD D,A          ; DE = the next node
        LD A,[HL]       ; this job's number
        ADD A,'0'
        LDH [rSB],A
        LD A,$81
        LDH [rSC],A     ; prints 7, 8, 9
        LD H,D
        LD L,E          ; move to the next node
        JR next
done:   HALT
job_a:  DW job_b        ; link to the next job
        DB 7
job_b:  DW job_c
        DB 8
job_c:  DW 0            ; 0: nothing follows
        DB 9`,
        prints: '789',
      },
      { type: 'tip', text: 'To remove the front node, copy its link into `queue_head`. If that link is 0 the queue is now empty, so set `queue_tail` to 0 as well, or it still points at the node you removed.' },
      { type: 'text', text: 'Joining works at the other end. The new node gets a link of 0, the old tail\'s link is pointed at it, and `queue_tail` moves to it. If the queue was empty there is no old tail, so the new node becomes the head as well. A queue that changes lives in work RAM, which holds rubbish at the start, so this program empties it before joining two jobs:' },
      {
        type: 'code',
        code: `        XOR A           ; an empty queue
        LD [queue_head],A
        LD [queue_head+1],A
        LD [queue_tail],A
        LD [queue_tail+1],A
        LD A,7
        LD [job_a+2],A  ; the job numbers
        LD A,8
        LD [job_b+2],A
        LD DE,job_a
        CALL enqueue
        LD DE,job_b
        CALL enqueue
        LD A,[queue_head]
        LD L,A
        LD A,[queue_head+1]
        LD H,A
        CALL show       ; prints 7
        LD A,[queue_tail]
        LD L,A
        LD A,[queue_tail+1]
        LD H,A
        CALL show       ; prints 8
        HALT

show:   INC HL          ; step over the link
        INC HL
        LD A,[HL]
        ADD A,'0'
        LDH [rSB],A
        LD A,$81
        LDH [rSC],A
        RET

enqueue:                ; DE = the new node
        LD H,D
        LD L,E
        XOR A
        LD [HL+],A      ; its link is 0: nothing follows
        LD [HL],A
        LD A,[queue_tail]
        LD L,A
        LD A,[queue_tail+1]
        LD H,A
        OR L            ; was the queue empty?
        JR Z,first
        LD A,E
        LD [HL+],A      ; the old tail links to the new node
        LD [HL],D
        JR joined
first:  LD A,E
        LD [queue_head],A
        LD A,D
        LD [queue_head+1],A
joined: LD A,E
        LD [queue_tail],A
        LD A,D
        LD [queue_tail+1],A
        RET

SECTION "vars", WRAM0
queue_head: DS 2
queue_tail: DS 2
job_a:      DS 3
job_b:      DS 3`,
        prints: '78',
      },
    ],
    task: ['Write a subroutine called dequeue. It removes the front job and returns its number in A. If the queue is empty it returns 0.', 'Call it four times and store the four answers in the four bytes called served. queue_head and queue_tail already hold a queue when the program starts.'],
    starterCode: `        ; call dequeue four times, storing A in served

        HALT

SECTION "vars", WRAM0
queue_head: DS 2        ; address of the first job, or 0
queue_tail: DS 2        ; address of the last job, or 0
served:     DS 4
`,
    requires: { call: { label: 'dequeue', min: 4 } },
    hints: hints(
      ['Start dequeue by reading queue_head into HL, a byte at a time through A, and testing it for 0 with OR L.', 'Read the two link bytes into DE and store them in queue_head. HL is then at the job number.', 'If DE is 0, store 0 in both bytes of queue_tail too. Do that before you load the number into A.'],
      'dequeue moves the head to the next node, clears the tail when the queue empties and returns the number.',
      `        CALL dequeue
        LD [served],A
        CALL dequeue
        LD [served+1],A
        CALL dequeue
        LD [served+2],A
        CALL dequeue
        LD [served+3],A
        HALT

dequeue:
        LD A,[queue_head]
        LD L,A
        LD A,[queue_head+1]
        LD H,A
        OR L            ; empty? then A is already 0
        RET Z
        LD A,[HL+]
        LD E,A
        LD A,[HL+]
        LD D,A          ; DE = the next node
        LD A,E
        LD [queue_head],A
        LD A,D
        LD [queue_head+1],A
        OR E
        JR NZ,number
        LD [queue_tail],A   ; now empty: clear the tail (A is 0)
        LD [queue_tail+1],A
number: LD A,[HL]
        RET

SECTION "vars", WRAM0
queue_head: DS 2
queue_tail: DS 2
served:     DS 4`,
    ),
    tests: [
      {
        name: 'three jobs, then empty',
        setup: { memory: { queue_head: [0x00, 0xc1], queue_tail: [0x06, 0xc1], served: [9, 9, 9, 9], 0xc100: [0x03, 0xc1, 7, 0x06, 0xc1, 8, 0x00, 0x00, 9] } },
        expect: { memory: { served: [7, 8, 9, 0], queue_head: [0, 0], queue_tail: [0, 0] } },
      },
      {
        name: 'jobs in a different order in memory',
        setup: { memory: { queue_head: [0x06, 0xc1], queue_tail: [0x00, 0xc1], 0xc100: [0x00, 0x00, 43, 0x00, 0xc1, 42, 0x03, 0xc1, 41] } },
        expect: { memory: { served: [41, 42, 43, 0] } },
      },
      {
        name: 'a longer queue: four served, two still waiting',
        setup: {
          memory: {
            queue_head: [0x00, 0xc1], queue_tail: [0x0f, 0xc1],
            0xc100: [0x03, 0xc1, 11, 0x06, 0xc1, 12, 0x09, 0xc1, 13, 0x0c, 0xc1, 14, 0x0f, 0xc1, 15, 0x00, 0x00, 16],
          },
        },
        expect: { memory: { served: [11, 12, 13, 14], queue_head: [0x0c, 0xc1], queue_tail: [0x0f, 0xc1] } },
      },
      { name: 'empty from the start', setup: { memory: { queue_head: [0, 0], queue_tail: [0, 0], served: [9, 9, 9, 9], 0: [0x34, 0x12, 0x55] } }, expect: { memory: { served: [0, 0, 0, 0] } } },
    ],
  },
]
