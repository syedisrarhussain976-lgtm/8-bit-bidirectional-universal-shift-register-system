export function getBits(val) {
  const out = [];
  for (let bit = 7; bit >= 0; bit--) {
    out.push((val >> bit) & 1);
  }
  return out;
}

export function getFlags(val) {
  const bits = getBits(val);
  const onesCount = bits.reduce((acc, b) => acc + b, 0);
  const z = val === 0 ? 1 : 0;
  const p = onesCount % 2;
  const n = (val >> 7) & 1;
  const signedVal = val >= 128 ? val - 256 : val;
  const upperNibble = (val >> 4) & 0xf;
  const lowerNibble = val & 0xf;
  return {
    z,
    p,
    n,
    onesCount,
    signedVal,
    upperNibble,
    lowerNibble,
    hexMsb: upperNibble.toString(16).toUpperCase(),
    hexLsb: lowerNibble.toString(16).toUpperCase(),
  };
}

export function resolveFeedbackInputs({ q, f, extSR, extSL }) {
  const q7 = (q >> 7) & 1;
  const q0 = q & 1;
  const notQ7 = q7 ^ 1;
  const notQ0 = q0 ^ 1;

  if (f === 0) return { srIn: extSR, slIn: extSL, srSource: 'Ext_SR', slSource: 'Ext_SL' };
  if (f === 1) return { srIn: q0, slIn: q7, srSource: 'Q0 (Rotate)', slSource: 'Q7 (Rotate)' };
  if (f === 2) return { srIn: q7, slIn: 0, srSource: 'Q7 (Sign Extend)', slSource: '0 (Arith Pad)' };
  return { srIn: notQ7, slIn: notQ0, srSource: '~Q7 (Johnson)', slSource: '~Q0 (Johnson)' };
}

export function computeNextRegisterState({ q, d, s, f, extSR, extSL, clr }) {
  const { srIn, slIn, srSource, slSource } = resolveFeedbackInputs({ q, f, extSR, extSL });

  if (clr === 1) {
    return {
      nextQ: 0,
      srIn,
      slIn,
      srSource,
      slSource,
      muxTargets: Array(8).fill(0),
      sourceTags: Array(8).fill('Broom=0'),
      narration: 'Async CLR=1 sweeps every box back to 0 right away!',
    };
  }

  let nextQ = q;
  const muxTargets = [];
  const sourceTags = [];

  if (s === 0) {
    nextQ = q;
    for (let b = 7; b >= 0; b--) {
      muxTargets.push((q >> b) & 1);
      sourceTags.push('Keep Self');
    }
  } else if (s === 1) {
    nextQ = ((srIn & 1) << 7) | (q >> 1);
    for (let b = 7; b >= 0; b--) {
      muxTargets.push(b === 7 ? srIn : (q >> (b + 1)) & 1);
      sourceTags.push(b === 7 ? `Helper:${srIn}` : `From Q${b + 1}`);
    }
  } else if (s === 2) {
    nextQ = ((q << 1) & 0xff) | (slIn & 1);
    for (let b = 7; b >= 0; b--) {
      muxTargets.push(b === 0 ? slIn : (q >> (b - 1)) & 1);
      sourceTags.push(b === 0 ? `Helper:${slIn}` : `From Q${b - 1}`);
    }
  } else {
    nextQ = d & 0xff;
    for (let b = 7; b >= 0; b--) {
      muxTargets.push((d >> b) & 1);
      sourceTags.push(`From D${b}`);
    }
  }

  const modeLabels = ['Hold (Freeze)', `Shift Right (${srSource} -> Q7)`, `Shift Left (${slSource} -> Q0)`, 'Parallel Load (Copy D[7:0])'];
  return {
    nextQ,
    srIn,
    slIn,
    srSource,
    slSource,
    muxTargets,
    sourceTags,
    narration: `${modeLabels[s]} -> new 8-box code 0x${nextQ.toString(16).toUpperCase().padStart(2, '0')} (${nextQ.toString(2).padStart(8, '0')}).`,
  };
}

/**
 * Generate super clear, 5-year-old friendly step-by-step explanations
 * explaining WHAT goes WHERE, WHY the value moved, and HOW Binary turns into Hex & Lamps.
 */
