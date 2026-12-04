import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type EmblemFocus = 'overview' | 'science' | 'arts' | 'commerce';

interface AcademicEmblemCanvasProps {
  focusTarget?: EmblemFocus;
  onSelectFocus?: (focus: EmblemFocus) => void;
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

function tagStream(obj: THREE.Object3D, stream: 'science' | 'arts' | 'commerce') {
  obj.traverse((child) => {
    child.userData.stream = stream;
  });
}

function createStreamsSceneGroup(isCompact: boolean, isSoftwareGl: boolean) {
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

  // Shared Royal Blue & Pure White studio PBR palette + clean stream accents
  const royalBlueMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      metalness: 0.72,
      roughness: 0.24,
    })
  );
  const brightBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.35,
      roughness: 0.38,
    })
  );
  const skyBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      metalness: 0.45,
      roughness: 0.3,
    })
  );
  const iceBlueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      metalness: 0.25,
      roughness: 0.42,
    })
  );
  const deepNavyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f294d,
      metalness: 0.4,
      roughness: 0.45,
    })
  );
  const porcelainWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.08,
      roughness: 0.35,
    })
  );
  const silverMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.85,
      roughness: 0.2,
    })
  );
  const glassFlaskMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      metalness: 0.0,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 0.48,
      depthWrite: false,
    })
  );

  // Subtle Arts Palette paint accents
  const goldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.42,
      roughness: 0.32,
    })
  );
  const coralAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      metalness: 0.15,
      roughness: 0.4,
    })
  );
  const cyanAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      metalness: 0.25,
      roughness: 0.35,
    })
  );
  const woodCreamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      metalness: 0.05,
      roughness: 0.72,
    })
  );

  const root = new THREE.Group();
  const carouselGroup = new THREE.Group();
  root.add(carouselGroup);

  // -------------------------------------------------------------------------
  // 0. Central Unifying Academic Hub & Orbital Track
  // -------------------------------------------------------------------------
  const hubGroup = new THREE.Group();
  const hubCoreGeo = trackGeo(new THREE.OctahedronGeometry(0.4, 0));
  const hubCore = new THREE.Mesh(hubCoreGeo, brightBlueMat);
  hubGroup.add(hubCore);

  const hubCageGeo = trackGeo(new THREE.WireframeGeometry(hubCoreGeo));
  const hubCageMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
  );
  const hubCage = new THREE.LineSegments(hubCageGeo, hubCageMat);
  hubCage.scale.setScalar(1.06);
  hubGroup.add(hubCage);

  const hubRingInnerGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.024, 12, isCompact ? 32 : 48));
  const hubRingInner = new THREE.Mesh(hubRingInnerGeo, silverMetalMat);
  hubRingInner.rotation.set(Math.PI * 0.36, Math.PI * 0.12, 0);
  hubGroup.add(hubRingInner);

  const trackRingGeo = trackGeo(new THREE.TorusGeometry(1.48, 0.024, 12, isCompact ? 48 : 80));
  const trackRing = new THREE.Mesh(trackRingGeo, skyBlueMat);
  trackRing.rotation.x = Math.PI / 2;
  trackRing.position.y = -0.45;
  carouselGroup.add(trackRing);

  const trackInnerGeo = trackGeo(new THREE.TorusGeometry(1.36, 0.014, 10, isCompact ? 40 : 72));
  const trackInner = new THREE.Mesh(trackInnerGeo, porcelainWhiteMat);
  trackInner.rotation.x = Math.PI / 2;
  trackInner.position.y = -0.45;
  carouselGroup.add(trackInner);

  carouselGroup.add(hubGroup);

  const RADIUS = 1.48;
  const padGeo = trackGeo(new THREE.CylinderGeometry(0.64, 0.7, 0.09, isCompact ? 24 : 36));
  const padTrimGeo = trackGeo(new THREE.TorusGeometry(0.66, 0.022, 10, isCompact ? 28 : 44));

  // -------------------------------------------------------------------------
  // 1. SCIENCE STREAM (Atom Orbitals + Erlenmeyer Flask)
  // -------------------------------------------------------------------------
  const sciencePivot = new THREE.Group();
  sciencePivot.position.set(0, 0, RADIUS);
  const scienceGroup = new THREE.Group();
  sciencePivot.add(scienceGroup);

  const sciPad = new THREE.Mesh(padGeo, royalBlueMetalMat);
  sciPad.position.y = -0.45;
  scienceGroup.add(sciPad);
  const sciPadTrim = new THREE.Mesh(padTrimGeo, porcelainWhiteMat);
  sciPadTrim.rotation.x = Math.PI / 2;
  sciPadTrim.position.y = -0.41;
  scienceGroup.add(sciPadTrim);

  // Atom sub-assembly
  const atomGroup = new THREE.Group();
  atomGroup.position.set(-0.14, 0.22, 0);

  const nucleonGeo = trackGeo(new THREE.SphereGeometry(0.11, 16, 16));
  const nucleonOffsets: [number, number, number, boolean][] = [
    [0.06, 0.05, 0.04, true],
    [-0.06, -0.04, 0.05, false],
    [-0.04, 0.06, -0.05, true],
    [0.05, -0.05, -0.04, false],
  ];
  nucleonOffsets.forEach(([x, y, z, isBlue]) => {
    const m = new THREE.Mesh(nucleonGeo, isBlue ? royalBlueMetalMat : porcelainWhiteMat);
    m.position.set(x, y, z);
    atomGroup.add(m);
  });

  const orbitRingGeo = trackGeo(new THREE.TorusGeometry(0.48, 0.02, 10, isCompact ? 32 : 52));
  const electronGeo = trackGeo(new THREE.SphereGeometry(0.055, 14, 14));
  const electronOrbits: { pivot: THREE.Group; electron: THREE.Mesh; speed: number; phase: number }[] = [];

  const orbitAngles: [number, number, number, number][] = [
    [Math.PI * 0.34, 0, 0, 2.2],
    [Math.PI * 0.34, Math.PI / 3, Math.PI * 0.16, 2.7],
    [Math.PI * 0.34, -Math.PI / 3, -Math.PI * 0.16, 1.9],
  ];
  orbitAngles.forEach(([rx, ry, rz, speed], idx) => {
    const orbitPivot = new THREE.Group();
    orbitPivot.rotation.set(rx, ry, rz);
    const ring = new THREE.Mesh(orbitRingGeo, idx === 1 ? skyBlueMat : brightBlueMat);
    orbitPivot.add(ring);

    const electron = new THREE.Mesh(electronGeo, porcelainWhiteMat);
    orbitPivot.add(electron);
    atomGroup.add(orbitPivot);
    electronOrbits.push({ pivot: orbitPivot, electron, speed, phase: idx * 2.1 });
  });
  scienceGroup.add(atomGroup);

  // Erlenmeyer Lab Flask sub-assembly (LatheGeometry)
  const flaskGroup = new THREE.Group();
  flaskGroup.position.set(0.36, -0.39, 0.16);

  const flaskProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.23, 0.04),
    new THREE.Vector2(0.085, 0.34),
    new THREE.Vector2(0.075, 0.54),
    new THREE.Vector2(0.105, 0.57),
    new THREE.Vector2(0.075, 0.57),
  ];
  const flaskGlassGeo = trackGeo(new THREE.LatheGeometry(flaskProfile, isCompact ? 20 : 32));
  const flaskGlass = new THREE.Mesh(flaskGlassGeo, glassFlaskMat);
  flaskGlass.renderOrder = 2;
  flaskGroup.add(flaskGlass);

  const liquidProfile = [
    new THREE.Vector2(0.001, 0.025),
    new THREE.Vector2(0.195, 0.025),
    new THREE.Vector2(0.145, 0.18),
    new THREE.Vector2(0.001, 0.18),
  ];
  const liquidGeo = trackGeo(new THREE.LatheGeometry(liquidProfile, isCompact ? 18 : 28));
  const flaskLiquid = new THREE.Mesh(liquidGeo, cyanAccentMat);
  flaskLiquid.renderOrder = 1;
  flaskGroup.add(flaskLiquid);

  const neckCollarGeo = trackGeo(new THREE.TorusGeometry(0.088, 0.016, 8, 24));
  const neckCollar = new THREE.Mesh(neckCollarGeo, silverMetalMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.y = 0.56;
  flaskGroup.add(neckCollar);

  scienceGroup.add(flaskGroup);
  tagStream(sciencePivot, 'science');
  carouselGroup.add(sciencePivot);

  // -------------------------------------------------------------------------
  // 2. ARTS & HUMANITIES STREAM (Artist Palette + Brushes + Literature Book)
  // -------------------------------------------------------------------------
  const artsPivot = new THREE.Group();
  const artsAngle = (Math.PI * 2) / 3;
  artsPivot.position.set(Math.sin(artsAngle) * RADIUS, 0, Math.cos(artsAngle) * RADIUS);
  artsPivot.rotation.y = artsAngle;
  const artsGroup = new THREE.Group();
  artsPivot.add(artsGroup);

  const artsPad = new THREE.Mesh(padGeo, royalBlueMetalMat);
  artsPad.position.y = -0.45;
  artsGroup.add(artsPad);
  const artsPadTrim = new THREE.Mesh(padTrimGeo, porcelainWhiteMat);
  artsPadTrim.rotation.x = Math.PI / 2;
  artsPadTrim.position.y = -0.41;
  artsGroup.add(artsPadTrim);

  // Open Literature Book at base
  const artsBookGroup = new THREE.Group();
  artsBookGroup.position.set(0, -0.32, 0.05);
  artsBookGroup.rotation.set(0.24, 0, 0);

  const miniCoverGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.032, 0.52));
  const leftMiniCover = new THREE.Mesh(miniCoverGeo, deepNavyMat);
  leftMiniCover.position.set(-0.21, 0.02, 0);
  leftMiniCover.rotation.z = -0.22;
  artsBookGroup.add(leftMiniCover);

  const rightMiniCover = new THREE.Mesh(miniCoverGeo, deepNavyMat);
  rightMiniCover.position.set(0.21, 0.02, 0);
  rightMiniCover.rotation.z = 0.22;
  artsBookGroup.add(rightMiniCover);

  const pageWingGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.038, 0.46));
  const leftPageBlock = new THREE.Mesh(pageWingGeo, porcelainWhiteMat);
  leftPageBlock.position.set(-0.2, 0.05, 0);
  leftPageBlock.rotation.z = -0.2;
  artsBookGroup.add(leftPageBlock);

  const rightPageBlock = new THREE.Mesh(pageWingGeo, porcelainWhiteMat);
  rightPageBlock.position.set(0.2, 0.05, 0);
  rightPageBlock.rotation.z = 0.2;
  artsBookGroup.add(rightPageBlock);

  const spineGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 12));
  const bookSpine = new THREE.Mesh(spineGeo, skyBlueMat);
  bookSpine.rotation.x = Math.PI / 2;
  bookSpine.position.y = -0.02;
  artsBookGroup.add(bookSpine);
  artsGroup.add(artsBookGroup);

  // Sculpted Artist Palette (ExtrudeGeometry with thumb hole)
  const paletteGroup = new THREE.Group();
  paletteGroup.position.set(0, 0.26, 0.05);
  paletteGroup.rotation.set(-0.42, 0.14, 0.1);

  const paletteShape = new THREE.Shape();
  paletteShape.moveTo(-0.42, 0.05);
  paletteShape.bezierCurveTo(-0.45, 0.36, -0.05, 0.44, 0.24, 0.34);
  paletteShape.bezierCurveTo(0.48, 0.24, 0.52, -0.14, 0.26, -0.32);
  paletteShape.bezierCurveTo(0.06, -0.44, -0.12, -0.24, -0.22, -0.22);
  paletteShape.bezierCurveTo(-0.36, -0.2, -0.4, -0.1, -0.42, 0.05);

  const thumbHole = new THREE.Path();
  thumbHole.absarc(-0.22, -0.06, 0.075, 0, Math.PI * 2, true);
  paletteShape.holes.push(thumbHole);

  const paletteGeo = trackGeo(
    new THREE.ExtrudeGeometry(paletteShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 2,
    })
  );
  paletteGeo.center();
  const paletteBoard = new THREE.Mesh(paletteGeo, woodCreamMat);
  paletteGroup.add(paletteBoard);

  // Raised Paint Dabs on Palette
  const dabGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.072, 0.03, 16));
  const dabSpecs: [number, number, THREE.Material][] = [
    [-0.18, 0.2, royalBlueMatHelper()],
    [0.02, 0.24, skyBlueMat],
    [0.2, 0.14, coralAccentMat],
    [0.24, -0.05, goldAccentMat],
    [0.1, -0.2, cyanAccentMat],
  ];
  function royalBlueMatHelper() {
    return brightBlueMat;
  }
  dabSpecs.forEach(([x, y, mat]) => {
    const dab = new THREE.Mesh(dabGeo, mat);
    dab.rotation.x = Math.PI / 2;
    dab.position.set(x, y, 0.042);
    paletteGroup.add(dab);
  });

  // Paintbrush resting diagonally across the palette
  const brushGroup = new THREE.Group();
  brushGroup.position.set(0.02, 0.02, 0.09);
  brushGroup.rotation.set(0.08, 0.1, -0.68);

  const brushHandleGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.028, 0.72, 12));
  const brushHandle = new THREE.Mesh(brushHandleGeo, deepNavyMat);
  brushGroup.add(brushHandle);

  const ferruleGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.028, 0.12, 12));
  const ferrule = new THREE.Mesh(ferruleGeo, silverMetalMat);
  ferrule.position.y = 0.4;
  brushGroup.add(ferrule);

  const bristleGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.15, 14));
  const bristle = new THREE.Mesh(bristleGeo, porcelainWhiteMat);
  bristle.position.y = 0.53;
  brushGroup.add(bristle);

  paletteGroup.add(brushGroup);
  artsGroup.add(paletteGroup);
  tagStream(artsPivot, 'arts');
  carouselGroup.add(artsPivot);

  // -------------------------------------------------------------------------
  // 3. COMMERCE & BUSINESS STREAM (3D Growth Chart + Trend Arrow + Coin)
  // -------------------------------------------------------------------------
  const commercePivot = new THREE.Group();
  const commerceAngle = (Math.PI * 4) / 3;
  commercePivot.position.set(
    Math.sin(commerceAngle) * RADIUS,
    0,
    Math.cos(commerceAngle) * RADIUS
  );
  commercePivot.rotation.y = commerceAngle;
  const commerceGroup = new THREE.Group();
  commercePivot.add(commerceGroup);

  const comPad = new THREE.Mesh(padGeo, royalBlueMetalMat);
  comPad.position.y = -0.45;
  commerceGroup.add(comPad);
  const comPadTrim = new THREE.Mesh(padTrimGeo, porcelainWhiteMat);
  comPadTrim.rotation.x = Math.PI / 2;
  comPadTrim.position.y = -0.41;
  commerceGroup.add(comPadTrim);

  // Chart Plinth
  const plinthGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.07, 0.34));
  const plinth = new THREE.Mesh(plinthGeo, deepNavyMat);
  plinth.position.set(0, -0.36, 0);
  commerceGroup.add(plinth);

  // 4 Ascending Growth Bars
  const barHeights = [0.24, 0.42, 0.62, 0.84];
  const barMats = [iceBlueMat, skyBlueMat, brightBlueMat, royalBlueMetalMat];
  const chartBars: { mesh: THREE.Mesh; baseH: number; phase: number }[] = [];

  barHeights.forEach((h, idx) => {
    const barGeo = trackGeo(new THREE.BoxGeometry(0.14, 1, 0.16));
    const bar = new THREE.Mesh(barGeo, barMats[idx]);
    const xPos = -0.27 + idx * 0.18;
    bar.scale.y = h;
    bar.position.set(xPos, -0.325 + h / 2, 0);
    commerceGroup.add(bar);
    chartBars.push({ mesh: bar, baseH: h, phase: idx * 0.9 });
  });

  // Sweeping Upward Growth Arrow
  const arrowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, -0.02, 0.16),
    new THREE.Vector3(-0.08, 0.16, 0.18),
    new THREE.Vector3(0.16, 0.38, 0.16),
    new THREE.Vector3(0.32, 0.62, 0.14),
  ]);
  const arrowTubeGeo = trackGeo(new THREE.TubeGeometry(arrowCurve, 22, 0.026, 8, false));
  const arrowShaft = new THREE.Mesh(arrowTubeGeo, porcelainWhiteMat);
  commerceGroup.add(arrowShaft);

  const arrowHeadGeo = trackGeo(new THREE.ConeGeometry(0.075, 0.18, 14));
  const arrowHead = new THREE.Mesh(arrowHeadGeo, goldAccentMat);
  arrowHead.position.set(0.35, 0.67, 0.135);
  arrowHead.rotation.set(0.08, 0, -0.58);
  commerceGroup.add(arrowHead);

  // Spinning Engraved Commerce Coin
  const coinGroup = new THREE.Group();
  coinGroup.position.set(-0.26, 0.44, -0.08);
  const coinDiscGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.048, 28));
  const coinDisc = new THREE.Mesh(coinDiscGeo, goldAccentMat);
  coinDisc.rotation.x = Math.PI / 2;
  coinGroup.add(coinDisc);

  const coinRimGeo = trackGeo(new THREE.TorusGeometry(0.2, 0.022, 10, 28));
  const coinRim = new THREE.Mesh(coinRimGeo, porcelainWhiteMat);
  coinGroup.add(coinRim);

  const coinCenterGemGeo = trackGeo(new THREE.OctahedronGeometry(0.075, 0));
  const coinCenterGem = new THREE.Mesh(coinCenterGemGeo, royalBlueMetalMat);
  coinCenterGem.scale.set(1, 1, 0.5);
  coinGroup.add(coinCenterGem);

  commerceGroup.add(coinGroup);
  tagStream(commercePivot, 'commerce');
  carouselGroup.add(commercePivot);

  return {
    root,
    carouselGroup,
    hubGroup,
    hubRingInner,
    scienceGroup,
    atomGroup,
    flaskGroup,
    electronOrbits,
    artsGroup,
    paletteGroup,
    commerceGroup,
    chartBars,
    coinGroup,
    disposables: { geometries, materials },
  };
}

