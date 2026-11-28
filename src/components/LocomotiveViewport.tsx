import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LocoAudioEngine } from '../audio/locoAudio';
import { buildRailwayTrack, TrackAssembly } from '../locomotive/buildTrack';
import { LOCOMOTIVE_MAP } from '../locomotive/catalog/locomotiveCatalog';
import { SKY_HORIZON_COLOR } from '../locomotive/constants';
import { createLocomotiveMaterials, LocomotiveMaterials } from '../locomotive/materials';
import { animateTrainAssembly } from '../train/TrainAnimator';
import { buildTrainAssembly, BuiltTrainAssembly } from '../train/TrainBuilder';
import {
  CameraPreset,
  SimulationControlsState,
  TelemetrySnapshot,
  TrainFormation,
} from '../types/simulation';

interface LocomotiveViewportProps {
  formation: TrainFormation;
  controlsState: SimulationControlsState;
  audioEngine: LocoAudioEngine;
  onTelemetry: (snapshot: TelemetrySnapshot) => void;
  onPresetYieldToFree: () => void;
}

// Pre-allocated scratch vectors for zero-GC animation loop
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

function computeCameraPose(
  preset: Exclude<CameraPreset, 'free'>,
  train: BuiltTrainAssembly,
  focusVehicleIndex: number | null,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
) {
  const len = Math.max(20, train.totalLengthMeters);
  switch (preset) {
    case 'front34':
    case 'loco_front':
      outPos.set(11.8, 4.4, 15.6);
      outTarget.set(0, 2.25, 0.5);
      break;
    case 'loco_rear':
      outPos.set(-11.4, 4.5, -14.8);
      outTarget.set(0, 2.25, -0.5);
      break;
    case 'side':
    case 'loco_side':
      outPos.set(21.5, 3.1, 0);
      outTarget.set(0, 2.35, 0);
      break;
    case 'train_front34':
      outPos.set(
        Math.max(16, len * 0.34),
        Math.max(6.5, len * 0.12),
        train.maxZ + Math.max(18, len * 0.28)
      );
      outTarget.set(0, 2.35, train.centerZ * 0.65);
      break;
    case 'train_side':
      outPos.set(
        Math.max(24, len * 0.72),
        Math.max(5.5, len * 0.08),
        train.centerZ
      );
      outTarget.set(0, 2.35, train.centerZ);
      break;
    case 'rear34':
    case 'train_rear34':
      if (train.vehicles.length <= 1) {
        outPos.set(-11.8, 4.5, -15.8);
        outTarget.set(0, 2.25, -0.5);
      } else {
        outPos.set(
          -Math.max(15, len * 0.28),
          Math.max(6.0, len * 0.11),
          train.minZ - Math.max(16, len * 0.20)
        );
        outTarget.set(0, 2.35, train.centerZ * 0.9);
      }
      break;
    case 'top':
      outPos.set(
        0.1,
        Math.max(22, len * 0.58),
        train.centerZ + 4.5
      );
      outTarget.set(0, 2.6, train.centerZ);
      break;
    case 'coach_focus': {
      const idx =
        focusVehicleIndex !== null && focusVehicleIndex >= 0
          ? Math.min(focusVehicleIndex, train.vehicles.length - 1)
          : train.vehicles.length > 1
            ? 1
            : 0;
      const v = train.vehicles[idx] ?? train.vehicles[0];
      outPos.set(15.2, 3.9, v.centerZ + 11.4);
      outTarget.set(0, 2.3, v.centerZ);
      break;
    }
  }
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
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

interface SceneResources {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  mats: LocomotiveMaterials;
  trackAssembly: TrackAssembly;
  trainAssembly: BuiltTrainAssembly;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}

export function LocomotiveViewport({
  formation,
  controlsState,
  audioEngine,
  onTelemetry,
  onPresetYieldToFree,
}: LocomotiveViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef(controlsState);
  stateRef.current = controlsState;
  const formationRef = useRef(formation);
  formationRef.current = formation;
  const onTelemetryRef = useRef(onTelemetry);
  onTelemetryRef.current = onTelemetry;
  const onYieldRef = useRef(onPresetYieldToFree);
  onYieldRef.current = onPresetYieldToFree;
  const audioRef = useRef(audioEngine);
  audioRef.current = audioEngine;

  const sceneResRef = useRef<SceneResources | null>(null);

  const camTransitionRef = useRef<{ active: boolean; preset: Exclude<CameraPreset, 'free'> }>({
    active: true,
    preset: 'front34',
  });

  useEffect(() => {
    if (controlsState.cameraPreset !== 'free') {
      camTransitionRef.current = {
        active: true,
        preset: controlsState.cameraPreset,
      };
    }
  }, [
    controlsState.cameraPreset,
    controlsState.cameraResetCounter,
    controlsState.focusVehicleIndex,
  ]);

  // Initialize persistent WebGL scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const probe = document.createElement('canvas');
    const hasWebGL = Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
    if (!hasWebGL) {
      setWebglError('WebGL is not available in this browser or device.');
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(SKY_HORIZON_COLOR);
    scene.fog = new THREE.FogExp2(SKY_HORIZON_COLOR, 0.0022);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.2,
      1100
    );
    camera.position.set(11.8, 4.4, 15.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 2.25, 0.5);
    controls.minDistance = 4.5;
    controls.maxDistance = 420;
    controls.maxPolarAngle = Math.PI / 2 - 0.025;
    controls.update();

    const handleUserOrbitStart = () => {
      camTransitionRef.current.active = false;
      if (stateRef.current.cameraPreset !== 'free') {
        onYieldRef.current();
      }
    };
    controls.addEventListener('start', handleUserOrbitStart);

    // 3-Point Daylight Trackside Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x7c7462, 0.92);
    hemiLight.position.set(0, 40, 0);
    scene.add(hemiLight);

    const sunKey = new THREE.DirectionalLight(0xfff5e4, 2.35);
    sunKey.position.set(28, 38, 22);
    sunKey.castShadow = !isSoftwareGl;
    sunKey.shadow.mapSize.width = isSoftwareGl ? 1024 : 2048;
    sunKey.shadow.mapSize.height = isSoftwareGl ? 1024 : 2048;
    sunKey.shadow.camera.near = 4;
    sunKey.shadow.camera.far = 160;
    sunKey.shadow.camera.left = -45;
    sunKey.shadow.camera.right = 45;
    sunKey.shadow.camera.top = 35;
    sunKey.shadow.camera.bottom = -35;
    sunKey.shadow.bias = -0.0004;
    sunKey.shadow.normalBias = 0.02;
    scene.add(sunKey);

    const rimLight = new THREE.DirectionalLight(0xd9e8ff, 0.72);
    rimLight.position.set(-18, 12, -20);
    scene.add(rimLight);

    const maxAnisotropy = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mats = createLocomotiveMaterials(maxAnisotropy, isSoftwareGl);

    const trackAssembly = buildRailwayTrack(mats);
    scene.add(trackAssembly.group);

    const initialTrain = buildTrainAssembly(formationRef.current, mats, maxAnisotropy);
    scene.add(initialTrain.rootGroup);

    const initLoco = LOCOMOTIVE_MAP[formationRef.current.locomotiveId] ?? LOCOMOTIVE_MAP.wap7;
    audioRef.current.setTractionMode(initLoco.tractionType);

    sceneResRef.current = {
      scene,
      camera,
      renderer,
      mats,
      trackAssembly,
      trainAssembly: initialTrain,
      maxAnisotropy,
      isSoftwareGl,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    setSceneReady(true);

    // Simulation Physics State
    let signedSpeedKmh = 0;
    let distanceMeters = 0;
    let frontPantoLift = 0;
    let rearPantoLift = 1;
    let lastUiSyncTime = 0;
    let lastTime = performance.now();
    let frameId = 0;
    let disposed = false;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const uiState = stateRef.current;
      const res = sceneResRef.current;
      if (!res) return;

      const curLoco =
        LOCOMOTIVE_MAP[formationRef.current.locomotiveId] ?? LOCOMOTIVE_MAP.wap7;

      const cappedTarget = Math.min(uiState.targetSpeedKmh, curLoco.maxSpeedKmh);
      const desiredSignedKmh = uiState.isRunning ? cappedTarget * uiState.direction : 0;
      const isReversingTransition =
        uiState.isRunning &&
        Math.abs(signedSpeedKmh) > 0.5 &&
        Math.sign(signedSpeedKmh) !== uiState.direction;

      const accelRate = Math.abs(desiredSignedKmh) > Math.abs(signedSpeedKmh) ? 16 : 24;
      if (Math.abs(desiredSignedKmh - signedSpeedKmh) > 0.05) {
        const step = Math.sign(desiredSignedKmh - signedSpeedKmh) * accelRate * dt;
        if (Math.abs(step) >= Math.abs(desiredSignedKmh - signedSpeedKmh)) {
          signedSpeedKmh = desiredSignedKmh;
        } else {
          signedSpeedKmh += step;
        }
      } else {
        signedSpeedKmh = desiredSignedKmh;
      }

      const speedMs = signedSpeedKmh / 3.6;
      const deltaDist = speedMs * dt;
      distanceMeters += deltaDist;
      const absSpeed = Math.abs(signedSpeedKmh);

      trackAssembly.update(distanceMeters);

      const animRes = animateTrainAssembly({
        train: res.trainAssembly,
        deltaDist,
        distanceMeters,
        absSpeedKmh: absSpeed,
        nowMs: now,
        dt,
        direction: uiState.direction,
        headlightsOn: uiState.headlightsOn,
        pantographRaised: uiState.pantographRaised,
        hasPantographs: curLoco.hasPantographs,
        frontPantoLift,
        rearPantoLift,
      });
      frontPantoLift = animRes.frontPantoLift;
      rearPantoLift = animRes.rearPantoLift;

      audioRef.current.updateMotion(
        absSpeed,
        distanceMeters,
        curLoco.hasPantographs ? uiState.pantographRaised : uiState.isRunning
      );

      if (camTransitionRef.current.active) {
        computeCameraPose(
          camTransitionRef.current.preset,
          res.trainAssembly,
          uiState.focusVehicleIndex,
          _desiredCamPos,
          _desiredTarget
        );

        const lambda = 5.5;
        const alpha = 1 - Math.exp(-lambda * dt);
        camera.position.lerp(_desiredCamPos, alpha);
        controls.target.lerp(_desiredTarget, alpha);

        if (
          camera.position.distanceToSquared(_desiredCamPos) < 0.002 &&
          controls.target.distanceToSquared(_desiredTarget) < 0.002
        ) {
          camera.position.copy(_desiredCamPos);
          controls.target.copy(_desiredTarget);
          camTransitionRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (now - lastUiSyncTime > 65) {
        lastUiSyncTime = now;
        const activePanto =
          !curLoco.hasPantographs || !uiState.pantographRaised
            ? 'none'
            : uiState.direction === 1
              ? 'rear'
              : 'front';
        onTelemetryRef.current({
          currentSpeedKmh: Math.round(absSpeed),
          targetSpeedKmh: cappedTarget,
          direction: uiState.direction,
          isReversingTransition,
          headlightsOn: uiState.headlightsOn,
          pantographRaised: curLoco.hasPantographs ? uiState.pantographRaised : false,
          pantographLift: Math.max(frontPantoLift, rearPantoLift),
          activePantograph: activePanto,
          distanceKm: Math.abs(distanceMeters) / 1000,
          totalTrainLengthMeters: res.trainAssembly.totalLengthMeters,
          totalVehicleCount: res.trainAssembly.vehicles.length,
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleUserOrbitStart);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      sceneResRef.current?.trainAssembly.dispose();
      trackAssembly.dispose();
      mats.dispose();
      envTarget.dispose();
      renderer.dispose();
      sceneResRef.current = null;
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Dynamically rebuild ONLY train formation inside existing WebGL scene
  useEffect(() => {
    const res = sceneResRef.current;
    if (!res) return;

    const prevTrain = res.trainAssembly;
    res.scene.remove(prevTrain.rootGroup);
    prevTrain.dispose();

    const nextTrain = buildTrainAssembly(formation, res.mats, res.maxAnisotropy);
    res.scene.add(nextTrain.rootGroup);
    res.trainAssembly = nextTrain;

    const curLoco = LOCOMOTIVE_MAP[formation.locomotiveId] ?? LOCOMOTIVE_MAP.wap7;
    audioRef.current.setTractionMode(curLoco.tractionType);

    if (!res.isSoftwareGl) {
      res.renderer.compile(res.scene, res.camera);
    }

    if (stateRef.current.cameraPreset !== 'free') {
      camTransitionRef.current = {
        active: true,
        preset: stateRef.current.cameraPreset,
      };
    }
  }, [formation]);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#0c1118] text-slate-200 p-6">
        <div className="max-w-md border border-white/15 bg-[#131a24] rounded-xl p-6 text-center space-y-2">
          <h2 className="font-display text-2xl font-semibold tracking-wide">
            3D WebGL Unavailable
          </h2>
          <p className="text-sm text-slate-400">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {!sceneReady && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#0c1118] text-slate-100">
          <div className="text-center space-y-2">
            <p className="font-display text-2xl font-semibold tracking-wider text-amber-400">
              INDIAN RAILWAYS 3D FLEET SIMULATOR
            </p>
            <p className="text-sm text-slate-400">
              Initializing 3D rolling stock and 25kV track environment...
            </p>
          </div>
        </div>
      )}

      {contextLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 text-slate-100">
          <div className="border border-white/15 bg-[#131a24] rounded-xl p-5 text-center space-y-1">
            <p className="font-display text-xl font-semibold">Graphics Context Paused</p>
            <p className="text-xs text-slate-400">
              Restoring WebGL rendering pipeline...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
