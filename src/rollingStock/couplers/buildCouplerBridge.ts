import * as THREE from 'three';
import { LocomotiveMaterials } from '../../locomotive/materials';

export interface CouplerBridgeResult {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Creates a physical coupler and optional vestibule gangway bridge spanning
 * the gap between consecutive vehicles along the track axis.
 */
export function buildCouplerBridge(
  zStart: number,
  zEnd: number,
  withVestibule: boolean,
  mats: LocomotiveMaterials
): CouplerBridgeResult {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const gapLen = Math.max(0.28, Math.abs(zStart - zEnd));
  const midZ = (zStart + zEnd) / 2;

  // Engaged CBC Knuckle Coupler block + drawbar
  const drawbar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.14, gapLen + 0.16)),
    mats.bogieCastSteel
  );
  drawbar.position.set(0, 1.15, midZ);
  drawbar.castShadow = true;
  group.add(drawbar);

  const knuckle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.34, 0.26, 0.30)),
    mats.underframeDark
  );
  knuckle.position.set(0, 1.15, midZ);
  group.add(knuckle);

  // Twin pneumatic brake jumper hoses bridging across the joint
  for (const hx of [-0.36, 0.36]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx, 1.14, zStart),
      new THREE.Vector3(hx * 0.9, 0.90, midZ),
      new THREE.Vector3(hx, 1.14, zEnd),
    ]);
    const hose = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 10, 0.022, 6, false)),
      mats.rubberGasket
    );
    group.add(hose);
  }

  // Accordion rubber vestibule gangway between adjacent passenger coaches
  if (withVestibule) {
    const bellowLen = gapLen + 0.12;
    const outerBellow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 2.18, bellowLen)),
      mats.rubberGasket
    );
    outerBellow.position.set(0, 2.52, midZ);
    outerBellow.castShadow = true;
    group.add(outerBellow);

    // Pleated rib bands on rubber gangway
    const ribGeo = trackGeo(new THREE.BoxGeometry(1.22, 2.22, 0.05));
    const ribCount = Math.max(2, Math.round(bellowLen / 0.16));
    for (let i = 0; i < ribCount; i++) {
      const rz = zStart + (zEnd - zStart) * ((i + 0.5) / ribCount);
      const rib = new THREE.Mesh(ribGeo, mats.underframeDark);
      rib.position.set(0, 2.52, rz);
      group.add(rib);
    }
  }

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
