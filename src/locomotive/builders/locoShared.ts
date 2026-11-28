import * as THREE from 'three';
import {
  AXLE_Y,
  CHASSIS_BOTTOM_Y,
  CONTACT_WIRE_Y,
  HALF_GAUGE,
  WHEEL_RADIUS,
} from '../constants';
import { LocomotiveMaterials } from '../materials';
import { LocomotiveConfiguration, TravelDirection, WheelsetAssembly } from '../../types/simulation';

export interface HeadlightRig {
  end: 1 | -1;
  lampMat: THREE.MeshStandardMaterial;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  spotLight: THREE.SpotLight;
  redMat: THREE.MeshStandardMaterial;
  whiteMat: THREE.MeshStandardMaterial;
}

export interface SharedBogieResult {
  group: THREE.Group;
  wheelsets: WheelsetAssembly[];
}

export function buildFlexibleBogiesAndUnderbody(
  config: LocomotiveConfiguration,
  mats: LocomotiveMaterials,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): SharedBogieResult {
  const group = new THREE.Group();
  const wheelsets: WheelsetAssembly[] = [];
  const radius = config.wheelRadius;
  const axleY = AXLE_Y;

  const wheelProfile = [
    new THREE.Vector2(0.08, -0.068),
    new THREE.Vector2(0.18, -0.068),
    new THREE.Vector2(0.20, -0.035),
    new THREE.Vector2(0.45, -0.035),
    new THREE.Vector2(0.47, -0.068),
    new THREE.Vector2(radius + 0.032, -0.068),
    new THREE.Vector2(radius + 0.032, -0.044),
    new THREE.Vector2(radius, -0.032),
    new THREE.Vector2(radius - 0.008, 0.066),
    new THREE.Vector2(0.47, 0.066),
    new THREE.Vector2(0.45, 0.035),
    new THREE.Vector2(0.20, 0.035),
    new THREE.Vector2(0.18, 0.068),
    new THREE.Vector2(0.08, 0.068),
  ];

  const wheelRimGeo = trackGeo(new THREE.LatheGeometry(wheelProfile, 28));
  wheelRimGeo.rotateZ(Math.PI / 2);

  const wheelDiscGeo = trackGeo(new THREE.CylinderGeometry(radius - 0.085, radius - 0.085, 0.075, 24));
  wheelDiscGeo.rotateZ(Math.PI / 2);

  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.17, 16));
  hubGeo.rotateZ(Math.PI / 2);

  const brakeDiscGeo = trackGeo(new THREE.CylinderGeometry(0.30, 0.30, 0.042, 20));
  brakeDiscGeo.rotateZ(Math.PI / 2);

  const axleShaftGeo = trackGeo(new THREE.CylinderGeometry(0.086, 0.086, 2.02, 14));
  axleShaftGeo.rotateZ(Math.PI / 2);

  const isBoBo = config.axleArrangement === 'Bo-Bo';
  const halfFrameLen = isBoBo ? 2.05 : 2.65;
  const frameLen = halfFrameLen * 2;

  const sideFrameGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.30, frameLen));
  const bolsterGeo = trackGeo(new THREE.BoxGeometry(2.16, 0.24, isBoBo ? 0.95 : 1.32));
  const axleBoxGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.25, 0.30));
  const springGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.24, 10));
  const secSpringGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 12));
  const motorGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.90, 14));
  motorGeo.rotateZ(Math.PI / 2);

  for (const bogieZ of [config.bogieCenterZ, -config.bogieCenterZ]) {
    const bogieGroup = new THREE.Group();
    bogieGroup.position.set(0, 0, bogieZ);
    group.add(bogieGroup);

    for (const axleZ of config.bogieAxleOffsets) {
      const wheelset = new THREE.Group();
      wheelset.position.set(0, axleY, axleZ);
      bogieGroup.add(wheelset);
      wheelsets.push({ group: wheelset, radius });

      const shaft = new THREE.Mesh(axleShaftGeo, mats.wheelHub);
      shaft.castShadow = true;
      wheelset.add(shaft);

      for (const side of [-1, 1] as const) {
        const wheelX = side * HALF_GAUGE;
        const rim = new THREE.Mesh(wheelRimGeo, mats.wheelTread);
        rim.position.x = wheelX;
        if (side === 1) rim.rotation.y = Math.PI;
        rim.castShadow = true;
        wheelset.add(rim);

        const disc = new THREE.Mesh(wheelDiscGeo, mats.wheelHub);
        disc.position.x = wheelX;
        wheelset.add(disc);

        const hub = new THREE.Mesh(hubGeo, mats.bogieCastSteel);
        hub.position.x = wheelX;
        wheelset.add(hub);

        const brake = new THREE.Mesh(brakeDiscGeo, mats.chromeSteel);
        brake.position.x = side * (HALF_GAUGE - 0.16);
        wheelset.add(brake);

        // Axle box + primary coil springs
        const boxX = side * 1.07;
        const axleBox = new THREE.Mesh(axleBoxGeo, mats.bogieCastSteel);
        axleBox.position.set(boxX, axleY, axleZ);
        bogieGroup.add(axleBox);

        for (const sz of [-0.19, 0.19]) {
          const sp = new THREE.Mesh(springGeo, mats.pantoRed);
          sp.position.set(boxX, axleY + 0.17, axleZ + sz);
          bogieGroup.add(sp);
        }
      }

      const motor = new THREE.Mesh(motorGeo, mats.bogieCastSteel);
      motor.position.set(-0.08, axleY + 0.04, axleZ + (axleZ >= 0 ? -0.32 : 0.32));
      bogieGroup.add(motor);
    }

    for (const side of [-1, 1] as const) {
      const frame = new THREE.Mesh(sideFrameGeo, mats.bogieCastSteel);
      frame.position.set(side * 1.08, axleY + 0.23, 0);
      frame.castShadow = true;
      bogieGroup.add(frame);

      for (const sz of [-0.46, 0.46]) {
        const sec = new THREE.Mesh(secSpringGeo, mats.pantoRed);
        sec.position.set(side * 1.04, axleY + 0.32, sz);
        bogieGroup.add(sec);
      }
    }

    const bolster = new THREE.Mesh(bolsterGeo, mats.underframeDark);
    bolster.position.set(0, CHASSIS_BOTTOM_Y - 0.08, 0);
    bogieGroup.add(bolster);
  }

  // Central underframe equipment bay
  if (config.tractionType === 'diesel') {
    // Large diesel fuel tank between bogies + air reservoirs + battery boxes
    const fuelLen = Math.max(2.6, (config.bogieCenterZ - halfFrameLen) * 1.6);
    const fuelTank = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.15, 0.72, fuelLen)),
      mats.underframeDark
    );
    fuelTank.position.set(0, CHASSIS_BOTTOM_Y - 0.34, 0);
    fuelTank.castShadow = true;
    group.add(fuelTank);

    // Fuel gauge cap & sump rib
    const sump = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.72, 0.14, fuelLen - 0.35)),
      mats.bogieCastSteel
    );
    sump.position.set(0, CHASSIS_BOTTOM_Y - 0.74, 0);
    group.add(sump);

    const airTankGeo = trackGeo(new THREE.CylinderGeometry(0.20, 0.20, 1.45, 14));
    airTankGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      const air = new THREE.Mesh(airTankGeo, mats.bogieCastSteel);
      air.position.set(side * 1.12, CHASSIS_BOTTOM_Y - 0.16, 0);
      group.add(air);
    }
  } else {
    // Electric transformer & air reservoirs
    const xfmr = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.75, 0.56, 2.2)),
      mats.underframeDark
    );
    xfmr.position.set(0, CHASSIS_BOTTOM_Y - 0.26, 0);
    xfmr.castShadow = true;
    group.add(xfmr);

    const tankGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 14));
    tankGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      const tank = new THREE.Mesh(tankGeo, mats.bogieCastSteel);
      tank.position.set(side * 1.06, CHASSIS_BOTTOM_Y - 0.22, -1.55);
      group.add(tank);

      const bBox = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.52, 0.44, 1.4)),
        mats.underframeDark
      );
      bBox.position.set(side * 1.08, CHASSIS_BOTTOM_Y - 0.22, 1.55);
      group.add(bBox);
    }
  }

  return { group, wheelsets };
}

