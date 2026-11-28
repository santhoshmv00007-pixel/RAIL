import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LocoAudioEngine } from '../audio/locoAudio';
import { buildLocomotiveBody } from '../locomotive/buildBody';
import { buildBogiesAndUnderbody } from '../locomotive/buildBogies';
import { buildRoofEquipment } from '../locomotive/buildRoof';
import { buildRailwayTrack } from '../locomotive/buildTrack';
import { SKY_HORIZON_COLOR, WHEEL_RADIUS } from '../locomotive/constants';
import { createLocomotiveMaterials } from '../locomotive/materials';
import { CameraPreset, SimulationControlsState, TelemetrySnapshot } from '../types/simulation';

interface LocomotiveViewportProps {
  controlsState: SimulationControlsState;
  audioEngine: LocoAudioEngine;
  onTelemetry: (snapshot: TelemetrySnapshot) => void;
  onPresetYieldToFree: () => void;
}

interface CameraTargetPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

const CAMERA_POSES: Record<Exclude<CameraPreset, 'free'>, CameraTargetPose> = {
  front34: {
    position: new THREE.Vector3(11.8, 4.4, 15.6),
    target: new THREE.Vector3(0, 2.25, 0.5),
  },
  side: {
    position: new THREE.Vector3(21.5, 3.1, 0),
    target: new THREE.Vector3(0, 2.35, 0),
  },
  rear34: {
    position: new THREE.Vector3(-11.8, 4.5, -15.8),
    target: new THREE.Vector3(0, 2.25, -0.5),
  },
  top: {
    position: new THREE.Vector3(0.1, 21.0, 4.5),
    target: new THREE.Vector3(0, 2.8, 0),
  },
};

// Pre-allocated scratch vectors for zero-GC animation loop
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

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

