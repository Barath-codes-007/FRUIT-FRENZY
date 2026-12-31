using FruitFrenzy.Core;
using FruitFrenzy.Data;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Active pooled fruit target or flying fruit half inside the 2.5D gameplay plane (Z=0).
    /// </summary>
    public class FruitEntity : MonoBehaviour
    {
        public FruitRecord Record { get; private set; }
        public MovementPattern Pattern { get; private set; }
        public int RemainingHp { get; private set; }
        public float HitRadius { get; private set; } = 0.48f;
        public bool IsSliced { get; private set; }
        public bool IsHalf { get; private set; }
        public bool IsMirrored { get; private set; }
        public Vector3 Velocity;
        public Vector3 SpinRate;

        private Vector3 _anchor;
        private float _age;
        private float _phaseOffset;
        private float _flashTimer;
        private Renderer _renderer;
        private MaterialPropertyBlock _mpb;

        private static readonly int FlashId = Shader.PropertyToID("_FlashAmount");
        private static readonly int FreezeId = Shader.PropertyToID("_FreezeAmount");

        private void Awake()
        {
            _renderer = GetComponentInChildren<Renderer>();
            _mpb = new MaterialPropertyBlock();
        }

        public void Initialize(FruitRecord record, MovementPattern pattern, Vector3 startPos, Vector3 initialVel, float phase, bool mirrored)
        {
            Record = record;
            Pattern = pattern;
            RemainingHp = Mathf.Max(1, record.hitPoints);
            HitRadius = record.radius * 1.15f; // Fair generous mobile touch feel
            IsSliced = false;
            IsHalf = false;
            IsMirrored = mirrored;
            Velocity = initialVel;
            SpinRate = new Vector3(Random.Range(-110f, 110f), Random.Range(-160f, 160f), Random.Range(-90f, 90f));
            _anchor = startPos;
            _age = 0f;
            _phaseOffset = phase;
            _flashTimer = 0f;

            transform.position = startPos;
            transform.rotation = Quaternion.Euler(Random.Range(0f, 360f), Random.Range(0f, 360f), Random.Range(0f, 360f));
            float sc = record.ParsedSpecialType == SpecialFruitType.Giant ? 1.55f : 1.0f;
            transform.localScale = Vector3.one * sc;
        }

        public void InitializeAsHalf(Vector3 pos, Vector3 vel, Quaternion rot, Vector3 spin)
        {
            IsHalf = true;
            IsSliced = true;
            Velocity = vel;
            SpinRate = spin;
            _age = 0f;
            transform.SetPositionAndRotation(pos, rot);
        }

        public void ApplyHitFlash(float duration = 0.12f)
        {
            _flashTimer = duration;
        }

        public bool TakeDamage(int amount)
        {
            RemainingHp -= amount;
            ApplyHitFlash(0.14f);
            if (RemainingHp <= 0)
            {
                IsSliced = true;
                return true;
            }
            return false;
        }

        public void StepSimulation(float dt, float gravity, float windX, float speedMul, bool frozenVisual)
        {
            _age += dt;
            Vector3 pos = transform.position;

            if (IsHalf)
            {
                Velocity.y += gravity * 1.15f * dt;
                pos += Velocity * dt;
                transform.position = pos;
                transform.Rotate(SpinRate * dt, Space.World);
                return;
            }

            TargetMovementSystem.Step(Pattern, ref pos, ref Velocity, _anchor, _age, _phaseOffset,
                speedMul * (Record != null ? Record.speedMultiplier : 1f), gravity, windX, IsMirrored, dt);
            transform.position = pos;
            transform.Rotate(SpinRate * (dt * speedMul), Space.Self);

            if (_renderer != null)
            {
                if (_flashTimer > 0f) _flashTimer = Mathf.Max(0f, _flashTimer - dt);
                _mpb.SetFloat(FlashId, _flashTimer > 0f ? 0.85f : 0f);
                _mpb.SetFloat(FreezeId, frozenVisual ? 0.72f : 0f);
                _renderer.SetPropertyBlock(_mpb);
            }
        }

        public bool IsOutOfBounds()
        {
            var p = transform.position;
            return p.y < -7.2f || p.y > 10.5f || Mathf.Abs(p.x) > 5.5f;
        }
    }
}