export function createHeadlightRig(
  parent: THREE.Group,
  end: 1 | -1,
  posY: number,
  posZ: number,
  markerY: number,
  markerX: number,
  mats: LocomotiveMaterials,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): HeadlightRig {
  const hlBezelGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.30, 0.14));
  const hlLensGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.08, 18));
  hlLensGeo.rotateX(Math.PI / 2);
  const markerHousingGeo = trackGeo(new THREE.BoxGeometry(0.20, 0.40, 0.10));
  const markerLampGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12));
  markerLampGeo.rotateX(Math.PI / 2);
  const beamConeGeo = trackGeo(new THREE.ConeGeometry(3.0, 22, 20, 1, true));
  beamConeGeo.translate(0, -11, 0);
  beamConeGeo.rotateX(-Math.PI / 2);

  const hlGroup = new THREE.Group();
  hlGroup.position.set(0, posY, posZ);
  parent.add(hlGroup);

  const bezel = new THREE.Mesh(hlBezelGeo, mats.grilleSteel);
  hlGroup.add(bezel);

  const lampMat = mats.headlightEmitter.clone();
  for (const lx of [-0.14, 0.14]) {
    const lamp = new THREE.Mesh(hlLensGeo, lampMat);
    lamp.position.set(lx, 0, 0.055);
    hlGroup.add(lamp);
  }

  const beamMat = mats.headlightBeam.clone();
  const beamMesh = new THREE.Mesh(beamConeGeo, beamMat);
  beamMesh.position.set(0, 0, 0.1);
  beamMesh.rotation.x = 0.045;
  hlGroup.add(beamMesh);

  const spotLight = new THREE.SpotLight(0xfff4d6, 0, 48, Math.PI / 6.5, 0.48, 1.4);
  spotLight.position.set(0, 0, 0.15);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, -1.65, 22);
  hlGroup.add(spotTarget);
  spotLight.target = spotTarget;
  hlGroup.add(spotLight);

  const redMat = mats.markerRed.clone();
  const whiteMat = mats.markerWhite.clone();
  for (const mx of [-markerX, markerX]) {
    const housing = new THREE.Mesh(markerHousingGeo, mats.grilleSteel);
    housing.position.set(mx, markerY, posZ);
    parent.add(housing);

    const wLamp = new THREE.Mesh(markerLampGeo, whiteMat);
    wLamp.position.set(mx, markerY + 0.09, posZ + 0.035);
    parent.add(wLamp);

    const rLamp = new THREE.Mesh(markerLampGeo, redMat);
    rLamp.position.set(mx, markerY - 0.09, posZ + 0.035);
    parent.add(rLamp);
  }

  return { end, lampMat, beamMesh, beamMat, spotLight, redMat, whiteMat };
}

