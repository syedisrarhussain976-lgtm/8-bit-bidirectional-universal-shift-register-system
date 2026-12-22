export function getBits(val) {
  const out = [];
  for (let bit = 7; bit >= 0; bit--) {
    out.push((val >> bit) & 1);
  }
  return out;
}

export function getFlags(val) {
  const bits = getBits(val);
  const z = val === 0 ? 1 : 0;
  const p = bits.reduce((acc, b) => acc ^ b, 0);
  const n = (val >> 7) & 1;
  const signedVal = val >= 128 ? val - 256 : val;
  return { z, p, n, signedVal, hexMsb: ((val >> 4) & 0xf).toString(16).toUpperCase(), hexLsb: (val & 0xf).toString(16).toUpperCase() };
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
      narration: 'Async CLR=1 overrides clock and clears all 8 D Flip-Flops to 00000000 (0x00).',
    };
  }

  let nextQ = q;
  const muxTargets = [];
  if (s === 0) {
    nextQ = q;
    for (let b = 7; b >= 0; b--) muxTargets.push((q >> b) & 1);
  } else if (s === 1) {
    nextQ = ((srIn & 1) << 7) | (q >> 1);
    for (let b = 7; b >= 0; b--) muxTargets.push(b === 7 ? srIn : (q >> (b + 1)) & 1);
  } else if (s === 2) {
    nextQ = ((q << 1) & 0xff) | (slIn & 1);
    for (let b = 7; b >= 0; b--) muxTargets.push(b === 0 ? slIn : (q >> (b - 1)) & 1);
  } else {
    nextQ = d & 0xff;
    for (let b = 7; b >= 0; b--) muxTargets.push((d >> b) & 1);
  }

  const modeLabels = ['Hold (I0 -> Q)', `Shift Right (I1: ${srSource} -> Q7)`, `Shift Left (I2: ${slSource} -> Q0)`, 'Parallel Load (I3 -> D[7:0])'];
  return {
    nextQ,
    srIn,
    slIn,
    srSource,
    slSource,
    muxTargets,
    narration: `${modeLabels[s]} computes next register value 0x${nextQ.toString(16).toUpperCase().padStart(2, '0')} (${nextQ.toString(2).padStart(8, '0')}).`,
  };
}
