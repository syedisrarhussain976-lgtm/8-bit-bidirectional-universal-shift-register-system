# COA Course Project — 8-Bit Bidirectional Universal Shift Register System

Interactive **Green & White 3D Hardware Demonstration Website** for our Computer Organization and Architecture (COA) course project implemented in **CircuitVerse**.

## Live Links
- **Live Interactive Website:** https://8-bit-bidirectional-universal-shift-register-system.vercel.app/
- **GitHub Pages Mirror:** https://syedisrarhussain976-lgtm.github.io/8-bit-bidirectional-universal-shift-register-system/
- **Public CircuitVerse Simulation:** https://circuitverse.org/users/491924/projects/8-bit-bidirectional-universal-shift-register-system

## Key Features
- **Interactive 3D Three.js Hardware Stage:** Orbitable 360° green-and-white silicon board with 8 floating bit cubes (`Q7..Q0`), cascaded `Usr4BitSlice` bays, clock wave rail, and traveling 3D signal packets.
- **4-Step Micro-Step Pipeline:** Visualizes *(1)* Mode & Feedback decoding (`ClockAndModeUnit` + `ShiftFeedbackUnit`), *(2)* 4:1 MUX steering & `SO_R`/`SO_L` cascade bridge, *(3)* rising clock latch across all 8 D Flip-Flops, and *(4)* real-time `Zero (Z)`, `Parity (P)`, `Sign (N)` flags & HexDisplay update.
- **8/8 Verified Test Scenarios:** One-click presets (`TC-1` Parallel Load `0xA5` through `TC-8` Johnson Twisted Ring).
- **6 CircuitVerse Scopes + Live Canvas Embed:** Interactive explorer with live schematic captures (`Main.png`, `Slice.png`, `Cell.png`, `Feedback.png`, `Flags.png`, `Clock.png`).

## Learning Group Team (Equal 20% Contributions)
| Member | Reg No | Share | Equal Hardware & Viva Ownership |
| :--- | :--- | :--- | :--- |
| Syed Israr Hussain | 252U1R1235 | 20% | `8-Bit USR System` (Bus Integration, Splitters & Testbench) |
| Sylada Sai Manikanta Bharat | 252U1R1236 | 20% | `UsrBitCell` (4:1 MUX + D Flip-Flop & Hold Checks) |
| Yerram Srijani | 252U1R1232 | 20% | `Usr4BitSlice` (IC 74LS194 Nibble Cascade & Bridge) |
| Sure Abhiram | 252U1R1234 | 20% | `ShiftFeedbackUnit` (External / Circular / ASR / Johnson) |
| Ashish | 252U1R1233 | 20% | `ClockAndModeUnit` & `StatusFlagUnit` |
