import { LocomotiveConfiguration, RollingStockAssembly } from '../../types/simulation';
import { LocomotiveMaterials } from '../materials';
import { buildDieselFleetLocomotive } from './buildDieselFleetLoco';
import { buildElectricFleetLocomotive } from './buildElectricFleetLoco';
import { buildWap7Locomotive } from './buildWap7Locomotive';

export function buildLocomotive(
  config: LocomotiveConfiguration,
  mats: LocomotiveMaterials,
  maxAnisotropy: number
): RollingStockAssembly {
  if (config.id === 'wap7') {
    return buildWap7Locomotive(mats);
  }
  if (config.tractionType === 'diesel') {
    return buildDieselFleetLocomotive(config, mats, maxAnisotropy);
  }
  return buildElectricFleetLocomotive(config, mats, maxAnisotropy);
}
