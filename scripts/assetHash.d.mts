export interface HashedAsset {
  key: string;
  source?: string;
  width: number;
  height: number;
}
export function svgPath(root: string, asset: HashedAsset): string;
export function assetHash(root: string, groups: Record<string, readonly HashedAsset[]>): string;
