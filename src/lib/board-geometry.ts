export type BoardPoint = { x: number; y: number };

export function pointBounds(points: BoardPoint[]) {
  if (!points.length) return { x: 0, y: 0, width: 0, height: 0 };
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

export function noteGeometry(point: BoardPoint, text: string) {
  const width = 240;
  const height = Math.max(130, Math.ceil(text.length / 22) * 23 + 40);
  return {
    x: Math.max(0, Math.min(1600 - width, point.x)),
    y: Math.max(0, Math.min(1000 - height, point.y)),
    width,
    height,
  };
}
