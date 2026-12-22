import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface VelvetThreeSceneProps {
  className?: string;
  intensity?: 'hero' | 'subtle';
}

// Pre-allocated math helpers outside render loop (zero GC)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export const VelvetThreeScene: React.FC<VelvetThreeSceneProps> = ({
  className = '',
  intensity = 'hero',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Detect software WebGL strictly by renderer string (never user-agent)
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Procedural Studio Environment Reflections (critical for gold & turquoise PBR)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, intensity === 'hero' ? 6.8 : 7.8);

    // Balanced warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xc6f1f7, 0x071e26, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.2);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x00d2e0, 2.0);
    rimLight.position.set(-6, -2, -3);
    scene.add(rimLight);

    const champagnePoint = new THREE.PointLight(0xd9be86, 12, 18);
    champagnePoint.position.set(3.2, 2.2, 3.5);
    scene.add(champagnePoint);

    // Composite multi-part sculptural luxury centerpiece (dental precision aesthetic)
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // Offset slightly right on desktop hero so it frames the official emblem area
    coreGroup.position.set(intensity === 'hero' ? 1.85 : 0, 0, 0);

    // 1. Primary outer beveled precision ring (Brushed champagne gold)
    const goldMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xc6a972,
      metalness: 0.94,
      roughness: 0.22,
      clearcoat: 0.5,
    });
    const outerRingGeo = new THREE.TorusGeometry(2.15, 0.032, 24, 120);
    const outerRing = new THREE.Mesh(outerRingGeo, goldMaterial);
    coreGroup.add(outerRing);

    // 2. Secondary tilted turquoise crystal arc
    const turquoiseMat = new THREE.MeshPhysicalMaterial({
      color: 0x00a8b5,
      metalness: 0.35,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      emissive: 0x00525c,
      emissiveIntensity: 0.45,
    });
    const midArcGeo = new THREE.TorusGeometry(1.78, 0.048, 20, 96, Math.PI * 1.45);
    const midArc = new THREE.Mesh(midArcGeo, turquoiseMat);
    midArc.rotation.x = Math.PI * 0.22;
    midArc.rotation.y = Math.PI * 0.18;
    coreGroup.add(midArc);

    // 3. Tertiary fine inner platinum ring
    const platinumMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f4f7,
      metalness: 0.88,
      roughness: 0.16,
    });
    const innerRingGeo = new THREE.TorusGeometry(1.48, 0.018, 16, 96);
    const innerRing = new THREE.Mesh(innerRingGeo, platinumMat);
    innerRing.rotation.x = -Math.PI * 0.28;
    coreGroup.add(innerRing);

    // 4. Sculptural translucent pearl-teal faceted crystal nodes orbiting the emblem
    const nodeGeo = new THREE.OctahedronGeometry(0.11, 1);
    const nodeMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff8fb,
      metalness: 0.2,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: isSoftwareGl ? 0.78 : 0.88,
    });
    const orbitNodes: Array<{ mesh: THREE.Mesh; radius: number; angle: number; speed: number; tilt: number }> = [];
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(nodeGeo, i % 2 === 0 ? goldMaterial : nodeMat);
      const radius = 1.78 + (i % 3) * 0.24;
      const angle = (i / 6) * Math.PI * 2;
      orbitNodes.push({
        mesh,
        radius,
        angle,
        speed: 0.22 + (i % 3) * 0.07,
        tilt: (i - 2.5) * 0.25,
      });
      coreGroup.add(mesh);
    }

    // 5. Fine tick-marks around precision outer dial using InstancedMesh
    const tickCount = 36;
    const tickGeo = new THREE.BoxGeometry(0.018, 0.09, 0.018);
    const tickInst = new THREE.InstancedMesh(tickGeo, platinumMat, tickCount);
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const r = 2.15;
      _dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      _dummy.rotation.set(0, 0, a - Math.PI / 2);
      const major = i % 3 === 0 ? 1.55 : 0.85;
      _dummy.scale.set(1, major, 1);
      _dummy.updateMatrix();
      tickInst.setMatrixAt(i, _dummy.matrix);
    }
    tickInst.instanceMatrix.needsUpdate = true;
    tickInst.computeBoundingSphere();
    outerRing.add(tickInst);

    // 6. Ambient depth particle field (InstancedMesh for high GPU efficiency)
    const particleCount = isSoftwareGl ? 60 : 120;
    const pGeo = new THREE.SphereGeometry(0.028, 6, 6);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.InstancedMesh(pGeo, pMat, particleCount);
    const pData: Array<{ x: number; y: number; z: number; s: number; phase: number }> = [];
    for (let i = 0; i < particleCount; i++) {
      const px = (Math.random() - 0.5) * 14;
      const py = (Math.random() - 0.5) * 8;
      const pz = (Math.random() - 0.5) * 5 - 1.5;
      const ps = 0.4 + Math.random() * 1.1;
      pData.push({ x: px, y: py, z: pz, s: ps, phase: Math.random() * Math.PI * 2 });

      // Mix pearl white, icy turquoise, and champagne tint
      if (i % 5 === 0) _color.setHex(0xc6a972);
      else if (i % 3 === 0) _color.setHex(0x00d2e0);
      else _color.setHex(0xe6f4f7);
      particles.setColorAt(i, _color);

      _dummy.position.set(px, py, pz);
      _dummy.scale.setScalar(ps);
      _dummy.updateMatrix();
      particles.setMatrixAt(i, _dummy.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
    particles.computeBoundingSphere();
    scene.add(particles);

    // Pre-warm shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      // Center sculptural rings cleanly on narrow mobile viewports
      coreGroup.position.x = w < 960 ? 0 : intensity === 'hero' ? 1.85 : 0;
      coreGroup.scale.setScalar(w < 640 ? 0.65 : w < 1024 ? 0.85 : 1);
    };

    handleResize();
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);

    // Render loop with software-WebGL pacing guard
    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              timerId = window.setTimeout(poll, 6);
            } else {
              if (sync) gl.deleteSync(sync);
              timerId = window.setTimeout(cb, 80);
            }
          };
          timerId = window.setTimeout(poll, 6);
          return;
        }
      } catch {
        // fallback timeout
      }
      timerId = window.setTimeout(cb, 90);
    }

    const updateScene = (dt: number) => {
      elapsed += dt;
      const targetRotY = pointerRef.current.x * 0.32;
      const targetRotX = -pointerRef.current.y * 0.22;

      coreGroup.rotation.y = THREE.MathUtils.damp(coreGroup.rotation.y, targetRotY, 3.2, dt);
      coreGroup.rotation.x = THREE.MathUtils.damp(coreGroup.rotation.x, targetRotX, 3.2, dt);

      outerRing.rotation.z = elapsed * 0.14;
      midArc.rotation.z = -elapsed * 0.24;
      midArc.rotation.y = Math.PI * 0.18 + Math.sin(elapsed * 0.45) * 0.18;
      innerRing.rotation.z = elapsed * 0.32;
      innerRing.rotation.x = -Math.PI * 0.28 + Math.cos(elapsed * 0.35) * 0.12;

      for (let i = 0; i < orbitNodes.length; i++) {
        const n = orbitNodes[i];
        const a = n.angle + elapsed * n.speed;
        n.mesh.position.set(
          Math.cos(a) * n.radius,
          Math.sin(a) * n.radius,
          Math.sin(a * 2 + n.tilt) * 0.35
        );
        n.mesh.rotation.x = elapsed * 0.6 + i;
        n.mesh.rotation.y = elapsed * 0.5;
      }

      // Gentle breathing drift on particles
      for (let i = 0; i < pData.length; i++) {
        const p = pData[i];
        _dummy.position.set(
          p.x + Math.sin(elapsed * 0.25 + p.phase) * 0.18 + pointerRef.current.x * -0.18,
          p.y + Math.cos(elapsed * 0.22 + p.phase) * 0.16 + pointerRef.current.y * -0.12,
          p.z
        );
        const pulse = p.s * (0.85 + Math.sin(elapsed * 1.1 + p.phase) * 0.25);
        _dummy.scale.setScalar(pulse);
        _dummy.updateMatrix();
        particles.setMatrixAt(i, _dummy.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;

      // Subtle orbiting champagne rim highlight
      champagnePoint.position.x = 3.2 + Math.sin(elapsed * 0.5) * 1.4;
      champagnePoint.position.y = 2.0 + Math.cos(elapsed * 0.4) * 0.9;
    };

    if (prefersReducedMotion) {
      updateScene(0.016);
      renderer.render(scene, camera);
    } else {
      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        updateScene(dt);
        renderer.render(scene, camera);
        if (isSoftwareGl) afterDraw(tick);
        else rafId = requestAnimationFrame(tick);
      };
      tick();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);

      outerRingGeo.dispose();
      midArcGeo.dispose();
      innerRingGeo.dispose();
      nodeGeo.dispose();
      tickGeo.dispose();
      pGeo.dispose();
      goldMaterial.dispose();
      turquoiseMat.dispose();
      platinumMat.dispose();
      nodeMat.dispose();
      pMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [intensity]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}
    />
  );
};
