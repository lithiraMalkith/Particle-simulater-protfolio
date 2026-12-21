import { buildGeometry } from './geometry';

self.onmessage = ({ data: count }: MessageEvent<number>) => {
  const geometry = buildGeometry(count);
  const { targets, surface, portraitStyle, scatterField } = geometry;
  self.postMessage(geometry, {
    transfer: [...targets, surface, portraitStyle, scatterField].map(data => data.buffer),
  });
};
