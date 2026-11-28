import * as THREE from 'three';
import { buildLocomotiveBody } from '../buildBody';
import { buildBogiesAndUnderbody } from '../buildBogies';
import { buildRoofEquipment } from '../buildRoof';
import { BODY_LENGTH, WHEEL_RADIUS } from '../constants';
import { LocomotiveMaterials } from '../materials';
import { RollingStockAssembly, WheelsetAssembly } from '../../types/simulation';

export function buildWap7Locomotive(mats: LocomotiveMaterials): RollingStockAssembly {
  const group = new THREE.Group();
  group.name = 'Loco_WAP7';

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'WAP7_BodyAndRoof';

  const bodyAssembly = buildLocomotiveBody(mats);
  const bogiesAssembly = buildBogiesAndUnderbody(mats);
  const roofAssembly = buildRoofEquipment(mats);

  bodyGroup.add(bodyAssembly.group);
  bodyGroup.add(roofAssembly.group);

  group.add(bodyGroup);
  group.add(bogiesAssembly.group);

  const wheelsets: WheelsetAssembly[] = bogiesAssembly.wheelsets.map((ws) => ({
    group: ws,
    radius: WHEEL_RADIUS,
  }));

  const halfSpan = BODY_LENGTH / 2 + 0.72; // Matches coupler head tip at +/-10.77m

  return {
    group,
    bodyGroup,
    lengthMeters: BODY_LENGTH,
    frontCouplerZ: halfSpan,
    rearCouplerZ: -halfSpan,
    wheelsets,
    setHeadlights: bodyAssembly.setHeadlights,
    setPantographLift: roofAssembly.setPantographLift,
    updateFans: roofAssembly.updateFans,
    dispose: () => {
      bodyAssembly.dispose();
      bogiesAssembly.dispose();
      roofAssembly.dispose();
    },
  };
}
