import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { X } from 'lucide-react';
import { DEFAULT_LOGO_URL } from '../../data/defaultSchoolData';

interface WelcomeLogo3DOverlayProps {
  logoUrl?: string;
  schoolNameBn: string;
  schoolNameEn: string;
  establishedYear?: string;
}

type WelcomePhase = 'waiting' | 'entering' | 'visible' | 'leaving' | 'done';

const ENTRY_DELAY_MS = 2000;
const WELCOME_DURATION_MS = 5000;
const FADE_OUT_MS = 550;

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

function paintCrestPlaceholder(
  ctx: CanvasRenderingContext2D,
  size: number,
  establishedYear: string
) {
  const half = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half * 0.96, 0, Math.PI * 2);
  ctx.clip();

  const bgGrad = ctx.createRadialGradient(
    half,
    half * 0.8,
    size * 0.08,
    half,
    half,
    half
  );
  bgGrad.addColorStop(0, '#7c2226');
  bgGrad.addColorStop(0.7, '#4c1114');
  bgGrad.addColorStop(1, '#1a0709');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = size * 0.026;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 ${Math.round(size * 0.085)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HALSA', half, half * 0.86);
  ctx.font = `600 ${Math.round(size * 0.055)}px sans-serif`;
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(`ESTD. ${establishedYear}`, half, half * 1.12);
  ctx.restore();
}

function paintCrestImage(
  ctx: CanvasRenderingContext2D,
  size: number,
  img: HTMLImageElement
) {
  const half = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half * 0.97, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#3f0e11';
  ctx.fillRect(0, 0, size, size);

  // Crop slightly inward (1.03x) so the circular emblem fills cleanly without square black edges
  const scale = 1.03;
  const drawSize = size * scale;
  const offset = (size - drawSize) / 2;
  ctx.drawImage(img, offset, offset, drawSize, drawSize);
  ctx.restore();
}