export function applyHeadlightRigs(
  rigs: HeadlightRig[],
  on: boolean,
  direction: TravelDirection
) {
  for (const hl of rigs) {
    const isLeading = hl.end === direction;
    const beamActive = on && isLeading;
    hl.lampMat.emissiveIntensity = beamActive ? 6.5 : 0.0;
    hl.beamMat.opacity = beamActive ? 0.16 : 0.0;
    hl.beamMesh.visible = beamActive;
    hl.spotLight.intensity = beamActive ? 95 : 0;
    hl.whiteMat.emissiveIntensity = isLeading && on ? 2.2 : 0.12;
    hl.redMat.emissiveIntensity = !isLeading ? 2.4 : 0.08;
  }
}

export function buildCouplerAndBufferBeam(
  parent: THREE.Group,
  bodyWidth: number,
  beamZ: number,
  withCowcatcher: boolean,
  mats: LocomotiveMaterials,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
) {
  const beam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(bodyWidth + 0.06, 0.30, 0.24)),
    mats.underframeDark
  );
  beam.position.set(0, 1.24, beamZ);
  beam.castShadow = true;
  parent.add(beam);

  if (withCowcatcher) {
    const cowShape = new THREE.Shape();
    cowShape.moveTo(-1.38, 0.0);
    cowShape.lineTo(1.38, 0.0);
    cowShape.lineTo(1.18, -0.50);
    cowShape.lineTo(-1.18, -0.50);
    cowShape.closePath();
    const cowGeo = trackGeo(
      new THREE.ExtrudeGeometry(cowShape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelSize: 0.02,
        bevelThickness: 0.02,
      })
    );
    const cow = new THREE.Mesh(cowGeo, mats.underframeDark);
    cow.position.set(0, 1.08, beamZ - 0.12);
    cow.rotation.x = -0.18;
    cow.castShadow = true;
    parent.add(cow);
  }

  // Twin side buffers
  const bufStemGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.44, 14));
  bufStemGeo.rotateX(Math.PI / 2);
  const bufPlateGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16));
  bufPlateGeo.rotateX(Math.PI / 2);
  for (const bx of [-0.96, 0.96]) {
    const stem = new THREE.Mesh(bufStemGeo, mats.chromeSteel);
    stem.position.set(bx, 1.22, beamZ + 0.26);
    parent.add(stem);

    const plate = new THREE.Mesh(bufPlateGeo, mats.bogieCastSteel);
    plate.position.set(bx, 1.22, beamZ + 0.50);
    parent.add(plate);
  }

  // Central CBC Coupler
  const shank = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.16, 0.54)),
    mats.bogieCastSteel
  );
  shank.position.set(0, 1.16, beamZ + 0.26);
  parent.add(shank);

  const head = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.24)),
    mats.bogieCastSteel
  );
  head.position.set(0, 1.16, beamZ + 0.56);
  parent.add(head);

  // Air brake hoses
  for (const hx of [-0.48, -0.32, 0.32, 0.48]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx, 1.15, beamZ + 0.08),
      new THREE.Vector3(hx * 0.92, 0.92, beamZ + 0.24),
      new THREE.Vector3(hx * 0.85, 0.72, beamZ + 0.13),
    ]);
    const hose = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 10, 0.022, 6, false)),
      mats.rubberGasket
    );
    parent.add(hose);
  }
}

