import * as THREE from 'three';
import {
  BODY_LENGTH,
  BODY_WIDTH,
  CHASSIS_BOTTOM_Y,
  CHASSIS_DECK_Y,
  HALF_BODY_LENGTH,
  HALF_BODY_WIDTH,
  ROOF_BASE_Y,
  ROOF_CROWN_Y,
} from './constants';
import { LocomotiveMaterials } from './materials';
import { TravelDirection } from '../types/simulation';

export interface BodyAssembly {
  group: THREE.Group;
  setHeadlights: (on: boolean, direction: TravelDirection) => void;
  dispose: () => void;
}

export function buildLocomotiveBody(mats: LocomotiveMaterials): BodyAssembly {
  const group = new THREE.Group();
  group.name = 'WAP7_Body';
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // 1. Main Extruded Body Shell (side profile in ZY plane, extruded along X)
  // Shape X maps to +Z (after rotation), Shape Y maps to +Y
  const halfL = HALF_BODY_LENGTH; // 10.05
  const noseLowerZ = halfL; // 10.05
  const noseMidZ = halfL - 0.14; // 9.91
  const browZ = halfL - 0.56; // 9.49
  const roofStartZ = halfL - 0.95; // 9.10

  const profile = new THREE.Shape();
  profile.moveTo(-noseLowerZ, CHASSIS_DECK_Y);
  profile.lineTo(noseLowerZ, CHASSIS_DECK_Y);
  profile.lineTo(noseMidZ, 2.72); // Lower vertical-ish nose
  profile.lineTo(browZ, 3.68); // Sloped cab windshield plane
  profile.lineTo(roofStartZ, ROOF_BASE_Y);
  profile.lineTo(0, ROOF_CROWN_Y);
  profile.lineTo(-roofStartZ, ROOF_BASE_Y);
  profile.lineTo(-browZ, 3.68);
  profile.lineTo(-noseMidZ, 2.72);
  profile.closePath();

  const shellWidth = BODY_WIDTH - 0.08;
  const bodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(profile, {
      depth: shellWidth,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
      steps: 1,
    })
  );
  // ExtrudeGeometry extrudes along +Z; rotate -PI/2 around Y so Shape X -> +Z, extrude depth -> X
  bodyGeo.translate(0, 0, -shellWidth / 2);
  bodyGeo.rotateY(-Math.PI / 2);
  bodyGeo.computeVertexNormals();

  const mainShell = new THREE.Mesh(bodyGeo, mats.bodyPaint);
  mainShell.castShadow = true;
  mainShell.receiveShadow = true;
  group.add(mainShell);

  // 2. High-res Amrit Mahotsav Side Livery Panels (+X and -X flanks)
  const flankLen = 18.85;
  const flankHeight = 2.34;
  const flankGeo = trackGeo(new THREE.PlaneGeometry(flankLen, flankHeight));
  const flankY = CHASSIS_DECK_Y + flankHeight / 2 + 0.02;

  const rightFlank = new THREE.Mesh(flankGeo, mats.sideRight);
  rightFlank.position.set(HALF_BODY_WIDTH + 0.004, flankY, 0);
  rightFlank.rotation.y = Math.PI / 2;
  rightFlank.receiveShadow = true;
  group.add(rightFlank);

  const leftFlank = new THREE.Mesh(flankGeo, mats.sideLeft);
  leftFlank.position.set(-(HALF_BODY_WIDTH + 0.004), flankY, 0);
  leftFlank.rotation.y = -Math.PI / 2;
  leftFlank.receiveShadow = true;
  group.add(leftFlank);

  // 3. Heavy Underframe Sill / Skirt & Buffer Beams
  const chassisHeight = CHASSIS_DECK_Y - CHASSIS_BOTTOM_Y;
  const chassisGeo = trackGeo(new THREE.BoxGeometry(BODY_WIDTH + 0.02, chassisHeight, BODY_LENGTH + 0.14));
  const chassisMesh = new THREE.Mesh(chassisGeo, mats.underframeDark);
  chassisMesh.position.set(0, CHASSIS_BOTTOM_Y + chassisHeight / 2, 0);
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  group.add(chassisMesh);

  // Side skirt valance edges along body
  const skirtGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.28, BODY_LENGTH - 0.6));
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(skirtGeo, mats.underframeDark);
    skirt.position.set(side * (HALF_BODY_WIDTH - 0.05), CHASSIS_BOTTOM_Y - 0.04, 0);
    skirt.castShadow = true;
    group.add(skirt);
  }

  // 4. Cab Side Doors, Crew Windows, Grab Handrails & Rear-View Mirrors (4 corners)
  const doorFrameGeo = trackGeo(new THREE.BoxGeometry(0.04, 1.88, 0.72));
  const doorGlassGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.68, 0.44));
  const cabWinFrameGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.72, 0.84));
  const cabWinGlassGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.62, 0.74));
  const railGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 1.48, 8));
  const mirrorArmGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6));
  const mirrorHeadGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.28, 0.14));
  const stepPlateGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.42));

  for (const end of [-1, 1] as const) {
    for (const side of [-1, 1] as const) {
      const xEdge = side * (HALF_BODY_WIDTH + 0.01);

      // Cab side sliding window
      const winZ = end * 8.65;
      const winFrame = new THREE.Mesh(cabWinFrameGeo, mats.rubberGasket);
      winFrame.position.set(xEdge, 3.16, winZ);
      group.add(winFrame);

      const winGlass = new THREE.Mesh(cabWinGlassGeo, mats.windshieldGlass);
      winGlass.position.set(xEdge + side * 0.005, 3.16, winZ);
      group.add(winGlass);

      // Cab entry door recess & glass
      const doorZ = end * 7.65;
      const doorFrame = new THREE.Mesh(doorFrameGeo, mats.rubberGasket);
      doorFrame.position.set(xEdge - side * 0.012, 2.55, doorZ);
      group.add(doorFrame);

      const doorGlass = new THREE.Mesh(doorGlassGeo, mats.windshieldGlass);
      doorGlass.position.set(xEdge + side * 0.005, 3.14, doorZ);
      group.add(doorGlass);

      // Twin chrome vertical handrails flanking door
      for (const dz of [-0.41, 0.41]) {
        const grab = new THREE.Mesh(railGeo, mats.chromeSteel);
        grab.position.set(xEdge + side * 0.045, 2.42, doorZ + dz);
        grab.castShadow = true;
        group.add(grab);
      }

      // Crew cab entry footsteps below door
      for (let s = 0; s < 2; s++) {
        const step = new THREE.Mesh(stepPlateGeo, mats.bogieCastSteel);
        step.position.set(side * (HALF_BODY_WIDTH + 0.06), 0.92 + s * 0.22, doorZ);
        group.add(step);
      }

      // Rear-view side mirror ahead of cab window
      const mirrorZ = end * 9.28;
      const arm = new THREE.Mesh(mirrorArmGeo, mats.grilleSteel);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(side * (HALF_BODY_WIDTH + 0.12), 3.12, mirrorZ);
      group.add(arm);

      const mirror = new THREE.Mesh(mirrorHeadGeo, mats.grilleSteel);
      mirror.position.set(side * (HALF_BODY_WIDTH + 0.22), 3.14, mirrorZ);
      group.add(mirror);
    }
  }

  // 5. Cab Front & Rear Detailed Assemblies (Windshields, Mesh Grilles, Headlights, Buffers, Couplers, Hoses)
  const cabHeadlights: {
    end: 1 | -1;
    lampMeshes: THREE.Mesh[];
    lampMat: THREE.MeshStandardMaterial;
    beamMesh: THREE.Mesh;
    beamMat: THREE.MeshBasicMaterial;
    spotLight: THREE.SpotLight;
    redMarkers: THREE.Mesh[];
    whiteMarkers: THREE.Mesh[];
    redMat: THREE.MeshStandardMaterial;
    whiteMat: THREE.MeshStandardMaterial;
  }[] = [];

  // Shared front geometries
  const nosePanelGeo = trackGeo(new THREE.PlaneGeometry(BODY_WIDTH - 0.16, 1.16));
  const windshieldGasketGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.92, 0.06));
  const windshieldGlassGeo = trackGeo(new THREE.BoxGeometry(1.02, 0.82, 0.07));
  const grilleOuterHGeo = trackGeo(new THREE.BoxGeometry(1.16, 0.045, 0.04));
  const grilleOuterVGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.94, 0.04));
  const grilleBarVGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.88, 6));
  const grilleBarHGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 1.08, 6));
  const wiperArmGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.56, 0.025));

  // Buffer & Coupler geometries
  const bufferProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.11, 0.28),
    new THREE.Vector2(0.14, 0.30),
    new THREE.Vector2(0.14, 0.44),
    new THREE.Vector2(0.24, 0.46),
    new THREE.Vector2(0.24, 0.51),
    new THREE.Vector2(0.0, 0.53),
  ];
  const bufferGeo = trackGeo(new THREE.LatheGeometry(bufferProfile, 20));
  bufferGeo.rotateX(Math.PI / 2);

  const cowcatcherShape = new THREE.Shape();
  cowcatcherShape.moveTo(-1.42, 0.0);
  cowcatcherShape.lineTo(1.42, 0.0);
  cowcatcherShape.lineTo(1.22, -0.52);
  cowcatcherShape.lineTo(-1.22, -0.52);
  cowcatcherShape.closePath();
  const cowcatcherGeo = trackGeo(
    new THREE.ExtrudeGeometry(cowcatcherShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    })
  );

  const headlightBezelGeo = trackGeo(new THREE.BoxGeometry(0.66, 0.34, 0.14));
  const headlightLensGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 20));
  headlightLensGeo.rotateX(Math.PI / 2);
  const markerHousingGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.44, 0.10));
  const markerLampGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 14));
  markerLampGeo.rotateX(Math.PI / 2);
  const beamConeGeo = trackGeo(new THREE.ConeGeometry(3.2, 24, 24, 1, true));
  beamConeGeo.translate(0, -12, 0);
  beamConeGeo.rotateX(-Math.PI / 2); // Point along +Z

  for (const end of [1, -1] as const) {
    const cabGroup = new THREE.Group();
    if (end === -1) {
      cabGroup.rotation.y = Math.PI; // Rotate 180° for Cab 2
    }
    group.add(cabGroup);

    // Nose Livery Panel (sloped slightly to match lower nose)
    const noseAngle = Math.atan2(noseLowerZ - noseMidZ, 2.72 - CHASSIS_DECK_Y); // ~0.116 rad
    const noseFace = new THREE.Mesh(nosePanelGeo, end === 1 ? mats.cabFront1 : mats.cabFront2);
    noseFace.position.set(0, 2.12, (noseLowerZ + noseMidZ) / 2 + 0.045);
    noseFace.rotation.x = -noseAngle;
    noseFace.receiveShadow = true;
    cabGroup.add(noseFace);

    // Windshield Slope Angle
    const wsAngle = Math.atan2(noseMidZ - browZ, 3.68 - 2.72); // ~0.41 rad (~23.5°)
    const wsCenterZ = (noseMidZ + browZ) / 2 + 0.03;
    const wsCenterY = 3.21;

    // Twin Windshields + Protective Steel Mesh Grilles + Wipers
    for (const side of [-1, 1] as const) {
      const wsGroup = new THREE.Group();
      wsGroup.position.set(side * 0.68, wsCenterY, wsCenterZ);
      wsGroup.rotation.x = -wsAngle;
      cabGroup.add(wsGroup);

      const gasket = new THREE.Mesh(windshieldGasketGeo, mats.rubberGasket);
      wsGroup.add(gasket);

      const glass = new THREE.Mesh(windshieldGlassGeo, mats.windshieldGlass);
      glass.position.z = 0.008;
      wsGroup.add(glass);

      // Protective Indian Railways steel grille slightly proud of windshield
      const grilleGroup = new THREE.Group();
      grilleGroup.position.z = 0.06;
      wsGroup.add(grilleGroup);

      // Outer frame (top/bottom/left/right)
      const topBar = new THREE.Mesh(grilleOuterHGeo, mats.pantoRed);
      topBar.position.y = 0.46;
      grilleGroup.add(topBar);
      const botBar = new THREE.Mesh(grilleOuterHGeo, mats.pantoRed);
      botBar.position.y = -0.46;
      grilleGroup.add(botBar);
      const leftBar = new THREE.Mesh(grilleOuterVGeo, mats.pantoRed);
      leftBar.position.x = -0.56;
      grilleGroup.add(leftBar);
      const rightBar = new THREE.Mesh(grilleOuterVGeo, mats.pantoRed);
      rightBar.position.x = 0.56;
      grilleGroup.add(rightBar);

      // Vertical protective bars
      for (let i = -4; i <= 4; i++) {
        const bar = new THREE.Mesh(grilleBarVGeo, mats.grilleSteel);
        bar.position.x = i * 0.11;
        grilleGroup.add(bar);
      }
      // Horizontal crossbars
      for (const hy of [-0.22, 0, 0.22]) {
        const hbar = new THREE.Mesh(grilleBarHGeo, mats.grilleSteel);
        hbar.rotation.z = Math.PI / 2;
        hbar.position.y = hy;
        grilleGroup.add(hbar);
      }

      // Windshield Wiper
      const wiper = new THREE.Mesh(wiperArmGeo, mats.grilleSteel);
      wiper.position.set(side * -0.14, -0.12, 0.036);
      wiper.rotation.z = side * 0.25;
      wsGroup.add(wiper);
    }

    // Central Twin-Beam Headlight Cluster
    const hlGroup = new THREE.Group();
    hlGroup.position.set(0, 2.52, noseMidZ + 0.04);
    cabGroup.add(hlGroup);

    const hlBezel = new THREE.Mesh(headlightBezelGeo, mats.grilleSteel);
    hlGroup.add(hlBezel);

    const cabLampMat = mats.headlightEmitter.clone();
    const lampMeshes: THREE.Mesh[] = [];
    for (const lx of [-0.15, 0.15]) {
      const lamp = new THREE.Mesh(headlightLensGeo, cabLampMat);
      lamp.position.set(lx, 0, 0.055);
      hlGroup.add(lamp);
      lampMeshes.push(lamp);
    }

    // Volumetric headlight beam cone
    const cabBeamMat = mats.headlightBeam.clone();
    const beamMesh = new THREE.Mesh(beamConeGeo, cabBeamMat);
    beamMesh.position.set(0, 0, 0.1);
    beamMesh.rotation.x = 0.045; // Aim slightly downward toward rails
    hlGroup.add(beamMesh);

    // Dynamic SpotLight for real track illumination
    const spotLight = new THREE.SpotLight(0xfff4d6, 0, 48, Math.PI / 6.5, 0.48, 1.4);
    spotLight.position.set(0, 0, 0.15);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, -1.65, 22);
    hlGroup.add(spotTarget);
    spotLight.target = spotTarget;
    hlGroup.add(spotLight);

    // Twin Marker Light Clusters (White upper / Red lower)
    const redMat = mats.markerRed.clone();
    const whiteMat = mats.markerWhite.clone();
    const redMarkers: THREE.Mesh[] = [];
    const whiteMarkers: THREE.Mesh[] = [];

    for (const mx of [-1.02, 1.02]) {
      const mHousing = new THREE.Mesh(markerHousingGeo, mats.grilleSteel);
      mHousing.position.set(mx, 2.52, noseMidZ + 0.04);
      cabGroup.add(mHousing);

      const whiteLamp = new THREE.Mesh(markerLampGeo, whiteMat);
      whiteLamp.position.set(mx, 2.62, noseMidZ + 0.075);
      cabGroup.add(whiteLamp);
      whiteMarkers.push(whiteLamp);

      const redLamp = new THREE.Mesh(markerLampGeo, redMat);
      redLamp.position.set(mx, 2.42, noseMidZ + 0.075);
      cabGroup.add(redLamp);
      redMarkers.push(redLamp);
    }

    cabHeadlights.push({
      end,
      lampMeshes,
      lampMat: cabLampMat,
      beamMesh,
      beamMat: cabBeamMat,
      spotLight,
      redMarkers,
      whiteMarkers,
      redMat,
      whiteMat,
    });

    // Front Buffer Beam, Side Buffers, CBC Coupler, Cowcatcher & Air Hoses
    const beamZ = noseLowerZ + 0.08;
    const beamGeo = trackGeo(new THREE.BoxGeometry(BODY_WIDTH + 0.06, 0.32, 0.24));
    const bufferBeam = new THREE.Mesh(beamGeo, mats.underframeDark);
    bufferBeam.position.set(0, 1.24, beamZ);
    bufferBeam.castShadow = true;
    cabGroup.add(bufferBeam);

    // Angled Cowcatcher / Railguard beneath buffer beam
    const cowcatcher = new THREE.Mesh(cowcatcherGeo, mats.underframeDark);
    cowcatcher.position.set(0, 1.08, beamZ - 0.14);
    cowcatcher.rotation.x = -0.18;
    cowcatcher.castShadow = true;
    cabGroup.add(cowcatcher);

    // Twin Circular Side Buffers
    for (const bx of [-0.975, 0.975]) {
      const buffer = new THREE.Mesh(bufferGeo, mats.chromeSteel);
      buffer.position.set(bx, 1.22, beamZ + 0.06);
      buffer.castShadow = true;
      cabGroup.add(buffer);

      const facePlate = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 20)),
        mats.bogieCastSteel
      );
      facePlate.rotation.x = Math.PI / 2;
      facePlate.position.set(bx, 1.22, beamZ + 0.56);
      cabGroup.add(facePlate);
    }

    // Central CBC Knuckle Coupler
    const couplerShank = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.16, 0.56)),
      mats.bogieCastSteel
    );
    couplerShank.position.set(0, 1.16, beamZ + 0.28);
    cabGroup.add(couplerShank);

    const couplerHead = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 0.28, 0.26)),
      mats.bogieCastSteel
    );
    couplerHead.position.set(0, 1.16, beamZ + 0.58);
    cabGroup.add(couplerHead);

    // Curved Pneumatic Brake & MU Air Hoses (4 hoses)
    const hoseXs = [-0.52, -0.34, 0.34, 0.52];
    for (const hx of hoseXs) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hx, 1.16, beamZ + 0.08),
        new THREE.Vector3(hx * 0.92, 0.92, beamZ + 0.26),
        new THREE.Vector3(hx * 0.85, 0.72, beamZ + 0.14),
      ]);
      const hoseGeo = trackGeo(new THREE.TubeGeometry(curve, 12, 0.024, 8, false));
      const hose = new THREE.Mesh(hoseGeo, mats.rubberGasket);
      hose.castShadow = true;
      cabGroup.add(hose);

      const tip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 8)),
        hx < 0 ? mats.pantoRed : mats.chromeSteel
      );
      tip.position.set(hx * 0.85, 0.71, beamZ + 0.14);
      cabGroup.add(tip);
    }
  }

  const setHeadlights = (on: boolean, direction: TravelDirection) => {
    for (const hl of cabHeadlights) {
      const isLeading = hl.end === direction;
      const beamActive = on && isLeading;

      hl.lampMat.emissiveIntensity = beamActive ? 6.5 : 0.0;
      hl.beamMat.opacity = beamActive ? 0.16 : 0.0;
      hl.beamMesh.visible = beamActive;
      hl.spotLight.intensity = beamActive ? 95 : 0;

      // Leading cab shows white marker lights when headlights active; trailing cab shows red tail markers
      hl.whiteMat.emissiveIntensity = isLeading && on ? 2.2 : 0.12;
      hl.redMat.emissiveIntensity = !isLeading ? 2.4 : 0.08;
    }
  };

  return {
    group,
    setHeadlights,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      cabHeadlights.forEach((hl) => {
        hl.lampMat.dispose();
        hl.beamMat.dispose();
        hl.redMat.dispose();
        hl.whiteMat.dispose();
      });
    },
  };
}
