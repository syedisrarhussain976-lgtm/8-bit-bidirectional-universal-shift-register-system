export const CIRCUITVERSE_URL =
  'https://circuitverse.org/users/491924/projects/8-bit-bidirectional-universal-shift-register-system';

export const MODES = [
  { s: 0, code: '00', key: 'HOLD', name: 'Data Hold', formula: 'Qi(t+1) = Qi(t)', desc: 'Preserves current 8-bit register contents cleanly regardless of D or serial inputs.' },
  { s: 1, code: '01', key: 'SHR', name: 'Shift Right', formula: 'Qi(t+1) = Q(i+1), Q7 = SR_In', desc: 'Shifts every bit right toward LSB Q0 across Q4 -> Q3 bridge; MSB receives SR_In from ShiftFeedbackUnit.' },
  { s: 2, code: '10', key: 'SHL', name: 'Shift Left', formula: 'Qi(t+1) = Q(i-1), Q0 = SL_In', desc: 'Shifts every bit left toward MSB Q7 across Q3 -> Q4 bridge; LSB receives SL_In from ShiftFeedbackUnit.' },
  { s: 3, code: '11', key: 'LOAD', name: 'Parallel Load', formula: 'Qi(t+1) = Di', desc: 'Broadside loads all 8 external switches D[7:0] into D Flip-Flops in a single rising clock edge.' },
];

export const FEEDBACK_TYPES = [
  { f: 0, code: '00', name: 'External Serial (Logical)', srExpr: 'Ext_SR', slExpr: 'Ext_SL', desc: 'Standard PISO/SIPO logical shifting with user-controlled serial inputs.' },
  { f: 1, code: '01', name: 'Circular Rotate (ROR / ROL)', srExpr: 'Q0 (LSB)', slExpr: 'Q7 (MSB)', desc: 'Zero-loss cyclic rotation looping outgoing boundary bit back to opposite end.' },
  { f: 2, code: '10', name: 'Arithmetic Shift (Signed ASR)', srExpr: 'Q7 (Sign)', slExpr: '0 (Pad)', desc: 'Preserves signed two’s-complement MSB Q7 on right shift for exact ÷2 division.' },
  { f: 3, code: '11', name: 'Johnson Twisted Ring', srExpr: '~Q7 (MSB\')', slExpr: '~Q0 (LSB\')', desc: 'Self-cycling 16-state twisted ring counter feeding inverted boundary bit.' },
];

export const TEST_CASES = [
  {
    id: 'TC-1',
    title: 'Parallel Broadside Load (0xA5)',
    initQ: 0x00, d: 0xA5, s: 3, f: 0, extSR: 0, extSL: 0, clr: 0,
    expectedQ: 0xA5, flags: 'Z=0, P=0, N=1',
    summary: 'S=11 selects MUX port I3 across all 8 cells, loading 10100101 (0xA5) in 1 rising CLK edge.',
  },
  {
    id: 'TC-2',
    title: 'Data Hold Immunity Check',
    initQ: 0xA5, d: 0x00, s: 0, f: 0, extSR: 1, extSL: 1, clr: 0,
    expectedQ: 0xA5, flags: 'Z=0, P=0, N=1',
    summary: 'With S=00, MUX port I0 feeds Q back into D even when D=0x00 and Ext_SR=Ext_SL=1.',
  },
  {
    id: 'TC-3',
    title: 'Logical Shift Right (0xA5 -> 0x52)',
    initQ: 0xA5, d: 0x00, s: 1, f: 0, extSR: 0, extSL: 0, clr: 0,
    expectedQ: 0x52, flags: 'Z=0, P=1, N=0',
    summary: 'F=00 injects Ext_SR=0 at Q7 while Q4 crosses the SO_R cascade into Q3, giving 01010010 (0x52).',
  },
  {
    id: 'TC-4',
    title: 'Serial Shift Left (0x52 -> 0xA5)',
    initQ: 0x52, d: 0x00, s: 2, f: 0, extSR: 0, extSL: 1, clr: 0,
    expectedQ: 0xA5, flags: 'Z=0, P=0, N=1',
    summary: 'S=10 pushes bits left; Q3 crosses SO_L into Q4 and Ext_SL=1 enters Q0, restoring 0xA5.',
  },
  {
    id: 'TC-5',
    title: 'Circular Rotate Right (0xA5 -> 0xD2)',
    initQ: 0xA5, d: 0x00, s: 1, f: 1, extSR: 0, extSL: 0, clr: 0,
    expectedQ: 0xD2, flags: 'Z=0, P=0, N=1',
    summary: 'F=01 wraps LSB Q0=1 around via ShiftFeedbackUnit into Q7, producing 11010010 (0xD2).',
  },
  {
    id: 'TC-6',
    title: 'Signed Arithmetic ShR (-42 -> -21)',
    initQ: 0xD6, d: 0xD6, s: 1, f: 2, extSR: 0, extSL: 0, clr: 0,
    expectedQ: 0xEB, flags: 'Z=0, P=0, N=1',
    summary: 'F=10 duplicates sign bit Q7=1 back into Q7: 11010110 (-42) shifts to 11101011 (-21).',
  },
  {
    id: 'TC-7',
    title: 'Asynchronous Reset (CLR=1 -> 0x00)',
    initQ: 0xEB, d: 0x00, s: 0, f: 0, extSR: 0, extSL: 0, clr: 1,
    expectedQ: 0x00, flags: 'Z=1, P=0, N=0',
    summary: 'Asserting CLR=1 clears all 8 D Flip-Flops immediately without waiting for a clock edge; Zero flag Z rises to 1.',
  },
  {
    id: 'TC-8',
    title: 'Johnson Twisted Ring (0x00 -> 0x80)',
    initQ: 0x00, d: 0x00, s: 1, f: 3, extSR: 0, extSL: 0, clr: 0,
    expectedQ: 0x80, flags: 'Z=0, P=1, N=1',
    summary: 'F=11 feeds ~Q7=1 back into Q7 on each right shift: 00000000 -> 10000000 -> 11000000...',
  },
];

