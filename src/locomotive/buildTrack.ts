import * as THREE from 'three';
import {
  CATENARY_WIRE_Y,
  CONTACT_WIRE_Y,
  HALF_GAUGE,
  OHE_SPAN_LENGTH,
  RAIL_TOP_Y,
  SLEEPER_SPACING,
  TRACK_HALF_SPAN,
} from './constants';
import { LocomotiveMaterials } from './materials';

export interface TrackAssembly {
  group: THREE.Group;
  update: (distanceMeters: number) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function buildRailwayTrack(mats: LocomotiveMaterials): TrackAssembly {
  const group = new THREE.Group();
  group.name = 'Railway_Track_25kV_OHE';
  const geometries: THREE.BufferGeometry[] = [];
  const localMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };

  const totalLength = TRACK_HALF_SPAN * 2; // 180 m

  // Local Trackside Infrastructure Materials
  const signalHoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181c22,
      metalness: 0.45,
      roughness: 0.55,
      side: THREE.DoubleSide,
    })
  );
  const signalWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6ebf0, metalness: 0.15, roughness: 0.52 })
  );
  const signalGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x22c55e,
      emissiveIntensity: 3.4,
      roughness: 0.2,
    })
  );
  const signalYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xfbbf24,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );
  const signalRedOffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x451215,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    })
  );
  const signYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.12, roughness: 0.48 })
  );
  const utilityPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8d8f8a, metalness: 0.08, roughness: 0.85 })
  );
  const utilityWireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2c333d, metalness: 0.6, roughness: 0.4 })
  );
  const relayBoxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa4ae, metalness: 0.45, roughness: 0.52 })
  );
  const hutWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe5dfd1, metalness: 0.04, roughness: 0.88 })
  );
  const hutRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b4432, metalness: 0.18, roughness: 0.68 })
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c4a3a, metalness: 0.02, roughness: 0.92 })
  );
  const canopyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.02, roughness: 0.86 })
  );
  const scrubMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.0, roughness: 0.92 })
  );
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x939e8c, metalness: 0.0, roughness: 0.96 })
  );

  // 1. Wide Daylight Ground Plane & Embankment Shoulders
  const groundGeo = trackGeo(new THREE.PlaneGeometry(460, 260));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(groundGeo, mats.ground);
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // 2. Trapezoidal Crushed Ballast Bed (UV scrolled for infinite motion)
  const ballastShape = new THREE.Shape();
  ballastShape.moveTo(-2.35, 0.01);
  ballastShape.lineTo(2.35, 0.01);
  ballastShape.lineTo(1.75, 0.24);
  ballastShape.lineTo(-1.75, 0.24);
  ballastShape.closePath();

  const ballastGeo = trackGeo(
    new THREE.ExtrudeGeometry(ballastShape, {
      depth: totalLength,
      bevelEnabled: false,
      steps: 1,
    })
  );
  ballastGeo.translate(0, 0, -TRACK_HALF_SPAN);
  const posAttr = ballastGeo.attributes.position;
  const uvAttr = ballastGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    uvAttr.setXY(i, (x + 2.4) / 4.8, z / 4.5);
  }
  uvAttr.needsUpdate = true;

  const ballastMesh = new THREE.Mesh(ballastGeo, mats.ballast);
  ballastMesh.receiveShadow = true;
  group.add(ballastMesh);

  // Concrete Signaling Cable Trough running alongside left ballast shoulder
  const troughGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.14, totalLength));
  const cableTrough = new THREE.Mesh(troughGeo, mats.sleeperConcrete);
  cableTrough.position.set(-2.52, 0.07, 0);
  cableTrough.receiveShadow = true;
  group.add(cableTrough);

  // Soft Radial Contact Shadow directly beneath the locomotive
  const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(4.2, 23.2));
  contactShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMesh = new THREE.Mesh(contactShadowGeo, mats.contactShadow);
  contactShadowMesh.position.set(0, 0.245, 0);
  group.add(contactShadowMesh);

  // 3. Two Parallel Broad-Gauge Steel Rails (Railhead Top = RAIL_TOP_Y = 0.51)
  const sleeperTopY = 0.34;
  const railHeight = RAIL_TOP_Y - sleeperTopY;
  const railBaseMeshGeo = trackGeo(new THREE.BoxGeometry(0.135, 0.025, totalLength));
  const railWebGeo = trackGeo(new THREE.BoxGeometry(0.028, railHeight - 0.065, totalLength));
  const railHeadGeo = trackGeo(new THREE.BoxGeometry(0.072, 0.042, totalLength));

  for (const side of [-1, 1] as const) {
    const rx = side * HALF_GAUGE;

    const foot = new THREE.Mesh(railBaseMeshGeo, mats.railWeb);
    foot.position.set(rx, sleeperTopY + 0.0125, 0);
    foot.receiveShadow = true;
    group.add(foot);

    const web = new THREE.Mesh(railWebGeo, mats.railWeb);
    web.position.set(rx, sleeperTopY + 0.025 + (railHeight - 0.065) / 2, 0);
    group.add(web);

    const head = new THREE.Mesh(railHeadGeo, mats.railSteel);
    head.position.set(rx, RAIL_TOP_Y - 0.021, 0);
    head.castShadow = true;
    head.receiveShadow = true;
    group.add(head);
  }

  // 4. Instanced Concrete Sleepers & Pandrol Fasteners
  const sleeperCount = Math.ceil(totalLength / SLEEPER_SPACING);
  const sleeperSpan = sleeperCount * SLEEPER_SPACING;

  const sleeperGeo = trackGeo(new THREE.BoxGeometry(2.72, 0.18, 0.24));
  const sleepersMesh = new THREE.InstancedMesh(sleeperGeo, mats.sleeperConcrete, sleeperCount);
  sleepersMesh.castShadow = true;
  sleepersMesh.receiveShadow = true;
  sleepersMesh.frustumCulled = false;
  group.add(sleepersMesh);

  const clipGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.032, 0.16));
  const clipsMesh = new THREE.InstancedMesh(clipGeo, mats.bogieCastSteel, sleeperCount * 2);
  clipsMesh.frustumCulled = false;
  group.add(clipsMesh);

  // 5. 25kV Overhead Equipment (OHE) Catenary Masts, Cantilevers, Number Plates & Droppers
  const oheSpanCount = Math.ceil(totalLength / OHE_SPAN_LENGTH) + 1;
  const oheTotalSpan = oheSpanCount * OHE_SPAN_LENGTH;

  const mastPools: THREE.Group[] = [];
  const plinthGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.45, 0.68));
  const mastPoleGeo = trackGeo(new THREE.BoxGeometry(0.22, 7.6, 0.22));
  const boomTubeGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 3.25, 8));
  boomTubeGeo.rotateZ(Math.PI / 2);
  const stayTubeGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 3.45, 8));
  stayTubeGeo.rotateZ(Math.PI / 2);
  const steadyArmGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.35, 8));
  steadyArmGeo.rotateZ(Math.PI / 2);
  const oheInsulatorGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 12));
  oheInsulatorGeo.rotateZ(Math.PI / 2);
  const ohePlateGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.38, 0.26));

  for (let i = 0; i < oheSpanCount; i++) {
    const mast = new THREE.Group();
    const mastX = 2.85;

    const plinth = new THREE.Mesh(plinthGeo, mats.sleeperConcrete);
    plinth.position.set(mastX, 0.22, 0);
    plinth.receiveShadow = true;
    mast.add(plinth);

    const pole = new THREE.Mesh(mastPoleGeo, mats.oheGalvanized);
    pole.position.set(mastX, 3.8, 0);
    pole.castShadow = true;
    mast.add(pole);

    // Yellow OHE Mast Identification Plate
    const plate = new THREE.Mesh(ohePlateGeo, signYellowMat);
    plate.position.set(mastX - 0.12, 2.35, 0);
    mast.add(plate);

    const boom = new THREE.Mesh(boomTubeGeo, mats.oheGalvanized);
    boom.position.set(mastX / 2 - 0.1, CONTACT_WIRE_Y + 0.18, 0);
    boom.castShadow = true;
    mast.add(boom);

    const boomIns = new THREE.Mesh(oheInsulatorGeo, mats.porcelainInsulator);
    boomIns.position.set(mastX - 0.45, CONTACT_WIRE_Y + 0.18, 0);
    mast.add(boomIns);

    const stay = new THREE.Mesh(stayTubeGeo, mats.oheGalvanized);
    stay.position.set(mastX / 2 - 0.05, CATENARY_WIRE_Y - 0.22, 0);
    stay.rotation.z = -0.34;
    mast.add(stay);

    const stayIns = new THREE.Mesh(oheInsulatorGeo, mats.porcelainInsulator);
    stayIns.position.set(mastX - 0.42, CATENARY_WIRE_Y + 0.15, 0);
    stayIns.rotation.z = -0.34;
    mast.add(stayIns);

    const steady = new THREE.Mesh(steadyArmGeo, mats.oheGalvanized);
    steady.position.set(0.58, CONTACT_WIRE_Y + 0.06, 0);
    steady.rotation.z = 0.08;
    mast.add(steady);

    group.add(mast);
    mastPools.push(mast);
  }

  // Continuous 25kV Contact Wire & Sagging Catenary Messenger Wire
  const contactWireGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, totalLength, 6));
  contactWireGeo.rotateX(Math.PI / 2);
  const contactWire = new THREE.Mesh(contactWireGeo, mats.oheWire);
  contactWire.position.set(0, CONTACT_WIRE_Y, 0);
  group.add(contactWire);

  const catenaryPoints: THREE.Vector3[] = [];
  const wireSamples = 96;
  for (let i = 0; i <= wireSamples; i++) {
    const z = -TRACK_HALF_SPAN + (i / wireSamples) * totalLength;
    const spanPhase =
      (((z % OHE_SPAN_LENGTH) + OHE_SPAN_LENGTH) % OHE_SPAN_LENGTH) / OHE_SPAN_LENGTH;
    const sag = 4 * spanPhase * (1 - spanPhase) * 0.52;
    catenaryPoints.push(new THREE.Vector3(0, CATENARY_WIRE_Y - sag, z));
  }
  const catenaryCurve = new THREE.CatmullRomCurve3(catenaryPoints);
  const catenaryGeo = trackGeo(new THREE.TubeGeometry(catenaryCurve, 96, 0.01, 6, false));
  const catenaryWire = new THREE.Mesh(catenaryGeo, mats.oheWire);
  group.add(catenaryWire);

  // Vertical OHE Dropper Wires linking catenary to contact wire
  const dropperSpacing = 9.0;
  const dropperCount = Math.ceil(totalLength / dropperSpacing);
  const dropperSpan = dropperCount * dropperSpacing;
  const dropperGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 1, 5));
  const droppersInst = new THREE.InstancedMesh(dropperGeo, mats.oheWire, dropperCount);
  droppersInst.frustumCulled = false;
  group.add(droppersInst);

  // 6. Indian Railways Multi-Aspect Colour Light Signal (MACLS) Posts + Relay Boxes
  const signalSpan = 180;
  const signalCount = 3; // Every 60 m along left side of track
  const signalPools: THREE.Group[] = [];

  const sigPlinthGeo = trackGeo(new THREE.BoxGeometry(0.7, 0.35, 0.7));
  const sigMastGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 5.2, 12));
  const sigBandGeo = trackGeo(new THREE.CylinderGeometry(0.098, 0.098, 0.38, 12));
  const sigHeadGeo = trackGeo(new THREE.BoxGeometry(0.54, 1.52, 0.34));
  const sigVisorGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.24, 14, 1, true, 0, Math.PI));
  sigVisorGeo.rotateZ(Math.PI / 2);
  sigVisorGeo.rotateY(Math.PI / 2);
  const sigLensGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16));
  sigLensGeo.rotateX(Math.PI / 2);
  const sigLadderRailGeo = trackGeo(new THREE.BoxGeometry(0.03, 4.9, 0.03));
  const sigPlatformGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.05, 0.65));
  const sigBoardGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.36, 0.04));
  const relayCabinetGeo = trackGeo(new THREE.BoxGeometry(0.76, 1.25, 0.54));

  for (let i = 0; i < signalCount; i++) {
    const sig = new THREE.Group();
    const sx = -3.45;

    const plinth = new THREE.Mesh(sigPlinthGeo, mats.sleeperConcrete);
    plinth.position.set(sx, 0.175, 0);
    plinth.receiveShadow = true;
    sig.add(plinth);

    const mast = new THREE.Mesh(sigMastGeo, mats.oheGalvanized);
    mast.position.set(sx, 2.75, 0);
    mast.castShadow = true;
    sig.add(mast);

    // Black & White/Yellow alternating signal mast bands
    for (let b = 0; b < 4; b++) {
      const band = new THREE.Mesh(sigBandGeo, b % 2 === 0 ? signalHoodMat : signalWhiteMat);
      band.position.set(sx, 1.1 + b * 0.85, 0);
      sig.add(band);
    }

    // Rear access ladder & maintenance platform
    for (const lx of [-0.14, 0.14]) {
      const rail = new THREE.Mesh(sigLadderRailGeo, mats.grilleSteel);
      rail.position.set(sx + lx, 2.65, -0.22);
      sig.add(rail);
    }
    const platform = new THREE.Mesh(sigPlatformGeo, mats.bogieCastSteel);
    platform.position.set(sx, 3.85, -0.22);
    sig.add(platform);

    // 4-Aspect Signal Head Housing
    const head = new THREE.Mesh(sigHeadGeo, signalHoodMat);
    head.position.set(sx, 4.82, 0.14);
    head.castShadow = true;
    sig.add(head);

    // Lenses: Top Yellow, Upper-Mid Green (lit!), Lower-Mid Yellow, Bottom Red
    const aspectYs = [5.30, 4.98, 4.66, 4.34];
    const aspectMats = [
      i === 1 ? signalYellowMat : signalRedOffMat,
      i !== 1 ? signalGreenMat : signalRedOffMat,
      i === 1 ? signalYellowMat : signalRedOffMat,
      signalRedOffMat,
    ];
    for (let a = 0; a < 4; a++) {
      const lens = new THREE.Mesh(sigLensGeo, aspectMats[a]);
      lens.position.set(sx, aspectYs[a], -0.04);
      sig.add(lens);

      const hood = new THREE.Mesh(sigVisorGeo, signalHoodMat);
      hood.position.set(sx, aspectYs[a] + 0.02, -0.14);
      sig.add(hood);
    }

    // Signal Number / Automatic Marker Plate
    const board = new THREE.Mesh(sigBoardGeo, signalWhiteMat);
    board.position.set(sx, 3.45, -0.12);
    sig.add(board);

    // Trackside Signaling Relay Location Box adjacent to signal post
    const cabinet = new THREE.Mesh(relayCabinetGeo, relayBoxMat);
    cabinet.position.set(sx - 1.05, 0.625, 0.85);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    sig.add(cabinet);

    group.add(sig);
    signalPools.push(sig);
  }

  // 7. Railway Utility & Telegraph Poles (Left Embankment, X = -9.6 m, every 22.5 m)
  const poleSpan = 180;
  const poleCount = 8;
  const poleStep = poleSpan / poleCount;

  const utilPoleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.15, 6.2, 8));
  const utilArmGeo = trackGeo(new THREE.BoxGeometry(1.45, 0.09, 0.09));
  const utilInsGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 0.12, 8));

  const utilPolesInst = new THREE.InstancedMesh(utilPoleGeo, utilityPoleMat, poleCount);
  const utilArmsInst = new THREE.InstancedMesh(utilArmGeo, mats.bogieCastSteel, poleCount);
  const utilInsInst = new THREE.InstancedMesh(utilInsGeo, mats.porcelainInsulator, poleCount * 2);
  utilPolesInst.castShadow = true;
  utilPolesInst.frustumCulled = false;
  utilArmsInst.frustumCulled = false;
  utilInsInst.frustumCulled = false;
  group.add(utilPolesInst);
  group.add(utilArmsInst);
  group.add(utilInsInst);

  // Continuous Overhead Utility Lines running along the utility poles
  const utilWireGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, totalLength, 5));
  utilWireGeo.rotateX(Math.PI / 2);
  for (const wx of [-10.15, -9.05]) {
    const wire = new THREE.Mesh(utilWireGeo, utilityWireMat);
    wire.position.set(wx, 5.82, 0);
    group.add(wire);
  }

  // 8. Trackside Whistle Boards, Kilometer Posts & Railway Boundary Fence Posts
  const signCount = 6;
  const signStep = 180 / signCount;
  const signPostGeo = trackGeo(new THREE.BoxGeometry(0.08, 1.55, 0.08));
  const whistleDiscGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 18));
  whistleDiscGeo.rotateX(Math.PI / 2);

  const signPostsInst = new THREE.InstancedMesh(signPostGeo, mats.bogieCastSteel, signCount);
  const whistleDiscsInst = new THREE.InstancedMesh(whistleDiscGeo, signYellowMat, signCount);
  signPostsInst.frustumCulled = false;
  whistleDiscsInst.frustumCulled = false;
  group.add(signPostsInst);
  group.add(whistleDiscsInst);

  // Concrete Kilometer Markers
  const kmPostCount = 6;
  const kmPostStep = 180 / kmPostCount;
  const kmPostGeo = trackGeo(new THREE.BoxGeometry(0.20, 0.92, 0.09));
  const kmPostsInst = new THREE.InstancedMesh(kmPostGeo, mats.sleeperConcrete, kmPostCount);
  kmPostsInst.frustumCulled = false;
  group.add(kmPostsInst);

  // Railway Right-of-Way Boundary Fence Posts (both sides at X = ±12.8 m)
  const fenceSpacing = 4.5;
  const fenceCountPerSide = Math.ceil(totalLength / fenceSpacing);
  const fenceSpan = fenceCountPerSide * fenceSpacing;
  const fenceGeo = trackGeo(new THREE.BoxGeometry(0.11, 1.05, 0.11));
  const fenceInst = new THREE.InstancedMesh(
    fenceGeo,
    mats.sleeperConcrete,
    fenceCountPerSide * 2
  );
  fenceInst.frustumCulled = false;
  group.add(fenceInst);

  // 9. Distant Railway Lineman / Cabin Huts (3 pooled multi-part buildings at X = ±18 m)
  const hutCount = 2;
  const hutSpan = 180;
  const hutPools: { group: THREE.Group; x: number; baseZ: number }[] = [];
  const hutWallGeo = trackGeo(new THREE.BoxGeometry(3.8, 2.5, 4.6));
  const hutRoofGeo = trackGeo(new THREE.ConeGeometry(3.4, 1.15, 4));
  hutRoofGeo.rotateY(Math.PI / 4);
  const hutDoorGeo = trackGeo(new THREE.BoxGeometry(0.08, 1.85, 0.95));
  const hutWinGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.72, 0.85));

  for (let i = 0; i < hutCount; i++) {
    const hut = new THREE.Group();
    const side = i % 2 === 0 ? -1 : 1;
    const hx = side * 17.5;

    const wall = new THREE.Mesh(hutWallGeo, hutWallMat);
    wall.position.y = 1.25;
    wall.castShadow = true;
    wall.receiveShadow = true;
    hut.add(wall);

    const roof = new THREE.Mesh(hutRoofGeo, hutRoofMat);
    roof.position.y = 3.05;
    roof.scale.set(1.0, 1.0, 1.2);
    roof.castShadow = true;
    hut.add(roof);

    const door = new THREE.Mesh(hutDoorGeo, signalHoodMat);
    door.position.set(side * -1.91, 0.925, 0.9);
    hut.add(door);

    const win = new THREE.Mesh(hutWinGeo, mats.windshieldGlass);
    win.position.set(side * -1.91, 1.55, -0.85);
    hut.add(win);

    group.add(hut);
    hutPools.push({ group: hut, x: hx, baseZ: -45 + i * 90 });
  }

  // 10. Multi-Part Trees, Scrub Bushes & Distant Rolling Hills (Parallax Depth)
  const treeCount = 34;
  const treeSpan = 180;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.30, 2.7, 7));
  const canopyGeo = trackGeo(new THREE.DodecahedronGeometry(2.35, 1));
  const upperCanopyGeo = trackGeo(new THREE.DodecahedronGeometry(1.72, 1));

  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopiesInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  const upperCanopiesInst = new THREE.InstancedMesh(upperCanopyGeo, canopyMat, treeCount);
  trunksInst.frustumCulled = false;
  canopiesInst.frustumCulled = false;
  upperCanopiesInst.frustumCulled = false;
  group.add(trunksInst);
  group.add(canopiesInst);
  group.add(upperCanopiesInst);

  const treePalette = [0x4c6840, 0x5c774a, 0x435b39, 0x6b7c4b, 0x526a45];
  const treeSeeds = Array.from({ length: treeCount }, (_, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const lateral = side * (16 + ((i * 23) % 36));
    const scale = 0.85 + ((i * 7) % 6) * 0.14;
    const baseZ = -treeSpan / 2 + (i / treeCount) * treeSpan;
    const rotY = (i * 1.37) % (Math.PI * 2);
    const tint = treePalette[i % treePalette.length];
    return { lateral, scale, baseZ, rotY, tint };
  });

  for (let i = 0; i < treeCount; i++) {
    _color.setHex(treeSeeds[i].tint);
    canopiesInst.setColorAt(i, _color);
    _color.offsetHSL(0.01, 0, 0.05);
    upperCanopiesInst.setColorAt(i, _color);
  }
  if (canopiesInst.instanceColor) canopiesInst.instanceColor.needsUpdate = true;
  if (upperCanopiesInst.instanceColor) upperCanopiesInst.instanceColor.needsUpdate = true;

  // Low Trackside Scrub Bushes along Embankment
  const scrubCount = 44;
  const scrubGeo = trackGeo(new THREE.DodecahedronGeometry(0.75, 1));
  const scrubInst = new THREE.InstancedMesh(scrubGeo, scrubMat, scrubCount);
  scrubInst.frustumCulled = false;
  group.add(scrubInst);

  const scrubSeeds = Array.from({ length: scrubCount }, (_, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const lateral = side * (6.2 + ((i * 13) % 10));
    const scale = 0.65 + ((i * 5) % 5) * 0.16;
    const baseZ = -treeSpan / 2 + (i / scrubCount) * treeSpan;
    _color.setHex(i % 2 === 0 ? 0x677a4d : 0x7a8352);
    scrubInst.setColorAt(i, _color);
    return { lateral, scale, baseZ };
  });
  if (scrubInst.instanceColor) scrubInst.instanceColor.needsUpdate = true;

  // Distant Rolling Hill Silhouettes near Horizon Fog
  const hillCount = 14;
  const hillSpan = 220;
  const hillGeo = trackGeo(new THREE.ConeGeometry(24, 14, 7));
  const hillsInst = new THREE.InstancedMesh(hillGeo, hillMat, hillCount);
  hillsInst.frustumCulled = false;
  group.add(hillsInst);

  const hillSeeds = Array.from({ length: hillCount }, (_, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const lateral = side * (88 + ((i * 17) % 34));
    const sx = 1.1 + ((i * 3) % 4) * 0.35;
    const sy = 0.7 + ((i * 5) % 4) * 0.25;
    const baseZ = -hillSpan / 2 + (i / hillCount) * hillSpan;
    return { lateral, sx, sy, baseZ };
  });

  const update = (distanceMeters: number) => {
    // Scroll ballast & ground UV in lockstep with locomotive travel
    const uvOffset = distanceMeters / 4.5;
    mats.ballast.map!.offset.y = uvOffset;
    mats.ballast.bumpMap!.offset.y = uvOffset;
    mats.ground.map!.offset.y = distanceMeters / 7.2;

    // Concrete sleepers & Pandrol clips
    const sleeperShift = ((distanceMeters % SLEEPER_SPACING) + SLEEPER_SPACING) % SLEEPER_SPACING;
    for (let i = 0; i < sleeperCount; i++) {
      const z = -sleeperSpan / 2 + i * SLEEPER_SPACING - sleeperShift;
      _dummy.position.set(0, 0.25, z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      sleepersMesh.setMatrixAt(i, _dummy.matrix);

      for (let c = 0; c < 2; c++) {
        _dummy.position.set(c === 0 ? -HALF_GAUGE : HALF_GAUGE, 0.345, z);
        _dummy.updateMatrix();
        clipsMesh.setMatrixAt(i * 2 + c, _dummy.matrix);
      }
    }
    sleepersMesh.instanceMatrix.needsUpdate = true;
    clipsMesh.instanceMatrix.needsUpdate = true;

    // OHE Masts
    const oheShift = ((distanceMeters % OHE_SPAN_LENGTH) + OHE_SPAN_LENGTH) % OHE_SPAN_LENGTH;
    for (let i = 0; i < oheSpanCount; i++) {
      const z = -oheTotalSpan / 2 + i * OHE_SPAN_LENGTH - oheShift;
      mastPools[i].position.z = z;
    }

    // OHE Vertical Dropper Wires matching local catenary sag
    const dropperShift = ((distanceMeters % dropperSpacing) + dropperSpacing) % dropperSpacing;
    for (let i = 0; i < dropperCount; i++) {
      const z = -dropperSpan / 2 + i * dropperSpacing - dropperShift;
      const worldZ = z + distanceMeters;
      const spanPhase =
        (((worldZ % OHE_SPAN_LENGTH) + OHE_SPAN_LENGTH) % OHE_SPAN_LENGTH) / OHE_SPAN_LENGTH;
      const sag = 4 * spanPhase * (1 - spanPhase) * 0.52;
      const wireTopY = CATENARY_WIRE_Y - sag;
      const h = Math.max(0.15, wireTopY - CONTACT_WIRE_Y);
      _dummy.position.set(0, CONTACT_WIRE_Y + h / 2, z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, h, 1);
      _dummy.updateMatrix();
      droppersInst.setMatrixAt(i, _dummy.matrix);
    }
    droppersInst.instanceMatrix.needsUpdate = true;

    // Multi-Aspect Signal Posts & Relay Cabinets
    const sigStep = signalSpan / signalCount;
    const sigShift = ((distanceMeters % sigStep) + sigStep) % sigStep;
    for (let i = 0; i < signalCount; i++) {
      signalPools[i].position.z = -signalSpan / 2 + i * sigStep - sigShift;
    }

    // Utility Poles & Crossarms
    const poleShift = ((distanceMeters % poleStep) + poleStep) % poleStep;
    for (let i = 0; i < poleCount; i++) {
      const z = -poleSpan / 2 + i * poleStep - poleShift;
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.position.set(-9.6, 3.1, z);
      _dummy.updateMatrix();
      utilPolesInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(-9.6, 5.72, z);
      _dummy.updateMatrix();
      utilArmsInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(-10.15, 5.82, z);
      _dummy.updateMatrix();
      utilInsInst.setMatrixAt(i * 2, _dummy.matrix);

      _dummy.position.set(-9.05, 5.82, z);
      _dummy.updateMatrix();
      utilInsInst.setMatrixAt(i * 2 + 1, _dummy.matrix);
    }
    utilPolesInst.instanceMatrix.needsUpdate = true;
    utilArmsInst.instanceMatrix.needsUpdate = true;
    utilInsInst.instanceMatrix.needsUpdate = true;

    // Whistle Boards
    const signShift = ((distanceMeters % signStep) + signStep) % signStep;
    for (let i = 0; i < signCount; i++) {
      const z = -90 + i * signStep - signShift;
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.position.set(2.95, 0.775, z);
      _dummy.updateMatrix();
      signPostsInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(2.95, 1.48, z);
      _dummy.updateMatrix();
      whistleDiscsInst.setMatrixAt(i, _dummy.matrix);
    }
    signPostsInst.instanceMatrix.needsUpdate = true;
    whistleDiscsInst.instanceMatrix.needsUpdate = true;

    // Kilometer Posts
    const kmShift = ((distanceMeters % kmPostStep) + kmPostStep) % kmPostStep;
    for (let i = 0; i < kmPostCount; i++) {
      const z = -90 + i * kmPostStep - kmShift;
      _dummy.position.set(-2.95, 0.46, z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      kmPostsInst.setMatrixAt(i, _dummy.matrix);
    }
    kmPostsInst.instanceMatrix.needsUpdate = true;

    // Boundary Fence Posts
    const fenceShift = ((distanceMeters % fenceSpacing) + fenceSpacing) % fenceSpacing;
    for (let i = 0; i < fenceCountPerSide; i++) {
      const z = -fenceSpan / 2 + i * fenceSpacing - fenceShift;
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.position.set(-12.8, 0.525, z);
      _dummy.updateMatrix();
      fenceInst.setMatrixAt(i * 2, _dummy.matrix);

      _dummy.position.set(12.8, 0.525, z);
      _dummy.updateMatrix();
      fenceInst.setMatrixAt(i * 2 + 1, _dummy.matrix);
    }
    fenceInst.instanceMatrix.needsUpdate = true;

    // Lineman Cabin Huts
    for (let i = 0; i < hutCount; i++) {
      const h = hutPools[i];
      let z = ((h.baseZ - distanceMeters) % hutSpan + hutSpan) % hutSpan;
      z -= hutSpan / 2;
      h.group.position.set(h.x, 0, z);
    }

    // Multi-part Trees
    for (let i = 0; i < treeCount; i++) {
      const t = treeSeeds[i];
      let z = ((t.baseZ - distanceMeters) % treeSpan + treeSpan) % treeSpan;
      z -= treeSpan / 2;
      _dummy.rotation.set(0, t.rotY, 0);
      _dummy.position.set(t.lateral, 1.35 * t.scale, z);
      _dummy.scale.set(t.scale, t.scale, t.scale);
      _dummy.updateMatrix();
      trunksInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(t.lateral, 3.2 * t.scale, z);
      _dummy.scale.set(t.scale * 1.12, t.scale * 0.94, t.scale * 1.12);
      _dummy.updateMatrix();
      canopiesInst.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(t.lateral + 0.35 * t.scale, 4.35 * t.scale, z - 0.25 * t.scale);
      _dummy.scale.set(t.scale * 0.95, t.scale * 0.88, t.scale * 0.95);
      _dummy.updateMatrix();
      upperCanopiesInst.setMatrixAt(i, _dummy.matrix);
    }
    trunksInst.instanceMatrix.needsUpdate = true;
    canopiesInst.instanceMatrix.needsUpdate = true;
    upperCanopiesInst.instanceMatrix.needsUpdate = true;

    // Scrub Bushes
    for (let i = 0; i < scrubCount; i++) {
      const s = scrubSeeds[i];
      let z = ((s.baseZ - distanceMeters) % treeSpan + treeSpan) % treeSpan;
      z -= treeSpan / 2;
      _dummy.position.set(s.lateral, 0.42 * s.scale, z);
      _dummy.rotation.set(0, i * 0.7, 0);
      _dummy.scale.set(s.scale * 1.25, s.scale * 0.72, s.scale * 1.1);
      _dummy.updateMatrix();
      scrubInst.setMatrixAt(i, _dummy.matrix);
    }
    scrubInst.instanceMatrix.needsUpdate = true;

    // Distant Rolling Hills
    for (let i = 0; i < hillCount; i++) {
      const h = hillSeeds[i];
      let z = ((h.baseZ - distanceMeters) % hillSpan + hillSpan) % hillSpan;
      z -= hillSpan / 2;
      _dummy.position.set(h.lateral, 5.5 * h.sy, z);
      _dummy.rotation.set(0, i * 0.9, 0);
      _dummy.scale.set(h.sx, h.sy, h.sx * 1.4);
      _dummy.updateMatrix();
      hillsInst.setMatrixAt(i, _dummy.matrix);
    }
    hillsInst.instanceMatrix.needsUpdate = true;
  };

  update(0);

  return {
    group,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      localMaterials.forEach((m) => m.dispose());
    },
  };
}
