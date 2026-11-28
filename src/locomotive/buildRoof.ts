import * as THREE from 'three';
import { CONTACT_WIRE_Y, ROOF_BASE_Y, ROOF_CROWN_Y } from './constants';
import { LocomotiveMaterials } from './materials';

export interface PantographRig {
  setLift: (lift: number) => void;
}

export interface RoofAssembly {
  group: THREE.Group;
  setPantographLift: (frontLift: number, rearLift: number) => void;
  updateFans: (dt: number, isRunning: boolean) => void;
  dispose: () => void;
}

export function buildRoofEquipment(mats: LocomotiveMaterials): RoofAssembly {
  const group = new THREE.Group();
  group.name = 'WAP7_Roof_Equipment';
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // 1. Roof Walkway Panels & Central Equipment Well
  const walkwayGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.04, 15.2));
  for (const side of [-1, 1]) {
    const walkway = new THREE.Mesh(walkwayGeo, mats.underframeDark);
    walkway.position.set(side * 1.18, ROOF_BASE_Y + 0.06, 0);
    walkway.receiveShadow = true;
    group.add(walkway);
  }

  // Central Raised Dynamic Brake / Machine Room Cooling Housing
  const roofHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.76, 0.20, 7.6)),
    mats.roofPaint
  );
  roofHousing.position.set(0, ROOF_CROWN_Y + 0.04, 0);
  roofHousing.castShadow = true;
  roofHousing.receiveShadow = true;
  group.add(roofHousing);

  // Cooling Fan Shrouds & Spinning Fan Blades
  const fanRotors: THREE.Group[] = [];
  const shroudGeo = trackGeo(new THREE.CylinderGeometry(0.48, 0.52, 0.14, 20, 1, true));
  const grilleRingGeo = trackGeo(new THREE.TorusGeometry(0.47, 0.02, 8, 24));
  grilleRingGeo.rotateX(Math.PI / 2);
  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.82, 0.018, 0.11));

  for (const fz of [-2.4, 0, 2.4]) {
    const shroud = new THREE.Mesh(shroudGeo, mats.bogieCastSteel);
    shroud.position.set(0, ROOF_CROWN_Y + 0.18, fz);
    shroud.castShadow = true;
    group.add(shroud);

    const ring = new THREE.Mesh(grilleRingGeo, mats.grilleSteel);
    ring.position.set(0, ROOF_CROWN_Y + 0.25, fz);
    group.add(ring);

    const rotor = new THREE.Group();
    rotor.position.set(0, ROOF_CROWN_Y + 0.16, fz);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(bladeGeo, mats.chromeSteel);
      blade.rotation.y = (b * Math.PI) / 3;
      blade.rotation.x = 0.22;
      rotor.add(blade);
    }
    group.add(rotor);
    fanRotors.push(rotor);
  }

  // 2. Ribbed Porcelain Post Insulators (LatheGeometry) & High-Voltage 25kV Busbar
  const insulatorProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.075, 0.0),
    new THREE.Vector2(0.075, 0.03),
    new THREE.Vector2(0.04, 0.05),
    new THREE.Vector2(0.082, 0.075),
    new THREE.Vector2(0.04, 0.10),
    new THREE.Vector2(0.082, 0.125),
    new THREE.Vector2(0.04, 0.15),
    new THREE.Vector2(0.082, 0.175),
    new THREE.Vector2(0.04, 0.20),
    new THREE.Vector2(0.06, 0.23),
    new THREE.Vector2(0.0, 0.23),
  ];
  const insulatorGeo = trackGeo(new THREE.LatheGeometry(insulatorProfile, 16));

  const busbarPts: THREE.Vector3[] = [];
  const insulatorZs = [-6.8, -5.2, -3.5, -1.2, 1.2, 3.5, 5.2, 6.8];
  for (const iz of insulatorZs) {
    const ix = 0.56;
    const iy = ROOF_CROWN_Y + 0.12;
    const ins = new THREE.Mesh(insulatorGeo, mats.porcelainInsulator);
    ins.position.set(ix, iy, iz);
    ins.castShadow = true;
    group.add(ins);
    busbarPts.push(new THREE.Vector3(ix, iy + 0.24, iz));
  }

  const busbarCurve = new THREE.CatmullRomCurve3(busbarPts);
  const busbarGeo = trackGeo(new THREE.TubeGeometry(busbarCurve, 44, 0.022, 8, false));
  const busbar = new THREE.Mesh(busbarGeo, mats.copperBusbar);
  busbar.castShadow = true;
  group.add(busbar);

  // Vacuum Circuit Breaker (VCB) & Surge Arrester Assemblies
  const vcbBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 14)),
    mats.porcelainInsulator
  );
  vcbBody.rotation.z = Math.PI / 2;
  vcbBody.position.set(-0.48, ROOF_CROWN_Y + 0.34, 3.85);
  vcbBody.castShadow = true;
  group.add(vcbBody);

  const vcbMount = new THREE.Mesh(insulatorGeo, mats.porcelainInsulator);
  vcbMount.position.set(-0.48, ROOF_CROWN_Y + 0.12, 3.85);
  group.add(vcbMount);

  const arrester = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 0.42, 12)),
    mats.porcelainInsulator
  );
  arrester.position.set(-0.52, ROOF_CROWN_Y + 0.32, -3.85);
  group.add(arrester);

  // 3. Cab Roof Dual-Trumpet Air Horns & Cab AC Pods
  const hornBellProfile = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.025, 0.18),
    new THREE.Vector2(0.045, 0.28),
    new THREE.Vector2(0.085, 0.36),
    new THREE.Vector2(0.078, 0.36),
    new THREE.Vector2(0.02, 0.0),
  ];
  const hornGeo = trackGeo(new THREE.LatheGeometry(hornBellProfile, 14));
  hornGeo.rotateX(Math.PI / 2);

  for (const end of [-1, 1] as const) {
    // Low-profile Cab AC Unit
    const acPod = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.15, 0.16, 0.85)),
      mats.roofPaint
    );
    acPod.position.set(0, ROOF_CROWN_Y + 0.02, end * 7.85);
    acPod.castShadow = true;
    group.add(acPod);

    // Twin Horn Trumpets facing outward at cab brow
    for (const hx of [-0.14, 0.14]) {
      const horn = new THREE.Mesh(hornGeo, mats.bogieCastSteel);
      horn.position.set(hx, ROOF_CROWN_Y + 0.08, end * 8.65);
      if (end === -1) horn.rotation.y = Math.PI;
      horn.castShadow = true;
      group.add(horn);
    }
  }

  // 4. Articulated Single-Arm Pantographs (Cab 1 at Z = +6.10, Cab 2 at Z = -6.10)
  const buildPantograph = (pantoZ: number, facingSign: 1 | -1): PantographRig => {
    const pantoGroup = new THREE.Group();
    const baseY = ROOF_CROWN_Y + 0.04;
    pantoGroup.position.set(0, baseY, pantoZ);
    if (facingSign === -1) {
      pantoGroup.rotation.y = Math.PI;
    }
    group.add(pantoGroup);

    // Insulator base tripod & mounting frame
    for (const [ix, iz] of [
      [-0.45, -0.45],
      [0.45, -0.45],
      [0, 0.45],
    ]) {
      const pIns = new THREE.Mesh(insulatorGeo, mats.porcelainInsulator);
      pIns.position.set(ix, 0, iz);
      pantoGroup.add(pIns);
    }

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.06, 0.06, 1.06)),
      mats.pantoRed
    );
    plinth.position.set(0, 0.24, 0);
    pantoGroup.add(plinth);

    const pivotBaseY = 0.28; // Local Y of lower arm hinge
    // Target world height when raised = CONTACT_WIRE_Y (5.56)
    // Panhead contact surface offset above panhead pivot = 0.09m
    const panPivotTargetY = CONTACT_WIRE_Y - baseY - 0.09; // ~1.37 m above plinth pivot
    const panPivotLoweredY = 0.46;

    const L1 = 0.92; // Lower arm length
    const L2 = 0.94; // Upper arm length

    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, pivotBaseY, -0.32);
    pantoGroup.add(lowerPivot);

    // Lower arm twin tubular struts
    const lowerStrutGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.026, L1, 8));
    lowerStrutGeo.translate(0, L1 / 2, 0);
    for (const sx of [-0.24, 0.24]) {
      const strut = new THREE.Mesh(lowerStrutGeo, mats.pantoRed);
      strut.position.x = sx;
      strut.castShadow = true;
      lowerPivot.add(strut);
    }
    const lowerCross = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 8)),
      mats.pantoRed
    );
    lowerCross.rotation.z = Math.PI / 2;
    lowerCross.position.y = L1;
    lowerPivot.add(lowerCross);

    // Upper arm pivot at end of lower arm
    const upperPivot = new THREE.Group();
    upperPivot.position.set(0, L1, 0);
    lowerPivot.add(upperPivot);

    const upperStrutGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.020, L2, 8));
    upperStrutGeo.translate(0, L2 / 2, 0);
    for (const sx of [-0.18, 0.18]) {
      const uStrut = new THREE.Mesh(upperStrutGeo, mats.pantoRed);
      uStrut.position.x = sx;
      uStrut.castShadow = true;
      upperPivot.add(uStrut);
    }

    // Collector Panhead Assembly at tip of upper arm
    const panhead = new THREE.Group();
    panhead.position.set(0, L2, 0);
    upperPivot.add(panhead);

    const headBow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.54, 0.035, 0.34)),
      mats.chromeSteel
    );
    headBow.position.y = 0.05;
    panhead.add(headBow);

    // Twin Carbon Contact Strips (contacting 25kV wire!)
    const stripGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.026, 0.055));
    for (const sz of [-0.09, 0.09]) {
      const strip = new THREE.Mesh(stripGeo, mats.carbonStrip);
      strip.position.set(0, 0.08, sz);
      panhead.add(strip);
    }

    // Curved Collector Guide Horns at panhead ends
    for (const hx of [-1, 1]) {
      const hornTip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.025, 0.16)),
        mats.pantoRed
      );
      hornTip.position.set(hx * 0.82, 0.01, 0);
      hornTip.rotation.z = hx * -0.45;
      panhead.add(hornTip);
    }

    // Kinematic solver: keep panhead vertically centered around Z = 0 and flat horizontally
    const setLift = (lift: number) => {
      const t = THREE.MathUtils.clamp(lift, 0, 1);
      const desiredY = THREE.MathUtils.lerp(panPivotLoweredY, panPivotTargetY, t);
      const dy = Math.max(0.14, desiredY - pivotBaseY);
      // Equal-leg fold kinematics: lower arm tilts backward (-Z), upper arm tilts forward (+Z)
      const sinTheta = THREE.MathUtils.clamp(dy / (L1 + L2), 0.08, 0.88);
      const thetaFromHoriz = Math.asin(sinTheta);
      const angleFromVertical = Math.PI / 2 - thetaFromHoriz;

      lowerPivot.rotation.x = -angleFromVertical; // Tilt back
      upperPivot.rotation.x = angleFromVertical * 2; // Fold forward symmetrically
      panhead.rotation.x = -angleFromVertical; // Keep panhead level!
    };

    setLift(0);
    return { setLift };
  };

  const frontPanto = buildPantograph(6.1, 1);
  const rearPanto = buildPantograph(-6.1, -1);

  return {
    group,
    setPantographLift: (frontLift: number, rearLift: number) => {
      frontPanto.setLift(frontLift);
      rearPanto.setLift(rearLift);
    },
    updateFans: (dt: number, isRunning: boolean) => {
      const rate = isRunning ? 14 : 2.2;
      for (const rotor of fanRotors) {
        rotor.rotation.y += dt * rate;
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
