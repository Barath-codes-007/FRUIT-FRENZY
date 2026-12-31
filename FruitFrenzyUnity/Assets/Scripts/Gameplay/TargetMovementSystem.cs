using FruitFrenzy.Core;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Configurable motion solver for moving, orbiting, bouncing, figure-8, mirrored, and drifting targets.
    /// Keeps fruit motion predictable and fair inside the portrait arena bounds.
    /// </summary>
    public static class TargetMovementSystem
    {
        public const float ArenaMinX = -2.35f;
        public const float ArenaMaxX = 2.35f;
        public const float ArenaMinY = -3.6f;
        public const float ArenaMaxY = 4.2f;

        public static void Step(
            MovementPattern pattern,
            ref Vector3 position,
            ref Vector3 velocity,
            Vector3 anchor,
            float age,
            float phaseOffset,
            float speedMul,
            float gravity,
            float windX,
            bool mirrored,
            float dt)
        {
            float sDt = dt * speedMul;
            float dir = mirrored ? -1f : 1f;

            switch (pattern)
            {
                case MovementPattern.Stationary:
                    position.y = anchor.y + Mathf.Sin(age * 2.1f + phaseOffset) * 0.08f;
                    break;

                case MovementPattern.ArcBallistic:
                    velocity.x += windX * 0.45f * sDt;
                    velocity.y += gravity * sDt;
                    position += velocity * sDt;
                    break;

                case MovementPattern.HorizontalPatrol:
                {
                    float xOff = Mathf.Sin((age * 1.55f + phaseOffset) * speedMul) * 1.85f * dir;
                    position.x = Mathf.Clamp(anchor.x + xOff, ArenaMinX, ArenaMaxX);
                    position.y = anchor.y + Mathf.Sin(age * 3.1f + phaseOffset) * 0.14f;
                    break;
                }

                case MovementPattern.VerticalPatrol:
                {
                    float yOff = Mathf.Sin((age * 1.45f + phaseOffset) * speedMul) * 1.55f * dir;
                    position.x = anchor.x + Mathf.Cos(age * 1.1f + phaseOffset) * 0.25f;
                    position.y = Mathf.Clamp(anchor.y + yOff, -1.2f, ArenaMaxY);
                    break;
                }

                case MovementPattern.CircularOrbit:
                {
                    float ang = (age * 1.45f * dir + phaseOffset);
                    position.x = anchor.x + Mathf.Cos(ang) * 1.55f;
                    position.y = anchor.y + Mathf.Sin(ang) * 1.35f;
                    break;
                }

                case MovementPattern.FigureEight:
                {
                    float t = (age * 1.35f * dir + phaseOffset);
                    position.x = anchor.x + Mathf.Sin(t) * 1.85f;
                    position.y = anchor.y + Mathf.Sin(t * 2f) * 0.95f;
                    break;
                }

                case MovementPattern.BounceArena:
                {
                    velocity.x += windX * 0.35f * sDt;
                    velocity.y += gravity * 0.55f * sDt;
                    position += velocity * sDt;

                    if (position.x < ArenaMinX) { position.x = ArenaMinX; velocity.x = Mathf.Abs(velocity.x) * 0.96f; }
                    if (position.x > ArenaMaxX) { position.x = ArenaMaxX; velocity.x = -Mathf.Abs(velocity.x) * 0.96f; }
                    if (position.y > ArenaMaxY) { position.y = ArenaMaxY; velocity.y = -Mathf.Abs(velocity.y) * 0.94f; }
                    if (position.y < -2.6f) { position.y = -2.6f; velocity.y = Mathf.Max(4.2f, Mathf.Abs(velocity.y) * 0.96f); }
                    break;
                }

                case MovementPattern.MirroredPair:
                {
                    float wave = Mathf.Sin((age * 1.65f + phaseOffset) * speedMul);
                    position.x = wave * 1.8f * dir;
                    position.y = anchor.y + Mathf.Cos((age * 1.3f + phaseOffset) * speedMul) * 0.7f;
                    break;
                }

                case MovementPattern.RandomDrift:
                {
                    float nx = Mathf.Sin(age * 1.9f + phaseOffset) * 0.7f + Mathf.Cos(age * 0.85f + phaseOffset * 2.1f) * 0.95f;
                    float ny = Mathf.Cos(age * 1.4f + phaseOffset * 1.3f) * 0.75f;
                    position.x = Mathf.Clamp(anchor.x + nx * 1.25f * dir, ArenaMinX, ArenaMaxX);
                    position.y = Mathf.Clamp(anchor.y + ny * 1.05f, -0.8f, ArenaMaxY);
                    break;
                }
            }
        }
    }
}
