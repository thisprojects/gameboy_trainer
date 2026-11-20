;  Assembler features: constants, expressions, sections and the hardware names.
DEF WIDTH   EQU 4
DEF HEIGHT  EQU WIDTH*2+1
DEF MASK    EQU %1010 | $0F
        ld a,WIDTH
        ld b,HEIGHT
        ld c,MASK & $0C
        ld d,(HEIGHT << 1) >> 1
        ld e,~0 & $FF
        ld hl,msg
again:  ld a,[hl+]
        or a
        jr z,finish
        ldh [rSB],a
        ld a,$81
        ldh [rSC],a
        jr again
finish:  ld a,[wCount]
        inc a
        ld [wCount],a
        ldh a,[hTimer]
        halt
msg:    db "Hi!",10,0
        dw msg, finish

SECTION "vars", WRAM0
wCount: ds 1
wBuf:   ds 16

SECTION "fast", HRAM
hTimer: ds 1
