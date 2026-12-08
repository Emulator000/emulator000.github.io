export {};
declare global {
  interface Window {
    __room?: { backend: string; ready: boolean; readonly lamp: number };
    __roomDebug?: {
      screenPoint(): { x: number; y: number } | null;
      partPoint(id: string): { x: number; y: number } | null;
    };
  }
}
