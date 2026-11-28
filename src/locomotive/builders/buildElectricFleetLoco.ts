import * as THREE from 'three';
import {
  CHASSIS_BOTTOM_Y,
  CHASSIS_DECK_Y,
  ROOF_BASE_Y,
  ROOF_CROWN_Y,
} from '../constants';
import { LocomotiveMaterials } from '../materials';
import { LocomotiveConfiguration, RollingStockAssembly } from '../../types/simulation';
import { createFleetCabFrontTexture, createFleetSideTexture } from './fleetTextures';
import {
  applyHeadlightRigs,
  buildArticulatedPantograph,
  buildCouplerAndBufferBeam,
  buildFlexibleBogiesAndUnderbody,
  createHeadlightRig,
  HeadlightRig,
} from './locoShared';

export function buildElectricFleetLocomotive(
  config: LocomotiveConfiguration,
  mats: LocomotiveMaterials,
  maxAnisotropy: number
): RollingStockAssembly {
  const group = new THREE.Group();
  group.name = `Loco_${config.model}`;
  const bodyGroup = new THREE.Group();
  bodyGroup.name = `${config.model}_BodyAndRoof`;
  group.add(bodyGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const halfL = config.bodyLength / 2;
  const halfW = config.bodyWidth / 2;

  const sideTexL = trackTex(createFleetSideTexture(config, maxAnisotropy, false));
  const sideTexR = trackTex(createFleetSideTexture(config, maxAnisotropy, true));
  const cabTex1 = trackTex(createFleetCabFrontTexture(config, maxAnisotropy, 'CAB-1'));
  const cabTex2 = trackTex(createFleetCabFrontTexture(config, maxAnisotropy, 'CAB-2'));

  const primaryPaintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: config.primaryColor,
      metalness: 0.16,
      roughness: 0.36,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    })
  );
  const sideLeftMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: sideTexL,
      metalness: 0.14,
      roughness: 0.35,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    })
  );
  const sideRightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: sideTexR,
      metalness: 0.14,
      roughness: 0.35,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    })
  );
  const cabMat1 = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: cabTex1,
      metalness: 0.14,
      roughness: 0.34,
      clearcoat: 0.65,
    })
  );
  const cabMat2 = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: cabTex2,
      metalness: 0.14,
      roughness: 0.34,
      clearcoat: 0.65,
    })
  );

  // Class-specific silhouette profiles
  let noseLowerZ = halfL;
  let noseMidZ = halfL - 0.14;
  let browZ = halfL - 0.54;
  let roofStartZ = halfL - 0.96;
  let noseBreakY = 2.72;
  let browY = 3.68;

  if (config.id === 'wap5') {
    // Swept aerodynamic high-speed profile
    noseMidZ = halfL - 0.32;
    browZ = halfL - 1.15;
    roofStartZ = halfL - 1.72;
    noseBreakY = 2.52;
    browY = 3.62;
  } else if (config.id === 'wap4' || config.id === 'wag7') {
    // Classic conventional tap-changer cab with nearly upright nose + brow overhang
    noseMidZ = halfL - 0.08;
    browZ = halfL - 0.34;
    roofStartZ = halfL - 0.72;
    noseBreakY = 2.66;
    browY = 3.64;
  } else if (config.id === 'wag9') {
    // Heavy freight chamfered cab
    noseMidZ = halfL - 0.12;
    browZ = halfL - 0.48;
    roofStartZ = halfL - 0.88;
    noseBreakY = 2.74;
    browY = 3.70;
  }

  const profile = new THREE.Shape();
  profile.moveTo(-noseLowerZ, CHASSIS_DECK_Y);
  profile.lineTo(noseLowerZ, CHASSIS_DECK_Y);
  profile.lineTo(noseMidZ, noseBreakY);
  profile.lineTo(browZ, browY);
  profile.lineTo(roofStartZ, ROOF_BASE_Y);
  profile.lineTo(0, ROOF_CROWN_Y);
  profile.lineTo(-roofStartZ, ROOF_BASE_Y);
  profile.lineTo(-browZ, browY);
  profile.lineTo(-noseMidZ, noseBreakY);
  profile.closePath();

  const shellWidth = config.bodyWidth - 0.08;
  const bodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(profile, {
      depth: shellWidth,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    })
  );
  bodyGeo.translate(0, 0, -shellWidth / 2);
  bodyGeo.rotateY(-Math.PI / 2);
  bodyGeo.computeVertexNormals();

  const mainShell = new THREE.Mesh(bodyGeo, primaryPaintMat);
  mainShell.castShadow = true;
  mainShell.receiveShadow = true;
  bodyGroup.add(mainShell);

  // Side livery flanks
  const flankLen = config.bodyLength - 1.15;
  const flankHeight = 2.32;
  const flankGeo = trackGeo(new THREE.PlaneGeometry(flankLen, flankHeight));
  const flankY = CHASSIS_DECK_Y + flankHeight / 2 + 0.02;

  const rightFlank = new THREE.Mesh(flankGeo, sideRightMat);
  rightFlank.position.set(halfW + 0.004, flankY, 0);
  rightFlank.rotation.y = Math.PI / 2;
  bodyGroup.add(rightFlank);

  const leftFlank = new THREE.Mesh(flankGeo, sideLeftMat);
  leftFlank.position.set(-(halfW + 0.004), flankY, 0);
  leftFlank.rotation.y = -Math.PI / 2;
  bodyGroup.add(leftFlank);

  // Underframe sill & skirts
  const chassisHeight = CHASSIS_DECK_Y - CHASSIS_BOTTOM_Y;
  const chassisMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(config.bodyWidth + 0.02, chassisHeight, config.bodyLength + 0.14)),
    mats.underframeDark
  );
  chassisMesh.position.set(0, CHASSIS_BOTTOM_Y + chassisHeight / 2, 0);
  chassisMesh.castShadow = true;
  bodyGroup.add(chassisMesh);

  // Class-specific side hardware (portholes, louvers, heavy ribs)
  if (config.id === 'wap4' || config.id === 'wag7') {
    // Classic circular portholes + vertical louver banks
    const portholeRingGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.03, 8, 18));
    portholeRingGeo.rotateY(Math.PI / 2);
    const portholeGlassGeo = trackGeo(new THREE.CylinderGeometry(0.20, 0.20, 0.03, 16));
    portholeGlassGeo.rotateZ(Math.PI / 2);
    const louverBoxGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.85, 1.32));

    for (const side of [-1, 1]) {
      for (const pz of [-4.2, -1.4, 1.4, 4.2]) {
        const ring = new THREE.Mesh(portholeRingGeo, mats.chromeSteel);
        ring.position.set(side * (halfW + 0.02), 2.95, pz);
        bodyGroup.add(ring);

        const glass = new THREE.Mesh(portholeGlassGeo, mats.windshieldGlass);
        glass.position.set(side * (halfW + 0.015), 2.95, pz);
        bodyGroup.add(glass);
      }
      for (const lz of [-2.8, 0, 2.8]) {
        const louver = new THREE.Mesh(louverBoxGeo, mats.grilleSteel);
        louver.position.set(side * (halfW + 0.015), 2.95, lz);
        bodyGroup.add(louver);
      }
    }
  } else if (config.id === 'wag9') {
    // Heavy corrugated freight side stiffener ribs + upper air intake grilles
    const ribGeo = trackGeo(new THREE.BoxGeometry(0.05, 2.24, 0.09));
    const intakeGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.62, 1.65));
    for (const side of [-1, 1]) {
      for (let z = -6.2; z <= 6.2; z += 1.24) {
        const rib = new THREE.Mesh(ribGeo, mats.underframeDark);
        rib.position.set(side * (halfW + 0.018), 2.7, z);
        bodyGroup.add(rib);
      }
      for (const iz of [-3.6, 0, 3.6]) {
        const intake = new THREE.Mesh(intakeGeo, mats.grilleSteel);
        intake.position.set(side * (halfW + 0.025), 3.45, iz);
        bodyGroup.add(intake);
      }
    }
  } else if (config.id === 'wap5') {
    // Flush aerodynamic intake louvers near mid roof line
    const grilleGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.44, 2.2));
    for (const side of [-1, 1]) {
      for (const gz of [-3.2, 3.2]) {
        const g = new THREE.Mesh(grilleGeo, mats.grilleSteel);
        g.position.set(side * (halfW + 0.014), 3.45, gz);
        bodyGroup.add(g);
      }
    }
  }

  // Cab doors & side windows
  const doorFrameGeo = trackGeo(new THREE.BoxGeometry(0.04, 1.84, 0.70));
  const doorGlassGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.64, 0.42));
  const cabWinFrameGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.70, 0.80));
  const cabWinGlassGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.60, 0.70));
  const grabGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 1.44, 8));

  for (const end of [-1, 1] as const) {
    const cabZ = halfL - 1.4;
    const doorZ = halfL - 2.35;
    for (const side of [-1, 1] as const) {
      const xEdge = side * (halfW + 0.01);
      const wFrame = new THREE.Mesh(cabWinFrameGeo, mats.rubberGasket);
      wFrame.position.set(xEdge, 3.15, end * cabZ);
      bodyGroup.add(wFrame);

      const wGlass = new THREE.Mesh(cabWinGlassGeo, mats.windshieldGlass);
      wGlass.position.set(xEdge + side * 0.006, 3.15, end * cabZ);
      bodyGroup.add(wGlass);

      const dFrame = new THREE.Mesh(doorFrameGeo, mats.rubberGasket);
      dFrame.position.set(xEdge - side * 0.01, 2.52, end * doorZ);
      bodyGroup.add(dFrame);

      const dGlass = new THREE.Mesh(doorGlassGeo, mats.windshieldGlass);
      dGlass.position.set(xEdge + side * 0.006, 3.12, end * doorZ);
      bodyGroup.add(dGlass);

      for (const dz of [-0.40, 0.40]) {
        const grab = new THREE.Mesh(grabGeo, mats.chromeSteel);
        grab.position.set(xEdge + side * 0.045, 2.40, end * doorZ + dz);
        bodyGroup.add(grab);
      }
    }
  }

  // Front & Rear Cabs (Nose panel, windshields, grilles, headlights, markers, couplers)
  const nosePanelGeo = trackGeo(new THREE.PlaneGeometry(config.bodyWidth - 0.16, noseBreakY - CHASSIS_DECK_Y - 0.04));
  const wsGasketGeo = trackGeo(new THREE.BoxGeometry(1.06, 0.86, 0.06));
  const wsGlassGeo = trackGeo(new THREE.BoxGeometry(0.96, 0.76, 0.07));
  const grilleBarGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.82, 6));

  const headlightRigs: HeadlightRig[] = [];

  for (const end of [1, -1] as const) {
    const cabGroup = new THREE.Group();
    if (end === -1) cabGroup.rotation.y = Math.PI;
    bodyGroup.add(cabGroup);

    const noseAngle = Math.atan2(noseLowerZ - noseMidZ, noseBreakY - CHASSIS_DECK_Y);
    const noseFace = new THREE.Mesh(nosePanelGeo, end === 1 ? cabMat1 : cabMat2);
    noseFace.position.set(0, (noseBreakY + CHASSIS_DECK_Y) / 2, (noseLowerZ + noseMidZ) / 2 + 0.046);
    noseFace.rotation.x = -noseAngle;
    cabGroup.add(noseFace);

    // WAP-4 & WAG-7 chamfered nose cheek ribs & visor brow
    if (config.id === 'wap4' || config.id === 'wag7') {
      const visor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(config.bodyWidth - 0.12, 0.10, 0.24)),
        primaryPaintMat
      );
      visor.position.set(0, browY + 0.04, browZ + 0.10);
      cabGroup.add(visor);
    }

    const wsAngle = Math.atan2(noseMidZ - browZ, browY - noseBreakY);
    const wsCenterZ = (noseMidZ + browZ) / 2 + 0.03;
    const wsCenterY = (noseBreakY + browY) / 2 + 0.02;

    for (const side of [-1, 1] as const) {
      const wsGroup = new THREE.Group();
      wsGroup.position.set(side * 0.65, wsCenterY, wsCenterZ);
      wsGroup.rotation.x = -wsAngle;
      cabGroup.add(wsGroup);

      wsGroup.add(new THREE.Mesh(wsGasketGeo, mats.rubberGasket));
      const glass = new THREE.Mesh(wsGlassGeo, mats.windshieldGlass);
      glass.position.z = 0.008;
      wsGroup.add(glass);

      // Protective grilles on non-WAP-5 electrics (WAP-5 uses high-impact flush aero glass)
      if (config.id !== 'wap5') {
        for (let i = -3; i <= 3; i++) {
          const bar = new THREE.Mesh(grilleBarGeo, mats.grilleSteel);
          bar.position.set(i * 0.12, 0, 0.055);
          wsGroup.add(bar);
        }
      }
    }

    const hlRig = createHeadlightRig(
      cabGroup,
      end,
      noseBreakY - 0.22,
      noseMidZ + 0.04,
      noseBreakY - 0.22,
      0.98,
      mats,
      trackGeo
    );
    headlightRigs.push(hlRig);

    buildCouplerAndBufferBeam(
      cabGroup,
      config.bodyWidth,
      noseLowerZ + 0.08,
      true,
      mats,
      trackGeo
    );
  }

  // Roof Equipment + Dual Pantographs (single-arm for WAP-5/WAG-9; diamond for WAP-4/WAG-7)
  const roofHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.70, 0.20, config.bodyLength * 0.38)),
    mats.roofPaint
  );
  roofHousing.position.set(0, ROOF_CROWN_Y + 0.04, 0);
  roofHousing.castShadow = true;
  bodyGroup.add(roofHousing);

  // Cooling fans
  const fanRotors: THREE.Group[] = [];
  const shroudGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.48, 0.14, 18, 1, true));
  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.018, 0.10));
  for (const fz of [-2.1, 0, 2.1]) {
    const shroud = new THREE.Mesh(shroudGeo, mats.bogieCastSteel);
    shroud.position.set(0, ROOF_CROWN_Y + 0.18, fz);
    bodyGroup.add(shroud);

    const rotor = new THREE.Group();
    rotor.position.set(0, ROOF_CROWN_Y + 0.16, fz);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(bladeGeo, mats.chromeSteel);
      blade.rotation.y = (b * Math.PI) / 3;
      blade.rotation.x = 0.22;
      rotor.add(blade);
    }
    bodyGroup.add(rotor);
    fanRotors.push(rotor);
  }

  // High-voltage roof busbar & insulators
  const insGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 0.22, 12));
  const busPts: THREE.Vector3[] = [];
  const span = config.bodyLength * 0.34;
  for (const iz of [-span, -span * 0.5, 0, span * 0.5, span]) {
    const ins = new THREE.Mesh(insGeo, mats.porcelainInsulator);
    ins.position.set(0.55, ROOF_CROWN_Y + 0.20, iz);
    bodyGroup.add(ins);
    busPts.push(new THREE.Vector3(0.55, ROOF_CROWN_Y + 0.34, iz));
  }
  const busGeo = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(busPts), 24, 0.02, 8, false));
  bodyGroup.add(new THREE.Mesh(busGeo, mats.copperBusbar));

  // Twin Air Horns
  const hornGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.07, 0.32, 10));
  hornGeo.rotateX(Math.PI / 2);
  for (const end of [-1, 1] as const) {
    for (const hx of [-0.14, 0.14]) {
      const horn = new THREE.Mesh(hornGeo, mats.bogieCastSteel);
      horn.position.set(hx, ROOF_CROWN_Y + 0.08, end * (halfL - 1.55));
      if (end === -1) horn.rotation.y = Math.PI;
      bodyGroup.add(horn);
    }
  }

  const pantoStyle = config.id === 'wap4' || config.id === 'wag7' ? 'diamond' : 'single_arm';
  const pantoZ = config.bodyLength * 0.29;
  const frontPantoSet = buildArticulatedPantograph(
    bodyGroup,
    pantoZ,
    1,
    ROOF_CROWN_Y + 0.04,
    pantoStyle,
    mats,
    trackGeo
  );
  const rearPantoSet = buildArticulatedPantograph(
    bodyGroup,
    -pantoZ,
    -1,
    ROOF_CROWN_Y + 0.04,
    pantoStyle,
    mats,
    trackGeo
  );

  // Bogies & Underbody
  const bogieResult = buildFlexibleBogiesAndUnderbody(config, mats, trackGeo);
  group.add(bogieResult.group);

  const couplerExtent = halfL + 0.72;

  return {
    group,
    bodyGroup,
    lengthMeters: config.bodyLength,
    frontCouplerZ: couplerExtent,
    rearCouplerZ: -couplerExtent,
    wheelsets: bogieResult.wheelsets,
    setHeadlights: (on, dir) => applyHeadlightRigs(headlightRigs, on, dir),
    setPantographLift: (frontLift, rearLift) => {
      frontPantoSet(frontLift);
      rearPantoSet(rearLift);
    },
    updateFans: (dt, isRunning) => {
      const rate = isRunning ? 14 : 2.2;
      for (const r of fanRotors) r.rotation.y += dt * rate;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      headlightRigs.forEach((hl) => {
        hl.lampMat.dispose();
        hl.beamMat.dispose();
        hl.redMat.dispose();
        hl.whiteMat.dispose();
      });
    },
  };
}