export function LocomotiveViewport({
  controlsState,
  audioEngine,
  onTelemetry,
  onPresetYieldToFree,
}: LocomotiveViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest React state & callbacks in refs so WebGL scene never re-initializes
  const stateRef = useRef(controlsState);
  stateRef.current = controlsState;
  const onTelemetryRef = useRef(onTelemetry);
  onTelemetryRef.current = onTelemetry;
  const onYieldRef = useRef(onPresetYieldToFree);
  onYieldRef.current = onPresetYieldToFree;
  const audioRef = useRef(audioEngine);
  audioRef.current = audioEngine;

  // Trigger camera transition whenever preset or resetCounter changes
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
  }, [controlsState.cameraPreset, controlsState.cameraResetCounter]);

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
    scene.fog = new THREE.FogExp2(SKY_HORIZON_COLOR, 0.0085);

    // Mandatory studio environment reflections via RoomEnvironment + PMREMGenerator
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
      260
    );
    camera.position.copy(CAMERA_POSES.front34.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.copy(CAMERA_POSES.front34.target);
    controls.minDistance = 4.5;
    controls.maxDistance = 48;
    controls.maxPolarAngle = Math.PI / 2 - 0.025; // Stay cleanly above ground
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
    sunKey.position.set(22, 30, 18);
    sunKey.castShadow = !isSoftwareGl;
    sunKey.shadow.mapSize.width = isSoftwareGl ? 1024 : 2048;
    sunKey.shadow.mapSize.height = isSoftwareGl ? 1024 : 2048;
    sunKey.shadow.camera.near = 4;
    sunKey.shadow.camera.far = 80;
    sunKey.shadow.camera.left = -16;
    sunKey.shadow.camera.right = 16;
    sunKey.shadow.camera.top = 14;
    sunKey.shadow.camera.bottom = -14;
    sunKey.shadow.bias = -0.0004;
    sunKey.shadow.normalBias = 0.02;
    scene.add(sunKey);

    const rimLight = new THREE.DirectionalLight(0xd9e8ff, 0.72);
    rimLight.position.set(-18, 12, -20);
    scene.add(rimLight);

    // Build Procedural Materials, Track & WAP-7 Locomotive Assemblies
    const maxAnisotropy = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mats = createLocomotiveMaterials(maxAnisotropy, isSoftwareGl);

    const trackAssembly = buildRailwayTrack(mats);
    scene.add(trackAssembly.group);

    const locoRoot = new THREE.Group();
    locoRoot.name = 'IndianRailways_WAP7_Root';
    scene.add(locoRoot);

    const bodyAssembly = buildLocomotiveBody(mats);
    const bogiesAssembly = buildBogiesAndUnderbody(mats);
    const roofAssembly = buildRoofEquipment(mats);

    locoRoot.add(bodyAssembly.group);
    locoRoot.add(bogiesAssembly.group);
    locoRoot.add(roofAssembly.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    setSceneReady(true);

    // Simulation Physics State
    let signedSpeedKmh = 0; // + = Cab 1 forward (+Z), - = Cab 2 reverse (-Z)
    let distanceMeters = 0;
    let frontPantoLift = 0;
    let rearPantoLift = 1; // Rear panto starts raised at station idle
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

    // Software WebGL frame pacer (required by Three.js skill)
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

      // 1. Target velocity integration with smooth deceleration through zero when reversing
      const desiredSignedKmh = uiState.isRunning ? uiState.targetSpeedKmh * uiState.direction : 0;
      const isReversingTransition =
        uiState.isRunning &&
        Math.abs(signedSpeedKmh) > 0.5 &&
        Math.sign(signedSpeedKmh) !== uiState.direction;

      const accelRate = Math.abs(desiredSignedKmh) > Math.abs(signedSpeedKmh) ? 18 : 26;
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

      // 2. Distance, Wheel Rotation (ω = v / R), Track & OHE Scroll
      const speedMs = signedSpeedKmh / 3.6;
      const deltaDist = speedMs * dt;
      distanceMeters += deltaDist;

      const wheelAngleDelta = deltaDist / WHEEL_RADIUS;
      for (let i = 0; i < bogiesAssembly.wheelsets.length; i++) {
        bogiesAssembly.wheelsets[i].rotation.x += wheelAngleDelta;
      }

      trackAssembly.update(distanceMeters);

      // Subtle primary suspension heave & cab pitch micro-vibration at speed
      const absSpeed = Math.abs(signedSpeedKmh);
      const speedNorm = absSpeed / 160;
      const heave =
        absSpeed > 1
          ? Math.sin(distanceMeters * 1.45) * 0.008 * speedNorm +
            Math.sin(now * 0.018) * 0.003 * speedNorm
          : 0;
      bodyAssembly.group.position.y = heave;
      roofAssembly.group.position.y = heave;

      // 3. Pantograph Kinematic Articulation (Indian Railways trailing pantograph convention)
      // When moving forward (+1), rear pantograph (-Z) is raised; when reversing (-1), front pantograph (+Z) raises
      const targetRearLift = uiState.pantographRaised && uiState.direction === 1 ? 1 : 0;
      const targetFrontLift = uiState.pantographRaised && uiState.direction === -1 ? 1 : 0;
      frontPantoLift = THREE.MathUtils.damp(frontPantoLift, targetFrontLift, 4.5, dt);
      rearPantoLift = THREE.MathUtils.damp(rearPantoLift, targetRearLift, 4.5, dt);
      roofAssembly.setPantographLift(frontPantoLift, rearPantoLift);
      roofAssembly.updateFans(dt, uiState.pantographRaised || absSpeed > 1);

      // 4. Headlights & Tail Marker Lamps
      bodyAssembly.setHeadlights(uiState.headlightsOn, uiState.direction);

      // 5. Audio Engine Modulation
      audioRef.current.updateMotion(absSpeed, distanceMeters, uiState.pantographRaised);

      // 6. Smooth Exponentially Damped Camera Preset Interpolation
      if (camTransitionRef.current.active) {
        const pose = CAMERA_POSES[camTransitionRef.current.preset];
        _desiredCamPos.copy(pose.position);
        _desiredTarget.copy(pose.target);

        const lambda = 5.5;
        const alpha = 1 - Math.exp(-lambda * dt);
        camera.position.lerp(_desiredCamPos, alpha);
        controls.target.lerp(_desiredTarget, alpha);

        if (
          camera.position.distanceToSquared(_desiredCamPos) < 0.0008 &&
          controls.target.distanceToSquared(_desiredTarget) < 0.0008
        ) {
          camera.position.copy(_desiredCamPos);
          controls.target.copy(_desiredTarget);
          camTransitionRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Throttled telemetry callback (~15 Hz) so React UI stays crisp with zero GC churn
      if (now - lastUiSyncTime > 65) {
        lastUiSyncTime = now;
        const activePanto = !uiState.pantographRaised
          ? 'none'
          : uiState.direction === 1
            ? 'rear'
            : 'front';
        onTelemetryRef.current({
          currentSpeedKmh: Math.round(absSpeed),
          targetSpeedKmh: uiState.targetSpeedKmh,
          direction: uiState.direction,
          isReversingTransition,
          headlightsOn: uiState.headlightsOn,
          pantographRaised: uiState.pantographRaised,
          pantographLift: Math.max(frontPantoLift, rearPantoLift),
          activePantograph: activePanto,
          distanceKm: Math.abs(distanceMeters) / 1000,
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
      bodyAssembly.dispose();
      bogiesAssembly.dispose();
      roofAssembly.dispose();
      trackAssembly.dispose();
      mats.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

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
              INDIAN RAILWAYS WAP-7
            </p>
            <p className="text-sm text-slate-400">
              Initializing 3D locomotive and 25kV track environment...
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