export function buildArticulatedPantograph(
  parent: THREE.Group,
  pantoZ: number,
  facingSign: 1 | -1,
  roofBaseY: number,
  style: 'single_arm' | 'diamond',
  mats: LocomotiveMaterials,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): (lift: number) => void {
  const pantoGroup = new THREE.Group();
  pantoGroup.position.set(0, roofBaseY, pantoZ);
  if (facingSign === -1) pantoGroup.rotation.y = Math.PI;
  parent.add(pantoGroup);

  const insGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.22, 12));
  for (const [ix, iz] of [
    [-0.45, -0.45],
    [0.45, -0.45],
    [0, 0.45],
  ]) {
    const ins = new THREE.Mesh(insGeo, mats.porcelainInsulator);
    ins.position.set(ix, 0.11, iz);
    pantoGroup.add(ins);
  }

  const plinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.06, 0.06, 1.06)),
    mats.pantoRed
  );
  plinth.position.set(0, 0.24, 0);
  pantoGroup.add(plinth);

  const pivotBaseY = 0.28;
  const panPivotTargetY = CONTACT_WIRE_Y - roofBaseY - 0.09;
  const panPivotLoweredY = 0.45;
  const L1 = 0.92;
  const L2 = 0.94;

  const panhead = new THREE.Group();
  const headBow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.54, 0.035, 0.34)),
    mats.chromeSteel
  );
  headBow.position.y = 0.05;
  panhead.add(headBow);
  const stripGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.026, 0.055));
  for (const sz of [-0.09, 0.09]) {
    const strip = new THREE.Mesh(stripGeo, mats.carbonStrip);
    strip.position.set(0, 0.08, sz);
    panhead.add(strip);
  }
  for (const hx of [-1, 1]) {
    const tip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.025, 0.16)),
      mats.pantoRed
    );
    tip.position.set(hx * 0.82, 0.01, 0);
    tip.rotation.z = hx * -0.45;
    panhead.add(tip);
  }

  if (style === 'single_arm') {
    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, pivotBaseY, -0.32);
    pantoGroup.add(lowerPivot);

    const lowerStrutGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.026, L1, 8));
    lowerStrutGeo.translate(0, L1 / 2, 0);
    for (const sx of [-0.24, 0.24]) {
      const s = new THREE.Mesh(lowerStrutGeo, mats.pantoRed);
      s.position.x = sx;
      lowerPivot.add(s);
    }

    const upperPivot = new THREE.Group();
    upperPivot.position.set(0, L1, 0);
    lowerPivot.add(upperPivot);

    const upperStrutGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.020, L2, 8));
    upperStrutGeo.translate(0, L2 / 2, 0);
    for (const sx of [-0.18, 0.18]) {
      const s = new THREE.Mesh(upperStrutGeo, mats.pantoRed);
      s.position.x = sx;
      upperPivot.add(s);
    }

    panhead.position.set(0, L2, 0);
    upperPivot.add(panhead);

    return (lift: number) => {
      const t = THREE.MathUtils.clamp(lift, 0, 1);
      const desiredY = THREE.MathUtils.lerp(panPivotLoweredY, panPivotTargetY, t);
      const dy = Math.max(0.14, desiredY - pivotBaseY);
      const sinTheta = THREE.MathUtils.clamp(dy / (L1 + L2), 0.08, 0.88);
      const angleFromVertical = Math.PI / 2 - Math.asin(sinTheta);
      lowerPivot.rotation.x = -angleFromVertical;
      upperPivot.rotation.x = angleFromVertical * 2;
      panhead.rotation.x = -angleFromVertical;
    };
  } else {
    // Classic Indian Railways Diamond (Symmetrical X-frame) Pantograph (WAP-4 / WAG-7)
    const lowerLeft = new THREE.Group();
    lowerLeft.position.set(0, pivotBaseY, -0.26);
    const lowerRight = new THREE.Group();
    lowerRight.position.set(0, pivotBaseY, 0.26);
    pantoGroup.add(lowerLeft, lowerRight);

    const armGeo = trackGeo(new THREE.CylinderGeometry(0.020, 0.022, L1, 8));
    armGeo.translate(0, L1 / 2, 0);

    for (const sx of [-0.24, 0.24]) {
      const l1 = new THREE.Mesh(armGeo, mats.pantoRed);
      l1.position.x = sx;
      lowerLeft.add(l1);
      const l2 = new THREE.Mesh(armGeo, mats.pantoRed);
      l2.position.x = sx;
      lowerRight.add(l2);
    }

    const upperLeft = new THREE.Group();
    upperLeft.position.set(0, L1, 0);
    lowerLeft.add(upperLeft);
    const upperRight = new THREE.Group();
    upperRight.position.set(0, L1, 0);
    lowerRight.add(upperRight);

    const uArmGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.019, L1, 8));
    uArmGeo.translate(0, L1 / 2, 0);
    for (const sx of [-0.18, 0.18]) {
      const ul = new THREE.Mesh(uArmGeo, mats.pantoRed);
      ul.position.x = sx;
      upperLeft.add(ul);
      const ur = new THREE.Mesh(uArmGeo, mats.pantoRed);
      ur.position.x = sx;
      upperRight.add(ur);
    }

    pantoGroup.add(panhead);

    return (lift: number) => {
      const t = THREE.MathUtils.clamp(lift, 0, 1);
      const desiredY = THREE.MathUtils.lerp(panPivotLoweredY, panPivotTargetY, t);
      const dy = Math.max(0.14, desiredY - pivotBaseY);
      const sinTheta = THREE.MathUtils.clamp(dy / (2 * L1), 0.08, 0.88);
      const angleFromVertical = Math.PI / 2 - Math.asin(sinTheta);
      lowerLeft.rotation.x = -angleFromVertical;
      upperLeft.rotation.x = angleFromVertical * 2;
      lowerRight.rotation.x = angleFromVertical;
      upperRight.rotation.x = -angleFromVertical * 2;
      panhead.position.set(0, pivotBaseY + dy, 0);
    };
  }
}

export function normalizeRadiusRef(): number {
  return WHEEL_RADIUS;
}
