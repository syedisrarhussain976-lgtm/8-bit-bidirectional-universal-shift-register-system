import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw } from 'lucide-react';
import { getBits, resolveFeedbackInputs } from '../data/usrLogic';

function makeLabelTexture(topLabel, bitVal, isOne) {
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
  ctx.font = 'bold 40px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(topLabel, 128, 72);

  ctx.fillStyle = isOne ? '#ffffff' : '#0f172a';
  ctx.font = 'bold 124px "JetBrains Mono", monospace';
  ctx.fillText(String(bitVal), 128, 200);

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
    const height = container.clientHeight || 380;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4fbf7);
    scene.fog = new THREE.Fog(0xf4fbf7, 16, 36);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 6.4, 11.4);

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
      camera.position.set(0, 6.4, 11.4);
      controls.target.set(0, 0.6, 0);
      controls.update();
    };

    // Soft bright white & emerald studio lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xd1fae5, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(6, 12, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    scene.add(keyLight);

    const emeraldRim = new THREE.PointLight(0x10b981, 1.5, 22);
    emeraldRim.position.set(-6, 4, -5);
    scene.add(emeraldRim);

    // Base ceramic white & emerald PCB slab
    const boardGeo = new THREE.BoxGeometry(12.8, 0.42, 4.8);
    const boardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.08 });
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.y = -0.22;
    board.receiveShadow = true;
    scene.add(board);

    const rimMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.3, metalness: 0.25 });
    const rim = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.2, 5.0), rimMat);
    rim.position.y = -0.36;
    scene.add(rim);

    // Subtle green grid floor underneath PCB
    const grid = new THREE.GridHelper(32, 32, 0x6ee7b7, 0xd1fae5);
    grid.position.y = -0.47;
    scene.add(grid);

    // Dual 74LS194 slice mounting pads
    const slicePadGeo = new THREE.BoxGeometry(5.15, 0.08, 2.55);
    const upperPad = new THREE.Mesh(
      slicePadGeo,
      new THREE.MeshStandardMaterial({ color: 0xecfdf5, roughness: 0.4 })
    );
    upperPad.position.set(-2.95, 0.03, 0);
    upperPad.receiveShadow = true;
    scene.add(upperPad);

    const lowerPad = new THREE.Mesh(
      slicePadGeo,
      new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.4 })
    );
    lowerPad.position.set(2.95, 0.03, 0);
    lowerPad.receiveShadow = true;
    scene.add(lowerPad);

    // Cascade bridge Q4 <-> Q3 bar
    const bridgeGeo = new THREE.BoxGeometry(0.95, 0.14, 0.65);
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    });
    const bridge = new THREE.Mesh(bridgeGeo, bridgeMat);
    bridge.position.set(0, 0.09, 0);
    scene.add(bridge);

    // Clock pulse rail along front edge
    const clkRailGeo = new THREE.BoxGeometry(10.8, 0.08, 0.18);
    const clkRailMat = new THREE.MeshStandardMaterial({ color: 0xa7f3d0, emissive: 0x10b981, emissiveIntensity: 0.1 });
    const clkRail = new THREE.Mesh(clkRailGeo, clkRailMat);
    clkRail.position.set(0, 0.05, 1.48);
    scene.add(clkRail);

    // 8 3D Bit Cubes Q7..Q0
    const cubeX = [];
    for (let i = 0; i < 8; i++) {
      const x = -4.65 + i * 1.14 + (i >= 4 ? 1.32 : 0);
      cubeX.push(x);
    }

    const cubes = [];
    const glowBases = [];
    let lastBitState = Array(8).fill(-1);

    for (let i = 0; i < 8; i++) {
      const sideMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.12 });
      const topMat = new THREE.MeshStandardMaterial({ map: makeLabelTexture(`Q${7 - i}`, 0, false), roughness: 0.2 });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.94, 0.94),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      mesh.position.set(cubeX[i], 0.54, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      cubes.push({ mesh, sideMat, topMat });

      const baseRing = new THREE.Mesh(
        new THREE.BoxGeometry(1.04, 0.06, 1.04),
        new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.2 })
      );
      baseRing.position.set(cubeX[i], 0.08, 0);
      scene.add(baseRing);
      glowBases.push(baseRing);
    }

    // Animated 3D Signal Carrier Orbs (travel along arcs during microStep)
    const orbGroup = new THREE.Group();
    scene.add(orbGroup);
    const orbs = [];
    for (let k = 0; k < 8; k++) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 20),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.85,
          roughness: 0.15,
        })
      );
      orb.visible = false;
      orbGroup.add(orb);
      orbs.push(orb);
    }

    // Circular Feedback Wraparound Arch Curve (Visible subtly behind board)
    const archPts = [];
    for (let t = 0; t <= 24; t++) {
      const u = t / 24;
      const x = THREE.MathUtils.lerp(cubeX[7], cubeX[0], u);
      const y = 0.6 + Math.sin(u * Math.PI) * 1.45;
      const z = -Math.sin(u * Math.PI) * 1.45;
      archPts.push(new THREE.Vector3(x, y, z));
    }
    const archCurve = new THREE.CatmullRomCurve3(archPts);
    const archGeo = new THREE.TubeGeometry(archCurve, 32, 0.035, 8, false);
    const archMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      emissive: 0x10b981,
      emissiveIntensity: 0.15,
      transparent: true,
      opacity: 0.65,
    });
    const archMesh = new THREE.Mesh(archGeo, archMat);
    scene.add(archMesh);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { q: curQ, s: curS, f: curF, extSR: curSR, extSL: curSL, clr: curCLR, microStep: step } = stateRef.current;
      const bits = getBits(curQ);
      const fb = resolveFeedbackInputs({ q: curQ, f: curF, extSR: curSR, extSL: curSL });

      // Update cubes smoothly
      for (let i = 0; i < 8; i++) {
        const isOne = bits[i] === 1;
        const { mesh, sideMat, topMat } = cubes[i];

        if (lastBitState[i] !== bits[i]) {
          lastBitState[i] = bits[i];
          if (topMat.map) topMat.map.dispose();
          topMat.map = makeLabelTexture(`Q${7 - i}`, bits[i], isOne);
          topMat.needsUpdate = true;
        }

        const targetY = isOne ? 1.02 + Math.sin(t * 2.2 + i * 0.45) * 0.06 : 0.54;
        mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, targetY, 0.12);

        const targetScale = step === 3 ? 1.12 : 1.0;
        mesh.scale.setScalar(THREE.MathUtils.lerp(mesh.scale.x, targetScale, 0.15));

        const targetRotX = isOne ? Math.sin(t * 1.4 + i * 0.5) * 0.08 : 0;
        mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, targetRotX, 0.1);

        const targetColor = curCLR === 1 ? 0xef4444 : isOne ? 0x10b981 : 0xffffff;
        sideMat.color.lerp(new THREE.Color(targetColor), 0.14);
        sideMat.emissive.setHex(isOne && curCLR === 0 ? 0x059669 : 0x000000);
        sideMat.emissiveIntensity = isOne ? (step >= 2 ? 0.35 : 0.18) : 0;

        glowBases[i].material.emissiveIntensity = isOne ? 0.55 : 0.08;
        glowBases[i].material.color.setHex(isOne ? 0x10b981 : 0xd1fae5);
      }

      // Highlight Feedback Arch when Circular/Johnson feedback is active
      const showFeedbackArch = curS !== 0 && curS !== 3 && curF >= 1;
      archMat.emissiveIntensity = showFeedbackArch && step >= 1 ? 0.85 : 0.12;
      archMat.opacity = showFeedbackArch ? 0.92 : 0.35;

      // Clock Rail sweep when step === 3
      clkRailMat.emissiveIntensity = step === 3 ? 0.95 + Math.sin(t * 10) * 0.3 : 0.12;
      bridgeMat.emissiveIntensity = (curS === 1 || curS === 2) && step >= 2 ? 0.95 : 0.25;

      // 3D Traveling Signal Orbs during animations!
      const loopU = (t * 0.85) % 1;
      orbs.forEach((o) => { o.visible = false; });

      if (step === 1 || step === 2) {
        if (curS === 1) {
          // Shift Right orbs: Q7 -> Q6 -> ... -> Q0 + Feedback into Q7
          for (let i = 0; i < 7; i++) {
            orbs[i].visible = true;
            orbs[i].position.set(
              THREE.MathUtils.lerp(cubeX[i], cubeX[i + 1], loopU),
              1.18 + Math.sin(loopU * Math.PI) * 0.35,
              0
            );
          }
          if (curF === 1) {
            const p = archCurve.getPoint(loopU);
            orbs[7].visible = true;
            orbs[7].position.copy(p);
          } else {
            orbs[7].visible = true;
            orbs[7].position.set(THREE.MathUtils.lerp(cubeX[0] - 1.4, cubeX[0], loopU), 1.35, curF === 2 ? -0.5 : 0);
          }
        } else if (curS === 2) {
          // Shift Left orbs: Q0 -> Q1 -> ... -> Q7
          for (let i = 7; i > 0; i--) {
            orbs[i].visible = true;
            orbs[i].position.set(
              THREE.MathUtils.lerp(cubeX[i], cubeX[i - 1], loopU),
              1.18 + Math.sin(loopU * Math.PI) * 0.35,
              0
            );
          }
          orbs[0].visible = true;
          orbs[0].position.set(THREE.MathUtils.lerp(cubeX[7] + 1.4, cubeX[7], loopU), 1.35, 0);
        } else if (curS === 3) {
          // Parallel Load vertical drops into all 8 cubes
          for (let i = 0; i < 8; i++) {
            orbs[i].visible = true;
            orbs[i].position.set(cubeX[i], THREE.MathUtils.lerp(2.4, 1.05, loopU), 0);
          }
        } else {
          // Hold loop gently pulses over each cube
          for (let i = 0; i < 8; i++) {
            orbs[i].visible = true;
            const ang = t * 3 + i;
            orbs[i].position.set(cubeX[i] + Math.cos(ang) * 0.32, 1.55, Math.sin(ang) * 0.32);
          }
        }
      } else if (step === 3) {
        // Rising CLK wave orb racing along front Clock Rail
        orbs[0].visible = true;
        orbs[0].position.set(THREE.MathUtils.lerp(-5.3, 5.3, loopU), 0.25, 1.48);
      }

      // Suppress unused check
      void fb;

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 380;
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

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border-2 border-emerald-200 bg-white shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-emerald-50/90 border-b border-emerald-200">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 uppercase tracking-wider">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          Interactive 3D Silicon Stage (Drag to Rotate 360° • Scroll to Zoom)
        </div>
        <button
          type="button"
          onClick={() => resetCamRef.current?.()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
        >
          <RotateCcw size={13} />
          Reset View
        </button>
      </div>
      <div ref={mountRef} style={{ width: '100%', height: '360px', cursor: 'grab' }} />
    </div>
  );
}
