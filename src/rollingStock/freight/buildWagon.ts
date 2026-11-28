import * as THREE from 'three';
import { HALF_GAUGE, RAIL_TOP_Y } from '../../locomotive/constants';
import { LocomotiveMaterials } from '../../locomotive/materials';
import {
  RollingStockAssembly,
  TrainFormationItem,
  WagonTypeCode,
  WheelsetAssembly,
} from '../../types/simulation';
import { WAGON_MAP } from './wagonCatalog';

function createWagonStencilTexture(
  code: WagonTypeCode,
  unitNumber: string,
  primaryColor: string,
  accentColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 96, 512, 32);

  ctx.fillStyle = accentColor;
  ctx.fillRect(16, 20, 12, 68);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px "Barlow Condensed", sans-serif';
  ctx.fillText(`IR · ${code}`, 42, 54);
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(unitNumber, 42, 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildFreightWagon(
  item: TrainFormationItem,
  mats: LocomotiveMaterials,
  maxAnisotropy: number,
  isLastVehicle = false
): RollingStockAssembly {
  const cfg = WAGON_MAP[item.code as WagonTypeCode] ?? WAGON_MAP.BOXN;
  const lengthMeters = cfg.lengthMeters;
  const halfL = lengthMeters / 2;
  const wagonWidth = 3.04;
  const halfW = wagonWidth / 2;

  const group = new THREE.Group();
  group.name = `Wagon_${cfg.code}_${item.unitNumber}`;
  const bodyGroup = new THREE.Group();
  bodyGroup.name = `${cfg.code}_Body`;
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

  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cfg.primaryColor,
      metalness: 0.28,
      roughness: 0.65,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: cfg.accentColor,
      metalness: 0.25,
      roughness: 0.55,
    })
  );
  const stencilTex = trackTex(
    createWagonStencilTexture(cfg.code, item.unitNumber, cfg.primaryColor, cfg.accentColor, maxAnisotropy)
  );
  const stencilMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: stencilTex,
      metalness: 0.24,
      roughness: 0.62,
    })
  );

  // Shared underframe deck sill
  const chassisBottomY = 1.05;
  const deckTopY = 1.24;
  const deck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wagonWidth, deckTopY - chassisBottomY, lengthMeters)),
    mats.underframeDark
  );
  deck.position.set(0, (chassisBottomY + deckTopY) / 2, 0);
  deck.castShadow = true;
  bodyGroup.add(deck);

  if (cfg.code === 'BOXN') {
    // Open high-sided coal/ore gondola with external stanchion ribs and coal load
    const wallH = 1.92;
    const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.10, wallH, lengthMeters - 0.1));
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(sideWallGeo, primaryMat);
      sw.position.set(side * (halfW - 0.06), deckTopY + wallH / 2, 0);
      sw.castShadow = true;
      bodyGroup.add(sw);

      // External vertical side ribs
      const ribGeo = trackGeo(new THREE.BoxGeometry(0.06, wallH, 0.12));
      for (let rz = -halfL + 0.8; rz <= halfL - 0.8; rz += 1.25) {
        const rib = new THREE.Mesh(ribGeo, mats.underframeDark);
        rib.position.set(side * (halfW + 0.01), deckTopY + wallH / 2, rz);
        bodyGroup.add(rib);
      }

      const stencil = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(3.2, 0.82)),
        stencilMat
      );
      stencil.position.set(side * (halfW + 0.045), deckTopY + 0.72, 0);
      stencil.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
      bodyGroup.add(stencil);
    }

    const endWallGeo = trackGeo(new THREE.BoxGeometry(wagonWidth - 0.12, wallH, 0.10));
    for (const end of [-1, 1]) {
      const ew = new THREE.Mesh(endWallGeo, primaryMat);
      ew.position.set(0, deckTopY + wallH / 2, end * (halfL - 0.08));
      bodyGroup.add(ew);
    }

    // Heaped coal/ore cargo mound inside open gondola
    const coalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.95, metalness: 0.08 })
    );
    const cargo = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wagonWidth - 0.24, wallH * 0.76, lengthMeters - 0.34)),
      coalMat
    );
    cargo.position.set(0, deckTopY + wallH * 0.42, 0);
    bodyGroup.add(cargo);
  } else if (cfg.code === 'BCN') {
    // Covered corrugated goods boxcar with sliding central doors & curved roof
    const boxH = 2.48;
    const box = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wagonWidth - 0.04, boxH, lengthMeters - 0.1)),
      primaryMat
    );
    box.position.set(0, deckTopY + boxH / 2, 0);
    box.castShadow = true;
    bodyGroup.add(box);

    const roof = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.56, 1.56, lengthMeters - 0.1, 12, 1, false, -Math.PI / 2, Math.PI)),
      mats.roofPaint
    );
    roof.rotation.x = Math.PI / 2;
    roof.scale.set(0.98, 0.22, 1);
    roof.position.set(0, deckTopY + boxH - 0.02, 0);
    bodyGroup.add(roof);

    const doorGeo = trackGeo(new THREE.BoxGeometry(0.06, 2.05, 2.35));
    for (const side of [-1, 1]) {
      const door = new THREE.Mesh(doorGeo, mats.bogieCastSteel);
      door.position.set(side * halfW, deckTopY + 1.15, 0);
      bodyGroup.add(door);

      const stencil = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(3.4, 0.85)),
        stencilMat
      );
      stencil.position.set(side * (halfW + 0.01), deckTopY + 1.25, -3.6);
      stencil.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
      bodyGroup.add(stencil);
    }
  } else if (cfg.code === 'BLC') {
    // Intermodal Container Flat Wagon carrying 2 corrugated 20-ft ISO shipping containers
    const containerColors = [0x0284c7, 0xd97706, 0x0f766e, 0x991b1b];
    const seed = Number.parseInt(item.unitNumber.slice(-2), 10) || 0;
    const cLen = 6.06;
    const cH = 2.58;
    const cW = 2.44;
    const cGeo = trackGeo(new THREE.BoxGeometry(cW, cH, cLen));

    for (const [idx, cz] of [-3.22, 3.22].entries()) {
      const cMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: containerColors[(seed + idx) % containerColors.length],
          metalness: 0.28,
          roughness: 0.56,
        })
      );
      const container = new THREE.Mesh(cGeo, cMat);
      container.position.set(0, deckTopY + cH / 2 + 0.04, cz);
      container.castShadow = true;
      bodyGroup.add(container);

      // Container corner twist-lock posts
      const ribGeo = trackGeo(new THREE.BoxGeometry(cW + 0.05, cH, 0.14));
      for (const rz of [-cLen / 2 + 0.1, cLen / 2 - 0.1]) {
        const post = new THREE.Mesh(ribGeo, mats.underframeDark);
        post.position.set(0, deckTopY + cH / 2 + 0.04, cz + rz);
        bodyGroup.add(post);
      }
    }
  } else if (cfg.code === 'BTPN') {
    // Cylindrical Chemical / Petroleum Tank Wagon
    const tankR = 1.34;
    const tankLen = lengthMeters - 0.85;
    const tankGeo = trackGeo(new THREE.CylinderGeometry(tankR, tankR, tankLen, 22));
    tankGeo.rotateX(Math.PI / 2);
    const tank = new THREE.Mesh(tankGeo, primaryMat);
    tank.position.set(0, deckTopY + tankR + 0.12, 0);
    tank.castShadow = true;
    bodyGroup.add(tank);

    // End dome caps
    const capGeo = trackGeo(new THREE.SphereGeometry(tankR, 18, 12));
    for (const end of [-1, 1]) {
      const cap = new THREE.Mesh(capGeo, primaryMat);
      cap.scale.set(1, 1, 0.32);
      cap.position.set(0, deckTopY + tankR + 0.12, end * (tankLen / 2));
      bodyGroup.add(cap);
    }

    // Saddle cradle bolsters + top hatch dome + catwalk + hazard band
    const saddleGeo = trackGeo(new THREE.BoxGeometry(2.3, 0.45, 0.72));
    for (const sz of [-3.4, 3.4]) {
      const saddle = new THREE.Mesh(saddleGeo, mats.underframeDark);
      saddle.position.set(0, deckTopY + 0.22, sz);
      bodyGroup.add(saddle);
    }
    const dome = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.36, 14)),
      accentMat
    );
    dome.position.set(0, deckTopY + tankR * 2 + 0.24, 0);
    bodyGroup.add(dome);

    const catwalk = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.68, 0.04, tankLen * 0.55)),
      mats.bogieCastSteel
    );
    catwalk.position.set(0, deckTopY + tankR * 2 + 0.15, 0);
    bodyGroup.add(catwalk);
  } else {
    // BVZI: Guard Brake Van with enclosed guard cabin + open end verandahs + tail lamp
    const cabinLen = lengthMeters * 0.54;
    const cabinH = 2.38;
    const cabin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wagonWidth - 0.12, cabinH, cabinLen)),
      primaryMat
    );
    cabin.position.set(0, deckTopY + cabinH / 2, 0);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const roof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wagonWidth + 0.06, 0.14, cabinLen + 0.7)),
      mats.roofPaint
    );
    roof.position.set(0, deckTopY + cabinH + 0.05, 0);
    bodyGroup.add(roof);

    // Cabin windows
    const winGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.72, 0.85));
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(winGeo, mats.windshieldGlass);
      win.position.set(side * (halfW - 0.04), deckTopY + 1.56, 0);
      bodyGroup.add(win);
    }

    // End verandah railings
    const railGeo = trackGeo(new THREE.BoxGeometry(wagonWidth - 0.14, 0.06, 0.06));
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6));
    for (const end of [-1, 1]) {
      const rz = end * (halfL - 0.12);
      const topR = new THREE.Mesh(railGeo, accentMat);
      topR.position.set(0, deckTopY + 1.0, rz);
      bodyGroup.add(topR);

      for (const px of [-halfW + 0.14, 0, halfW - 0.14]) {
        const post = new THREE.Mesh(postGeo, accentMat);
        post.position.set(px, deckTopY + 0.5, rz);
        bodyGroup.add(post);
      }
    }
  }

  // End couplers & last-vehicle red tail lamp
  const couplerGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.22, 0.44));
  for (const end of [1, -1] as const) {
    const cpl = new THREE.Mesh(couplerGeo, mats.bogieCastSteel);
    cpl.position.set(0, 1.15, end * (halfL + 0.24));
    bodyGroup.add(cpl);

    if (end === -1 && isLastVehicle) {
      const lamp = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.22, 0.24, 0.10)),
        mats.markerRed
      );
      lamp.position.set(0, deckTopY + 0.92, -halfL - 0.04);
      bodyGroup.add(lamp);
    }
  }

  // CASNUB 2-Axle Freight Bogies (8 wheels total)
  const wheelsets: WheelsetAssembly[] = [];
  const wheelR = cfg.wheelRadius;
  const axleY = RAIL_TOP_Y + wheelR;
  const bogieCenterZ = halfL * 0.58;
  const axleOffsets = [-1.0, 1.0];

  const wheelProfile = [
    new THREE.Vector2(0.07, -0.055),
    new THREE.Vector2(0.16, -0.055),
    new THREE.Vector2(0.40, -0.032),
    new THREE.Vector2(wheelR + 0.028, -0.055),
    new THREE.Vector2(wheelR + 0.028, -0.036),
    new THREE.Vector2(wheelR, -0.026),
    new THREE.Vector2(wheelR - 0.006, 0.055),
    new THREE.Vector2(0.40, 0.032),
    new THREE.Vector2(0.16, 0.055),
    new THREE.Vector2(0.07, 0.055),
  ];
  const wheelGeo = trackGeo(new THREE.LatheGeometry(wheelProfile, 20));
  wheelGeo.rotateZ(Math.PI / 2);
  const axleGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 1.96, 12));
  axleGeo.rotateZ(Math.PI / 2);
  const sideFrameGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.24, 2.75));
  const bolsterGeo = trackGeo(new THREE.BoxGeometry(2.12, 0.22, 0.64));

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
      }
    }

    for (const side of [-1, 1]) {
      const sf = new THREE.Mesh(sideFrameGeo, mats.bogieCastSteel);
      sf.position.set(side * 1.06, axleY + 0.16, 0);
      bogie.add(sf);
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
