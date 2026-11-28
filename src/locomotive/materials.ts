import * as THREE from 'three';
import {
  createBallastTextures,
  createCabFrontTexture,
  createContactShadowTexture,
  createGroundTexture,
  createSideBumpTexture,
  createSideLiveryTexture,
} from './textures';

export interface LocomotiveMaterials {
  sideLeft: THREE.MeshPhysicalMaterial;
  sideRight: THREE.MeshPhysicalMaterial;
  cabFront1: THREE.MeshPhysicalMaterial;
  cabFront2: THREE.MeshPhysicalMaterial;
  bodyPaint: THREE.MeshPhysicalMaterial;
  roofPaint: THREE.MeshStandardMaterial;
  underframeDark: THREE.MeshStandardMaterial;
  bogieCastSteel: THREE.MeshStandardMaterial;
  wheelTread: THREE.MeshStandardMaterial;
  wheelHub: THREE.MeshStandardMaterial;
  chromeSteel: THREE.MeshStandardMaterial;
  copperBusbar: THREE.MeshStandardMaterial;
  porcelainInsulator: THREE.MeshPhysicalMaterial;
  rubberGasket: THREE.MeshStandardMaterial;
  windshieldGlass: THREE.MeshPhysicalMaterial;
  grilleSteel: THREE.MeshStandardMaterial;
  headlightEmitter: THREE.MeshStandardMaterial;
  markerRed: THREE.MeshStandardMaterial;
  markerWhite: THREE.MeshStandardMaterial;
  headlightBeam: THREE.MeshBasicMaterial;
  pantoRed: THREE.MeshStandardMaterial;
  carbonStrip: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  railWeb: THREE.MeshStandardMaterial;
  sleeperConcrete: THREE.MeshStandardMaterial;
  oheGalvanized: THREE.MeshStandardMaterial;
  oheWire: THREE.MeshStandardMaterial;
  ballast: THREE.MeshStandardMaterial;
  ground: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createLocomotiveMaterials(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): LocomotiveMaterials {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const sideTexL = createSideLiveryTexture(maxAnisotropy, false);
  const sideTexR = createSideLiveryTexture(maxAnisotropy, true);
  const sideBump = createSideBumpTexture(maxAnisotropy);
  const cabTex1 = createCabFrontTexture(maxAnisotropy, 'CAB-1');
  const cabTex2 = createCabFrontTexture(maxAnisotropy, 'CAB-2');
  const ballastTex = createBallastTextures(maxAnisotropy);
  const groundTex = createGroundTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();

  textures.push(
    sideTexL,
    sideTexR,
    sideBump,
    cabTex1,
    cabTex2,
    ballastTex.map,
    ballastTex.bumpMap,
    groundTex,
    shadowTex
  );

  const reg = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const sideLeft = reg(
    new THREE.MeshPhysicalMaterial({
      map: sideTexL,
      bumpMap: sideBump,
      bumpScale: 0.015,
      metalness: 0.14,
      roughness: 0.36,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    })
  );

  const sideRight = reg(
    new THREE.MeshPhysicalMaterial({
      map: sideTexR,
      bumpMap: sideBump,
      bumpScale: 0.015,
      metalness: 0.14,
      roughness: 0.36,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
    })
  );

  const cabFront1 = reg(
    new THREE.MeshPhysicalMaterial({
      map: cabTex1,
      metalness: 0.15,
      roughness: 0.34,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
    })
  );

  const cabFront2 = reg(
    new THREE.MeshPhysicalMaterial({
      map: cabTex2,
      metalness: 0.15,
      roughness: 0.34,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
    })
  );

  const bodyPaint = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf0f6,
      metalness: 0.14,
      roughness: 0.38,
      clearcoat: 0.6,
      clearcoatRoughness: 0.24,
    })
  );

  const roofPaint = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc2cbd4,
      metalness: 0.28,
      roughness: 0.56,
    })
  );

  const underframeDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x262a31,
      metalness: 0.38,
      roughness: 0.72,
    })
  );

  const bogieCastSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x353a42,
      metalness: 0.55,
      roughness: 0.62,
    })
  );

  const wheelTread = reg(
    new THREE.MeshStandardMaterial({
      color: 0xbac3cd,
      metalness: 0.92,
      roughness: 0.18,
    })
  );

  const wheelHub = reg(
    new THREE.MeshStandardMaterial({
      color: 0x484e57,
      metalness: 0.68,
      roughness: 0.45,
    })
  );

  const chromeSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0xdce2e8,
      metalness: 0.94,
      roughness: 0.15,
    })
  );

  const copperBusbar = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc97542,
      metalness: 0.88,
      roughness: 0.28,
    })
  );

  const porcelainInsulator = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x7c3424,
      metalness: 0.05,
      roughness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    })
  );

  const rubberGasket = reg(
    new THREE.MeshStandardMaterial({
      color: 0x181b20,
      metalness: 0.02,
      roughness: 0.9,
    })
  );

  const windshieldGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x162936,
      metalness: 0.15,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: isSoftwareGl ? 0.72 : 0.78,
      envMapIntensity: 1.4,
    })
  );

  const grilleSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1c2026,
      metalness: 0.72,
      roughness: 0.38,
    })
  );

  const headlightEmitter = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfff3c4,
      emissiveIntensity: 0.0,
      metalness: 0.2,
      roughness: 0.12,
    })
  );

  const markerRed = reg(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xef4444,
      emissiveIntensity: 0.15,
      roughness: 0.25,
    })
  );

  const markerWhite = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xfef9c3,
      emissiveIntensity: 0.1,
      roughness: 0.2,
    })
  );

  const headlightBeam = reg(
    new THREE.MeshBasicMaterial({
      color: 0xfff5cc,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  const pantoRed = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd9480f,
      metalness: 0.42,
      roughness: 0.38,
    })
  );

  const carbonStrip = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1f242b,
      metalness: 0.35,
      roughness: 0.55,
    })
  );

  const railSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc9d1d9,
      metalness: 0.92,
      roughness: 0.18,
    })
  );

  const railWeb = reg(
    new THREE.MeshStandardMaterial({
      color: 0x5c4738,
      metalness: 0.65,
      roughness: 0.72,
    })
  );

  const sleeperConcrete = reg(
    new THREE.MeshStandardMaterial({
      color: 0x9aa0a6,
      metalness: 0.04,
      roughness: 0.88,
    })
  );

  const oheGalvanized = reg(
    new THREE.MeshStandardMaterial({
      color: 0x9ca6b0,
      metalness: 0.72,
      roughness: 0.42,
    })
  );

  const oheWire = reg(
    new THREE.MeshStandardMaterial({
      color: 0x3b444f,
      metalness: 0.78,
      roughness: 0.32,
    })
  );

  const ballast = reg(
    new THREE.MeshStandardMaterial({
      map: ballastTex.map,
      bumpMap: ballastTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.92,
      metalness: 0.04,
    })
  );

  const ground = reg(
    new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  const contactShadow = reg(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );

  return {
    sideLeft,
    sideRight,
    cabFront1,
    cabFront2,
    bodyPaint,
    roofPaint,
    underframeDark,
    bogieCastSteel,
    wheelTread,
    wheelHub,
    chromeSteel,
    copperBusbar,
    porcelainInsulator,
    rubberGasket,
    windshieldGlass,
    grilleSteel,
    headlightEmitter,
    markerRed,
    markerWhite,
    headlightBeam,
    pantoRed,
    carbonStrip,
    railSteel,
    railWeb,
    sleeperConcrete,
    oheGalvanized,
    oheWire,
    ballast,
    ground,
    contactShadow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
