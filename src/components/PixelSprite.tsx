import React, { useEffect, useMemo, useState } from 'react';
import { PIXEL_SPRITES, PixelSpriteId } from '../assets/pixelSprites';

interface PixelSpriteProps {
  spriteId: PixelSpriteId;
  size?: number;
  flipX?: boolean;
  promoted?: boolean;
  hitFlash?: boolean;
  animate?: boolean;
}

interface MergedRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

function mergeFrameRects(
  frame: string[],
  palette: Record<string, string>
): MergedRect[] {
  const rects: MergedRect[] = [];
  for (let y = 0; y < frame.length; y++) {
    const row = frame[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = palette[ch];
      if (!fill || ch === '.') {
        x += 1;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) {
        w += 1;
      }
      rects.push({ x, y, w, fill });
      x += w;
    }
  }
  return rects;
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({
  spriteId,
  size = 32,
  flipX = false,
  promoted = false,
  hitFlash = false,
  animate = true
}) => {
  const spec = PIXEL_SPRITES[spriteId];
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (!animate || spec.frames.length <= 1) return;
    const id = window.setInterval(() => {
      setFrameIdx((f) => (f + 1) % spec.frames.length);
    }, 480);
    return () => window.clearInterval(id);
  }, [animate, spec.frames.length]);

  const mergedFrames = useMemo(
    () => spec.frames.map((f) => mergeFrameRects(f, spec.palette)),
    [spec]
  );

  const rects = mergedFrames[frameIdx % mergedFrames.length] ?? [];

  const filters: string[] = [];
  if (promoted) filters.push('drop-shadow(0 0 3px #facc15)');
  if (hitFlash) filters.push('brightness(4) saturate(0)');

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${spec.width} ${spec.height}`}
      shapeRendering="crispEdges"
      style={{
        display: 'block',
        transform: flipX ? 'scaleX(-1)' : undefined,
        filter: filters.length > 0 ? filters.join(' ') : undefined,
        imageRendering: 'pixelated'
      }}
    >
      {rects.map((r, idx) => (
        <rect key={idx} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
};
