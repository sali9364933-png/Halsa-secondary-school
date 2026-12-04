import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type EmblemFocus = 'overview' | 'globe' | 'cap' | 'book';

interface AcademicEmblemCanvasProps {
  focusTarget?: EmblemFocus;
  compact?: boolean;
  className?: string;
}

interface WebGLProbeResult {
  supported: boolean;
  isSoftwareGl: boolean;
}

function probeWebGL(): WebGLProbeResult {
  if (typeof window === 'undefined') {
    return { supported: false, isSoftwareGl: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { supported: false, isSoftwareGl: false };
    }
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    const loseCtx = gl.getExtension('WEBGL_lose_context');
    if (loseCtx) {
      loseCtx.loseContext();
    }
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

function createAcademicEmblemGroup(isCompact: boolean): {
  root: THREE.Group;
  globeRingA: THREE.Mesh;
  globeRingB: THREE.Mesh;
  tasselGroup: THREE.Group;
  bookGroup: THREE.Group;
  capGroup: THREE.Group;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
} {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Distinct PBR material palette: Royal Blue, Sapphire & Porcelain White
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      metalness: 0.78,
      roughness: 0.24,
    })
  );
  const warmBronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      metalness: 0.66,
      roughness: 0.3,
    })
  );
  const slateCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      metalness: 0.28,
      roughness: 0.52,
      flatShading: true,
    })
  );
  const slateTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.22,
      roughness: 0.56,
    })
  );
  const parchmentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.05,
      roughness: 0.78,
    })
  );
  const wireAccentMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.42,
    })
  );

  const root = new THREE.Group();

  // -------------------------------------------------------------------------
  // 1. Interlocking Globe Assembly
  // -------------------------------------------------------------------------
  const globeGroup = new THREE.Group();
  globeGroup.position.set(0, 0.05, 0);

  const globeCoreGeo = trackGeo(
    new THREE.IcosahedronGeometry(0.95, isCompact ? 1 : 2)
  );
  const globeCore = new THREE.Mesh(globeCoreGeo, slateCoreMat);
  globeGroup.add(globeCore);

  // Subtle gold geodesic cage around the globe
  const cageGeo = trackGeo(new THREE.WireframeGeometry(globeCoreGeo));
  const cageLines = new THREE.LineSegments(cageGeo, wireAccentMat);
  cageLines.scale.setScalar(1.015);
  globeGroup.add(cageLines);

  // Equator collar band
  const equatorGeo = trackGeo(new THREE.TorusGeometry(0.99, 0.032, 12, isCompact ? 32 : 56));
  const equator = new THREE.Mesh(equatorGeo, warmBronzeMat);
  equator.rotation.x = Math.PI / 2;
  globeGroup.add(equator);

  // Interlocking Orbital Ring A
  const ringAGeo = trackGeo(new THREE.TorusGeometry(1.52, 0.042, 14, isCompact ? 40 : 72));
  const globeRingA = new THREE.Mesh(ringAGeo, goldMat);
  globeRingA.rotation.set(Math.PI * 0.34, Math.PI * 0.14, 0);

  // Orbiting satellite nodes on Ring A
  const nodeGeo = trackGeo(new THREE.OctahedronGeometry(0.085, 0));
  const nodeA1 = new THREE.Mesh(nodeGeo, parchmentMat);
  nodeA1.position.set(1.52, 0, 0);
  globeRingA.add(nodeA1);
  const nodeA2 = new THREE.Mesh(nodeGeo, goldMat);
  nodeA2.position.set(-1.52, 0, 0);
  globeRingA.add(nodeA2);
  globeGroup.add(globeRingA);

  // Interlocking Orbital Ring B
  const ringBGeo = trackGeo(new THREE.TorusGeometry(1.72, 0.03, 12, isCompact ? 40 : 72));
  const globeRingB = new THREE.Mesh(ringBGeo, warmBronzeMat);
  globeRingB.rotation.set(-Math.PI * 0.28, Math.PI * 0.42, Math.PI * 0.15);

  const nodeB1 = new THREE.Mesh(nodeGeo, goldMat);
  nodeB1.position.set(0, 1.72, 0);
  globeRingB.add(nodeB1);
  globeGroup.add(globeRingB);

  root.add(globeGroup);

  // -------------------------------------------------------------------------
  // 2. Graduation Cap Assembly (Crowning the Emblem)
  // -------------------------------------------------------------------------
  const capGroup = new THREE.Group();
  capGroup.position.set(0.32, 1.28, 0.26);
  capGroup.rotation.set(0.18, -0.34, -0.22);

  // Tapered octagonal skullcap crown
  const crownGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.56, 0.32, 8));
  const crown = new THREE.Mesh(crownGeo, slateTrimMat);
  crown.position.y = -0.14;
  capGroup.add(crown);

  // Gold crown rim band
  const crownRimGeo = trackGeo(new THREE.TorusGeometry(0.56, 0.025, 10, 24));
  const crownRim = new THREE.Mesh(crownRimGeo, goldMat);
  crownRim.rotation.x = Math.PI / 2;
  crownRim.position.y = -0.29;
  capGroup.add(crownRim);

  // Beveled square mortarboard using ExtrudeGeometry
  const boardSize = 0.68;
  const boardShape = new THREE.Shape();
  boardShape.moveTo(-boardSize, -boardSize);
  boardShape.lineTo(boardSize, -boardSize);
  boardShape.lineTo(boardSize, boardSize);
  boardShape.lineTo(-boardSize, boardSize);
  boardShape.closePath();

  const boardGeo = trackGeo(
    new THREE.ExtrudeGeometry(boardShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
  );
  boardGeo.center();
  const mortarboard = new THREE.Mesh(boardGeo, slateCoreMat);
  mortarboard.rotation.x = Math.PI / 2;
  mortarboard.rotation.z = Math.PI / 4;
  mortarboard.position.y = 0.05;
  capGroup.add(mortarboard);

  // Mortarboard gold edge trim
  const trimSize = 0.7;
  const trimShape = new THREE.Shape();
  trimShape.moveTo(-trimSize, -trimSize);
  trimShape.lineTo(trimSize, -trimSize);
  trimShape.lineTo(trimSize, trimSize);
  trimShape.lineTo(-trimSize, trimSize);
  trimShape.closePath();
  const innerHole = new THREE.Path();
  const holeSize = 0.65;
  innerHole.moveTo(-holeSize, -holeSize);
  innerHole.lineTo(-holeSize, holeSize);
  innerHole.lineTo(holeSize, holeSize);
  innerHole.lineTo(holeSize, -holeSize);
  innerHole.closePath();
  trimShape.holes.push(innerHole);

  const boardTrimGeo = trackGeo(
    new THREE.ExtrudeGeometry(trimShape, {
      depth: 0.025,
      bevelEnabled: false,
    })
  );
  boardTrimGeo.center();
  const boardTrim = new THREE.Mesh(boardTrimGeo, goldMat);
  boardTrim.rotation.x = Math.PI / 2;
  boardTrim.rotation.z = Math.PI / 4;
  boardTrim.position.y = 0.095;
  capGroup.add(boardTrim);

  // Top metallic button
  const buttonGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.05, 16));
  const button = new THREE.Mesh(buttonGeo, goldMat);
  button.position.y = 0.125;
  capGroup.add(button);

  // Tassel cord + dangling cone
  const tasselGroup = new THREE.Group();
  tasselGroup.position.set(0, 0.125, 0);

  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.38, 0.01, 0.12),
    new THREE.Vector3(0.68, -0.04, 0.22),
    new THREE.Vector3(0.75, -0.28, 0.24),
  ]);
  const cordGeo = trackGeo(new THREE.TubeGeometry(cordCurve, 18, 0.018, 8, false));
  const cord = new THREE.Mesh(cordGeo, goldMat);
  tasselGroup.add(cord);

  const tasselKnotGeo = trackGeo(new THREE.SphereGeometry(0.045, 10, 10));
  const tasselKnot = new THREE.Mesh(tasselKnotGeo, warmBronzeMat);
  tasselKnot.position.set(0.75, -0.28, 0.24);
  tasselGroup.add(tasselKnot);

  const tasselConeGeo = trackGeo(new THREE.ConeGeometry(0.075, 0.26, 12));
  const tasselCone = new THREE.Mesh(tasselConeGeo, goldMat);
  tasselCone.position.set(0.75, -0.43, 0.24);
  tasselGroup.add(tasselCone);

  capGroup.add(tasselGroup);
  root.add(capGroup);

  // -------------------------------------------------------------------------
  // 3. Open Book Assembly (Cradling the Lower Arc)
  // -------------------------------------------------------------------------
  const bookGroup = new THREE.Group();
  bookGroup.position.set(-0.22, -1.06, 0.72);
  bookGroup.rotation.set(0.46, 0.26, -0.08);

  // Spine cradle cylinder
  const spineGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.18, 16));
  const spine = new THREE.Mesh(spineGeo, goldMat);
  spine.rotation.x = Math.PI / 2;
  spine.position.y = -0.06;
  bookGroup.add(spine);

  // Left & Right Hardcover Boards
  const coverGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.055, 1.24));
  const leftCover = new THREE.Mesh(coverGeo, slateTrimMat);
  leftCover.position.set(-0.48, 0.04, 0);
  leftCover.rotation.z = -0.24;
  bookGroup.add(leftCover);

  const rightCover = new THREE.Mesh(coverGeo, slateTrimMat);
  rightCover.position.set(0.48, 0.04, 0);
  rightCover.rotation.z = 0.24;
  bookGroup.add(rightCover);

  // Curved Left & Right Page Packs (ExtrudeGeometry)
  const rightPageShape = new THREE.Shape();
  rightPageShape.moveTo(0, 0);
  rightPageShape.quadraticCurveTo(0.42, 0.24, 0.88, 0.14);
  rightPageShape.lineTo(0.88, 0.02);
  rightPageShape.quadraticCurveTo(0.42, 0.12, 0, -0.05);
  rightPageShape.closePath();

  const rightPagesGeo = trackGeo(
    new THREE.ExtrudeGeometry(rightPageShape, {
      depth: 1.12,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  rightPagesGeo.translate(0, 0, -0.56);
  const rightPages = new THREE.Mesh(rightPagesGeo, parchmentMat);
  rightPages.position.set(0.02, 0.03, 0);
  bookGroup.add(rightPages);

  const leftPageShape = new THREE.Shape();
  leftPageShape.moveTo(0, 0);
  leftPageShape.quadraticCurveTo(-0.42, 0.24, -0.88, 0.14);
  leftPageShape.lineTo(-0.88, 0.02);
  leftPageShape.quadraticCurveTo(-0.42, 0.12, 0, -0.05);
  leftPageShape.closePath();

  const leftPagesGeo = trackGeo(
    new THREE.ExtrudeGeometry(leftPageShape, {
      depth: 1.12,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  leftPagesGeo.translate(0, 0, -0.56);
  const leftPages = new THREE.Mesh(leftPagesGeo, parchmentMat);
  leftPages.position.set(-0.02, 0.03, 0);
  bookGroup.add(leftPages);

  // Gold bookmark ribbon draping down from the front gutter
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.03, 0.35),
    new THREE.Vector3(0.04, 0.02, 0.62),
    new THREE.Vector3(0.08, -0.22, 0.72),
    new THREE.Vector3(0.06, -0.46, 0.68),
  ]);
  const ribbonGeo = trackGeo(new THREE.TubeGeometry(ribbonCurve, 14, 0.022, 6, false));
  const ribbon = new THREE.Mesh(ribbonGeo, goldMat);
  bookGroup.add(ribbon);

  root.add(bookGroup);

  return {
    root,
    globeRingA,
    globeRingB,
    tasselGroup,
    bookGroup,
    capGroup,
    disposables: { geometries, materials },
  };
}

export const AcademicEmblemCanvas: React.FC<AcademicEmblemCanvasProps> = ({
  focusTarget = 'overview',
  compact = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const focusRef = useRef<EmblemFocus>(focusTarget);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    focusRef.current = focusTarget;
  }, [focusTarget]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setFallbackActive(true);
      return;
    }

    const probe = probeWebGL();
    if (!probe.supported) {
      setFallbackActive(true);
      return;
    }

    const isMobileViewport = window.innerWidth < 768;
    const useSimpleMode = compact || isMobileViewport || probe.isSoftwareGl;

    const width = Math.max(container.clientWidth, 120);
    const height = Math.max(container.clientHeight, 120);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xeff6ff, 0.022);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0, 0.15, isMobileViewport ? 6.9 : 6.1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !probe.isSoftwareGl,
        alpha: true,
        powerPreference: probe.isSoftwareGl ? 'low-power' : 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      probe.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    // Environment IBL via PMREMGenerator + RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting calibrated for crisp Blue & White surfaces
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e3a8a, 1.05);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x3b82f6, 1.45);
    rimLight.position.set(-5, 3, -5);
    scene.add(rimLight);

    // Composite Procedural Emblem
    const emblem = createAcademicEmblemGroup(useSimpleMode);
    scene.add(emblem.root);

    // Instanced ambient geometric motes
    const moteCount = useSimpleMode ? 14 : 36;
    const moteGeo = new THREE.OctahedronGeometry(0.05, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.72,
      roughness: 0.26,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);

    const moteBaseAngles = new Float32Array(moteCount);
    const moteRadii = new Float32Array(moteCount);
    const moteHeights = new Float32Array(moteCount);
    const moteSpeeds = new Float32Array(moteCount);
    const moteScales = new Float32Array(moteCount);

    for (let i = 0; i < moteCount; i++) {
      moteBaseAngles[i] = (i / moteCount) * Math.PI * 2;
      moteRadii[i] = 2.1 + (i % 5) * 0.34;
      moteHeights[i] = ((i % 7) - 3) * 0.42;
      moteSpeeds[i] = 0.12 + (i % 4) * 0.04;
      moteScales[i] = 0.65 + (i % 3) * 0.32;
    }
    scene.add(motes);

    // Pre-allocated objects for zero GC inside render loop
    const dummy = new THREE.Object3D();
    const clock = new THREE.Clock();
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const camPosTarget = new THREE.Vector3(0, 0.15, isMobileViewport ? 6.9 : 6.1);
    const lookTarget = new THREE.Vector3(0, 0, 0);
    const lookCurrent = new THREE.Vector3(0, 0, 0);

    let scrollProgress = 0;
    let scrollSmooth = 0;
    let disposed = false;
    let rafId = 0;
    let timerId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      // Normalize across window so parallax stays smooth even near hero text
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handleScroll = () => {
      const heroH = Math.max(window.innerHeight, 600);
      scrollProgress = THREE.MathUtils.clamp(window.scrollY / heroH, 0, 1);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl?.fenceSync !== 'function') {
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(cb);
        }, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        rafId = window.requestAnimationFrame(cb);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.CONDITION_SATISFIED || status === gl.ALREADY_SIGNALED) {
          gl.deleteSync(sync);
          timerId = window.setTimeout(() => {
            if (!disposed) rafId = window.requestAnimationFrame(cb);
          }, 80);
        } else {
          timerId = window.setTimeout(poll, 16);
        }
      };
      poll();
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (probe.isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed) return;
      if (document.hidden) {
        scheduleNext();
        return;
      }

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Smooth pointer parallax & scroll response
      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4.5, delta);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4.5, delta);
      scrollSmooth = THREE.MathUtils.damp(scrollSmooth, scrollProgress, 4.0, delta);

      // Focus presets (for Virtual Tour / Interactive inspection)
      const activeFocus = focusRef.current;
      const baseZ = isMobileViewport ? 6.9 : 6.1;
      if (activeFocus === 'cap') {
        camPosTarget.set(0.7, 1.55, 3.8);
        lookTarget.set(0.28, 1.18, 0.22);
      } else if (activeFocus === 'book') {
        camPosTarget.set(-0.55, -0.75, 4.0);
        lookTarget.set(-0.2, -0.95, 0.65);
      } else if (activeFocus === 'globe') {
        camPosTarget.set(0.25, 0.2, 4.4);
        lookTarget.set(0, 0.05, 0);
      } else {
        // React smoothly to scroll position by zooming & tilting into next section
        camPosTarget.set(
          pointerSmooth.x * 0.25,
          0.15 - scrollSmooth * 0.45 - pointerSmooth.y * 0.18,
          baseZ - scrollSmooth * 1.45
        );
        lookTarget.set(0, -scrollSmooth * 0.2, 0);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, camPosTarget.x, 4.0, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, camPosTarget.y, 4.0, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camPosTarget.z, 4.0, delta);

      lookCurrent.x = THREE.MathUtils.damp(lookCurrent.x, lookTarget.x, 4.5, delta);
      lookCurrent.y = THREE.MathUtils.damp(lookCurrent.y, lookTarget.y, 4.5, delta);
      lookCurrent.z = THREE.MathUtils.damp(lookCurrent.z, lookTarget.z, 4.5, delta);
      camera.lookAt(lookCurrent);

      // Gentle auto-rotation + mouse parallax + scroll rotation
      emblem.root.rotation.y =
        elapsed * 0.24 + pointerSmooth.x * 0.36 + scrollSmooth * Math.PI * 0.55;
      emblem.root.rotation.x =
        pointerSmooth.y * 0.22 + Math.sin(elapsed * 0.5) * 0.04 + scrollSmooth * 0.24;
      emblem.root.position.y = Math.sin(elapsed * 0.9) * 0.1;

      // Secondary component motion
      emblem.globeRingA.rotation.z += delta * 0.28;
      emblem.globeRingB.rotation.x -= delta * 0.22;
      emblem.tasselGroup.rotation.z = Math.sin(elapsed * 1.8) * 0.08;
      emblem.bookGroup.position.y = -1.06 + Math.sin(elapsed * 1.15) * 0.035;
      emblem.capGroup.position.y = 1.28 + Math.cos(elapsed * 1.05) * 0.035;

      // Orbiting ambient motes
      for (let i = 0; i < moteCount; i++) {
        const angle = moteBaseAngles[i] + elapsed * moteSpeeds[i];
        const r = moteRadii[i];
        dummy.position.set(
          Math.cos(angle) * r,
          moteHeights[i] + Math.sin(elapsed * 0.9 + i) * 0.14,
          Math.sin(angle) * r
        );
        dummy.rotation.set(elapsed * 0.4 + i, elapsed * 0.5, 0);
        dummy.scale.setScalar(moteScales[i]);
        dummy.updateMatrix();
        motes.setMatrixAt(i, dummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);
      scheduleNext();
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      setFallbackActive(true);
    };

    const onContextRestored = () => {
      setFallbackActive(false);
    };

    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    scheduleNext();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      emblem.disposables.geometries.forEach((g) => g.dispose());
      emblem.disposables.materials.forEach((m) => m.dispose());
      moteGeo.dispose();
      moteMat.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact]);

  if (fallbackActive) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-white via-[#EFF6FF] to-[#DBEAFE] ${className}`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_60%_40%,rgba(29,78,216,0.12),transparent_60%)]" />
        <svg
          viewBox="0 0 280 280"
          className="relative w-64 h-64 sm:w-80 sm:h-80 drop-shadow-[0_24px_48px_rgba(29,78,216,0.22)]"
          aria-hidden="true"
        >
          <circle
            cx="140"
            cy="140"
            r="96"
            fill="none"
            stroke="#1D4ED8"
            strokeWidth="2"
            strokeDasharray="6 6"
            opacity="0.6"
          />
          <ellipse
            cx="140"
            cy="140"
            rx="116"
            ry="44"
            transform="rotate(-24 140 140)"
            fill="none"
            stroke="#1D4ED8"
            strokeWidth="3"
          />
          <ellipse
            cx="140"
            cy="140"
            rx="116"
            ry="44"
            transform="rotate(28 140 140)"
            fill="none"
            stroke="#3B82F6"
            strokeWidth="2.5"
            opacity="0.85"
          />
          <circle cx="140" cy="140" r="56" fill="#1E3A8A" stroke="#FFFFFF" strokeWidth="3" />
          <path
            d="M140 52 L192 74 L140 96 L88 74 Z"
            fill="#2563EB"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          <path
            d="M92 186 Q116 172 140 184 Q164 172 188 186 L188 214 Q164 202 140 214 Q116 202 92 214 Z"
            fill="#FFFFFF"
            stroke="#1D4ED8"
            strokeWidth="2.5"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none ${className}`}
      aria-label="Interactive 3D Academic Emblem"
    />
  );
};
