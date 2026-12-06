import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import {
  CONSTELLATIONS,
  CONSTELLATIONS_MAP,
  ConstellationId,
} from '../data/constellations';
import {
  ASTROLABE_LAYERS,
  AstrolabeWatchRig,
  createAstrolabeWatchRig,
  getConstellationElement,
  getZodiacTargetAngle,
  rebuildConstellationRelief,
  updateAstrolabeMoonPhase,
} from '../three/astrolabeWatchModel';
import { MoonPhaseInfo } from '../utils/moonPhase';
import { MoonPhaseGlyph } from './MoonPhaseGlyph';

const _anchorWorld = new THREE.Vector3();
const _anchorProj = new THREE.Vector3();
const _targetCoreColor = new THREE.Color();
const _targetCoreEmissive = new THREE.Color();
const _targetLightColor = new THREE.Color();
const _targetJewelColor = new THREE.Color();
const _targetJewelEmissive = new THREE.Color();
const _targetReliefStarColor = new THREE.Color();
const _targetReliefEmissive = new THREE.Color();

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const EXPLODE_STAGES = [
  { id: 'assembled', label: '조립 상태', value: 0 },
  { id: 'stage1', label: '1단계: 다이얼 개방', value: 0.35 },
  { id: 'stage2', label: '2단계: 기어·투르비옹 해부', value: 0.68 },
  { id: 'full', label: '전체 정밀 분해', value: 1.0 },
] as const;

interface MechanismShowcaseSectionProps {
  isPlaying: boolean;
  isSleepTimerRunning: boolean;
  activeConstellationId: ConstellationId;
  birthMonth: number;
  birthDay: number;
  moonPhase: MoonPhaseInfo;
  onChangeBirthday: (month: number, day: number) => void;
  onSelectConstellationId: (id: ConstellationId) => void;
}