export const AcademicEmblemCanvas: React.FC<AcademicEmblemCanvasProps> = ({
  focusTarget = 'overview',
  onSelectFocus,
  compact = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const focusRef = useRef<EmblemFocus>(focusTarget);
  const onSelectFocusRef = useRef(onSelectFocus);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    focusRef.current = focusTarget;
  }, [focusTarget]);

  useEffect(() => {
    onSelectFocusRef.current = onSelectFocus;
  }, [onSelectFocus]);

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
    scene.fog = new THREE.FogExp2(0xeff6ff, 0.018);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0, 0.72, isMobileViewport ? 7.6 : 6.6);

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
    renderer.toneMappingExposure = 1.1;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'pointer';

    container.appendChild(renderer.domElement);

    // Environment IBL via PMREMGenerator + RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting calibrated for Royal Blue & Pure White surfaces
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(5, 7, 6.5);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e3a8a, 1.15);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.45);
    rimLight.position.set(-5, 3, -5);
    scene.add(rimLight);

    const streamScene = createStreamsSceneGroup(useSimpleMode, probe.isSoftwareGl);
    scene.add(streamScene.root);

    // Instanced orbiting academic motes
    const moteCount = useSimpleMode ? 12 : 28;
    const moteGeo = new THREE.OctahedronGeometry(0.045, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.72,
      roughness: 0.25,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);

    const moteBaseAngles = new Float32Array(moteCount);
    const moteRadii = new Float32Array(moteCount);
    const moteHeights = new Float32Array(moteCount);
    const moteSpeeds = new Float32Array(moteCount);
    const moteScales = new Float32Array(moteCount);

    for (let i = 0; i < moteCount; i++) {
      moteBaseAngles[i] = (i / moteCount) * Math.PI * 2;
      moteRadii[i] = 2.25 + (i % 4) * 0.3;
      moteHeights[i] = ((i % 7) - 3) * 0.34;
      moteSpeeds[i] = 0.14 + (i % 4) * 0.04;
      moteScales[i] = 0.65 + (i % 3) * 0.28;
    }
    scene.add(motes);

    if (!probe.isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pre-allocated helpers for zero GC inside loop
    const dummy = new THREE.Object3D();
    const clock = new THREE.Clock();
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    const camPosTarget = new THREE.Vector3(0, 0.72, isMobileViewport ? 7.6 : 6.6);
    const lookTarget = new THREE.Vector3(0, 0, 0);
    const lookCurrent = new THREE.Vector3(0, 0, 0);
    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2();
    const downPoint = { x: 0, y: 0 };

    let carouselYaw = 0;
    let scrollProgress = 0;
    let scrollSmooth = 0;
    let disposed = false;
    let rafId = 0;
    let timerId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handlePointerDown = (e: PointerEvent) => {
      downPoint.x = e.clientX;
      downPoint.y = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPoint.x, e.clientY - downPoint.y);
      if (dist > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ndcPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);
      const hits = raycaster.intersectObject(streamScene.carouselGroup, true);
      const hitStream = hits.find((h) => h.object.userData?.stream)?.object.userData
        .stream as EmblemFocus | undefined;
      if (hitStream && onSelectFocusRef.current) {
        onSelectFocusRef.current(
          focusRef.current === hitStream ? 'overview' : hitStream
        );
      }
    };

    const handleScroll = () => {
      const heroH = Math.max(window.innerHeight, 600);
      scrollProgress = THREE.MathUtils.clamp(window.scrollY / heroH, 0, 1);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    handleScroll();

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 160);
        const h = Math.max(entry.contentRect.height, 160);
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

      pointerSmooth.x = THREE.MathUtils.damp(pointerSmooth.x, pointerTarget.x, 4.5, delta);
      pointerSmooth.y = THREE.MathUtils.damp(pointerSmooth.y, pointerTarget.y, 4.5, delta);
      scrollSmooth = THREE.MathUtils.damp(scrollSmooth, scrollProgress, 4.0, delta);

      const activeFocus = focusRef.current;
      const baseZ = isMobileViewport ? 7.6 : 6.6;

      if (activeFocus === 'overview') {
        carouselYaw += delta * 0.34;
        camPosTarget.set(
          pointerSmooth.x * 0.35,
          0.78 - scrollSmooth * 0.35 - pointerSmooth.y * 0.22,
          baseZ - scrollSmooth * 1.15
        );
        lookTarget.set(0, -0.05 - scrollSmooth * 0.15, 0);
      } else {
        const desiredBase =
          activeFocus === 'science'
            ? 0
            : activeFocus === 'arts'
              ? -(Math.PI * 2) / 3
              : -(Math.PI * 4) / 3;
        const shortestDiff = Math.atan2(
          Math.sin(desiredBase - carouselYaw),
          Math.cos(desiredBase - carouselYaw)
        );
        carouselYaw = THREE.MathUtils.damp(
          carouselYaw,
          carouselYaw + shortestDiff,
          4.8,
          delta
        );

        camPosTarget.set(
          pointerSmooth.x * 0.28,
          0.34 - pointerSmooth.y * 0.16,
          isMobileViewport ? 4.85 : 4.25
        );
        lookTarget.set(0, 0.02, 1.48);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, camPosTarget.x, 4.2, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, camPosTarget.y, 4.2, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camPosTarget.z, 4.2, delta);

      lookCurrent.x = THREE.MathUtils.damp(lookCurrent.x, lookTarget.x, 4.6, delta);
      lookCurrent.y = THREE.MathUtils.damp(lookCurrent.y, lookTarget.y, 4.6, delta);
      lookCurrent.z = THREE.MathUtils.damp(lookCurrent.z, lookTarget.z, 4.6, delta);
      camera.lookAt(lookCurrent);

      streamScene.carouselGroup.rotation.y =
        carouselYaw + (activeFocus === 'overview' ? pointerSmooth.x * 0.22 : 0);
      streamScene.root.rotation.x =
        pointerSmooth.y * 0.12 + scrollSmooth * 0.18;
      streamScene.root.position.y = Math.sin(elapsed * 1.1) * 0.06;

      // Central core spin
      streamScene.hubGroup.rotation.y -= delta * 0.45;
      streamScene.hubRingInner.rotation.z += delta * 0.55;

      // Science animations: orbiting electrons + gentle atom bob + flask bob
      streamScene.atomGroup.rotation.y = elapsed * 0.35;
      streamScene.electronOrbits.forEach(({ electron, speed, phase }) => {
        const a = elapsed * speed + phase;
        electron.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0);
      });
      streamScene.flaskGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.22;

      // Arts animations: floating tilted palette + gentle sway
      streamScene.paletteGroup.position.y = 0.26 + Math.sin(elapsed * 1.35) * 0.045;
      streamScene.paletteGroup.rotation.y = 0.14 + Math.sin(elapsed * 0.8) * 0.22;

      // Commerce animations: breathing growth bars + spinning coin
      streamScene.chartBars.forEach(({ mesh, baseH, phase }) => {
        const pulse = 1 + Math.sin(elapsed * 2.1 + phase) * 0.12;
        const h = baseH * pulse;
        mesh.scale.y = h;
        mesh.position.y = -0.325 + h / 2;
      });
      streamScene.coinGroup.rotation.y = elapsed * 1.45;

      // Orbiting geometric motes
      for (let i = 0; i < moteCount; i++) {
        const angle = moteBaseAngles[i] + elapsed * moteSpeeds[i];
        const r = moteRadii[i];
        dummy.position.set(
          Math.cos(angle) * r,
          moteHeights[i] + Math.sin(elapsed * 0.9 + i) * 0.12,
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
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      streamScene.disposables.geometries.forEach((g) => g.dispose());
      streamScene.disposables.materials.forEach((m) => m.dispose());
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
        className={`relative flex items-center justify-center overflow-hidden rounded-3xl border border-blue-200 bg-gradient-to-br from-white via-[#EFF6FF] to-[#DBEAFE] p-6 ${className}`}
      >
        <svg
          viewBox="0 0 320 260"
          className="w-full max-w-xs drop-shadow-[0_18px_36px_rgba(29,78,216,0.2)]"
          aria-hidden="true"
        >
          {/* Science Atom */}
          <g transform="translate(80, 82)">
            <circle cx="0" cy="0" r="10" fill="#1D4ED8" />
            <ellipse rx="42" ry="16" fill="none" stroke="#2563EB" strokeWidth="2.5" transform="rotate(28)" />
            <ellipse rx="42" ry="16" fill="none" stroke="#60A5FA" strokeWidth="2.5" transform="rotate(-28)" />
            <ellipse rx="42" ry="16" fill="none" stroke="#1E3A8A" strokeWidth="2" transform="rotate(90)" />
            <text x="0" y="54" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F294D">
              SCIENCE
            </text>
          </g>
          {/* Arts Palette */}
          <g transform="translate(240, 82)">
            <ellipse cx="0" cy="0" rx="38" ry="28" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2.5" />
            <circle cx="-14" cy="-8" r="5" fill="#1D4ED8" />
            <circle cx="4" cy="-12" r="5" fill="#F43F5E" />
            <circle cx="18" cy="0" r="5" fill="#F59E0B" />
            <circle cx="-10" cy="10" r="6" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
            <text x="0" y="54" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F294D">
              ARTS
            </text>
          </g>
          {/* Commerce Growth Chart */}
          <g transform="translate(160, 198)">
            <rect x="-34" y="-12" width="12" height="22" rx="2" fill="#93C5FD" />
            <rect x="-16" y="-22" width="12" height="32" rx="2" fill="#60A5FA" />
            <rect x="2" y="-32" width="12" height="42" rx="2" fill="#2563EB" />
            <rect x="20" y="-44" width="12" height="54" rx="2" fill="#1D4ED8" />
            <text x="0" y="30" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F294D">
              COMMERCE
            </text>
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none ${className}`}
      aria-label="Interactive 3D Science, Arts, and Commerce Animation"
    />
  );
};
