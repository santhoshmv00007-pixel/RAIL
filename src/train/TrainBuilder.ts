import * as THREE from 'three';
import { buildLocomotive } from '../locomotive/builders/buildLocomotive';
import { LOCOMOTIVE_MAP } from '../locomotive/catalog/locomotiveCatalog';
import { COUPLER_GAP_ICF, COUPLER_GAP_LHB } from '../locomotive/constants';
import { LocomotiveMaterials } from '../locomotive/materials';
import { buildPassengerCoach } from '../rollingStock/coaches/buildCoach';
import { buildCouplerBridge } from '../rollingStock/couplers/buildCouplerBridge';
import { buildFreightWagon } from '../rollingStock/freight/buildWagon';
import {
  RollingStockAssembly,
  TrainFormation,
  WheelsetAssembly,
} from '../types/simulation';

export interface PlacedVehicleInfo {
  index: number; // 0 = locomotive, 1..N = coaches/wagons
  label: string;
  centerZ: number;
  lengthMeters: number;
  assembly: RollingStockAssembly;
}

export interface BuiltTrainAssembly {
  rootGroup: THREE.Group;
  locoAssembly: RollingStockAssembly;
  vehicles: PlacedVehicleInfo[];
  allWheelsets: WheelsetAssembly[];
  totalLengthMeters: number;
  minZ: number;
  maxZ: number;
  centerZ: number;
  dispose: () => void;
}

export function buildTrainAssembly(
  formation: TrainFormation,
  mats: LocomotiveMaterials,
  maxAnisotropy: number
): BuiltTrainAssembly {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'IndianRailways_Train_Root';

  const locoConfig = LOCOMOTIVE_MAP[formation.locomotiveId] ?? LOCOMOTIVE_MAP.wap7;
  const locoAssembly = buildLocomotive(locoConfig, mats, maxAnisotropy);
  rootGroup.add(locoAssembly.group);

  const vehicles: PlacedVehicleInfo[] = [
    {
      index: 0,
      label: `${locoConfig.model} ${locoConfig.roadNumber}`,
      centerZ: 0,
      lengthMeters: locoAssembly.lengthMeters,
      assembly: locoAssembly,
    },
  ];
  const allWheelsets: WheelsetAssembly[] = [...locoAssembly.wheelsets];
  const disposables: { dispose: () => void }[] = [locoAssembly];

  const maxZ = locoAssembly.lengthMeters / 2;
  let prevRearCouplerWorldZ = locoAssembly.rearCouplerZ;
  let prevIsPassenger = false;
  let minZ = -locoAssembly.lengthMeters / 2;

  formation.items.forEach((item, i) => {
    const isLast = i === formation.items.length - 1;
    const assembly =
      item.kind === 'wagon'
        ? buildFreightWagon(item, mats, maxAnisotropy, isLast)
        : buildPassengerCoach(item, mats, maxAnisotropy, isLast);

    disposables.push(assembly);

    const gap =
      item.kind === 'coach' && item.family === 'LHB'
        ? COUPLER_GAP_LHB * 0.42
        : COUPLER_GAP_ICF * 0.48;

    // Align vehicle's frontCouplerZ flush with previous vehicle's rearCouplerZ minus coupler slack
    const centerZ = prevRearCouplerWorldZ - gap - assembly.frontCouplerZ;
    assembly.group.position.z = centerZ;
    rootGroup.add(assembly.group);

    // Physical coupler & vestibule gangway bridge between vehicles
    const isPassenger = item.kind === 'coach';
    const withVestibule = prevIsPassenger && isPassenger;
    const bridge = buildCouplerBridge(
      prevRearCouplerWorldZ,
      centerZ + assembly.frontCouplerZ,
      withVestibule,
      mats
    );
    rootGroup.add(bridge.group);
    disposables.push(bridge);

    vehicles.push({
      index: i + 1,
      label: `${item.code} (${item.unitNumber})`,
      centerZ,
      lengthMeters: assembly.lengthMeters,
      assembly,
    });
    allWheelsets.push(...assembly.wheelsets);

    prevRearCouplerWorldZ = centerZ + assembly.rearCouplerZ;
    prevIsPassenger = isPassenger;
    minZ = Math.min(minZ, centerZ - assembly.lengthMeters / 2);
  });

  const totalLengthMeters = Math.max(locoAssembly.lengthMeters, maxZ - minZ);
  const centerZ = (maxZ + minZ) / 2;

  return {
    rootGroup,
    locoAssembly,
    vehicles,
    allWheelsets,
    totalLengthMeters,
    minZ,
    maxZ,
    centerZ,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
