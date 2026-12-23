import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getBits,
  getFlags,
  resolveFeedbackInputs,
  computeNextRegisterState,
  evalUsrBitCell,
  evalUsr4BitSlice,
  buildAllFourSteps,
  buildSubcircuitFourSteps,
  buildKidFriendlyStory,
} from '../src/data/usrLogic.js';
import { TEST_CASES, MODES, FEEDBACK_TYPES } from '../src/data/projectData.js';

describe('Bit & Flag Decoding (StatusFlagUnit)', () => {
  it('decodes 8-bit MSB-first vectors accurately', () => {
    assert.deepEqual(getBits(0x00), [0, 0, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(getBits(0xa5), [1, 0, 1, 0, 0, 1, 0, 1]);
    assert.deepEqual(getBits(0xff), [1, 1, 1, 1, 1, 1, 1, 1]);
  });

  it('computes Zero (Z), Odd Parity (P), Sign (N), nibbles, hex, and signed decimal', () => {
    const fZero = getFlags(0x00);
    assert.equal(fZero.z, 1);
    assert.equal(fZero.p, 0);
    assert.equal(fZero.n, 0);
    assert.equal(fZero.hexMsb, '0');
    assert.equal(fZero.hexLsb, '0');
    assert.equal(fZero.signedVal, 0);

    const fA5 = getFlags(0xa5);
    assert.equal(fA5.z, 0);
    assert.equal(fA5.p, 0); // 4 ones -> even
    assert.equal(fA5.n, 1);
    assert.equal(fA5.hexMsb, 'A');
    assert.equal(fA5.hexLsb, '5');
    assert.equal(fA5.signedVal, -91);

    const f52 = getFlags(0x52);
    assert.equal(f52.z, 0);
    assert.equal(f52.p, 1); // 3 ones -> odd
    assert.equal(f52.n, 0);
    assert.equal(f52.hexMsb, '5');
    assert.equal(f52.hexLsb, '2');
    assert.equal(f52.signedVal, 82);

    const fNeg = getFlags(0xd6);
    assert.equal(fNeg.signedVal, -42);
    assert.equal(getFlags(0xeb).signedVal, -21);
  });
});

describe('ShiftFeedbackUnit Multiplexing (F[1:0])', () => {
  it('routes all 4 feedback modes cleanly', () => {
    assert.deepEqual(
      resolveFeedbackInputs({ q: 0xa5, f: 0, extSR: 1, extSL: 0 }),
      { srIn: 1, slIn: 0, srSource: 'Ext_SR', slSource: 'Ext_SL' }
    );
    // Circular Rotate on 0xA5 (Q7=1, Q0=1)
    const rot = resolveFeedbackInputs({ q: 0xa5, f: 1, extSR: 0, extSL: 0 });
    assert.equal(rot.srIn, 1);
    assert.equal(rot.slIn, 1);

    // Arithmetic Shift on 0xD6 (Q7=1)
    const asr = resolveFeedbackInputs({ q: 0xd6, f: 2, extSR: 0, extSL: 1 });
    assert.equal(asr.srIn, 1);
    assert.equal(asr.slIn, 0);

    // Johnson Twisted Ring on 0x00 (Q7=0 -> ~Q7=1, Q0=0 -> ~Q0=1)
    const johnson = resolveFeedbackInputs({ q: 0x00, f: 3, extSR: 0, extSL: 0 });
    assert.equal(johnson.srIn, 1);
    assert.equal(johnson.slIn, 1);
  });
});

describe('8-Bit Canonical Project Test Vectors (TC-1 .. TC-8)', () => {
  it('defines 4 modes and 4 feedback types', () => {
    assert.equal(MODES.length, 4);
    assert.equal(FEEDBACK_TYPES.length, 4);
    assert.equal(TEST_CASES.length, 8);
  });

  for (const tc of TEST_CASES) {
    it(`${tc.id}: ${tc.title}`, () => {
      const sim = computeNextRegisterState({
        q: tc.initQ,
        d: tc.d,
        s: tc.s,
        f: tc.f,
        extSR: tc.extSR,
        extSL: tc.extSL,
        clr: tc.clr,
      });
      assert.equal(sim.nextQ, tc.expectedQ);

      const fl = getFlags(sim.nextQ);
      const formattedFlags = `Z=${fl.z}, P=${fl.p}, N=${fl.n}`;
      assert.equal(formattedFlags, tc.flags);
    });
  }

  it('propagates ~Q7 into SR_In cleanly on F=11 right shifts', () => {
    let q = 0x00;
    const sequence = [];
    for (let step = 0; step < 8; step++) {
      q = computeNextRegisterState({ q, d: 0, s: 1, f: 3, extSR: 0, extSL: 0, clr: 0 }).nextQ;
      sequence.push(q);
    }
    assert.deepEqual(sequence, [0x80, 0x40, 0xa0, 0x50, 0xa8, 0x54, 0xaa, 0x55]);
  });
});

describe('Subcircuit Hardware Units (UsrBitCell & Usr4BitSlice)', () => {
  it('evaluates UsrBitCell 4:1 MUX and async CLR', () => {
    const base = { qBit: 1, rightIn: 0, leftIn: 1, parIn: 0 };
    assert.equal(evalUsrBitCell({ ...base, s: 0, clr: 0 }).nextQ, 1);
    assert.equal(evalUsrBitCell({ ...base, s: 1, clr: 0 }).nextQ, 0);
    assert.equal(evalUsrBitCell({ ...base, s: 2, clr: 0 }).nextQ, 1);
    assert.equal(evalUsrBitCell({ ...base, s: 3, clr: 0 }).nextQ, 0);
    assert.equal(evalUsrBitCell({ ...base, s: 3, clr: 1 }).nextQ, 0);
    assert.equal(evalUsrBitCell({ qBit: 1, rightIn: 1, leftIn: 1, parIn: 1, s: 0, clr: 1 }).nextQ, 0);
  });

  it('evaluates Usr4BitSlice cascade outputs SO_R and SO_L', () => {
    // 1010 (0xA) shift right with SR_In=1 -> 1101 (0xD), SO_R=1, SO_L=1
    const shr = evalUsr4BitSlice({ q4: 0b1010, d4: 0, srIn: 1, slIn: 0, s: 1, clr: 0 });
    assert.equal(shr.nextQ4, 0b1101);
    assert.equal(shr.soR, 1);
    assert.equal(shr.soL, 1);

    // 1010 (0xA) shift left with SL_In=1 -> 0101 (0x5), SO_R=1, SO_L=0
    const shl = evalUsr4BitSlice({ q4: 0b1010, d4: 0, srIn: 0, slIn: 1, s: 2, clr: 0 });
    assert.equal(shl.nextQ4, 0b0101);
    assert.equal(shl.soR, 1);
    assert.equal(shl.soL, 0);

    // Parallel Load & Clear
    assert.equal(evalUsr4BitSlice({ q4: 0b0000, d4: 0b1100, srIn: 0, slIn: 0, s: 3, clr: 0 }).nextQ4, 0b1100);
    assert.equal(evalUsr4BitSlice({ q4: 0b1111, d4: 0b1111, srIn: 1, slIn: 1, s: 3, clr: 1 }).nextQ4, 0b0000);
  });
});

describe('Step-by-Step Narration & Story Builders', () => {
  it('returns 4 consistent step cards across main and all 5 subcircuits', () => {
    for (let step = 0; step <= 4; step++) {
      const mainSteps = buildAllFourSteps({ q: 0xa5, beforeQ: 0x00, d: 0xa5, s: 3, f: 0, extSR: 0, extSL: 0, clr: 0, microStep: step });
      assert.equal(mainSteps.length, 4);
      const story = buildKidFriendlyStory({ q: 0xa5, beforeQ: 0x00, d: 0xa5, s: 3, f: 0, extSR: 0, extSL: 0, clr: 0, microStep: step });
      assert.ok(story.headline && story.boxMoves.length === 8);
    }

    assert.equal(buildSubcircuitFourSteps('cell', { qBit: 1, beforeQBit: 0, rightIn: 1, leftIn: 0, parIn: 1, s: 3, clr: 0 }, 3).length, 4);
    assert.equal(buildSubcircuitFourSteps('slice', { q4: 0xa, beforeQ4: 0x5, d4: 0xa, srIn: 0, slIn: 1, s: 1, clr: 0 }, 2).length, 4);
    assert.equal(buildSubcircuitFourSteps('feedback', { q7: 1, q0: 0, extSR: 0, extSL: 1, f: 1 }, 1).length, 4);
    assert.equal(buildSubcircuitFourSteps('flags', { q: 0xa5 }, 4).length, 4);
    assert.equal(buildSubcircuitFourSteps('clock', { clkStep: 1, autoEn: 0, autoClk: 1, s: 1 }, 3).length, 4);
  });
});
