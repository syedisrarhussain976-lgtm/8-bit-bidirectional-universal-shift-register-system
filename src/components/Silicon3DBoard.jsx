import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw } from 'lucide-react';
import { getBits, getFlags, resolveFeedbackInputs } from '../data/usrLogic';

const WEIGHTS = [8, 4, 2, 1, 8, 4, 2, 1];

function makeCubeTopTexture(boxNum, weight, bitVal, isOne) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isOne ? '#059669' : '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = isOne ? '#a7f3d0' : '#bbf7d0';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = isOne ? '#d1fae5' : '#059669';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`Box ${boxNum} (x${weight})`, 128, 60);

  ctx.fillStyle = isOne ? '#ffffff' : '#0f172a';
  ctx.font = 'bold 116px "JetBrains Mono", monospace';
  ctx.fillText(String(bitVal), 128, 180);

  ctx.fillStyle = isOne ? '#a7f3d0' : '#64748b';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.fillText(isOne ? `+${weight}` : '+0', 128, 224);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function makeBoardSignTexture(text, bgHex, fgHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

export default function Silicon3DBoard({ q, s, f, extSR, extSL, clr, microStep }) {
  const mountRef = useRef(null);
  const stateRef = useRef({ q, s, f, extSR, extSL, clr, microStep });
  const resetCamRef = useRef(null);

  useEffect(() => {
    stateRef.current = { q, s, f, extSR, extSL, clr, microStep };
  }, [q, s, f, extSR, extSL, clr, microStep]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4fbf7);
    scene.fog = new THREE.Fog(0xf4fbf7, 16, 36);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 6.6, 11.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 6.5;
    controls.maxDistance = 20;
    controls.target.set(0, 0.6, 0);

    resetCamRef.current = () => {
      camera.position.set(0, 6.6, 11.4);
      controls.target.set(0, 0.6, 0);
      controls.update();
    };

    const hemi = new THREE.HemisphereLight(0xffffff, 0xd1fae5, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(6, 12, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const emeraldRim = new THREE.PointLight(0x10b981, 1.4, 22);
    emeraldRim.position.set(-6, 4, -5);
    scene.add(emeraldRim);

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(13.0, 0.42, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.08 })
    );
    board.position.y = -0.22;
    board.receiveShadow = true;
    scene.add(board);

    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(13.2, 0.2, 5.4),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.3, metalness: 0.25 })
    );
    rim.position.y = -0.36;
    scene.add(rim);

    const grid = new THREE.GridHelper(32, 32, 0x6ee7b7, 0xd1fae5);
    grid.position.y = -0.47;
    scene.add(grid);

    const upperPad = new THREE.Mesh(
      new THREE.BoxGeometry(5.15, 0.08, 2.75),
      new THREE.MeshStandardMaterial({ color: 0xecfdf5, roughness: 0.4 })
    );
    upperPad.position.set(-2.95, 0.03, 0);
    upperPad.receiveShadow = true;
    scene.add(upperPad);

    const lowerPad = new THREE.Mesh(
      new THREE.BoxGeometry(5.15, 0.08, 2.75),
      new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.4 })
    );
    lowerPad.position.set(2.95, 0.03, 0);
    lowerPad.receiveShadow = true;
    scene.add(lowerPad);

    // Friendly 3D Board Signs
    const leftSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.52),
      new THREE.MeshBasicMaterial({ map: makeBoardSignTexture('LEFT 4 BOXES (8,4,2,1)', '#059669', '#ffffff') })
    );
    leftSign.rotation.x = -Math.PI / 2;
    leftSign.position.set(-2.95, 0.085, 1.05);
    scene.add(leftSign);

    const rightSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.52),
      new THREE.MeshBasicMaterial({ map: makeBoardSignTexture('RIGHT 4 BOXES (8,4,2,1)', '#047857', '#ffffff') })
    );
    rightSign.rotation.x = -Math.PI / 2;
    rightSign.position.set(2.95, 0.085, 1.05);
    scene.add(rightSign);

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.14, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.35 })
    );
    bridge.position.set(0, 0.09, 0);
    scene.add(bridge);

    const clkRailMat = new THREE.MeshStandardMaterial({ color: 0xa7f3d0, emissive: 0x10b981, emissiveIntensity: 0.1 });
    const clkRail = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.08, 0.2), clkRailMat);
    clkRail.position.set(0, 0.05, 1.75);
    scene.add(clkRail);

    const bellSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 0.42),
      new THREE.MeshBasicMaterial({ map: makeBoardSignTexture('BELL WIRE (RINGS ALL BOXES TOGETHER)', '#ecfdf5', '#065f46') })
    );
    bellSign.rotation.x = -Math.PI / 2;
    bellSign.position.set(0, 0.04, 2.15);
    scene.add(bellSign);

    const cubeX = [];
    for (let i = 0; i < 8; i++) {
      cubeX.push(-4.65 + i * 1.14 + (i >= 4 ? 1.32 : 0));
    }

    const cubes = [];
    const glowBases = [];
    const lastBitState = Array(8).fill(-1);

    for (let i = 0; i < 8; i++) {
      const sideMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.12 });
      const topMat = new THREE.MeshStandardMaterial({ map: makeCubeTopTexture(7 - i, WEIGHTS[i], 0, false), roughness: 0.2 });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.96, 0.96),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      mesh.position.set(cubeX[i], 0.54, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      cubes.push({ mesh, sideMat, topMat });

      const baseRing = new THREE.Mesh(
        new THREE.BoxGeometry(1.06, 0.06, 1.06),
        new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.2 })
      );
      baseRing.position.set(cubeX[i], 0.08, 0);
      scene.add(baseRing);
      glowBases.push(baseRing);
    }

    const orbs = [];
    for (let k = 0; k < 8; k++) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.85 })
      );
      orb.visible = false;
      scene.add(orb);
      orbs.push(orb);
    }

    const archPts = [];
    for (let t = 0; t <= 24; t++) {
      const u = t / 24;
      archPts.push(new THREE.Vector3(
        THREE.MathUtils.lerp(cubeX[7], cubeX[0], u),
        0.6 + Math.sin(u * Math.PI) * 1.45,
        -Math.sin(u * Math.PI) * 1.45
      ));
    }
    const archCurve = new THREE.CatmullRomCurve3(archPts);
    const archMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0, emissive: 0x10b981, emissiveIntensity: 0.15, transparent: true, opacity: 0.65,
    });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 32, 0.035, 8, false), archMat));

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { q: curQ, s: curS, f: curF, clr: curCLR, microStep: step } = stateRef.current;
      const bits = getBits(curQ);

      for (let i = 0; i < 8; i++) {
        const isOne = bits[i] === 1;
        const { mesh, sideMat, topMat } = cubes[i];

        if (lastBitState[i] !== bits[i]) {
          lastBitState[i] = bits[i];
          if (topMat.map) topMat.map.dispose();
          topMat.map = makeCubeTopTexture(7 - i, WEIGHTS[i], bits[i], isOne);
          topMat.needsUpdate = true;
        }

        const targetY = isOne ? 1.04 + Math.sin(t * 2.2 + i * 0.45) * 0.06 : 0.54;
        mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, targetY, 0.12);
        mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.scale.x, step === 3 ? 1.12 : 1.0, 0.15));
        mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, isOne ? Math.sin(t * 1.4 + i * 0.5) * 0.08 : 0, 0.1);

        sideMat.color.lerp(new THREE.Color(curCLR === 1 ? 0xef4444 : isOne ? 0x10b981 : 0xffffff), 0.14);
        sideMat.emissive.setHex(isOne && curCLR === 0 ? 0x059669 : 0x000000);
        sideMat.emissiveIntensity = isOne ? (step >= 2 ? 0.35 : 0.18) : 0;

        glowBases[i].material.emissiveIntensity = isOne ? 0.55 : 0.08;
        glowBases[i].material.color.setHex(isOne ? 0x10b981 : 0xd1fae5);
      }

      const showArch = curS !== 0 && curS !== 3 && curF >= 1;
      archMat.emissiveIntensity = showArch && step >= 1 ? 0.85 : 0.12;
      archMat.opacity = showArch ? 0.92 : 0.35;

      clkRailMat.emissiveIntensity = step === 3 ? 0.95 + Math.sin(t * 10) * 0.3 : 0.12;

      const loopU = (t * 0.85) % 1;
      orbs.forEach((o) => { o.visible = false; });

      if (step === 1 || step === 2) {
        if (curS === 1) {
          for (let i = 0; i < 7; i++) {
            orbs[i].visible = true;
            orbs[i].position.set(THREE.MathUtils.lerp(cubeX[i], cubeX[i + 1], loopU), 1.2 + Math.sin(loopU * Math.PI) * 0.35, 0);
          }
          orbs[7].visible = true;
          if (curF === 1) orbs[7].position.copy(archCurve.getPoint(loopU));
          else orbs[7].position.set(THREE.MathUtils.lerp(cubeX[0] - 1.4, cubeX[0], loopU), 1.35, 0);
        } else if (curS === 2) {
          for (let i = 7; i > 0; i--) {
            orbs[i].visible = true;
            orbs[i].position.set(THREE.MathUtils.lerp(cubeX[i], cubeX[i - 1], loopU), 1.2 + Math.sin(loopU * Math.PI) * 0.35, 0);
          }
          orbs[0].visible = true;
          orbs[0].position.set(THREE.MathUtils.lerp(cubeX[7] + 1.4, cubeX[7], loopU), 1.35, 0);
        } else if (curS === 3) {
          for (let i = 0; i < 8; i++) {
            orbs[i].visible = true;
            orbs[i].position.set(cubeX[i], THREE.MathUtils.lerp(2.4, 1.05, loopU), 0);
          }
        } else {
          for (let i = 0; i < 8; i++) {
            orbs[i].visible = true;
            const ang = t * 3 + i;
            orbs[i].position.set(cubeX[i] + Math.cos(ang) * 0.32, 1.55, Math.sin(ang) * 0.32);
          }
        }
      } else if (step === 3) {
        orbs[0].visible = true;
        orbs[0].position.set(THREE.MathUtils.lerp(-5.3, 5.3, loopU), 0.25, 1.75);
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(rafId);
      cubes.forEach(({ topMat }) => { if (topMat.map) topMat.map.dispose(); });
      renderer.dispose();
    };
  }, []);

  const flags = getFlags(q);
  const { srIn, slIn } = resolveFeedbackInputs({ q, f, extSR, extSL });
  const stageCaption = [
    `Ready! Left 4 Boxes = Hex "${flags.hexMsb}", Right 4 Boxes = Hex "${flags.hexLsb}" (0x${flags.hexMsb}${flags.hexLsb}).`,
    `Step 1: Helper picks ${s === 1 ? srIn : slIn} to walk into the empty end box while everyone gets ready.`,
    'Step 2: Watch the green glow balls show every box peeking at where its NEW number comes from!',
    'Step 3: DING! Green bell pulse travels along the front rail — all 8 3D boxes swap together!',
    `Step 4: Tall 1-cubes add their (8,4,2,1) weights -> Hex 0x${flags.hexMsb}${flags.hexLsb}!`,
  ][microStep];

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border-2 border-emerald-200 bg-white shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-emerald-50/90 border-b border-emerald-200">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 uppercase tracking-wider">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          Optional 3D Toy-Box Stage (Tall Green = 1 • Low White = 0 • Drag to Rotate)
        </div>
        <button
          type="button"
          onClick={() => resetCamRef.current?.()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
        >
          <RotateCcw size={13} />
          Reset 3D Camera
        </button>
      </div>
      <div ref={mountRef} style={{ width: '100%', height: '355px', cursor: 'grab' }} />
      <div className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-bold flex flex-wrap items-center justify-between gap-2">
        <span>{stageCaption}</span>
        <span className="mono text-emerald-100">HEX: {flags.hexMsb}{flags.hexLsb} | Z={flags.z} P={flags.p} N={flags.n}</span>
      </div>
    </div>
  );
}
