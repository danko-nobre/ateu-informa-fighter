export function assetUrl(assetPath: string): string {
  const base = import.meta.env.BASE_URL;
  return `${base}${assetPath.replace(/^\/+/, "")}`;
}
