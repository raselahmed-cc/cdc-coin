export const DEFAULT_PORT = 3000;

export function getServiceUrl(hostname: string, port: number): string {
  return `http://${hostname}:${port}`;
}