export const WelcomeLogo3DOverlay: React.FC<WelcomeLogo3DOverlayProps> = ({
  logoUrl,
  schoolNameBn,
  schoolNameEn,
  establishedYear = '1970',
}) => {
  const [phase, setPhase] = useState<WelcomePhase>('waiting');
  const [webglFallback, setWebglFallback] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const effectiveLogoUrl = logoUrl || DEFAULT_LOGO_URL;

  const dismiss = () => {
    setPhase((prev) => (prev === 'done' || prev === 'leaving' ? prev : 'leaving'));
  };

  // 1. Entry delay (2 seconds) -> 5-second welcome showcase -> fade out & unmount
  useEffect(() => {
    const enterTimer = window.setTimeout(() => {
      setPhase('entering');
      window.requestAnimationFrame(() => {
        setPhase((cur) => (cur === 'entering' ? 'visible' : cur));
      });
    }, ENTRY_DELAY_MS);

    return () => {
      window.clearTimeout(enterTimer);
    };
  }, []);

  const isOverlayActive = phase !== 'waiting' && phase !== 'done';
  const isShowcasing = phase === 'visible' || phase === 'entering';

  useEffect(() => {
    if (!isShowcasing) return;

    const fadeStartTimer = window.setTimeout(() => {
      setPhase((cur) => (cur === 'done' ? cur : 'leaving'));
    }, WELCOME_DURATION_MS - FADE_OUT_MS);

    const startTime = performance.now();
    let progressRaf = 0;
    const updateProgress = (now: number) => {
      const pct = Math.min(100, ((now - startTime) / WELCOME_DURATION_MS) * 100);
      setProgressPct(pct);
      if (pct < 100) {
        progressRaf = window.requestAnimationFrame(updateProgress);
      }
    };
    progressRaf = window.requestAnimationFrame(updateProgress);

    return () => {
      window.clearTimeout(fadeStartTimer);
      window.cancelAnimationFrame(progressRaf);
    };
  }, [isShowcasing]);

  useEffect(() => {
    if (phase !== 'leaving') return;
    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, FADE_OUT_MS);
    return () => {
      window.clearTimeout(doneTimer);
    };
  }, [phase]);

  // Allow Escape key to skip
  useEffect(() => {
    if (phase === 'waiting' || phase === 'done') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase]);

  // 2. Three.js 3D Animated Logo Medallion Scene
  useEffect(() => {
    if (!isOverlayActive) return;
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setWebglFallback(true);
      return;
    }

    const probe = probeWebGL();
    if (!probe.supported) {
      setWebglFallback(true);
      return;
    }

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 280);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(0, 0.12, 6.2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !probe.isSoftwareGl,
        alpha: true,
        powerPreference: probe.isSoftwareGl ? 'low-power' : 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      probe.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // Three-point studio lighting
    const keyLight = new THREE.DirectionalLight(0xfff4d6, 2.35);
    keyLight.position.set(4.5, 6, 6.5);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x0f172a, 0.95);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xf59e0b, 1.75);
    rimLight.position.set(-5, 2.5, -4.5);
    scene.add(rimLight);

    // Offscreen 1024x1024 CanvasTexture for circular logo face
    const texSize = probe.isSoftwareGl ? 512 : 1024;
    const texCanvas = document.createElement('canvas');
    texCanvas.width = texSize;
    texCanvas.height = texSize;
    const texCtx = texCanvas.getContext('2d');
    if (texCtx) {
      paintCrestPlaceholder(texCtx, texSize, establishedYear);
    }

    const crestTexture = new THREE.CanvasTexture(texCanvas);
    crestTexture.colorSpace = THREE.SRGBColorSpace;
    crestTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    crestTexture.needsUpdate = true;

    let disposed = false;

    const loadCrestImage = (src: string, fallbackSrc?: string) => {
      const img = new Image();
      if (/^https?:\/\//i.test(src)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (disposed || !texCtx) return;
        paintCrestImage(texCtx, texSize, img);
        crestTexture.needsUpdate = true;
      };
      img.onerror = () => {
        if (fallbackSrc && src !== fallbackSrc) {
          loadCrestImage(fallbackSrc);
        }
      };
      img.src = src;
    };
    loadCrestImage(effectiveLogoUrl, DEFAULT_LOGO_URL);

    // Composite 3D Medallion Group (multi-part hardware-calibrated asset)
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

    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.88,
        roughness: 0.2,
      })
    );
    const bronzeRimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb45309,
        metalness: 0.78,
        roughness: 0.3,
      })
    );
    const burgundyTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6b1d20,
        metalness: 0.35,
        roughness: 0.45,
      })
    );
    const crestFaceMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: crestTexture,
        metalness: 0.08,
        roughness: 0.32,
        clearcoat: 0.7,
        clearcoatRoughness: 0.16,
      })
    );

    const root = new THREE.Group();
    const medalGroup = new THREE.Group();

    // 1. Metallic coin core
    const coinBodyGeo = trackGeo(new THREE.CylinderGeometry(1.36, 1.36, 0.17, 64));
    const coinBody = new THREE.Mesh(coinBodyGeo, goldMat);
    coinBody.rotation.x = Math.PI / 2;
    medalGroup.add(coinBody);

    // 2. Outer beveled gold torus bezel
    const outerBezelGeo = trackGeo(new THREE.TorusGeometry(1.38, 0.085, 22, 72));
    const outerBezel = new THREE.Mesh(outerBezelGeo, goldMat);
    medalGroup.add(outerBezel);

    // 3. Stepped inner burgundy-gold collar rings (front & back)
    const innerRingGeo = trackGeo(new THREE.TorusGeometry(1.26, 0.032, 16, 64));
    const frontInnerRing = new THREE.Mesh(innerRingGeo, burgundyTrimMat);
    frontInnerRing.position.z = 0.085;
    medalGroup.add(frontInnerRing);

    const backInnerRing = new THREE.Mesh(innerRingGeo, burgundyTrimMat);
    backInnerRing.position.z = -0.085;
    medalGroup.add(backInnerRing);

    // 4. Front & Back circular logo plates
    const faceGeo = trackGeo(new THREE.CircleGeometry(1.24, 64));
    const frontFace = new THREE.Mesh(faceGeo, crestFaceMat);
    frontFace.position.z = 0.09;
    medalGroup.add(frontFace);

    const backFace = new THREE.Mesh(faceGeo, crestFaceMat);
    backFace.position.z = -0.09;
    backFace.rotation.y = Math.PI;
    medalGroup.add(backFace);

    // 5. Outer orbital gold rings
    const orbitRingAGeo = trackGeo(new THREE.TorusGeometry(1.78, 0.026, 14, 72));
    const orbitRingA = new THREE.Mesh(orbitRingAGeo, goldMat);
    orbitRingA.rotation.set(Math.PI * 0.36, Math.PI * 0.16, 0);

    const studGeo = trackGeo(new THREE.OctahedronGeometry(0.068, 0));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const stud = new THREE.Mesh(studGeo, goldMat);
      stud.position.set(Math.cos(a) * 1.78, Math.sin(a) * 1.78, 0);
      orbitRingA.add(stud);
    }
    root.add(orbitRingA);

    const orbitRingBGeo = trackGeo(new THREE.TorusGeometry(2.02, 0.018, 12, 72));
    const orbitRingB = new THREE.Mesh(orbitRingBGeo, bronzeRimMat);
    orbitRingB.rotation.set(-Math.PI * 0.32, Math.PI * 0.44, 0.25);
    root.add(orbitRingB);

    root.add(medalGroup);
    scene.add(root);

    // 6. Instanced orbiting golden motes
    const moteCount = probe.isSoftwareGl ? 14 : 28;
    const moteGeo = trackGeo(new THREE.OctahedronGeometry(0.045, 0));
    const moteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.82,
        roughness: 0.24,
      })
    );
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);

    const moteAngles = new Float32Array(moteCount);
    const moteRadii = new Float32Array(moteCount);
    const moteHeights = new Float32Array(moteCount);
    const moteSpeeds = new Float32Array(moteCount);
    const moteScales = new Float32Array(moteCount);

    for (let i = 0; i < moteCount; i++) {
      moteAngles[i] = (i / moteCount) * Math.PI * 2;
      moteRadii[i] = 2.15 + (i % 5) * 0.28;
      moteHeights[i] = ((i % 7) - 3) * 0.38;
      moteSpeeds[i] = 0.24 + (i % 4) * 0.09;
      moteScales[i] = 0.65 + (i % 3) * 0.3;
    }
    scene.add(motes);

    // Entrance starting state: swoop in from distance + dramatic initial rotation
    root.position.set(0, -0.35, -5.2);
    root.scale.setScalar(0.35);
    medalGroup.rotation.set(0.28, -Math.PI * 2.25, 0);

    const dummy = new THREE.Object3D();
    const clock = new THREE.Clock();
    const pointerTarget = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    let rafId = 0;
    let timerId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 220);
        const h = Math.max(entry.contentRect.height, 220);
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
        }, 65);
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
          }, 65);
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

      // Smooth damped swoop-in over first ~1.1s + gentle hover across 5s window
      const hoverY = Math.sin(elapsed * 2.1) * 0.075;
      root.position.y = THREE.MathUtils.damp(root.position.y, hoverY, 4.8, delta);
      root.position.z = THREE.MathUtils.damp(root.position.z, 0, 4.8, delta);
      const currentScale = THREE.MathUtils.damp(root.scale.x, 1, 5.2, delta);
      root.scale.setScalar(currentScale);

      // Grand 360+ entrance spin settling into showcase slow presentation turn
      const targetRotY =
        elapsed < 2.2
          ? Math.sin((elapsed / 2.2) * (Math.PI / 2)) * 0.4 + pointerSmooth.x * 0.35
          : 0.4 + (elapsed - 2.2) * 0.42 + pointerSmooth.x * 0.35;

      medalGroup.rotation.y = THREE.MathUtils.damp(
        medalGroup.rotation.y,
        targetRotY,
        3.8,
        delta
      );
      medalGroup.rotation.x = THREE.MathUtils.damp(
        medalGroup.rotation.x,
        pointerSmooth.y * 0.22 + Math.sin(elapsed * 1.4) * 0.08,
        4.5,
        delta
      );

      // Orbital rings spin continuously
      orbitRingA.rotation.z += delta * 0.65;
      orbitRingA.rotation.y += delta * 0.25;
      orbitRingB.rotation.x -= delta * 0.5;
      orbitRingB.rotation.z += delta * 0.22;

      for (let i = 0; i < moteCount; i++) {
        const angle = moteAngles[i] + elapsed * moteSpeeds[i];
        const r = moteRadii[i];
        dummy.position.set(
          Math.cos(angle) * r,
          moteHeights[i] + Math.sin(elapsed * 1.5 + i) * 0.14,
          Math.sin(angle) * r
        );
        dummy.rotation.set(elapsed * 0.8 + i, elapsed * 0.7, 0);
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
      setWebglFallback(true);
    };

    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    scheduleNext();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      crestTexture.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isOverlayActive, effectiveLogoUrl, establishedYear]);

  if (!isOverlayActive) {
    return null;
  }

  const isVisible = phase === 'visible';
  const welcomeLineBn = schoolNameBn.endsWith('য়')
    ? `${schoolNameBn}ে আপনাকে স্বাগতম`
    : `${schoolNameBn}-এ আপনাকে স্বাগতম`;

  return (
    <div
      className={`fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#070B14]/95 transition-all duration-500 ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`${schoolNameBn} স্বাগতম`}
    >
      {/* Radial ambient gold glow (pure CSS gradient, zero backdrop-blur) */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(245,158,11,0.20),rgba(15,23,42,0.45)_42%,transparent_72%)]"
        aria-hidden="true"
      />

      <div
        className={`relative w-full max-w-lg rounded-3xl border border-[#F59E0B]/35 bg-[#0F172A] px-6 py-7 sm:px-8 sm:py-8 text-center shadow-[0_30px_90px_rgba(0,0,0,0.85)] transition-transform duration-500 ${
          isVisible ? 'scale-100 translate-y-0' : 'scale-95 translate-y-3'
        }`}
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label="স্বাগতম বার্তা বন্ধ করুন"
          className="absolute right-4 top-4 rounded-xl border border-slate-700 bg-slate-900/90 p-2 text-slate-300 transition-colors hover:border-[#F59E0B] hover:text-[#F59E0B]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* 3D WebGL Crest Canvas (with CSS 3D fallback if WebGL unavailable) */}
        <div className="relative mx-auto h-64 w-64 sm:h-72 sm:w-72">
          {webglFallback ? (
            <div className="flex h-full w-full items-center justify-center [perspective:900px]">
              <div
                className="relative h-48 w-48 sm:h-52 sm:w-52 rounded-full border-4 border-[#F59E0B] p-1.5 shadow-[0_0_50px_rgba(245,158,11,0.35)]"
                style={{
                  animation: 'spin3dCrest 4.6s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                  transformStyle: 'preserve-3d',
                }}
              >
                <img
                  src={effectiveLogoUrl}
                  alt={schoolNameBn}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
              <style>{`
                @keyframes spin3dCrest {
                  0% { transform: rotateY(-540deg) scale(0.45); opacity: 0.2; }
                  45% { transform: rotateY(-18deg) scale(1.04); opacity: 1; }
                  100% { transform: rotateY(14deg) scale(1); opacity: 1; }
                }
              `}</style>
            </div>
          ) : (
            <div ref={mountRef} className="h-full w-full" />
          )}
        </div>

        {/* Welcome Message */}
        <div className="mt-2 space-y-2">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F59E0B]">
            ESTD. {establishedYear} · MIRPUR, KUSHTIA
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
            স্বাগতম
          </h2>
          <p className="text-base sm:text-lg font-semibold text-amber-200">
            {welcomeLineBn}
          </p>
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-slate-400">
            {schoolNameEn}
          </p>
        </div>

        {/* Subtle 5-second progress bar & skip button */}
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-amber-300 transition-none"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="shrink-0 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-1.5 text-xs font-semibold text-[#F59E0B] transition-colors hover:bg-[#F59E0B] hover:text-[#0F172A]"
          >
            প্রবেশ করুন
          </button>
        </div>
      </div>
    </div>
  );
};
