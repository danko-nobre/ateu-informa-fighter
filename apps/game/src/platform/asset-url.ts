export function assetUrl(assetPath: string): string {
  const base = import.meta.env.BASE_URL;
  return `${base}${assetPath.replace(/^\/+/, "")}`;
}

export function optimizedSpriteUrl(assetPath: string): string {
  if (import.meta.env.PROD) {
    return assetUrl(assetPath.replace(/\.png(?=(\?|$))/i, ".webp"));
  }
  return assetUrl(assetPath);
}

export function stageBackgroundUrl(stageFolder: string, version: number): string {
  return assetUrl(`/stages/${stageFolder}/background.webp?v=${version}`);
}
