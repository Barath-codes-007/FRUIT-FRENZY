using System.Collections.Generic;
using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Progression;
using FruitFrenzy.VFX;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Handles accurate portrait touch-to-world plane projection and continuous swept
    /// segment-vs-circle slicing so fast finger swipes never tunnel through fruits.
    /// </summary>
    public class FruitSlicingSystem : MonoBehaviour
    {
        [SerializeField] private Camera gameplayCamera;
        [SerializeField] private float minSwipeWorldSpeed = 0.08f;
        [SerializeField] private float criticalRadiusRatio = 0.36f;

        private readonly Plane _actionPlane = new Plane(Vector3.back, Vector3.zero);
        private bool _isSwiping;
        private Vector3 _prevWorldPos;
        private float _whooshCooldown;
        private readonly List<FruitEntity> _hitBuffer = new List<FruitEntity>(16);

        private void Awake()
        {
            if (gameplayCamera == null) gameplayCamera = Camera.main;
            ServiceRegistry.Register(this);
        }

        private void Update()
        {
            if (GameManager.Instance == null ||
                GameManager.Instance.CurrentState != GameState.Playing ||
                GameManager.Instance.SelectedMode != GameMode.Slice)
            {
                if (_isSwiping) EndSwipe();
                return;
            }

            if (_whooshCooldown > 0f) _whooshCooldown -= Time.unscaledDeltaTime;

            bool pointerDown = false;
            bool pointerHeld = false;
            bool pointerUp = false;
            Vector2 screenPos = Vector2.zero;

            if (Input.touchCount > 0)
            {
                Touch touch = Input.GetTouch(0);
                screenPos = touch.position;
                pointerDown = touch.phase == TouchPhase.Began;
                pointerHeld = touch.phase == TouchPhase.Moved || touch.phase == TouchPhase.Stationary;
                pointerUp = touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled;
            }
            else
            {
                screenPos = Input.mousePosition;
                pointerDown = Input.GetMouseButtonDown(0);
                pointerHeld = Input.GetMouseButton(0);
                pointerUp = Input.GetMouseButtonUp(0);
            }

            if (pointerDown)
            {
                if (ScreenToActionPlane(screenPos, out var worldPos))
                {
                    _isSwiping = true;
                    _prevWorldPos = worldPos;
                    VFXManager.Instance?.BeginSliceTrail(worldPos);
                }
            }
            else if (pointerHeld && _isSwiping)
            {
                if (ScreenToActionPlane(screenPos, out var currWorldPos))
                {
                    VFXManager.Instance?.UpdateSliceTrail(currWorldPos);
                    VFXManager.Instance?.UpdateDarknessSpotlight(screenPos);

                    Vector2 seg = (Vector2)(currWorldPos - _prevWorldPos);
                    float dist = seg.magnitude;
                    if (dist >= minSwipeWorldSpeed)
                    {
                        if (_whooshCooldown <= 0f && dist > 0.35f)
                        {
                            AudioManager.Instance?.PlaySliceWhoosh();
                            _whooshCooldown = 0.16f;
                        }

                        PerformSweptSlice(_prevWorldPos, currWorldPos, seg.normalized);
                        _prevWorldPos = currWorldPos;
                    }
                }
            }
            else if (pointerUp && _isSwiping)
            {
                EndSwipe();
            }
        }

        private void EndSwipe()
        {
            _isSwiping = false;
            VFXManager.Instance?.EndSliceTrail();
        }

        public bool ScreenToActionPlane(Vector2 screenPos, out Vector3 worldPos)
        {
            if (gameplayCamera == null) gameplayCamera = Camera.main;
            Ray ray = gameplayCamera.ScreenPointToRay(screenPos);
            if (_actionPlane.Raycast(ray, out float enter))
            {
                worldPos = ray.GetPoint(enter);
                worldPos.z = 0f;
                return true;
            }
            worldPos = Vector3.zero;
            return false;
        }

        private void PerformSweptSlice(Vector3 a, Vector3 b, Vector2 dir)
        {
            var fm = FruitManager.Instance;
            if (fm == null) return;

            _hitBuffer.Clear();
            var active = fm.ActiveFruits;
            for (int i = 0; i < active.Count; i++)
            {
                var fruit = active[i];
                if (fruit == null || fruit.IsSliced || fruit.IsHalf) continue;

                float closestDist = DistancePointToSegment2D(fruit.transform.position, a, b);
                if (closestDist <= fruit.HitRadius)
                {
                    _hitBuffer.Add(fruit);
                }
            }

            // Also test boss hit in Slice Boss levels!
            var boss = BossController.Instance;
            if (boss != null && boss.IsAlive)
            {
                float bd = DistancePointToSegment2D(boss.transform.position, a, b);
                if (bd <= boss.HitRadius)
                {
                    boss.ApplyDamage(1, b, true);
                    GameManager.Instance.TriggerHitStop(0.032f, 0.12f);
                    HapticManager.Instance?.PlayMedium();
                }
            }

            for (int i = 0; i < _hitBuffer.Count; i++)
            {
                var fruit = _hitBuffer[i];
                float d = DistancePointToSegment2D(fruit.transform.position, a, b);
                bool isCritical = d <= fruit.HitRadius * criticalRadiusRatio;
                bool destroyed = fruit.TakeDamage(isCritical ? 2 : 1);

                if (destroyed)
                {
                    fm.HandleFruitSliced(fruit, dir, isCritical);
                }
                else
                {
                    AudioManager.Instance?.PlaySfx("sfx_armor_crack", 0.9f);
                    HapticManager.Instance?.PlayLight();
                    VFXManager.Instance?.SpawnJuiceBurst(fruit.transform.position, Color.white, 8);
                }
            }
        }

        /// <summary>
        /// Exact 2D Euclidean distance from point P to closed line segment AB.
        /// </summary>
        public static float DistancePointToSegment2D(Vector2 p, Vector2 a, Vector2 b)
        {
            Vector2 ab = b - a;
            float lenSq = ab.sqrMagnitude;
            if (lenSq < 1e-6f) return Vector2.Distance(p, a);
            float t = Mathf.Clamp01(Vector2.Dot(p - a, ab) / lenSq);
            Vector2 proj = a + ab * t;
            return Vector2.Distance(p, proj);
        }

        private void OnDestroy()
        {
            if (ServiceRegistry.Get<FruitSlicingSystem>() == this)
                ServiceRegistry.Unregister<FruitSlicingSystem>();
        }
    }
}
