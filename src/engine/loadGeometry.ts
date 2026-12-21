import type { Geometry } from './geometry';

export async function loadGeometry(count: number): Promise<Geometry> {
  if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    let worker: Worker | undefined;
    try {
      worker = new Worker(new URL('./geometry.worker.ts', import.meta.url), { type: 'module' });
      const task = worker;
      return await new Promise<Geometry>((resolve, reject) => {
        task.onmessage = (event: MessageEvent<Geometry>) => resolve(event.data);
        task.onmessageerror = reject;
        task.onerror = event => {
          event.preventDefault();
          reject(event.message);
        };
        task.postMessage(count);
      });
    } catch (error) {
      console.warn('Particle worker unavailable. Using local generation.', error);
    } finally {
      worker?.terminate();
    }
  }
  // Browsers without worker canvas support can still run the same animation.
  const { buildGeometry } = await import('./geometry');
  return buildGeometry(count);
}
