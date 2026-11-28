import * as THREE from 'three';
import {
  AXLE_Y,
  BOGIE_AXLE_OFFSETS,
  BOGIE_CENTER_Z,
  CHASSIS_BOTTOM_Y,
  HALF_GAUGE,
  WHEEL_RADIUS,
} from './constants';
import { LocomotiveMaterials } from './materials';

export interface BogiesAssembly {
  group: THREE.Group;
  bogieGroups: THREE.Group[];
  wheelsets: THREE.Group[];
  dispose: () => void;
}

export function buildBogiesAndUnderbody(mats: LocomotiveMaterials): BogiesAssembly {
  const group = new THREE.Group();
  group.name = 'WAP7_Bogies_Underbody';
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Realistic Flanged Rail Wheel Profile (LatheGeometry around Y axis, then rotated so axis is X)
  // Radius = WHEEL_RADIUS (0.546m) at running tread
  const wheelProfile = [
    new THREE.Vector2(0.08, -0.068),
    new THREE.Vector2(0.18, -0.068),
    new THREE.Vector2(0.20, -0.035),
    new THREE.Vector2(0.45, -0.035),
    new THREE.Vector2(0.47, -0.068),
    new THREE.Vector2(WHEEL_RADIUS + 0.032, -0.068), // Inner flange tip
    new THREE.Vector2(WHEEL_RADIUS + 0.032, -0.044), // Flange face
    new THREE.Vector2(WHEEL_RADIUS, -0.032), // Tread root
    new THREE.Vector2(WHEEL_RADIUS - 0.008, 0.066), // Conical running tread
    new THREE.Vector2(0.47, 0.066),
    new THREE.Vector2(0.45, 0.035),
    new THREE.Vector2(0.20, 0.035),
    new THREE.Vector2(0.18, 0.068),
    new THREE.Vector2(0.08, 0.068),
  ];

  const wheelRimGeo = trackGeo(new THREE.LatheGeometry(wheelProfile, 32));
  wheelRimGeo.rotateZ(Math.PI / 2); // Align rotational axis along X

  const wheelDiscGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.075, 28));
  wheelDiscGeo.rotateZ(Math.PI / 2);

  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.17, 0.18, 20));
  hubGeo.rotateZ(Math.PI / 2);

  const brakeDiscGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.045, 24));
  brakeDiscGeo.rotateZ(Math.PI / 2);

  const axleShaftGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 2.02, 16));
  axleShaftGeo.rotateZ(Math.PI / 2);

  // Bogie Side Frame (Extruded Co-Co cast steel frame)
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-2.55, 0.18);
  frameShape.lineTo(2.55, 0.18);
  frameShape.lineTo(2.65, 0.02);
  frameShape.lineTo(2.50, -0.14);
  frameShape.lineTo(2.15, -0.14);
  frameShape.lineTo(2.05, 0.04);
  frameShape.lineTo(1.78, 0.04);
  frameShape.lineTo(1.68, -0.14);
  frameShape.lineTo(0.24, -0.14);
  frameShape.lineTo(0.14, 0.04);
  frameShape.lineTo(-0.14, 0.04);
  frameShape.lineTo(-0.24, -0.14);
  frameShape.lineTo(-1.68, -0.14);
  frameShape.lineTo(-1.78, 0.04);
  frameShape.lineTo(-2.05, 0.04);
  frameShape.lineTo(-2.15, -0.14);
  frameShape.lineTo(-2.50, -0.14);
  frameShape.lineTo(-2.65, 0.02);
  frameShape.closePath();

  const sideFrameGeo = trackGeo(
    new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
    })
  );
  sideFrameGeo.translate(0, 0, -0.08);
  sideFrameGeo.rotateY(Math.PI / 2);

  const bolsterGeo = trackGeo(new THREE.BoxGeometry(2.18, 0.24, 1.32));
  const axleBoxGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.26, 0.30));
  const springCoilGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 12));
  const springRingGeo = trackGeo(new THREE.TorusGeometry(0.075, 0.018, 8, 16));
  springRingGeo.rotateX(Math.PI / 2);

  const secondarySpringGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 14));
  const tractionMotorGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 16));
  tractionMotorGeo.rotateZ(Math.PI / 2);
  const damperGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.62, 10));
  damperGeo.rotateX(Math.PI / 2);

  const bogieGroups: THREE.Group[] = [];
  const wheelsets: THREE.Group[] = [];

  for (const bogieZ of [BOGIE_CENTER_Z, -BOGIE_CENTER_Z]) {
    const bogieGroup = new THREE.Group();
    bogieGroup.position.set(0, 0, bogieZ);
    group.add(bogieGroup);
    bogieGroups.push(bogieGroup);

    // 3 Wheelsets per Co-Co Bogie
    for (const axleZ of BOGIE_AXLE_OFFSETS) {
      const wheelset = new THREE.Group();
      wheelset.position.set(0, AXLE_Y, axleZ);
      bogieGroup.add(wheelset);
      wheelsets.push(wheelset);

      // Axle shaft
      const shaft = new THREE.Mesh(axleShaftGeo, mats.wheelHub);
      shaft.castShadow = true;
      wheelset.add(shaft);

      // Left & Right Wheels aligned precisely to Broad Gauge (HALF_GAUGE = 0.838m)
      for (const side of [-1, 1] as const) {
        const wheelX = side * HALF_GAUGE;
        const rim = new THREE.Mesh(wheelRimGeo, mats.wheelTread);
        rim.position.x = wheelX;
        // Flip right wheel so flange faces inward toward gauge centerline
        if (side === 1) {
          rim.rotation.y = Math.PI;
        }
        rim.castShadow = true;
        rim.receiveShadow = true;
        wheelset.add(rim);

        const disc = new THREE.Mesh(wheelDiscGeo, mats.wheelHub);
        disc.position.x = wheelX;
        wheelset.add(disc);

        const hub = new THREE.Mesh(hubGeo, mats.bogieCastSteel);
        hub.position.x = wheelX;
        wheelset.add(hub);

        // Brake disc rotor inboard of wheel
        const brake = new THREE.Mesh(brakeDiscGeo, mats.chromeSteel);
        brake.position.x = side * (HALF_GAUGE - 0.16);
        wheelset.add(brake);
      }

      // Non-rotating axle boxes & primary coil spring stacks
      for (const side of [-1, 1] as const) {
        const boxX = side * 1.07;
        const axleBox = new THREE.Mesh(axleBoxGeo, mats.bogieCastSteel);
        axleBox.position.set(boxX, AXLE_Y, axleZ);
        axleBox.castShadow = true;
        bogieGroup.add(axleBox);

        // Twin primary springs flanking each axle box
        for (const sz of [-0.21, 0.21]) {
          const springCore = new THREE.Mesh(springCoilGeo, mats.grilleSteel);
          springCore.position.set(boxX, AXLE_Y + 0.18, axleZ + sz);
          bogieGroup.add(springCore);

          for (let r = 0; r < 4; r++) {
            const ring = new THREE.Mesh(springRingGeo, mats.pantoRed);
            ring.position.set(boxX, AXLE_Y + 0.10 + r * 0.05, axleZ + sz);
            bogieGroup.add(ring);
          }
        }
      }

      // Slung AC Traction Motor Housing & Gearcase between wheels
      const motor = new THREE.Mesh(tractionMotorGeo, mats.bogieCastSteel);
      motor.position.set(-0.08, AXLE_Y + 0.04, axleZ + (axleZ >= 0 ? -0.34 : 0.34));
      motor.castShadow = true;
      bogieGroup.add(motor);
    }

    // Cast Steel Side Frames & Cross Bolster
    for (const side of [-1, 1] as const) {
      const frame = new THREE.Mesh(sideFrameGeo, mats.bogieCastSteel);
      frame.position.set(side * 1.08, AXLE_Y + 0.22, 0);
      frame.castShadow = true;
      frame.receiveShadow = true;
      bogieGroup.add(frame);

      // Secondary Flexicoil suspension springs (2 pairs per side)
      for (const sz of [-0.52, 0.52]) {
        const secSpring = new THREE.Mesh(secondarySpringGeo, mats.pantoRed);
        secSpring.position.set(side * 1.04, AXLE_Y + 0.34, sz);
        bogieGroup.add(secSpring);
      }

      // Yaw damper connecting bogie to chassis
      const damper = new THREE.Mesh(damperGeo, mats.chromeSteel);
      damper.position.set(side * 1.24, AXLE_Y + 0.22, 0.95);
      bogieGroup.add(damper);
    }

    const bolster = new THREE.Mesh(bolsterGeo, mats.underframeDark);
    bolster.position.set(0, CHASSIS_BOTTOM_Y - 0.08, 0);
    bogieGroup.add(bolster);
  }

  // Underbody Central Equipment Bay (between bogies: Z = -2.4 to +2.4)
  // 1. Main Step-Down Transformer Tank with Cooling Fins
  const transformerTank = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.75, 0.56, 2.25)),
    mats.underframeDark
  );
  transformerTank.position.set(0, CHASSIS_BOTTOM_Y - 0.26, 0);
  transformerTank.castShadow = true;
  group.add(transformerTank);

  const finGeo = trackGeo(new THREE.BoxGeometry(1.88, 0.44, 0.04));
  for (let i = -6; i <= 6; i++) {
    const fin = new THREE.Mesh(finGeo, mats.bogieCastSteel);
    fin.position.set(0, CHASSIS_BOTTOM_Y - 0.26, i * 0.16);
    group.add(fin);
  }

  // 2. Twin Cylindrical Air Brake Reservoirs on left/right underframe
  const tankGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 1.85, 18));
  tankGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const airTank = new THREE.Mesh(tankGeo, mats.bogieCastSteel);
    airTank.position.set(side * 1.08, CHASSIS_BOTTOM_Y - 0.22, -1.75);
    airTank.castShadow = true;
    group.add(airTank);

    // Battery & Auxiliary Equipment Box
    const batteryBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.55, 0.46, 1.65)),
      mats.underframeDark
    );
    batteryBox.position.set(side * 1.12, CHASSIS_BOTTOM_Y - 0.24, 1.72);
    batteryBox.castShadow = true;
    group.add(batteryBox);
  }

  // 3. Underbody Pneumatic Piping
  for (const side of [-1, 1]) {
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.88, CHASSIS_BOTTOM_Y - 0.12, -2.9),
      new THREE.Vector3(side * 0.96, CHASSIS_BOTTOM_Y - 0.34, -0.8),
      new THREE.Vector3(side * 0.96, CHASSIS_BOTTOM_Y - 0.34, 0.8),
      new THREE.Vector3(side * 0.88, CHASSIS_BOTTOM_Y - 0.12, 2.9),
    ]);
    const pipeGeo = trackGeo(new THREE.TubeGeometry(pipeCurve, 20, 0.025, 8, false));
    const pipe = new THREE.Mesh(pipeGeo, mats.copperBusbar);
    group.add(pipe);
  }

  return {
    group,
    bogieGroups,
    wheelsets,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