export const MODULES = [
  {
    id: 'main',
    tab: '8-Bit USR System',
    owner: 'Collaborative LG Team (All 5 Members)',
    role: 'Shared Top-Level System Integration',
    img: 'screenshots/Main.png',
    purpose: 'Integrates dual 74LS194-style 4-bit slices, [4,4] splitters, feedback/clock/flag units, HexDisplays, and diagnostic LEDs.',
    signals: ['D[7:0]', 'S[1:0]', 'F[1:0]', 'Ext_SR', 'Ext_SL', 'CLR', 'CLK_Step', 'HEX:MSB/LSB'],
    equation: '8-Bit Architecture = Slice[7:4] <-> SO_R/SO_L Cascade <-> Slice[3:0]',
  },
  {
    id: 'cell',
    tab: 'UsrBitCell',
    owner: 'Sylada Sai Manikanta Bharat (252U1R1236)',
    role: '1-Bit Storage & Mode MUX',
    img: 'screenshots/Cell.png',
    purpose: 'Core atomic cell pairing a 4:1 Multiplexer with an edge-triggered D Flip-Flop featuring Hold feedback and Async CLR.',
    signals: ['Right_In', 'Left_In', 'Par_In', 'S[1:0]', 'CLK', 'CLR', 'Q'],
    equation: "Q(t+1) = S1'S0'·Q + S1'S0·Right_In + S1S0'·Left_In + S1S0·Par_In",
  },
  {
    id: 'slice',
    tab: 'Usr4BitSlice',
    owner: 'Yerram Srijani (252U1R1232)',
    role: 'IC 74LS194 4-Bit Slice',
    img: 'screenshots/Slice.png',
    purpose: 'Cascades 4 UsrBitCell instances with internal neighbor wiring and clean SO_R / SO_L nibble-boundary expansion pins.',
    signals: ['D[3:0]', 'SR_In', 'SL_In', 'Q[3:0]', 'SO_Right (Q0)', 'SO_Left (Q3)'],
    equation: 'Q3->Q2->Q1->Q0 (ShR)  |  Q0->Q1->Q2->Q3 (ShL)',
  },
  {
    id: 'feedback',
    tab: 'ShiftFeedbackUnit',
    owner: 'Sure Abhiram (252U1R1234)',
    role: 'Own-Touch Serial Routing',
    img: 'screenshots/Feedback.png',
    purpose: 'Dual 4:1 MUX selector dynamically driving SR_Out & SL_Out for Logical, Circular Rotate, Arithmetic ASR, or Johnson modes.',
    signals: ['F[1:0]', 'Ext_SR', 'Ext_SL', 'Q7', 'Q0', '~Q7', 'SR_Out', 'SL_Out'],
    equation: 'SR_Out = MUX4(F[1:0], Ext_SR, Q0, Q7, ~Q7)',
  },
  {
    id: 'flags',
    tab: 'StatusFlagUnit',
    owner: 'Ashish (252U1R1233)',
    role: 'Combinational Flag Engine',
    img: 'screenshots/Flags.png',
    purpose: 'Evaluates real-time 8-bit NOR Zero detection, 8-input XOR Odd Parity, and MSB Sign flag.',
    signals: ['Q[7:0]', 'Zero (Z)', 'Parity (P)', 'Sign (N)'],
    equation: 'Z = ~(Q7|...|Q0),  P = Q7^Q6^...^Q0,  N = Q7',
  },
  {
    id: 'clock',
    tab: 'ClockAndModeUnit',
    owner: 'Ashish (252U1R1233)',
    role: 'Gated Clock & Mode Decoder',
    img: 'screenshots/Clock.png',
    purpose: 'Safely gates Manual CLK_Step vs Auto_EN clock pulses and decodes S[1:0] into 4 one-hot status LEDs.',
    signals: ['CLK_Step', 'Auto_EN', 'S[1:0]', 'CLK_Out', 'Hold', 'ShR', 'ShL', 'Load'],
    equation: 'CLK_Out = (Auto_EN & Auto_CLK) | CLK_Step',
  },
];

export const LG_MEMBERS = [
  { name: 'Syed Israr Hussain', reg: '252U1R1235', share: '20% Equal', module: '8-Bit USR & HexDisplay', focus: 'Top-level bus routing, [4,4] splitters & testbench verification' },
  { name: 'Sylada Sai Manikanta Bharat', reg: '252U1R1236', share: '20% Equal', module: 'UsrBitCell Subsystem', focus: '4:1 Mode MUX, D Flip-Flop storage cell & Hold loop checks' },
  { name: 'Yerram Srijani', reg: '252U1R1232', share: '20% Equal', module: 'Usr4BitSlice Core', focus: 'IC 74LS194 4-bit cascading & SO_R/SO_L bridge validation' },
  { name: 'Sure Abhiram', reg: '252U1R1234', share: '20% Equal', module: 'ShiftFeedbackUnit', focus: 'External, Circular Rotate, Arithmetic ASR & Johnson feedback' },
  { name: 'Ashish', reg: '252U1R1233', share: '20% Equal', module: 'Clock & Status Units', focus: 'Gated clock stepping, mode LEDs & Zero/Parity/Sign flags' },
];
