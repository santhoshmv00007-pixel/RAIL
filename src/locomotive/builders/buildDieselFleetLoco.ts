import * as THREE from 'three';
import { CHASSIS_BOTTOM_Y, CHASSIS_DECK_Y } from '../constants';
import { LocomotiveMaterials } from '../materials';
import { LocomotiveConfiguration, RollingStockAssembly } from '../../types/simulation';
import { createFleetCabFrontTexture, createFleetSideTexture } from './fleetTextures';
import {
  applyHeadlightRigs,
  buildCouplerAndBufferBeam,
  buildFlexibleBogiesAndUnderbody,
  createHeadlightRig,
  HeadlightRig,
} from './locoShared';

export function buildDieselFleetLocomotive(
  config: LocomotiveConfiguration,
  mats: LocomotiveMaterials,
  maxAnisotropy: number
): RollingStockAssembly {
  const group = new THREE.Group();
  group.name = `Loco_${config.model}`;
  const bodyGroup = new THREE.Group();
  bodyGroup.name = `${config.model}_DieselSuperstructure`;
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

  const primaryMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: config.primaryColor,
      metalness: 0.16,
      roughness: 0.40,
      clearcoat: 0.55,
      clearcoatRoughness: 0.26,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: config.accentColor,
      metalness: 0.18,
      roughness: 0.42,
      clearcoat: 0.5,
    })
  );
  const bandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: config.bandColor,
      metalness: 0.14,
      roughness: 0.45,
    })
  );
  const sideLeftMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: sideTexL,
      metalness: 0.15,
      roughness: 0.38,
      clearcoat: 0.55,
    })
  );
  const sideRightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: sideTexR,
      metalness: 0.15,
      roughness: 0.38,
      clearcoat: 0.55,
    })
  );
  const cabMat1 = trackMat(
    new THREE.MeshPhysicalMaterial({ map: cabTex1, metalness: 0.15, roughness: 0.38, clearcoat: 0.55 })
  );
  const cabMat2 = trackMat(
    new THREE.MeshPhysicalMaterial({ map: cabTex2, metalness: 0.15, roughness: 0.38, clearcoat: 0.55 })
  );

  // Main Frame Deck (continuous heavy steel chassis sill for all diesels)
  const chassisH = CHASSIS_DECK_Y - CHASSIS_BOTTOM_Y;
  const frameMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(config.bodyWidth + 0.04, chassisH, config.bodyLength + 0.14)),
    mats.underframeDark
  );
  frameMesh.position.set(0, CHASSIS_BOTTOM_Y + chassisH / 2, 0);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  bodyGroup.add(frameMesh);

  // Side frame accent trim band
  const trimBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(config.bodyWidth + 0.06, 0.08, config.bodyLength + 0.02)),
    bandMat
  );
  trimBand.position.set(0, CHASSIS_DECK_Y - 0.04, 0);
  bodyGroup.add(trimBand);

  const fanRotors: THREE.Group[] = [];
  const headlightRigs: HeadlightRig[] = [];

  const addRadiatorFans = (zs: number[], yPos: number, radius = 0.52) => {
    const shroudGeo = trackGeo(new THREE.CylinderGeometry(radius, radius + 0.04, 0.14, 18, 1, true));
    const bladeGeo = trackGeo(new THREE.BoxGeometry(radius * 1.68, 0.02, 0.11));
    for (const fz of zs) {
      const shroud = new THREE.Mesh(shroudGeo, mats.bogieCastSteel);
      shroud.position.set(0, yPos + 0.07, fz);
      shroud.castShadow = true;
      bodyGroup.add(shroud);

      const rotor = new THREE.Group();
      rotor.position.set(0, yPos + 0.06, fz);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(bladeGeo, mats.chromeSteel);
        blade.rotation.y = (b * Math.PI) / 4;
        blade.rotation.x = 0.24;
        rotor.add(blade);
      }
      bodyGroup.add(rotor);
      fanRotors.push(rotor);
    }
  };

  const addExhaustStack = (posZ: number, topY: number, radius = 0.22) => {
    const stack = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius, radius * 1.15, 0.36, 14)),
      mats.grilleSteel
    );
    stack.position.set(0, topY + 0.14, posZ);
    stack.castShadow = true;
    bodyGroup.add(stack);

    const rim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(radius, 0.024, 8, 16)),
      mats.bogieCastSteel
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, topY + 0.31, posZ);
    bodyGroup.add(rim);
  };

  const addSideWalkwayHandrails = (startZ: number, endZ: number, handrailX: number) => {
    const len = Math.abs(endZ - startZ);
    const midZ = (startZ + endZ) / 2;
    const topRailGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, len, 8));
    topRailGeo.rotateX(Math.PI / 2);
    const stanchionGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.96, 6));

    for (const side of [-1, 1] as const) {
      const rx = side * handrailX;
      for (const ry of [CHASSIS_DECK_Y + 0.94, CHASSIS_DECK_Y + 0.52]) {
        const rail = new THREE.Mesh(topRailGeo, mats.chromeSteel);
        rail.position.set(rx, ry, midZ);
        bodyGroup.add(rail);
      }
      const steps = Math.max(4, Math.floor(len / 1.55));
      for (let i = 0; i <= steps; i++) {
        const sz = THREE.MathUtils.lerp(startZ, endZ, i / steps);
        const post = new THREE.Mesh(stanchionGeo, mats.chromeSteel);
        post.position.set(rx, CHASSIS_DECK_Y + 0.48, sz);
        bodyGroup.add(post);
      }
    }
  };

  if (config.id === 'wdp4d') {
    // WDP-4D: Dual-cab EMD streamlined passenger diesel (cabs at both ends + raised prime-mover hood)
    const cabDepth = 2.85;
    const hoodLen = config.bodyLength - cabDepth * 2;
    const cabShape = new THREE.Shape();
    cabShape.moveTo(0, CHASSIS_DECK_Y);
    cabShape.lineTo(cabDepth, CHASSIS_DECK_Y);
    cabShape.lineTo(cabDepth - 0.14, 2.74);
    cabShape.lineTo(cabDepth - 0.62, 3.74);
    cabShape.lineTo(0, 3.96);
    cabShape.closePath();

    const cabGeo = trackGeo(
      new THREE.ExtrudeGeometry(cabShape, {
        depth: config.bodyWidth - 0.08,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      })
    );
    cabGeo.translate(0, 0, -(config.bodyWidth - 0.08) / 2);
    cabGeo.rotateY(-Math.PI / 2);

    for (const end of [1, -1] as const) {
      const cabWrap = new THREE.Group();
      if (end === -1) cabWrap.rotation.y = Math.PI;
      cabWrap.position.z = end * (halfL - cabDepth);
      bodyGroup.add(cabWrap);

      const cabMesh = new THREE.Mesh(cabGeo, primaryMat);
      cabMesh.castShadow = true;
      cabMesh.receiveShadow = true;
      cabWrap.add(cabMesh);

      // Nose plate
      const nosePlate = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(config.bodyWidth - 0.18, 1.12)),
        end === 1 ? cabMat1 : cabMat2
      );
      nosePlate.position.set(0, 2.12, cabDepth - 0.02);
      nosePlate.rotation.x = -0.10;
      cabWrap.add(nosePlate);

      // Twin angled windshields
      for (const side of [-1, 1] as const) {
        const ws = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.06, 0.80, 0.06)),
          mats.windshieldGlass
        );
        ws.position.set(side * 0.64, 3.24, cabDepth - 0.36);
        ws.rotation.x = -0.44;
        cabWrap.add(ws);

        const cabWin = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.05, 0.64, 0.86)),
          mats.windshieldGlass
        );
        cabWin.position.set(side * (halfW - 0.01), 3.16, cabDepth - 1.55);
        cabWrap.add(cabWin);
      }

      const hl = createHeadlightRig(
        cabWrap,
        end,
        2.52,
        cabDepth - 0.06,
        2.52,
        0.96,
        mats,
        trackGeo
      );
      headlightRigs.push(hl);

      buildCouplerAndBufferBeam(cabWrap, config.bodyWidth, cabDepth + 0.08, true, mats, trackGeo);
    }

    // Central prime-mover hood (slightly narrower than cab for EMD side catwalk)
    const hoodW = 2.66;
    const hoodH = 2.48;
    const hood = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hoodW, hoodH, hoodLen + 0.12)),
      primaryMat
    );
    hood.position.set(0, CHASSIS_DECK_Y + hoodH / 2, 0);
    hood.castShadow = true;
    hood.receiveShadow = true;
    bodyGroup.add(hood);

    // Side livery flanks & EMD radiator louver bays
    const flankGeo = trackGeo(new THREE.PlaneGeometry(hoodLen, hoodH - 0.14));
    const rf = new THREE.Mesh(flankGeo, sideRightMat);
    rf.position.set(hoodW / 2 + 0.005, CHASSIS_DECK_Y + hoodH / 2, 0);
    rf.rotation.y = Math.PI / 2;
    bodyGroup.add(rf);

    const lf = new THREE.Mesh(flankGeo, sideLeftMat);
    lf.position.set(-(hoodW / 2 + 0.005), CHASSIS_DECK_Y + hoodH / 2, 0);
    lf.rotation.y = -Math.PI / 2;
    bodyGroup.add(lf);

    const radGrilleGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.82, 2.5));
    for (const side of [-1, 1]) {
      for (const rz of [-3.2, 3.2]) {
        const g = new THREE.Mesh(radGrilleGeo, mats.grilleSteel);
        g.position.set(side * (hoodW / 2 + 0.02), 3.45, rz);
        bodyGroup.add(g);
      }
    }

    // Top radiator roof deck + 3 large diesel fans + exhaust stack
    const roofTopY = CHASSIS_DECK_Y + hoodH;
    const radDeck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.38, 0.18, 7.8)),
      accentMat
    );
    radDeck.position.set(0, roofTopY + 0.06, 0);
    bodyGroup.add(radDeck);
    addRadiatorFans([-2.8, 0, 2.8], roofTopY + 0.12, 0.56);
    addExhaustStack(1.3, roofTopY + 0.12, 0.24);
    addSideWalkwayHandrails(-(halfL - cabDepth), halfL - cabDepth, halfW - 0.08);
  } else if (config.id === 'wdm3a') {
    // WDM-3A: Classic ALCO Hood-Unit (short hood +Z, elevated full-width cab, long engine hood -Z)
    const shortHoodLen = 2.65;
    const cabLen = 2.45;
    const longHoodLen = config.bodyLength - shortHoodLen - cabLen - 0.8;

    const cabStartZ = halfL - shortHoodLen - 0.4;
    const cabCenterZ = cabStartZ - cabLen / 2;
    const longHoodCenterZ = cabStartZ - cabLen - longHoodLen / 2;
    const shortHoodCenterZ = halfL - shortHoodLen / 2 - 0.25;

    // 1. Short Front Hood (+Z)
    const hoodW = 1.98;
    const shortHoodH = 1.62;
    const shortHood = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hoodW, shortHoodH, shortHoodLen)),
      primaryMat
    );
    shortHood.position.set(0, CHASSIS_DECK_Y + shortHoodH / 2, shortHoodCenterZ);
    shortHood.castShadow = true;
    bodyGroup.add(shortHood);

    // Nose plate on short hood
    const noseFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(hoodW - 0.1, shortHoodH - 0.12)),
      cabMat1
    );
    noseFace.position.set(0, CHASSIS_DECK_Y + shortHoodH / 2, shortHoodCenterZ + shortHoodLen / 2 + 0.008);
    bodyGroup.add(noseFace);

    // 2. Full-Width Operator Cab
    const cabW = config.bodyWidth - 0.08;
    const cabH = 2.44;
    const cabBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cabW, cabH, cabLen)),
      primaryMat
    );
    cabBody.position.set(0, CHASSIS_DECK_Y + cabH / 2, cabCenterZ);
    cabBody.castShadow = true;
    bodyGroup.add(cabBody);

    // Cab roof visor overhang
    const cabRoof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cabW + 0.08, 0.14, cabLen + 0.36)),
      accentMat
    );
    cabRoof.position.set(0, CHASSIS_DECK_Y + cabH + 0.04, cabCenterZ);
    bodyGroup.add(cabRoof);

    // Cab front (+Z) & rear (-Z) windshields above hoods + side cab windows
    for (const side of [-1, 1]) {
      const fws = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.84, 0.62, 0.05)),
        mats.windshieldGlass
      );
      fws.position.set(side * 0.72, 3.55, cabCenterZ + cabLen / 2 + 0.01);
      bodyGroup.add(fws);

      const rws = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, 0.54, 0.05)),
        mats.windshieldGlass
      );
      rws.position.set(side * 0.76, 3.55, cabCenterZ - cabLen / 2 - 0.01);
      bodyGroup.add(rws);

      const sideWin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.05, 0.64, 1.15)),
        mats.windshieldGlass
      );
      sideWin.position.set(side * (cabW / 2 + 0.01), 3.36, cabCenterZ);
      bodyGroup.add(sideWin);
    }

    // 3. Long Narrow Engine Hood (-Z) with crimson belt + side walkways & handrails
    const longHoodH = 2.08;
    const longHood = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hoodW, longHoodH, longHoodLen)),
      primaryMat
    );
    longHood.position.set(0, CHASSIS_DECK_Y + longHoodH / 2, longHoodCenterZ);
    longHood.castShadow = true;
    bodyGroup.add(longHood);

    // Livery flanks on long hood
    const lhFlankGeo = trackGeo(new THREE.PlaneGeometry(longHoodLen - 0.1, longHoodH - 0.14));
    const lhRight = new THREE.Mesh(lhFlankGeo, sideRightMat);
    lhRight.position.set(hoodW / 2 + 0.006, CHASSIS_DECK_Y + longHoodH / 2, longHoodCenterZ);
    lhRight.rotation.y = Math.PI / 2;
    bodyGroup.add(lhRight);

    const lhLeft = new THREE.Mesh(lhFlankGeo, sideLeftMat);
    lhLeft.position.set(-(hoodW / 2 + 0.006), CHASSIS_DECK_Y + longHoodH / 2, longHoodCenterZ);
    lhLeft.rotation.y = -Math.PI / 2;
    bodyGroup.add(lhLeft);

    // Rear nose plate on long hood
    const rearNose = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(hoodW - 0.12, longHoodH - 0.2)),
      cabMat2
    );
    rearNose.position.set(0, CHASSIS_DECK_Y + longHoodH / 2, longHoodCenterZ - longHoodLen / 2 - 0.008);
    rearNose.rotation.y = Math.PI;
    bodyGroup.add(rearNose);

    // Rear radiator grilles, single large ALCO roof fan, and tall exhaust stack
    const rearGrilleGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.92, 2.2));
    for (const side of [-1, 1]) {
      const rg = new THREE.Mesh(rearGrilleGeo, mats.grilleSteel);
      rg.position.set(side * (hoodW / 2 + 0.02), CHASSIS_DECK_Y + 1.48, longHoodCenterZ - longHoodLen / 2 + 1.6);
      bodyGroup.add(rg);
    }
    addRadiatorFans([longHoodCenterZ - longHoodLen / 2 + 1.6], CHASSIS_DECK_Y + longHoodH, 0.62);
    addExhaustStack(longHoodCenterZ + 1.8, CHASSIS_DECK_Y + longHoodH, 0.22);

    // Full external catwalk handrails along both long hood & short hood
    addSideWalkwayHandrails(longHoodCenterZ - longHoodLen / 2, cabCenterZ - cabLen / 2, halfW - 0.08);
    addSideWalkwayHandrails(cabCenterZ + cabLen / 2, shortHoodCenterZ + shortHoodLen / 2, halfW - 0.08);

    // Headlights at short hood nose (+Z) and long hood rear (-Z)
    const frontHl = createHeadlightRig(
      bodyGroup,
      1,
      CHASSIS_DECK_Y + shortHoodH - 0.28,
      shortHoodCenterZ + shortHoodLen / 2 + 0.02,
      CHASSIS_DECK_Y + 0.6,
      0.72,
      mats,
      trackGeo
    );
    headlightRigs.push(frontHl);

    const rearWrap = new THREE.Group();
    rearWrap.rotation.y = Math.PI;
    bodyGroup.add(rearWrap);
    const rearHl = createHeadlightRig(
      rearWrap,
      -1,
      CHASSIS_DECK_Y + longHoodH - 0.34,
      -(longHoodCenterZ - longHoodLen / 2) + 0.02,
      CHASSIS_DECK_Y + 0.6,
      0.72,
      mats,
      trackGeo
    );
    headlightRigs.push(rearHl);

    for (const end of [1, -1] as const) {
      const endWrap = new THREE.Group();
      if (end === -1) endWrap.rotation.y = Math.PI;
      bodyGroup.add(endWrap);
      buildCouplerAndBufferBeam(endWrap, config.bodyWidth, halfL + 0.08, true, mats, trackGeo);
    }
  } else {
    // WDG-4: Single wide EMD safety cab at +Z, narrow freight hood, flared bat-wing rear radiators
    const cabDepth = 3.35;
    const longHoodLen = config.bodyLength - cabDepth - 0.5;
    const cabStartZ = halfL - cabDepth;

    const cabShape = new THREE.Shape();
    cabShape.moveTo(0, CHASSIS_DECK_Y);
    cabShape.lineTo(cabDepth, CHASSIS_DECK_Y);
    cabShape.lineTo(cabDepth - 0.16, 2.74);
    cabShape.lineTo(cabDepth - 0.68, 3.74);
    cabShape.lineTo(0, 3.96);
    cabShape.closePath();

    const cabGeo = trackGeo(
      new THREE.ExtrudeGeometry(cabShape, {
        depth: config.bodyWidth - 0.08,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      })
    );
    cabGeo.translate(0, 0, -(config.bodyWidth - 0.08) / 2);
    cabGeo.rotateY(-Math.PI / 2);

    const cabWrap = new THREE.Group();
    cabWrap.position.z = cabStartZ;
    bodyGroup.add(cabWrap);

    const cabMesh = new THREE.Mesh(cabGeo, primaryMat);
    cabMesh.castShadow = true;
    cabWrap.add(cabMesh);

    const frontNose = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(config.bodyWidth - 0.18, 1.12)),
      cabMat1
    );
    frontNose.position.set(0, 2.12, cabDepth - 0.02);
    frontNose.rotation.x = -0.10;
    cabWrap.add(frontNose);

    for (const side of [-1, 1]) {
      const ws = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.06, 0.78, 0.06)),
        mats.windshieldGlass
      );
      ws.position.set(side * 0.64, 3.24, cabDepth - 0.40);
      ws.rotation.x = -0.44;
      cabWrap.add(ws);

      const cw = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.05, 0.66, 0.90)),
        mats.windshieldGlass
      );
      cw.position.set(side * (halfW - 0.01), 3.16, cabDepth - 1.75);
      cabWrap.add(cw);
    }

    headlightRigs.push(
      createHeadlightRig(cabWrap, 1, 2.52, cabDepth - 0.06, 2.52, 0.96, mats, trackGeo)
    );
    buildCouplerAndBufferBeam(cabWrap, config.bodyWidth, cabDepth + 0.08, true, mats, trackGeo);

    // Narrow long freight hood extending toward -Z
    const hoodW = 2.18;
    const hoodH = 2.38;
    const hoodCenterZ = cabStartZ - longHoodLen / 2;
    const longHood = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hoodW, hoodH, longHoodLen)),
      primaryMat
    );
    longHood.position.set(0, CHASSIS_DECK_Y + hoodH / 2, hoodCenterZ);
    longHood.castShadow = true;
    bodyGroup.add(longHood);

    // Side livery flanks
    const fGeo = trackGeo(new THREE.PlaneGeometry(longHoodLen - 0.2, hoodH - 0.12));
    const rf = new THREE.Mesh(fGeo, sideRightMat);
    rf.position.set(hoodW / 2 + 0.006, CHASSIS_DECK_Y + hoodH / 2, hoodCenterZ);
    rf.rotation.y = Math.PI / 2;
    bodyGroup.add(rf);

    const lf = new THREE.Mesh(fGeo, sideLeftMat);
    lf.position.set(-(hoodW / 2 + 0.006), CHASSIS_DECK_Y + hoodH / 2, hoodCenterZ);
    lf.rotation.y = -Math.PI / 2;
    bodyGroup.add(lf);

    // Signature WDG-4 flared "bat-wing" rear radiator wings
    const wingLen = 4.95;
    const wingZ = -(halfL - wingLen / 2 - 0.45);
    const wingTopY = CHASSIS_DECK_Y + hoodH;
    const wingMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.96, 0.68, wingLen)),
      accentMat
    );
    wingMesh.position.set(0, wingTopY - 0.22, wingZ);
    wingMesh.castShadow = true;
    bodyGroup.add(wingMesh);

    const radGrilleGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.56, wingLen - 0.4));
    for (const side of [-1, 1]) {
      const rg = new THREE.Mesh(radGrilleGeo, mats.grilleSteel);
      rg.position.set(side * 1.49, wingTopY - 0.22, wingZ);
      bodyGroup.add(rg);
    }

    addRadiatorFans([wingZ - 1.35, wingZ + 1.35], wingTopY + 0.10, 0.60);
    addExhaustStack(hoodCenterZ + 1.8, CHASSIS_DECK_Y + hoodH, 0.24);
    addSideWalkwayHandrails(-halfL + 0.35, cabStartZ, halfW - 0.08);

    // Rear plate, headlight & coupler
    const rearWrap = new THREE.Group();
    rearWrap.rotation.y = Math.PI;
    bodyGroup.add(rearWrap);

    const rearPlate = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(hoodW - 0.14, hoodH - 0.24)),
      cabMat2
    );
    rearPlate.position.set(0, CHASSIS_DECK_Y + hoodH / 2, halfL - 0.48);
    rearWrap.add(rearPlate);

    headlightRigs.push(
      createHeadlightRig(rearWrap, -1, 3.25, halfL - 0.44, 2.35, 0.78, mats, trackGeo)
    );
    buildCouplerAndBufferBeam(rearWrap, config.bodyWidth, halfL + 0.08, true, mats, trackGeo);
  }

  // Bogies & Diesel Fuel Tank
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
    // Diesels have NO pantographs — explicit no-op
    setPantographLift: () => {},
    updateFans: (dt, isRunning) => {
      const rate = isRunning ? 15 : 3.0;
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
