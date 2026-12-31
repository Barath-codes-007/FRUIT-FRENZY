using System.Collections.Generic;
using FruitFrenzy.Core;
using FruitFrenzy.Data;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Configurable arena obstacle: Moving Barrier, Protective Steel Shield,
    /// Bounce Bumper, Rotating Target Ring, or Orchard Crate.
    /// </summary>
    public class ObstacleController : MonoBehaviour
    {
        public static readonly List<ObstacleController> AllActive = new List<ObstacleController>(16);

        public ObstacleSpec Spec { get; private set; }
        private Vector3 _origin;
        private float _age;
        private float _halfWidth;
        private float _halfHeight;

        public void Initialize(ObstacleSpec spec)
        {
            Spec = spec;
            _origin = new Vector3(spec.x, spec.y, 0f);
            transform.position = _origin;
            _halfWidth = Mathf.Max(0.35f, spec.width * 0.5f);
            _halfHeight = spec.type == "Barrier" ? 0.22f : _halfWidth;
        }

        private void OnEnable()
        {
            if (!AllActive.Contains(this)) AllActive.Add(this);
        }

        private void OnDisable()
        {
            AllActive.Remove(this);
        }

        private void Update()
        {
            if (Spec == null || GameManager.Instance?.CurrentState != GameState.Playing) return;
            _age += Time.deltaTime;

            if (Mathf.Abs(Spec.speed) > 0.01f && Spec.range > 0.01f)
            {
                float x = _origin.x + Mathf.Sin(_age * Spec.speed) * Spec.range;
                transform.position = new Vector3(x, _origin.y, 0f);
            }
            if (Mathf.Abs(Spec.rotationSpeed) > 0.01f)
            {
                transform.Rotate(0f, 0f, Spec.rotationSpeed * Time.deltaTime);
            }
        }

        public bool TestHit(Vector3 prev, Vector3 next, float radius, out Vector3 normal, out bool isBumper, out bool isShield)
        {
            normal = Vector3.up;
            isBumper = Spec.type == "Bumper";
            isShield = Spec.type == "Shield";

            if (Spec.type == "RotatingRing") return false; // Decorative / lane guide ring

            Vector2 center = transform.position;
            if (isBumper || isShield)
            {
                float d = FruitSlicingSystem.DistancePointToSegment2D(center, prev, next);
                if (d <= _halfWidth + radius)
                {
                    normal = ((Vector2)next - center).normalized;
                    if (normal.sqrMagnitude < 0.01f) normal = Vector3.up;
                    return true;
                }
                return false;
            }

            // Box hit test for Barrier / Crate
            Vector2 p = next;
            if (Mathf.Abs(p.x - center.x) <= _halfWidth + radius &&
                Mathf.Abs(p.y - center.y) <= _halfHeight + radius)
            {
                float dx = Mathf.Abs(p.x - center.x) / _halfWidth;
                float dy = Mathf.Abs(p.y - center.y) / _halfHeight;
                normal = dx > dy
                    ? new Vector3(Mathf.Sign(p.x - center.x), 0f, 0f)
                    : new Vector3(0f, Mathf.Sign(p.y - center.y), 0f);
                return true;
            }
            return false;
        }
    }
}