export function buildKidFriendlyStory({ q, beforeQ = q, d, s, f, extSR, extSL, clr, microStep }) {
  const cycleStartQ = microStep >= 3 ? beforeQ : q;
  const sim = computeNextRegisterState({ q: cycleStartQ, d, s, f, extSR, extSL, clr });
  const shownQ = q;
  const oldBits = getBits(cycleStartQ);
  const dBits = getBits(d);
  const shownBits = getBits(shownQ);
  const flags = getFlags(shownQ);

  // Place-value addition breakdown for Left 4 boxes [Q7..Q4] and Right 4 boxes [Q3..Q0]
  const weights = [8, 4, 2, 1];
  const leftSumParts = shownBits.slice(0, 4).map((b, i) => (b ? String(weights[i]) : '0'));
  const rightSumParts = shownBits.slice(4, 8).map((b, i) => (b ? String(weights[i]) : '0'));
  const hexExtra = (val) => (val >= 10 ? ` (in Hex, ${val} is written as the letter "${val.toString(16).toUpperCase()}")` : '');

  const hexConversion = {
    leftFormula: `${leftSumParts.join(' + ')} = ${flags.upperNibble}${hexExtra(flags.upperNibble)}`,
    rightFormula: `${rightSumParts.join(' + ')} = ${flags.lowerNibble}${hexExtra(flags.lowerNibble)}`,
    combined: `Put "${flags.hexMsb}" and "${flags.hexLsb}" side-by-side -> 0x${flags.hexMsb}${flags.hexLsb}!`,
  };

  // Per-box "Where did this number come from?" breakdown
  const boxMoves = [];
  for (let i = 0; i < 8; i++) {
    const bitNum = 7 - i;
    const oldV = oldBits[i];
    const nextV = sim.muxTargets[i];
    let fromWho = '';
    if (clr === 1) {
      fromWho = 'Broom Sweep wipes to 0';
    } else if (s === 0) {
      fromWho = `Stays itself (${oldV})`;
    } else if (s === 3) {
      fromWho = `Top button D${bitNum} drops in ${dBits[i]}`;
    } else if (s === 1) {
      if (bitNum === 7) fromWho = `Helper sends ${sim.srIn} (${sim.srSource})`;
      else if (bitNum === 3) fromWho = `Crosses Bridge from Box 4 (${oldBits[3]})`;
      else fromWho = `Neighbor Box ${bitNum + 1} passes ${oldBits[i - 1]}`;
    } else {
      if (bitNum === 0) fromWho = `Helper sends ${sim.slIn} (${sim.slSource})`;
      else if (bitNum === 4) fromWho = `Crosses Bridge from Box 3 (${oldBits[4]})`;
      else fromWho = `Neighbor Box ${bitNum - 1} passes ${oldBits[i + 1]}`;
    }
    boxMoves.push({ bitNum, oldV, nextV, fromWho });
  }

  // Feedback helper sentence
  const fbKid = [
    `The Outside Button is pressed to "${sim.srIn}" (for right) / "${sim.slIn}" (for left).`,
    `Merry-Go-Round Loop! The number falling off the far end (${s === 1 ? `Box 0 = ${q & 1}` : `Box 7 = ${(q >> 7) & 1}`}) jumps all the way back to the other side!`,
    `Sign Copycat! It copies Box 7 (${(q >> 7) & 1}) back into Box 7 so negative numbers stay negative when divided by 2!`,
    `Opposite Magic Mirror! It flips Box 7 (${(q >> 7) & 1} becomes ${(q >> 7) ^ 1}) and sends that into the start!`,
  ][f];

  if (clr === 1) {
    return {
      headline: 'Magic Broom Mode (Reset CLR = 1)!',
      simpleWhy: 'Because the red Clear Broom (CLR) is ON, all 8 Toy Boxes throw away their numbers and turn into 0 immediately — even without ringing the Clock Bell!',
      whereGoing: 'Every single Box (Box 7 down to Box 0) gets wiped clean to 0.',
      howConverting: 'Since every box is 0, 0+0+0+0 = 0 on both sides, so Hex shows 0 and 0 (0x00), and the Zero Lamp lights up bright green!',
      hexConversion,
      boxMoves,
    };
  }

  if (microStep === 0) {
    return {
      headline: 'Ready to Play! Look at Your 8 Toy Boxes Right Now',
      simpleWhy: `Imagine 8 little boxes lined up in a row (Box 7 to Box 0). Each box holds just ONE light switch: 1 (Green = ON) or 0 (White = OFF). Right now they hold ${shownBits.join('')}.`,
      whereGoing: s === 3
        ? 'You picked "Copy Machine (Load)"! When we start, all 8 boxes will copy the numbers from your D7..D0 buttons above.'
        : s === 0
        ? 'You picked "Freeze Tag (Hold)"! All 8 boxes will lock tight and keep their exact numbers.'
        : s === 1
        ? 'You picked "Pass Right"! Every box will pass its number one seat to the right — like kids passing candy down a bench!'
        : 'You picked "Pass Left"! Every box will pass its number one seat to the left!',
      howConverting: 'Press "Animate Full 4-Step Story" or "Next Step" to watch each tiny step happen slowly!',
      hexConversion,
      boxMoves,
    };
  }

  if (microStep === 1) {
    return {
      headline: 'Step 1: Reading the Rule & Picking the Extra Piece',
      simpleWhy: s === 3
        ? 'First, our Rule Picker lights up "11 Copy Machine (Load)" so every box knows to look UP at your D7..D0 buttons.'
        : s === 0
        ? 'First, our Rule Picker lights up "00 Freeze Tag (Hold)" so every box knows to hug its own number.'
        : `First, our Rule Picker lights up "${s === 1 ? '01 Pass Right' : '10 Pass Left'}". Since everybody moves over 1 seat, one seat at the start becomes empty! Our Helper Loop picks who fills that empty seat.`,
      whereGoing: s === 1 || s === 2
        ? `${fbKid} Right now, that walking piece (${s === 1 ? `SR_Out = ${sim.srIn}` : `SL_Out = ${sim.slIn}`}) is sliding up the green wire toward the front door!`
        : 'No outside helper is needed right now because every box uses its own top button or holds its own value.',
      howConverting: 'Nothing inside the 8 boxes has changed yet — the pieces are just lining up outside the doors!',
      hexConversion,
      boxMoves,
    };
  }

  if (microStep === 2) {
    return {
      headline: 'Step 2: Every Box Peeks at Its New Number!',
      simpleWhy: 'Inside every box is a tiny train switch (called a 4:1 MUX). Based on your Rule, each switch chooses which wire to listen to and gets the NEW number ready at the waiting door (D).',
      whereGoing: s === 1
        ? `Look at the moving green dots: Box 7 waits for ${sim.srIn}, Box 6 takes Box 7's ${oldBits[0]}, Box 5 takes Box 6's ${oldBits[1]}, Box 4 takes Box 5's ${oldBits[2]}, then Box 4 sends ${oldBits[3]} across the middle SO_R Bridge into Box 3!`
        : s === 2
        ? `Look at the moving green dots: Box 0 waits for ${sim.slIn}, Box 1 takes Box 0's ${oldBits[7]}, Box 3 sends ${oldBits[4]} up across the SO_L Bridge into Box 4, all the way to Box 7!`
        : s === 3
        ? `Every single box peeks straight UP at your D buttons (${dBits.join('')}) and holds that number right at its door!`
        : `Every single box loops its own number back to its own door so nothing can sneak in!`,
      howConverting: 'Notice the old numbers are STILL inside the boxes until the Clock Bell rings in Step 3!',
      hexConversion,
      boxMoves,
    };
  }

  if (microStep === 3) {
    return {
      headline: 'Step 3: DING! The Clock Bell Rings — Everyone Swaps Together!',
      simpleWhy: 'A single green lightning pulse runs down the Clock Wire to all 8 boxes at the exact same instant! Every box opens its door, locks in its waiting number (D), and closes tight.',
      whereGoing: `Old code ${oldBits.join('')} just transformed into new code ${shownBits.join('')} inside all 8 boxes at once!`,
      howConverting: `Now the 4 boxes on the left (${shownBits.slice(0, 4).join('')}) and 4 boxes on the right (${shownBits.slice(4, 8).join('')}) have fresh numbers ready to convert into Hex!`,
      hexConversion,
      boxMoves,
    };
  }

  // Step 4: Score & Conversion!
  return {
    headline: 'Step 4: Turning Boxes into Hex Code & Lighting the 3 Helper Lamps!',
    simpleWhy: 'Reading eight 1s and 0s is long, so computers group 4 boxes at a time using weights (8, 4, 2, 1) and turn each group of 4 into ONE short Hex character!',
    whereGoing: `Left 4 Boxes: ${hexConversion.leftFormula}. Right 4 Boxes: ${hexConversion.rightFormula}. Together they show ${hexConversion.combined}`,
    howConverting: `Zero Lamp (Z=${flags.z}): ${flags.z ? 'YES, all 8 boxes are 0!' : 'OFF because at least one box has a 1.'}  |  Parity Lamp (P=${flags.p}): We count ${flags.onesCount} box(es) turned ON — ${flags.onesCount % 2 === 1 ? 'that is ODD, so Lamp turns ON (1)!' : 'that is EVEN, so Lamp stays OFF (0)!'}  |  Minus Lamp (N=${flags.n}): Box 7 is ${flags.n}, so Minus Sign is ${flags.n ? 'ON!' : 'OFF.'}`,
    hexConversion,
    boxMoves,
  };
}