export function MechanismShowcaseSection({
  isPlaying,
  isSleepTimerRunning,
  activeConstellationId,
  birthMonth,
  birthDay,
  moonPhase,
  onChangeBirthday,
  onSelectConstellationId,
}: MechanismShowcaseSectionProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const svgOverlayRef = useRef<SVGSVGElement | null>(null);
  const polylineRefs = useRef<Record<string, SVGPolylineElement | null>>({});
  const dotRefs = useRef<Record<string, SVGCircleElement | null>>({});
  const labelBoxRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const rigRef = useRef<AstrolabeWatchRig | null>(null);

  const [explodeRatio, setExplodeRatio] = useState<number>(0.35);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const targetExplodeRef = useRef(0.35);
  const selectedIdRef = useRef<ConstellationId>(activeConstellationId);
  const moonPhaseRef = useRef<MoonPhaseInfo>(moonPhase);
  const isPlayingRef = useRef(isPlaying);
  const isTimerRunningRef = useRef(isSleepTimerRunning);
  const cameraResetRef = useRef(false);
  const switchBurstRef = useRef(0);
  const reliefRevealRef = useRef(1);

  useEffect(() => {
    targetExplodeRef.current = explodeRatio;
  }, [explodeRatio]);

  useEffect(() => {
    moonPhaseRef.current = moonPhase;
    if (rigRef.current) {
      updateAstrolabeMoonPhase(rigRef.current, moonPhase);
    }
  }, [moonPhase]);

  useEffect(() => {
    if (selectedIdRef.current !== activeConstellationId) {
      selectedIdRef.current = activeConstellationId;
      switchBurstRef.current = 1.0;
      reliefRevealRef.current = 0.08;
      if (rigRef.current) {
        rebuildConstellationRelief(rigRef.current, activeConstellationId);
      }
    }
  }, [activeConstellationId]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    isTimerRunningRef.current = isSleepTimerRunning;
  }, [isSleepTimerRunning]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('현재 환경에서 Three.js 3D 뷰어를 초기화할 수 없습니다.');
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D 그래픽 컨텍스트가 일시 중단되었습니다.');
    };
    const onContextRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const defaultCamPos = new THREE.Vector3(3.55, 3.75, 7.65);
    const defaultTarget = new THREE.Vector3(0, -0.05, 0);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.rotateSpeed = 0.88;
    controls.target.copy(defaultTarget);
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.addEventListener('start', () => {
      cameraResetRef.current = false;
    });

    const hemiLight = new THREE.HemisphereLight(0xaec6ff, 0x261d14, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7c2, 2.0);
    keyLight.position.set(4.8, 7.5, 5.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ca8ff, 1.32);
    rimLight.position.set(-5.2, 4.2, -4.8);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xffcf9e, 0.52);
    fillLight.position.set(-3.8, 2.2, 4.4);
    scene.add(fillLight);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
    const rig = createAstrolabeWatchRig(
      isSoftwareGl,
      maxAnisotropy,
      selectedIdRef.current,
      moonPhaseRef.current
    );
    rig.root.position.y = -0.32;
    rigRef.current = rig;
    scene.add(rig.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const fftBuffer = new Uint8Array(new ArrayBuffer(128));
    let prevTimeMs = performance.now();
    const startTimeMs = prevTimeMs;
    let frameId = 0;
    let disposed = false;

    let smoothedExplode = targetExplodeRef.current;
    let smoothedEnergy = 0;
    let currentZodiacAngle = getZodiacTargetAngle(selectedIdRef.current);
    let currentPointerAngle = currentZodiacAngle;
    let gearDriveAngle = 0;
    let tourbillonAngle = 0;
    let beatImpulse = 0;
    let lastWholeSecond = Math.floor(Date.now() / 1000);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function tick(nowMs: number = performance.now()) {
      if (disposed) return;
      const delta = Math.min(0.08, Math.max(0.001, (nowMs - prevTimeMs) / 1000));
      prevTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;

      // 1. Exponentially Damped 7-Layer Exploded Separation
      smoothedExplode = THREE.MathUtils.damp(
        smoothedExplode,
        targetExplodeRef.current,
        7.5,
        delta
      );

      rig.layers.forEach((layer) => {
        const localP = clamp01(
          (smoothedExplode - layer.stageStart) /
            Math.max(0.01, layer.stageEnd - layer.stageStart)
        );
        const eased = 1 - Math.pow(1 - localP, 2.2);
        layer.group.position.y =
          layer.baseY + (layer.explodeY - layer.baseY) * eased;
      });

      // 2. Audio FFT Reactivity
      let audioEnergy = 0;
      if (isPlayingRef.current && soundEngine.getFrequencyData(fftBuffer)) {
        let sum = 0;
        for (let i = 0; i < 20; i++) sum += fftBuffer[i];
        audioEnergy = sum / (20 * 255);
      }
      smoothedEnergy = THREE.MathUtils.damp(smoothedEnergy, audioEnergy, 8, delta);

      // 3. Constellation Switch Impulse & 4-Element Color Transition
      switchBurstRef.current = THREE.MathUtils.damp(
        switchBurstRef.current,
        0,
        3.4,
        delta
      );
      reliefRevealRef.current = THREE.MathUtils.damp(
        reliefRevealRef.current,
        1.0,
        7.5,
        delta
      );
      const activeId = selectedIdRef.current;
      const elem = getConstellationElement(activeId);

      _targetCoreColor.setHex(elem.coreColor);
      _targetCoreEmissive.setHex(elem.coreEmissive);
      _targetLightColor.setHex(elem.lightColor);
      _targetJewelColor.setHex(elem.jewelColor);
      _targetJewelEmissive.setHex(elem.jewelEmissive);
      _targetReliefStarColor.setHex(elem.reliefStarColor);
      _targetReliefEmissive.setHex(elem.reliefEmissive);

      const colorLerp = 1 - Math.exp(-5.5 * delta);
      rig.starCoreMat.color.lerp(_targetCoreColor, colorLerp);
      rig.starCoreMat.emissive.lerp(_targetCoreEmissive, colorLerp);
      rig.corePointLight.color.lerp(_targetLightColor, colorLerp);
      rig.jewelBearingMat.color.lerp(_targetJewelColor, colorLerp);
      rig.jewelBearingMat.emissive.lerp(_targetJewelEmissive, colorLerp);
      rig.reliefStarMat.color.lerp(_targetReliefStarColor, colorLerp);
      rig.reliefStarMat.emissive.lerp(_targetReliefEmissive, colorLerp);
      rig.reliefLineMat.emissive.lerp(_targetReliefEmissive, colorLerp);

      // Subtle Scale Pop on Layer 4 3D Relief Constellation when Switching
      const reliefScale = 0.85 + 0.15 * reliefRevealRef.current;
      rig.constellationReliefGroup.scale.set(
        reliefScale,
        reliefRevealRef.current,
        reliefScale
      );

      // 4. Real-Time Hands + Exact Zodiac Bezel Alignment + Rete & Pointer Rotation
      const nowDate = new Date();
      const secsInDay =
        nowDate.getSeconds() + nowDate.getMilliseconds() / 1000;
      const mins = nowDate.getMinutes() + secsInDay / 60;
      const hrs = (nowDate.getHours() % 12) + mins / 60;
      rig.hourHandGroup.rotation.y = -(hrs / 12) * Math.PI * 2;
      rig.minuteHandGroup.rotation.y = -(mins / 60) * Math.PI * 2;

      const targetAngle = getZodiacTargetAngle(activeId);
      currentZodiacAngle = THREE.MathUtils.damp(
        currentZodiacAngle,
        targetAngle,
        4.2,
        delta
      );
      currentPointerAngle = THREE.MathUtils.damp(
        currentPointerAngle,
        targetAngle,
        5.5,
        delta
      );

      // Zodiac Rete aligns & Astronomical Crescent Pointer points directly at the highlighted bezel symbol!
      // Layer 4 Moonphase Plate rotation remains locked to tonight's real ageFrac via updateAstrolabeMoonPhase.
      rig.zodiacReteDisc.rotation.y = -currentZodiacAngle;
      rig.astroPointerGroup.rotation.y = -currentPointerAngle;

      // 5. Layer 1 Bezel 12 Zodiac Marker Highlight & Scale Animation
      rig.bezelZodiacMarkers.forEach((marker) => {
        const isActive = marker.id === activeId;
        const targetScale = isActive ? 1.42 : 1.0;
        const targetY = isActive ? marker.baseY + 0.032 : marker.baseY;
        const targetGlow = isActive
          ? 2.4 + switchBurstRef.current * 1.4 + Math.sin(elapsed * 2.6) * 0.25
          : 0.08;

        const nextScale = THREE.MathUtils.damp(marker.group.scale.x, targetScale, 8, delta);
        marker.group.scale.setScalar(nextScale);
        marker.group.position.y = THREE.MathUtils.damp(
          marker.group.position.y,
          targetY,
          8,
          delta
        );
        marker.glyphMat.emissive.lerp(_targetCoreEmissive, colorLerp);
        marker.ringMat.emissive.lerp(_targetCoreEmissive, colorLerp);
        marker.glyphMat.emissiveIntensity = THREE.MathUtils.damp(
          marker.glyphMat.emissiveIntensity,
          targetGlow,
          8,
          delta
        );
        marker.ringMat.emissiveIntensity = THREE.MathUtils.damp(
          marker.ringMat.emissiveIntensity,
          isActive ? targetGlow * 0.9 : 0.06,
          8,
          delta
        );
      });

      // 6. Tourbillon 1-Second Horological Pulse & Gear Train Switch Burst
      const nowMsEpoch = Date.now();
      const wholeSec = Math.floor(nowMsEpoch / 1000);
      const fracSec = (nowMsEpoch % 1000) / 1000;

      if (wholeSec !== lastWholeSecond) {
        lastWholeSecond = wholeSec;
        beatImpulse = 1.0;
      }
      beatImpulse = THREE.MathUtils.damp(beatImpulse, 0, 12, delta);

      const switchGearBoost = switchBurstRef.current * 5.6;

      if (isTimerRunningRef.current) {
        const snappedSec = wholeSec % 60;
        const smoothSubStep = Math.pow(Math.min(1, fracSec * 4.5), 2);
        tourbillonAngle = -((snappedSec + smoothSubStep) / 60) * Math.PI * 2;
        gearDriveAngle += delta * (0.5 + beatImpulse * 1.15 + switchGearBoost);
      } else {
        const speed = isPlayingRef.current ? 0.85 + smoothedEnergy * 0.8 : 0.48;
        tourbillonAngle -= delta * 0.42 * speed;
        gearDriveAngle += delta * (0.65 * speed + switchGearBoost);
      }

      rig.tourbillonCage.rotation.y = tourbillonAngle;
      rig.escapementWheel.rotation.y = -tourbillonAngle * 4.0;
      rig.gears.forEach((g) => {
        g.mesh.rotation.y = gearDriveAngle * g.ratio;
      });
      rig.crownKnob.rotation.x = gearDriveAngle * 0.42;

      const oscFreq = isTimerRunningRef.current ? 25.13 : 16.0;
      const oscVal = Math.sin(elapsed * oscFreq);
      rig.balanceWheel.rotation.y = oscVal * 1.15;
      const springBreath = 1 + oscVal * 0.055;
      rig.hairSpring.scale.set(springBreath, 1, springBreath);

      // 7. Central Starlight Core Crystal & PointLight Intensity
      rig.starCoreCrystal.rotation.y = elapsed * 0.6 + switchGearBoost * 0.05;
      rig.starCoreCrystal.rotation.x = Math.sin(elapsed * 0.45) * 0.2;
      const coreGlow =
        1.75 +
        smoothedExplode * 0.85 +
        smoothedEnergy * 1.15 +
        switchBurstRef.current * 1.2 +
        (isTimerRunningRef.current ? beatImpulse * 0.55 : Math.sin(elapsed * 2.2) * 0.2);
      rig.starCoreMat.emissiveIntensity = coreGlow;
      rig.corePointLight.intensity =
        2.9 + smoothedExplode * 1.5 + smoothedEnergy * 1.4 + switchBurstRef.current * 1.8;

      // 8. Smooth Camera Reset Damping
      if (cameraResetRef.current) {
        camera.position.lerp(defaultCamPos, 1 - Math.exp(-7 * delta));
        controls.target.lerp(defaultTarget, 1 - Math.exp(-7 * delta));
        if (camera.position.distanceTo(defaultCamPos) < 0.04) {
          cameraResetRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // 9. Update Dynamic 3D-Projected Leader Lines & Bilingual Callout Labels
      const cw = container?.clientWidth || 800;
      const ch = container?.clientHeight || 600;
      const labelOpacity = clamp01((smoothedExplode - 0.12) / 0.22);
      const showLabels = cw >= 640 && labelOpacity > 0.02;

      if (svgOverlayRef.current) {
        svgOverlayRef.current.style.opacity = showLabels ? String(labelOpacity) : '0';
      }

      rig.layers.forEach((layerNode, idx) => {
        const spec = ASTROLABE_LAYERS.find((l) => l.id === layerNode.id);
        const lineEl = polylineRefs.current[layerNode.id];
        const dotEl = dotRefs.current[layerNode.id];
        const boxEl = labelBoxRefs.current[layerNode.id];
        if (!spec || !lineEl || !dotEl || !boxEl) return;

        if (!showLabels) {
          boxEl.style.opacity = '0';
          boxEl.style.pointerEvents = 'none';
          return;
        }

        _anchorWorld.copy(layerNode.anchorLocal);
        layerNode.group.localToWorld(_anchorWorld);
        _anchorProj.copy(_anchorWorld).project(camera);

        const ax = ((_anchorProj.x + 1) * 0.5) * cw;
        const ay = ((-_anchorProj.y + 1) * 0.5) * ch;

        const isRight = spec.side === 'right';
        const shelfX = isRight
          ? Math.min(cw - 245, Math.max(ax + 44, cw * 0.68))
          : Math.max(245, Math.min(ax - 44, cw * 0.32));
        const verticalPad = 56 + idx * ((ch - 210) / 6.8);
        const ly = Math.max(58, Math.min(ch - 145, ay * 0.55 + verticalPad * 0.45));
        const elbowX = isRight ? Math.min(shelfX - 18, ax + 24) : Math.max(shelfX + 18, ax - 24);

        dotEl.setAttribute('cx', ax.toFixed(1));
        dotEl.setAttribute('cy', ay.toFixed(1));
        lineEl.setAttribute(
          'points',
          `${ax.toFixed(1)},${ay.toFixed(1)} ${elbowX.toFixed(1)},${ly.toFixed(1)} ${shelfX.toFixed(1)},${ly.toFixed(1)}`
        );

        boxEl.style.opacity = String(labelOpacity);
        boxEl.style.pointerEvents = 'auto';
        if (isRight) {
          boxEl.style.transform = `translate3d(${(shelfX + 8).toFixed(1)}px, ${(ly - 16).toFixed(1)}px, 0)`;
        } else {
          boxEl.style.transform = `translate3d(${(shelfX - 224).toFixed(1)}px, ${(ly - 16).toFixed(1)}px, 0)`;
        }
      });

      if (isSoftwareGl) {
        afterDraw(() => tick());
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(() => tick());
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      rigRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (mat) {
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else {
            mat.dispose();
          }
        }
      });

      rig.textures.forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const activeConstellation =
    CONSTELLATIONS_MAP[activeConstellationId] ?? CONSTELLATIONS[0];
  const activeElement = getConstellationElement(activeConstellation.id);
  const selectedLayerSpec = ASTROLABE_LAYERS.find((l) => l.id === selectedLayerId);
  const explodePct = Math.round(explodeRatio * 100);

  return (
    <section
      id="musicbox-3d"
      className="scroll-mt-[90px] relative overflow-hidden border-b border-[rgba(243,236,225,0.06)] py-8 sm:py-14"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 xl:px-10">
        {/* Minimal Top Editorial Header */}
        <div className="mb-3 sm:mb-4 flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#E6A15C]">
              <span>03. 3D 아스트롤라베</span>
              <span aria-hidden="true" className="text-[#A8A199]">
                ·
              </span>
              <span className="text-[#D8D1C7]">
                {activeConstellation.name} ({activeConstellation.englishName}) 정렬
              </span>
              <span aria-hidden="true" className="text-[#A8A199]">
                ·
              </span>
              <span style={{ color: activeElement.hexAccent }}>{activeElement.label}</span>
              <span aria-hidden="true" className="hidden sm:inline text-[#A8A199]">
                ·
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[#F6D593]">
                <MoonPhaseGlyph ageFrac={moonPhase.ageFrac} size={14} />
                <span>
                  오늘 밤의 달 · {moonPhase.phaseKo} ({moonPhase.illuminationPct}%)
                </span>
              </span>
              {isSleepTimerRunning && (
                <>
                  <span aria-hidden="true" className="text-[#A8A199]">
                    ·
                  </span>
                  <span className="text-[#E6A15C]">수면 타이머 1초 박동 동기화</span>
                </>
              )}
            </div>
            <h2 className="font-display text-xl sm:text-3xl font-semibold tracking-tight text-[#F3ECE1] text-balance">
              아스트롤라베 투르비옹 7층 정밀 분해도
            </h2>
            <p className="text-xs sm:text-sm text-[#A8A199] text-balance">
              <span className="sm:hidden">별자리를 고르고 화면을 드래그해 7층 투르비옹 구조를 회전해 보세요.</span>
              <span className="hidden sm:inline">
                별자리를 선택하면 다이얼 위{' '}
                <span className="whitespace-nowrap">3D 별자리 부조</span>와{' '}
                <span className="whitespace-nowrap">4원소 코어 광원</span>,{' '}
                <span className="whitespace-nowrap">베젤 심볼</span>이 즉시 전환됩니다.
                <br className="desktop-br" />
                {' '}화면을 드래그해 아스트롤라베를 360° 자유롭게 회전하며 구조를 살펴보세요.
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-end">
            <button
              type="button"
              onClick={() => {
                cameraResetRef.current = true;
              }}
              className="starlight-solid inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium text-[#D8D1C7] hover:border-[#E6A15C]/65 hover:text-[#E6A15C] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>시점 초기화</span>
            </button>
          </div>
        </div>

        {/* Full-Width Unobstructed 3D Horological Viewport */}
        <div className="relative h-[400px] min-h-[400px] sm:h-[620px] sm:min-h-[620px] lg:h-[710px] lg:min-h-[710px] w-full">
          <div
            ref={mountRef}
            className="h-full w-full cursor-grab active:cursor-grabbing touch-pan-y"
          />

          <svg
            ref={svgOverlayRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-200"
            style={{ opacity: 0 }}
          >
            {ASTROLABE_LAYERS.map((layer) => (
              <g key={layer.id}>
                <circle
                  ref={(el) => {
                    dotRefs.current[layer.id] = el;
                  }}
                  r="3"
                  fill="#E6A15C"
                />
                <polyline
                  ref={(el) => {
                    polylineRefs.current[layer.id] = el;
                  }}
                  fill="none"
                  stroke="rgba(230, 161, 92, 0.58)"
                  strokeWidth="1"
                />
              </g>
            ))}
          </svg>

          <div className="pointer-events-none absolute inset-0 hidden sm:block">
            {ASTROLABE_LAYERS.map((layer) => {
              const isSelected = selectedLayerId === layer.id;
              const isRight = layer.side === 'right';
              return (
                <button
                  key={layer.id}
                  ref={(el) => {
                    labelBoxRefs.current[layer.id] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setSelectedLayerId(isSelected ? null : layer.id);
                    const mid = (layer.stageRange[0] + layer.stageRange[1]) * 0.5;
                    setExplodeRatio(Math.max(0.25, mid));
                  }}
                  style={{ opacity: 0 }}
                  className={`absolute left-0 top-0 w-[216px] rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer ${
                    isRight ? 'text-left' : 'text-right'
                  } ${
                    isSelected
                      ? 'starlight-solid border-[#E6A15C] text-[#F3ECE1]'
                      : 'bg-[#0D1017]/82 border border-[rgba(243,236,225,0.12)] hover:border-[#E6A15C]/55'
                  }`}
                >
                  <div className="text-[10px] font-mono-num font-semibold tracking-wide text-[#E6A15C] truncate">
                    {layer.code} · {layer.enName}
                  </div>
                  <div className="text-[11px] font-medium text-[#F3ECE1] truncate">
                    {layer.koName}
                  </div>
                </button>
              );
            })}
          </div>

          {webglError && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#0B0E16]/90 p-6 text-center text-sm text-[#A8A199]">
              {webglError}
            </div>
          )}

          {/* Mandatory Bottom-Right Caption */}
          <div className="pointer-events-none absolute right-2 bottom-2 z-20 sm:right-3 sm:bottom-3">
            <span className="starlight-solid inline-block rounded-lg px-2.5 py-1 text-[11px] font-medium text-[#A8A199]">
              이해를 돕기 위한 그래픽입니다
            </span>
          </div>

          {/* Selected Layer Inspection Note */}
          {selectedLayerSpec && (
            <div className="starlight-solid absolute left-3 top-3 z-20 max-w-xs rounded-xl px-3.5 py-2.5 text-xs shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono-num font-semibold text-[#E6A15C]">
                  {selectedLayerSpec.code}. {selectedLayerSpec.enName}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLayerId(null)}
                  className="text-[11px] text-[#A8A199] hover:text-[#F3ECE1] cursor-pointer"
                >
                  닫기
                </button>
              </div>
              <div className="mt-0.5 font-medium text-[#F3ECE1]">
                {selectedLayerSpec.koName}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#A8A199]">
                {selectedLayerSpec.description}
              </p>
            </div>
          )}
        </div>

        {/* Collapsible Unified Bottom Control Dock */}
        <div className="mt-2 sm:mt-3 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="starlight-solid inline-flex min-h-[38px] md:min-h-[34px] items-center gap-1.5 rounded-t-xl border-b-0 px-4 py-1.5 text-[11px] font-medium text-[#D8D1C7] hover:text-[#E6A15C] cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>컨트롤 열기</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>컨트롤 숨기기</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="starlight-solid w-full max-w-[1120px] rounded-2xl p-3 sm:p-4 space-y-2.5 sm:space-y-3.5 shadow-2xl">
              {/* Row 1: 4 One-Click Stage Buttons + Explode Slider (Vertical Stack on Mobile) */}
              <div className="flex flex-col gap-2.5 sm:gap-3.5 lg:flex-row lg:items-center lg:justify-between">
                <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-1.5">
                  {EXPLODE_STAGES.map((stage) => {
                    const active = Math.abs(explodeRatio - stage.value) < 0.04;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => setExplodeRatio(stage.value)}
                        className={`min-h-[40px] rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#E6A15C] text-[#0D1017] font-semibold'
                            : 'border border-[rgba(243,236,225,0.12)] bg-[#141926] text-[#D8D1C7] hover:border-[#E6A15C]/55 hover:text-[#F3ECE1]'
                        }`}
                      >
                        {stage.label}
                      </button>
                    );
                  })}
                </div>

                {/* Explode Slider (0% ~ 100%, Stacked Vertically on Mobile) */}
                <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-1 sm:items-center sm:gap-3 lg:max-w-xs border-t border-[rgba(243,236,225,0.08)] pt-3 lg:border-t-0 lg:pt-0">
                  <div className="flex items-center justify-between sm:contents">
                    <label
                      htmlFor="astrolabe-explode-slider"
                      className="text-xs font-medium text-[#A8A199] whitespace-nowrap shrink-0"
                    >
                      분해도 조절
                    </label>
                    <span className="sm:order-3 font-mono-num w-10 text-right text-xs font-semibold text-[#E6A15C]">
                      {explodePct}%
                    </span>
                  </div>
                  <div className="relative flex min-h-[48px] md:min-h-[32px] flex-1 items-center sm:order-2">
                    <div className="pointer-events-none absolute inset-x-0 h-2 md:h-1.5 rounded-full bg-[#1C2233]">
                      <div
                        className="h-full rounded-full bg-[#E6A15C]"
                        style={{ width: `${explodePct}%` }}
                      />
                    </div>
                    <input
                      id="astrolabe-explode-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={explodePct}
                      onChange={(e) => setExplodeRatio(Number(e.target.value) / 100)}
                      className="starlight-slider relative z-10 w-full"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Birthday & Quick 12-Constellation Selector + 7-Layer Quick Focus */}
              <div className="flex flex-col gap-3 border-t border-[rgba(243,236,225,0.08)] pt-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#A8A199] whitespace-nowrap">생일 별자리</span>
                  <select
                    aria-label="생일 월 선택"
                    value={birthMonth}
                    onChange={(e) => onChangeBirthday(Number(e.target.value), birthDay)}
                    className="min-h-[48px] md:min-h-[38px] rounded-lg border border-[rgba(243,236,225,0.14)] bg-[#141926] px-2.5 text-xs text-[#F3ECE1]"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>
                        {m}월
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="생일 일 선택"
                    value={birthDay}
                    onChange={(e) => onChangeBirthday(birthMonth, Number(e.target.value))}
                    className="min-h-[48px] md:min-h-[38px] rounded-lg border border-[rgba(243,236,225,0.14)] bg-[#141926] px-2.5 text-xs text-[#F3ECE1]"
                  >
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {d}일
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="황도 12궁 별자리 직접 선택"
                    value={activeConstellationId}
                    onChange={(e) =>
                      onSelectConstellationId(e.target.value as ConstellationId)
                    }
                    className="min-h-[48px] md:min-h-[38px] flex-1 sm:flex-initial rounded-lg border border-[rgba(243,236,225,0.14)] bg-[#141926] px-2.5 text-xs text-[#E6A15C]"
                  >
                    {CONSTELLATIONS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.shortDate})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 7-Layer Quick Focus */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {ASTROLABE_LAYERS.map((layer) => {
                    const active = selectedLayerId === layer.id;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        onClick={() => {
                          setSelectedLayerId(active ? null : layer.id);
                          const mid = (layer.stageRange[0] + layer.stageRange[1]) * 0.5;
                          setExplodeRatio(Math.max(0.28, mid));
                        }}
                        className={`min-h-[48px] md:min-h-[30px] rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#E6A15C]/20 text-[#E6A15C] border border-[#E6A15C]/60'
                            : 'border border-[rgba(243,236,225,0.08)] bg-[#131824] text-[#A8A199] hover:text-[#F3ECE1]'
                        }`}
                      >
                        {layer.code}층
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 3: Interactive 12-Constellation Quick Switcher for Instant 3D Theme & Relief Comparison */}
              <div className="flex flex-wrap items-center gap-1.5 border-t border-[rgba(243,236,225,0.08)] pt-2.5">
                {CONSTELLATIONS.map((c) => {
                  const active = c.id === activeConstellationId;
                  const elTheme = getConstellationElement(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectConstellationId(c.id)}
                      className={`min-h-[48px] md:min-h-[30px] rounded-lg px-3 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'text-[#0D1017] font-semibold'
                          : 'border border-[rgba(243,236,225,0.08)] bg-[#131824] text-[#A8A199] hover:text-[#F3ECE1]'
                      }`}
                      style={
                        active
                          ? { backgroundColor: elTheme.hexAccent }
                          : undefined
                      }
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
