export {};
declare global {
  interface Window {
    __room?: {
      backend: string;
      ready: boolean;
      readonly lamp: number;
      readonly deskLift: number;
      readonly era: string;
      /** Frames drawn so far. */
      readonly frames: number;
      /** Eras built so far. */
      readonly built: number;
      /** Times the screen has been painted. */
      readonly paints: number;
    };
    __roomDebug?: {
      screenPoint(): { x: number; y: number } | null;
      partPoint(id: string): { x: number; y: number } | null;
      at(position: number): void;
    };
  }
}