/**
 * Returns all 4 step cards at once so zero-knowledge users see the entire flow
 * (Inputs -> Slices -> Clock Latch -> Hex & Lamps) simultaneously on one screen.
 */
export function buildAllFourSteps({ q, beforeQ = q, d, s, f, extSR, extSL, clr, microStep }) {
  const cycleStartQ = microStep >= 3 ? beforeQ : q;
  const sim = computeNextRegisterState({ q: cycleStartQ, d, s, f, extSR, extSL, clr });
  const endQ = microStep >= 3 ? q : sim.nextQ;
  const oldStr = getBits(cycleStartQ).join('');
  const dStr = getBits(d).join('');
  const endBits = getBits(endQ);
  const endStr = endBits.join('');
  const endFlags = getFlags(endQ);

  const weights = [8, 4, 2, 1];
  const leftSum = endBits.slice(0, 4).map((b, i) => (b ? String(weights[i]) : '0')).join('+');
  const rightSum = endBits.slice(4, 8).map((b, i) => (b ? String(weights[i]) : '0')).join('+');

  if (clr === 1) {
    return [
      { id: 1, title: 'Step 1: Broom Mode On', what: 'CLR (Reset) is set to 1, bypassing normal Shift/Load rules.' },
      { id: 2, title: 'Step 2: Red Wire Fires', what: 'Reset signal travels straight to both Upper [7:4] and Lower [3:0] chips.' },
      { id: 3, title: 'Step 3: Instant Zero', what: `Old ${oldStr} is wiped to 00000000 immediately (no clock needed).` },
      { id: 4, title: 'Step 4: Hex 00 & Zero Lamp', what: 'Both displays show 0 and Zero (Z) bulb turns bright green (1)!' },
    ];
  }

  const fbRule = [
    `Outside button feeds SR=${sim.srIn} / SL=${sim.slIn}`,
    `Circular Loop wraps Q0 (${cycleStartQ & 1}) / Q7 (${(cycleStartQ >> 7) & 1})`,
    `Sign Copycat keeps MSB (${(cycleStartQ >> 7) & 1}) so negative numbers ÷ 2`,
    `Opposite Mirror flips Q7 (${(cycleStartQ >> 7) & 1} -> ${(cycleStartQ >> 7) ^ 1})`,
  ][f];

  const step1What = [
    'S=00 lights "Data Hold" LED — boxes ignore D[7:0] and hug their current values.',
    `S=01 picks "Shift Right" LED; Feedback Ctrl runs ${fbRule}.`,
    `S=10 picks "Shift Left" LED; Feedback Ctrl runs ${fbRule}.`,
    `S=11 lights "Parallel Load" LED; Splitter sends D[7:0] (${dStr}) toward slices.`,
  ][s];

  const step2What = [
    `All 8 cells loop their current bits (${oldStr}) back to their waiting doors.`,
    `Upper [7:4] receives SR_Out=${sim.srIn}, shifts right, and passes bit across SO_R bridge to Lower [3:0].`,
    `Lower [3:0] receives SL_Out=${sim.slIn}, shifts left, and passes bit up across SO_L bridge to Upper [7:4].`,
    `Upper [7:4] grabs ${dStr.slice(0, 4)} and Lower [3:0] grabs ${dStr.slice(4, 8)} ready for the clock.`,
  ][s];

  const step3What = `CLK_Step bell locks the change: ${oldStr} turns into new Q[7:0] = ${endStr} (0x${endFlags.hexMsb}${endFlags.hexLsb}).`;

  const step4What = `Left (${leftSum}=${endFlags.upperNibble}->${endFlags.hexMsb}) & Right (${rightSum}=${endFlags.lowerNibble}->${endFlags.hexLsb}) light MSB/LSB Hex + Lamps Z=${endFlags.z}, P=${endFlags.p}, N=${endFlags.n}.`;

  return [
    { id: 1, title: 'Step 1: Inputs Enter Units', what: step1What },
    { id: 2, title: 'Step 2: Bits Move to Slices', what: step2What },
    { id: 3, title: 'Step 3: Clock Locks Q[7:0]', what: step3What },
    { id: 4, title: 'Step 4: Hex & Lamps Update', what: step4What },
  ];
}

