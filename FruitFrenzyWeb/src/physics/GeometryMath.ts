export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Closest point distance from circle center P to line segment AB.
 * Guarantees fast swipes / projectiles never tunnel through targets.
 */
export function distancePointToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

/**
 * Computes ballistic trajectory sample points matching the exact active gravity & wind.
 */
export function predictTrajectory(
  origin: Vec2,
  velocity: Vec2,
  gravityY: number,
  windAccelX: number,
  steps = 22,
  stepDt = 0.045,
  bounds?: { left: number; right: number; top: number; bottom: number }
): Vec2[] {
  const pts: Vec2[] = [];
  let x = origin.x;
  let y = origin.y;
  let vx = velocity.x;
  let vy = velocity.y;
  for (let i = 0; i < steps; i++) {
    vx += windAccelX * stepDt;
    vy += gravityY * stepDt;
    x += vx * stepDt;
    y += vy * stepDt;
    if (bounds) {
      if (x < bounds.left) {
        x = bounds.left;
        vx = Math.abs(vx) * 0.85;
      } else if (x > bounds.right) {
        x = bounds.right;
        vx = -Math.abs(vx) * 0.85;
      }
      if (y < bounds.top) {
        y = bounds.top;
        vy = Math.abs(vy) * 0.8;
      }
      if (y > bounds.bottom + 80) break;
    }
    pts.push({ x, y });
  }
  return pts;
}

export function reflectVelocity(v: Vec2, normal: Vec2, restitution = 0.9): Vec2 {
  const dot = v.x * normal.x + v.y * normal.y;
  return {
    x: (v.x - 2 * dot * normal.x) * restitution,
    y: (v.y - 2 * dot * normal.y) * restitution,
  };
}
