import type { DeviceType } from './PlatformAdapter';

/** Best guess when no platform says: a mouse that can hover means a computer. */
export function guessDeviceType(): DeviceType {
  if (typeof matchMedia !== 'function') return 'mobile';
  return matchMedia('(hover: hover) and (pointer: fine)').matches ? 'desktop' : 'mobile';
}