export function evalUsrBitCell({ qBit, rightIn, leftIn, parIn, s, clr }) {
  if (clr === 1) return { nextQ: 0, muxOut: 0, sourceName: 'CLR=1 (Reset)' };
  const ports = [qBit, rightIn, leftIn, parIn];
  const names = ['I0: Hold (Q)', 'I1: Right_In', 'I2: Left_In', 'I3: Par_In'];
  const muxOut = ports[s] ?? qBit;
  return { nextQ: muxOut, muxOut, sourceName: names[s] ?? names[0] };
}

export function evalUsr4BitSlice({ q4, d4, srIn, slIn, s, clr }) {
  if (clr === 1) return { nextQ4: 0, targets: [0, 0, 0, 0], soR: 0, soL: 0 };
  let nextQ4 = q4 & 0xf;
  if (s === 0) nextQ4 = q4 & 0xf;
  else if (s === 1) nextQ4 = ((srIn & 1) << 3) | ((q4 & 0xf) >> 1);
  else if (s === 2) nextQ4 = (((q4 & 0xf) << 1) & 0xf) | (slIn & 1);
  else nextQ4 = d4 & 0xf;
  const targets = [3, 2, 1, 0].map((b) => (nextQ4 >> b) & 1);
  return { nextQ4, targets, soR: nextQ4 & 1, soL: (nextQ4 >> 3) & 1 };
}

