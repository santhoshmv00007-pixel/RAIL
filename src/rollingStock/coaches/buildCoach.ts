import * as THREE from 'three';
import {
  COACH_WHEEL_RADIUS,
  COACH_WIDTH,
  HALF_GAUGE,
  ICF_COACH_LENGTH,
  LHB_COACH_LENGTH,
  RAIL_TOP_Y,
} from '../../locomotive/constants';
import { LocomotiveMaterials } from '../../locomotive/materials';
import {
  CoachConfiguration,
  RollingStockAssembly,
  TrainFormationItem,
  WheelsetAssembly,
} from '../../types/simulation';
import { COACH_LIVERY_MAP, COACH_MAP, CoachLiveryStyle } from './coachCatalog';

function createCoachFlankTexture(
  coach: CoachConfiguration,
  item: TrainFormationItem,
  livery: CoachLiveryStyle,
  maxAnisotropy: number,
  mirrored = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (mirrored) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }

  // Base body shell paint
  ctx.fillStyle = livery.bodyColor;
  ctx.fillRect(0, 0, 1024, 256);

  // Window belt band
  ctx.fillStyle = livery.windowBandColor;
  ctx.fillRect(0, 56, 1024, 106);

  // Accent pinstripes above and below window belt
  ctx.fillStyle = livery.accentStripeColor;
  ctx.fillRect(0, 44, 1024, 12);
  ctx.fillRect(0, 162, 1024, 14);

  // Corrugated lower solebar skirt for LHB / darker sill for ICF
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 224, 1024, 32);

  // Indian Railways & Class Badge Stencils
  ctx.fillStyle = livery.textColor;
  ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.fillText(`INDIAN RAILWAYS · ${item.family}`, 340, 32);

  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(`${item.code}`, 96, 204);
  ctx.fillText(`${item.unitNumber}`, 815, 204);

  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(coach.name.toUpperCase(), 380, 203);

  // Subtle vertical panel seam lines
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  for (let x = 80; x < 1024; x += 116) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, 224);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildPassengerCoach(
  item: TrainFormationItem,
  mats: LocomotiveMaterials,
  maxAnisotropy: number,
  isLastVehicle = false
): RollingStockAssembly {
  const coachCfg = COACH_MAP[item.code as keyof typeof COACH_MAP] ?? COACH_MAP.B1;
  const livery = COACH_LIVERY_MAP[item.livery] ?? COACH_LIVERY_MAP.lhb_red;
  const isLhb = item.family === 'LHB';
  const lengthMeters = isLhb ? LHB_COACH_LENGTH : ICF_COACH_LENGTH;
  const halfL = lengthMeters / 2;
  const halfW = COACH_WIDTH / 2;

  const group = new THREE.Group();
  group.name = `Coach_${item.family}_${item.code}_${item.unitNumber}`;
  const bodyGroup = new THREE.Group();
  bodyGroup.name = `${item.code}_Body`;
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

  const flankTexL = trackTex(createCoachFlankTexture(coachCfg, item, livery, maxAnisotropy, false));
  const flankTexR = trackTex(createCoachFlankTexture(coachCfg, item, livery, maxAnisotropy, true));

  const bodyPaintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: livery.bodyColor,
      metalness: 0.14,
      roughness: 0.36,
      clearcoat: isLhb ? 0.65 : 0.38,
      clearcoatRoughness: 0.24,
    })
  );
  const roofPaintMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: livery.roofColor,
      metalness: 0.3,
      roughness: 0.54,
    })
  );
  const flankLeftMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: flankTexL,
      metalness: 0.12,
      roughness: 0.36,
      clearcoat: isLhb ? 0.6 : 0.35,
    })
  );
  const flankRightMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: flankTexR,
      metalness: 0.12,
      roughness: 0.36,
      clearcoat: isLhb ? 0.6 : 0.35,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: livery.accentStripeColor,
      metalness: 0.15,
      roughness: 0.42,
    })
  );

  // 1. Main Coach Body Shell
  const chassisBottomY = 1.08;
  const floorY = 1.32;
  const eaveY = isLhb ? 3.58 : 3.50;
  const roofCrownY = isLhb ? 3.98 : 3.92;
  const wallH = eaveY - floorY;

  const chassis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(COACH_WIDTH + 0.02, floorY - chassisBottomY, lengthMeters)),
    mats.underframeDark
  );
  chassis.position.set(0, (chassisBottomY + floorY) / 2, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  const coreBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(COACH_WIDTH - 0.04, wallH, lengthMeters - 0.06)),
    bodyPaintMat
  );
  coreBox.position.set(0, floorY + wallH / 2, 0);
  coreBox.castShadow = true;
  coreBox.receiveShadow = true;
  bodyGroup.add(coreBox);

  // LHB vs ICF Roof geometry
  if (coachCfg.code === 'VD') {
    // Vistadome: Split roof ends + large curved panoramic glass skylight along center 65%
    const domeLen = lengthMeters * 0.62;
    const endRoofLen = (lengthMeters - domeLen) / 2;
    const endRoofGeo = trackGeo(new THREE.CylinderGeometry(1.62, 1.62, endRoofLen, 14, 1, false, -Math.PI / 2, Math.PI));
    endRoofGeo.rotateX(Math.PI / 2);

    for (const end of [-1, 1]) {
      const er = new THREE.Mesh(endRoofGeo, roofPaintMat);
      er.scale.set(1.0, 0.27, 1.0);
      er.position.set(0, eaveY - 0.02, end * (halfL - endRoofLen / 2));
      bodyGroup.add(er);
    }

    const skylightGeo = trackGeo(new THREE.CylinderGeometry(1.52, 1.52, domeLen, 16, 1, false, -Math.PI * 0.44, Math.PI * 0.88));
    skylightGeo.rotateX(Math.PI / 2);
    const skylight = new THREE.Mesh(skylightGeo, mats.windshieldGlass);
    skylight.scale.set(1.0, 0.30, 1.0);
    skylight.position.set(0, eaveY - 0.01, 0);
    bodyGroup.add(skylight);

    // Structural skylight ribs
    const ribGeo = trackGeo(new THREE.TorusGeometry(1.54, 0.028, 6, 16, Math.PI * 0.88));
    for (let i = -4; i <= 4; i++) {
      const rib = new THREE.Mesh(ribGeo, mats.grilleSteel);
      rib.scale.set(1.0, 0.30, 1.0);
      rib.rotation.z = Math.PI * 0.06;
      rib.position.set(0, eaveY - 0.01, (i / 4.2) * (domeLen / 2));
      bodyGroup.add(rib);
    }
  } else {
    // Standard curved roof (LHB smoother & taller, ICF flatter with cylindrical roof cowl vents)
    const roofGeo = trackGeo(
      new THREE.CylinderGeometry(1.64, 1.64, lengthMeters - 0.08, isLhb ? 16 : 10, 1, false, -Math.PI / 2, Math.PI)
    );
    roofGeo.rotateX(Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, roofPaintMat);
    roof.scale.set(0.98, (roofCrownY - eaveY) / 1.62, 1.0);
    roof.position.set(0, eaveY - 0.02, 0);
    roof.castShadow = true;
    bodyGroup.add(roof);

    if (isLhb) {
      // Twin roof-mounted HVAC condenser pods for AC coaches
      if (['H1', 'A1', 'B1', 'CC', 'EC', 'PC'].includes(coachCfg.code)) {
        const hvacGeo = trackGeo(new THREE.BoxGeometry(1.62, 0.20, 2.65));
        for (const hz of [-halfL + 3.4, halfL - 3.4]) {
          const pod = new THREE.Mesh(hvacGeo, mats.roofPaint);
          pod.position.set(0, roofCrownY + 0.04, hz);
          pod.castShadow = true;
          bodyGroup.add(pod);
        }
      }
      // EOG Twin Diesel Exhaust Stacks + Cooling Louvers on roof
      if (coachCfg.code === 'EOG') {
        const stackGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 12));
        for (const ez of [-4.2, 4.2]) {
          const st = new THREE.Mesh(stackGeo, mats.grilleSteel);
          st.position.set(0, roofCrownY + 0.14, ez);
          bodyGroup.add(st);
        }
      }
    } else {
      // Classic ICF twin rows of cylindrical roof ventilator cowls
      const cowlGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 10));
      for (const sx of [-0.62, 0.62]) {
        for (let cz = -halfL + 2.6; cz <= halfL - 2.6; cz += 2.6) {
          const cowl = new THREE.Mesh(cowlGeo, mats.bogieCastSteel);
          cowl.position.set(sx, roofCrownY - 0.02, cz);
          bodyGroup.add(cowl);
        }
      }
    }
  }

  // 2. Side Flank Livery Panels (+X & -X)
  const flankGeo = trackGeo(new THREE.PlaneGeometry(lengthMeters - 0.24, wallH - 0.06));
  const rf = new THREE.Mesh(flankGeo, flankRightMat);
  rf.position.set(halfW + 0.004, floorY + wallH / 2, 0);
  rf.rotation.y = Math.PI / 2;
  bodyGroup.add(rf);

  const lf = new THREE.Mesh(flankGeo, flankLeftMat);
  lf.position.set(-(halfW + 0.004), floorY + wallH / 2, 0);
  lf.rotation.y = -Math.PI / 2;
  bodyGroup.add(lf);

  // 3. Doors, Windows, Security Bars & Class-specific Features
  const doorGeo = trackGeo(new THREE.BoxGeometry(0.04, 1.92, 0.84));
  const doorGlassGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.56, 0.36));

  const doorPositions =
    coachCfg.windowStyle === 'general_dense'
      ? [-halfL + 1.35, -halfL * 0.33, halfL * 0.33, halfL - 1.35]
      : [-halfL + 1.35, halfL - 1.35];

  for (const side of [-1, 1] as const) {
    const xPos = side * (halfW + 0.012);
    for (const dz of doorPositions) {
      const dFrame = new THREE.Mesh(doorGeo, accentMat);
      dFrame.position.set(xPos, floorY + 1.02, dz);
      bodyGroup.add(dFrame);

      const dGlass = new THREE.Mesh(doorGlassGeo, mats.windshieldGlass);
      dGlass.position.set(xPos + side * 0.01, floorY + 1.48, dz);
      bodyGroup.add(dGlass);
    }

    // Coach-type windows & grilles
    if (coachCfg.windowStyle === 'parcel_solid') {
      // VPU: Corrugated steel panels + twin wide double cargo doors in middle
      const cargoDoor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 1.95, 2.4)),
        mats.bogieCastSteel
      );
      cargoDoor.position.set(xPos, floorY + 1.05, 0);
      bodyGroup.add(cargoDoor);
    } else if (coachCfg.windowStyle === 'eog_louver') {
      // EOG: Large generator radiator grille bays
      const eogBayGeo = trackGeo(new THREE.BoxGeometry(0.06, 1.24, 3.2));
      for (const ez of [-4.6, 0, 4.6]) {
        const bay = new THREE.Mesh(eogBayGeo, mats.grilleSteel);
        bay.position.set(xPos, 2.52, ez);
        bodyGroup.add(bay);
      }
    } else if (coachCfg.windowStyle === 'luggage_slr') {
      // SLR: Sliding luggage bay doors on half + guard/passenger barred windows on other half
      const cargoDoor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 1.85, 2.2)),
        mats.bogieCastSteel
      );
      cargoDoor.position.set(xPos, floorY + 1.02, -halfL * 0.35);
      bodyGroup.add(cargoDoor);

      const winGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.72, 1.15));
      for (const wz of [halfL * 0.16, halfL * 0.42, halfL * 0.68]) {
        const w = new THREE.Mesh(winGeo, mats.windshieldGlass);
        w.position.set(xPos, 2.58, wz);
        bodyGroup.add(w);
      }
    } else {
      // Passenger & Vistadome & Pantry windows
      const count = coachCfg.windowCount;
      const span = lengthMeters - 4.4;
      const isPanoramic = coachCfg.windowStyle === 'chair_panoramic' || coachCfg.windowStyle === 'vistadome_glass';
      const winW = isPanoramic ? 1.52 : coachCfg.windowStyle === 'general_dense' ? 1.05 : 1.24;
      const winH = coachCfg.windowStyle === 'vistadome_glass' ? 1.04 : 0.78;
      const winGeo = trackGeo(new THREE.BoxGeometry(0.045, winH, winW));
      const frameGeo = trackGeo(new THREE.BoxGeometry(0.035, winH + 0.08, winW + 0.08));
      const barGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, winW - 0.04, 6));
      barGeo.rotateX(Math.PI / 2);

      for (let i = 0; i < count; i++) {
        const wz = -span / 2 + ((i + 0.5) / count) * span;
        // Skip overlap if near middle doors of GS coach
        if (coachCfg.windowStyle === 'general_dense' && Math.abs(Math.abs(wz) - halfL * 0.33) < 1.15) {
          continue;
        }
        if (!isLhb) {
          // Protruding aluminum window frames typical of ICF coaches
          const wf = new THREE.Mesh(frameGeo, mats.chromeSteel);
          wf.position.set(xPos - side * 0.004, 2.58, wz);
          bodyGroup.add(wf);
        }
        const wg = new THREE.Mesh(winGeo, mats.windshieldGlass);
        wg.position.set(xPos + side * 0.006, 2.58, wz);
        bodyGroup.add(wg);

        // Horizontal security bars on non-AC Sleeper & General coaches
        if (coachCfg.windowStyle === 'sleeper_barred' || coachCfg.windowStyle === 'general_dense') {
          for (const by of [-0.18, 0, 0.18]) {
            const bar = new THREE.Mesh(barGeo, mats.chromeSteel);
            bar.position.set(xPos + side * 0.025, 2.58 + by, wz);
            bodyGroup.add(bar);
          }
        }
      }
    }
  }

  // End Walls, Vestibule Faceplates, Side Buffers (ICF) & CBC Couplers
  const endWallGeo = trackGeo(new THREE.BoxGeometry(COACH_WIDTH - 0.12, wallH - 0.1, 0.14));
  const vestibuleFrameGeo = trackGeo(new THREE.BoxGeometry(1.22, 2.22, 0.24));
  const couplerHeadGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.22, 0.42));

  for (const end of [1, -1] as const) {
    const ez = end * (halfL - 0.05);
    const ew = new THREE.Mesh(endWallGeo, bodyPaintMat);
    ew.position.set(0, floorY + wallH / 2, ez);
    bodyGroup.add(ew);

    // Vistadome Rear Observation Lounge Panoramic Window on -Z end
    if (coachCfg.code === 'VD' && end === -1) {
      const obsWin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.25, 1.36, 0.18)),
        mats.windshieldGlass
      );
      obsWin.position.set(0, 2.56, ez - 0.02);
      bodyGroup.add(obsWin);
    } else {
      const vest = new THREE.Mesh(vestibuleFrameGeo, mats.rubberGasket);
      vest.position.set(0, 2.52, end * (halfL + 0.06));
      bodyGroup.add(vest);
    }

    // Coupler & ICF Side Buffers
    const cpl = new THREE.Mesh(couplerHeadGeo, mats.bogieCastSteel);
    cpl.position.set(0, 1.15, end * (halfL + 0.24));
    bodyGroup.add(cpl);

    if (!isLhb) {
      const bufGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10));
      bufGeo.rotateX(Math.PI / 2);
      for (const bx of [-0.94, 0.94]) {
        const buf = new THREE.Mesh(bufGeo, mats.bogieCastSteel);
        buf.position.set(bx, 1.18, end * (halfL + 0.18));
        bodyGroup.add(buf);
      }
    }

    // Last-coach red tail-lamp + yellow/red "X" end-of-train marker on -Z end
    if (end === -1 && isLastVehicle) {
      const tailLamp = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.22, 0.08)),
        mats.markerRed
      );
      tailLamp.position.set(0.95, 2.24, ez - 0.08);
      bodyGroup.add(tailLamp);

      const xBarGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.11, 0.04));
      for (const rot of [Math.PI / 4, -Math.PI / 4]) {
        const xb = new THREE.Mesh(xBarGeo, accentMat);
        xb.position.set(0, 2.15, ez - 0.18);
        xb.rotation.z = rot;
        bodyGroup.add(xb);
      }
    }
  }

  // Underbody AC Battery / Water / Brake Tanks
  const underBoxGeo = trackGeo(new THREE.BoxGeometry(1.65, 0.40, 2.2));
  for (const uz of [-2.2, 2.2]) {
    const ub = new THREE.Mesh(underBoxGeo, mats.underframeDark);
    ub.position.set(0, chassisBottomY - 0.18, uz);
    bodyGroup.add(ub);
  }

  // 4. Two Four-Wheel Bogies (FIAT LHB vs Swing-Link ICF)
  const wheelsets: WheelsetAssembly[] = [];
  const wheelR = COACH_WHEEL_RADIUS;
  const axleY = RAIL_TOP_Y + wheelR; // 0.968m
  const bogieCenterZ = isLhb ? 7.45 : 6.75;
  const axleOffsets = isLhb ? [-1.28, 1.28] : [-1.44, 1.44];

  const wheelProfile = [
    new THREE.Vector2(0.07, -0.055),
    new THREE.Vector2(0.16, -0.055),
    new THREE.Vector2(0.38, -0.032),
    new THREE.Vector2(wheelR + 0.028, -0.055),
    new THREE.Vector2(wheelR + 0.028, -0.036),
    new THREE.Vector2(wheelR, -0.026),
    new THREE.Vector2(wheelR - 0.006, 0.055),
    new THREE.Vector2(0.38, 0.032),
    new THREE.Vector2(0.16, 0.055),
    new THREE.Vector2(0.07, 0.055),
  ];
  const wheelGeo = trackGeo(new THREE.LatheGeometry(wheelProfile, 22));
  wheelGeo.rotateZ(Math.PI / 2);
  const discGeo = trackGeo(new THREE.CylinderGeometry(wheelR - 0.07, wheelR - 0.07, 0.06, 18));
  discGeo.rotateZ(Math.PI / 2);
  const axleGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 1.96, 12));
  axleGeo.rotateZ(Math.PI / 2);
  const sideFrameGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.24, isLhb ? 3.25 : 3.55));
  const bolsterGeo = trackGeo(new THREE.BoxGeometry(2.14, 0.22, 0.72));
  const springGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10));

  for (const bz of [bogieCenterZ, -bogieCenterZ]) {
    const bogie = new THREE.Group();
    bogie.position.set(0, 0, bz);
    group.add(bogie);

    for (const az of axleOffsets) {
      const ws = new THREE.Group();
      ws.position.set(0, axleY, az);
      bogie.add(ws);
      wheelsets.push({ group: ws, radius: wheelR });

      ws.add(new THREE.Mesh(axleGeo, mats.wheelHub));
      for (const side of [-1, 1] as const) {
        const w = new THREE.Mesh(wheelGeo, mats.wheelTread);
        w.position.x = side * HALF_GAUGE;
        if (side === 1) w.rotation.y = Math.PI;
        w.castShadow = true;
        ws.add(w);

        const d = new THREE.Mesh(discGeo, mats.wheelHub);
        d.position.x = side * HALF_GAUGE;
        ws.add(d);
      }
    }

    for (const side of [-1, 1]) {
      const sf = new THREE.Mesh(sideFrameGeo, mats.bogieCastSteel);
      sf.position.set(side * 1.06, axleY + 0.16, 0);
      bogie.add(sf);

      const sp = new THREE.Mesh(springGeo, isLhb ? mats.pantoRed : mats.bogieCastSteel);
      sp.position.set(side * 1.04, axleY + 0.22, 0);
      bogie.add(sp);
    }

    const bol = new THREE.Mesh(bolsterGeo, mats.underframeDark);
    bol.position.set(0, chassisBottomY - 0.02, 0);
    bogie.add(bol);
  }

  return {
    group,
    bodyGroup,
    lengthMeters,
    frontCouplerZ: halfL + 0.36,
    rearCouplerZ: -(halfL + 0.36),
    wheelsets,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
