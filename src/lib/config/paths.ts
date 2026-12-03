export const APP_BASE_PATH = "/osn-training-urlabari";

/**
 * Prepends the Next.js basePath to root-relative paths (e.g. API routes and hrefs).
 */
export function withBasePath(path: string): string {
  if (!path.startsWith("/")) {
    return `${APP_BASE_PATH}/${path}`;
  }
  if (path === APP_BASE_PATH || path.startsWith(`${APP_BASE_PATH}/`)) {
    return path;
  }
  return `${APP_BASE_PATH}${path}`;
}