export function buildSubcircuitFourSteps(tabId, state, microStep) {
  if (tabId === 'cell') {
    const startBit = microStep >= 3 ? state.beforeQBit : state.qBit;
    const ev = evalUsrBitCell({ ...state, qBit: startBit });
    const endBit = microStep >= 3 ? state.qBit : ev.nextQ;
    return [
      { id: 1, title: 'Step 1: Inputs & Mode S[1:0]', what: `S=${(state.s >> 1) & 1}${state.s & 1} enters the 4:1 Mode MUX; Right=${state.rightIn}, Left=${state.leftIn}, Par=${state.parIn}.` },
      { id: 2, title: 'Step 2: MUX Picks Next D', what: `MUX selects ${ev.sourceName}, placing waiting bit D = ${ev.muxOut} outside the D Flip-Flop.` },
      { id: 3, title: 'Step 3: CLK ↑ Locks D-FF', what: state.clr ? `Async CLR=1 clears Q immediately to 0 (ignores CLK).` : `Rising CLK edge copies D=${ev.muxOut} into Flip-Flop memory Q = ${endBit}.` },
      { id: 4, title: 'Step 4: Output Q & Hold Loop', what: `Output pin Q outputs ${endBit} and loops it back to MUX port I0 for future Hold cycles.` },
    ];
  }

  if (tabId === 'slice') {
    const startQ4 = microStep >= 3 ? state.beforeQ4 : state.q4;
    const ev = evalUsr4BitSlice({ ...state, q4: startQ4 });
    const endQ4 = microStep >= 3 ? state.q4 : ev.nextQ4;
    const fmt4 = (v) => [3, 2, 1, 0].map((b) => (v >> b) & 1).join('');
    return [
      { id: 1, title: 'Step 1: Slice Inputs Enter', what: `4-bit input D=${fmt4(state.d4)}, SR_In=${state.srIn}, SL_In=${state.slIn}, Mode S=${(state.s >> 1) & 1}${state.s & 1}.` },
      { id: 2, title: 'Step 2: 4 Cells Route Bits', what: state.s === 1 ? `SR_In=${state.srIn} enters Bit3 -> Bit2 -> Bit1 -> Bit0.` : state.s === 2 ? `SL_In=${state.slIn} enters Bit0 -> Bit1 -> Bit2 -> Bit3.` : state.s === 3 ? `All 4 cells copy D[3:0] = ${fmt4(state.d4)}.` : `All 4 cells keep ${fmt4(startQ4)}.` },
      { id: 3, title: 'Step 3: Common CLK Latches 4 FFs', what: state.clr ? `CLR=1 clears all 4 cells to 0000.` : `Common clock locks ${fmt4(startQ4)} -> new Q[3:0] = ${fmt4(endQ4)}.` },
      { id: 4, title: 'Step 4: Outputs & Cascade Pins', what: `Q[3:0]=${fmt4(endQ4)} updates SO_Left (Q3)=${(endQ4 >> 3) & 1} and SO_Right (Q0)=${endQ4 & 1}.` },
    ];
  }

  if (tabId === 'feedback') {
    const res = resolveFeedbackInputs({ q: ((state.q7 & 1) << 7) | (state.q0 & 1), f: state.f, extSR: state.extSR, extSL: state.extSL });
    const fbNames = ['External Serial', 'Circular Rotate', 'Signed Arith (ASR)', 'Johnson Mirror'];
    return [
      { id: 1, title: 'Step 1: Boundary Bits & Inputs', what: `Ext_SR=${state.extSR}, Ext_SL=${state.extSL}, Q7=${state.q7}, Q0=${state.q0}, F=${(state.f >> 1) & 1}${state.f & 1}.` },
      { id: 2, title: 'Step 2: NOT Inverters Compute ~Q', what: `NOT gates flip Q7=${state.q7} into ~Q7=${state.q7 ^ 1}, and Q0=${state.q0} into ~Q0=${state.q0 ^ 1}.` },
      { id: 3, title: 'Step 3: Dual 4:1 MUXes Decide', what: `F selects "${fbNames[state.f]}": SR_MUX picks ${res.srSource} (${res.srIn}), SL_MUX picks ${res.slSource} (${res.slIn}).` },
      { id: 4, title: 'Step 4: Outputs Feed Slices', what: `Outputs SR_Out = ${res.srIn} and SL_Out = ${res.slIn} drive the 8-bit register ends!` },
    ];
  }

  if (tabId === 'flags') {
    const fl = getFlags(state.q);
    const bStr = getBits(state.q).join('');
    return [
      { id: 1, title: 'Step 1: 8-Bit Q[7:0] Enters', what: `Q[7:0] = ${bStr} enters the StatusFlagUnit bus splitter and logic gates.` },
      { id: 2, title: 'Step 2: Split Nibbles & Fan-Out', what: `Splitter divides ${bStr} into Hi_Nib=${bStr.slice(0, 4)} (${fl.hexMsb}) & Lo_Nib=${bStr.slice(4, 8)} (${fl.hexLsb}).` },
      { id: 3, title: 'Step 3: NOR8, XOR8 & Q7 Gates', what: `8-input NOR checks for all zeros; 8-input XOR counts ${fl.onesCount} ones (odd?); Q7 wire checks sign.` },
      { id: 4, title: 'Step 4: Nibble Outs & 3 Lamps', what: `Outputs Hi=${fl.hexMsb}, Lo=${fl.hexLsb} and lights Zero=${fl.z}, Parity=${fl.p}, Sign=${fl.n}.` },
    ];
  }

  // clock
  const clkOut = (state.autoEn && state.autoClk) || state.clkStep ? 1 : 0;
  const modes = ['Hold', 'ShR', 'ShL', 'Load'];
  return [
    { id: 1, title: 'Step 1: Clock & Mode Signals', what: `CLK_Step=${state.clkStep}, Auto_EN=${state.autoEn}, Auto_CLK=${state.autoClk}, S=${(state.s >> 1) & 1}${state.s & 1}.` },
    { id: 2, title: 'Step 2: Clock Gating (AND + OR)', what: `AND checks Auto_EN & Auto_CLK = ${state.autoEn & state.autoClk}; OR combines with CLK_Step=${state.clkStep}.` },
    { id: 3, title: 'Step 3: 2-to-4 Decoder Gates', what: `Two NOT inverters + four AND gates decode S=${(state.s >> 1) & 1}${state.s & 1} into one active mode line.` },
    { id: 4, title: 'Step 4: CLK_Out & Mode LEDs', what: `CLK_Out = ${clkOut}; mode pin "${modes[state.s]}" lights up 1 while the other three stay 0.` },
  ];
}
