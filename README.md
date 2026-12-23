# COA Course Project — 8-Bit Bidirectional Universal Shift Register System (LG-4)

Interactive **Green & White 2D CircuitVerse Simulator + Optional 3D Hardware Showcase Website** and **15-Slide Interactive PowerPoint Presentation** for our Computer Organization and Architecture (COA) course project (**Learning Group 4**).

## Live Links & Deliverables
- **Primary Interactive Website (Vercel):** https://8-bit-bidirectional-universal-shift-register-system.vercel.app/
- **GitHub Pages Mirror:** https://syedisrarhussain976-lgtm.github.io/8-bit-bidirectional-universal-shift-register-system/
- **Public CircuitVerse Project:** https://circuitverse.org/users/491924/projects/8-bit-bidirectional-universal-shift-register-system
- **Interactive 15-Slide PPTX:** [`presentation/COA_Project_8Bit_USR_ProSim_Fade_v2.pptx`](presentation/COA_Project_8Bit_USR_ProSim_Fade_v2.pptx)
- **Shareable Starter Kit & Master Prompt (ZIP):** [`presentation/COA_PPT_Starter_Kit_Shareable.zip`](presentation/COA_PPT_Starter_Kit_Shareable.zip)
- **PPTX Generator Scripts & Plain-Text Master Prompt:** [`presentation/scripts/`](presentation/scripts/)
- **CircuitVerse Netlist File:** [`public/COA_Project_8Bit_USR_System.cv`](public/COA_Project_8Bit_USR_System.cv)

---

## Interactive Website Features
- **CircuitVerse-Authentic 2D Main Simulator (Default) + Optional 3D Silicon Board:**
  - Click green input pins directly on the left (`D[7:0]`, `S[1:0]`, `F[1:0]`, `Ext_SR`, `Ext_SL`, `CLK_Step`, `CLR`) and animate the 4-step signal flow across Dual `Usr4BitSlice` (`IC 74LS194`) nibble bays, `Dual 7-Segment HexDisplay` (`MSB/LSB`), and `Zero (Z)` / `Parity (P)` / `Sign (N)` LEDs.
  - Switch anytime to **3D Silicon View (Optional)** (`Three.js` orbitable board with extruded `Q7..Q0` bit cubes and traveling clock packets).
- **All 6 Interactive CircuitVerse Subcircuit Simulators:**
  - `8-Bit USR System` (Top-level integration & cascade bridge)
  - `UsrBitCell` (`4:1 Mode MUX` + edge-triggered `D Flip-Flop` + Hold loop)
  - `Usr4BitSlice` (4-bit `74LS194` slice with `SO_Left` / `SO_Right` expansion pins)
  - `ShiftFeedbackUnit` (`F=00` External Serial, `F=01` Circular Rotate, `F=10` Signed Arithmetic ASR `÷2`, `F=11` Johnson Twisted Ring)
  - `StatusFlagUnit` (`4:7` Nibble Splitter + authentic ANSI `NOR8` & `XOR8` logic gates + `Sign Q7`)
  - `ClockAndModeUnit` (ANSI `AND`/`OR` clock gating + `0:1` splitter, `2× NOT` inverters & `4× AND` one-hot mode decoder)
- **Zero-Knowledge 4-Step Story Walkthrough:** Displays all 4 plain-English explanation cards simultaneously underneath every simulator so anyone with zero prior hardware knowledge can follow along.
- **8 / 8 Verified Test Vectors (`TC-1`–`TC-8`):** One-click test scenarios covering Broadside Load (`0xA5`), Hold Immunity, Logical ShR (`0x52`), Serial ShL (`0xA5`), Circular Rotate (`0xD2`), Signed Arithmetic ShR (`-42 -> -21`), Asynchronous Reset (`CLR=1`), and Johnson Twisted Ring (`0x80`).

---

## Interactive 15-Slide Presentation (`COA_Project_8Bit_USR_ProSim_Fade_v2.pptx`)
Built directly from the website's Green & White design tokens and verified with Microsoft PowerPoint COM:
- **Clean Cover (Slide 1):** Shows only the Project Title, **Learning Group 4 (LG-4)**, and all 5 team members.
- **Clean Fade Transitions & Fade-In Text:** Smooth `Fade` transitions (`Morph` between Main Sim Step 1–2 and Step 3–4) and pure `Fade In` text/card entrances across all non-simulation elements.
- **Pro Step-by-Step Hardware Simulation Animations:**
  - Click-by-click `mainSeq` + on-slide `▶ Click: Animate / Simulate ...` button triggers (`interactiveSeq`) animating signal carrier orbs (`animMotion`), wire wipes (`wipe(right)`), staggered gate/cube ripple pulses (`animScale`), bit-shift movement (`Watch the Bits Move`), and fixed ANSI/IEEE vector logic gates (`NOR8`, `XOR8`, `AND`, `OR`, `NOT`, `4:1 MUX`).

---

## Learning Group 4 (LG-4) — Equal 20% Contributions
| Member | Reg No | Share | Equal Hardware & Viva Ownership |
| :--- | :--- | :--- | :--- |
| Syed Israr Hussain | 252U1R1235 | 20% Equal | `8-Bit USR System` & `HexDisplay` (Bus Integration, Splitters & Testbench) |
| Sylada Sai Manikanta Bharat | 252U1R1236 | 20% Equal | `UsrBitCell` (4:1 MUX + D Flip-Flop & Hold Checks) |
| Yerram Srijani | 252U1R1232 | 20% Equal | `Usr4BitSlice` (IC 74LS194 Nibble Cascade & `SO_R`/`SO_L` Bridge) |
| Sure Abhiram | 252U1R1234 | 20% Equal | `ShiftFeedbackUnit` (External / Circular / Signed ASR / Johnson Modes) |
| Ashish | 252U1R1233 | 20% Equal | `ClockAndModeUnit` & `StatusFlagUnit` (Clock Gating, 2-to-4 Decoder & Z/P/N Flags) |

---

## Local Development, Testing & Build
```bash
npm install
npm test         # Run automated hardware unit tests (TC-1..TC-8, subcircuits & stories)
npm run dev      # Start local Vite dev server
npm run build    # Build production bundle into dist/
```
