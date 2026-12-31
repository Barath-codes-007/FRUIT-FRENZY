using System.Collections.Generic;
using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Data;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Configurable runtime physics modifier engine supporting all 10 special variations:
    /// Earthquake, Wind, ReverseGravity, SlowMotion, SpeedRush, MirrorMovement,
    /// Darkness, Precision, Survival, and Endless.
    /// </summary>
    public class PhysicsController : MonoBehaviour
    {
        public static PhysicsController Instance { get; private set; }

        [Header("Base Physics")]
        [SerializeField] private float baseGravity = -12.5f;

        public float ActiveGravity => baseGravity * _gravityMultiplier;
        public float WindAccelX { get; private set; }
        public float SpeedMultiplier => _speedMultiplier * _freezeFactor;
        public bool MirrorMovement { get; private set; }
        public bool PrecisionMode { get; private set; }
        public bool SurvivalMode { get; private set; }
        public bool EndlessMode { get; private set; }
        public float DarknessAlpha { get; private set; }
        public float QuakeIntensity { get; private set; }
        public float FreezeRemaining => _freezeTimer;

        private readonly List<ModifierSpec> _activeSpecs = new List<ModifierSpec>(6);
        private float _elapsed;
        private float _gravityMultiplier = 1f;
        private float _speedMultiplier = 1f;
        private float _freezeFactor = 1f;
        private float _freezeTimer;
        private float _quakePhase;

        private void Awake()
        {
            Instance = this;
            ServiceRegistry.Register(this);
        }

        public void ConfigureForLevel(LevelRecord level)
        {
            _activeSpecs.Clear();
            _elapsed = 0f;
            _gravityMultiplier = 1f;
            _speedMultiplier = 1f;
            _freezeFactor = 1f;
            _freezeTimer = 0f;
            WindAccelX = 0f;
            MirrorMovement = false;
            PrecisionMode = false;
            SurvivalMode = false;
            EndlessMode = false;
            DarknessAlpha = 0f;
            QuakeIntensity = 0f;

            if (level?.physicsModifiers == null) return;

            for (int i = 0; i < level.physicsModifiers.Count; i++)
            {
                var spec = level.physicsModifiers[i];
                _activeSpecs.Add(spec);
                switch (spec.ParsedType)
                {
                    case PhysicsModifierType.Wind:
                        WindAccelX = spec.strength;
                        break;
                    case PhysicsModifierType.ReverseGravity:
                        _gravityMultiplier = spec.strength;
                        break;
                    case PhysicsModifierType.SpeedRush:
                        _speedMultiplier = Mathf.Clamp(spec.strength, 0.5f, 2.2f);
                        break;
                    case PhysicsModifierType.SlowMotion:
                        if (spec.interval <= 0f) _speedMultiplier = Mathf.Clamp(spec.strength, 0.35f, 1f);
                        break;
                    case PhysicsModifierType.MirrorMovement:
                        MirrorMovement = true;
                        break;
                    case PhysicsModifierType.Darkness:
                        if (spec.interval <= 0f) DarknessAlpha = Mathf.Clamp01(spec.strength);
                        break;
                    case PhysicsModifierType.Precision:
                        PrecisionMode = true;
                        break;
                    case PhysicsModifierType.Survival:
                        SurvivalMode = true;
                        break;
                    case PhysicsModifierType.Endless:
                        EndlessMode = true;
                        break;
                }
            }
        }

        public void TriggerFreezeEffect(float duration = 5.0f, float factor = 0.42f)
        {
            _freezeTimer = Mathf.Max(_freezeTimer, duration);
            _freezeFactor = Mathf.Clamp(factor, 0.25f, 0.85f);
            AudioManager.Instance?.PlaySfx("sfx_special_freeze");
        }

        private void Update()
        {
            if (GameManager.Instance != null && GameManager.Instance.CurrentState != GameState.Playing)
                return;

            float dt = Time.deltaTime;
            _elapsed += dt;

            if (_freezeTimer > 0f)
            {
                _freezeTimer -= dt;
                if (_freezeTimer <= 0f)
                {
                    _freezeTimer = 0f;
                    _freezeFactor = 1f;
                }
            }

            float newQuake = 0f;
            float baseSlow = 1f;
            float darkTarget = 0f;

            for (int i = 0; i < _activeSpecs.Count; i++)
            {
                var spec = _activeSpecs[i];
                switch (spec.ParsedType)
                {
                    case PhysicsModifierType.Earthquake:
                        if (IsPulseActive(spec.interval, spec.duration))
                        {
                            if (QuakeIntensity < 0.01f)
                                AudioManager.Instance?.PlaySfx("sfx_earthquake", 0.55f, 0.03f);
                            newQuake = Mathf.Max(newQuake, spec.strength);
                        }
                        break;
                    case PhysicsModifierType.SlowMotion:
                        if (spec.interval > 0f && IsPulseActive(spec.interval, spec.duration))
                            baseSlow = Mathf.Min(baseSlow, Mathf.Clamp(spec.strength, 0.35f, 1f));
                        else if (spec.interval <= 0f)
                            baseSlow = Mathf.Min(baseSlow, Mathf.Clamp(spec.strength, 0.35f, 1f));
                        break;
                    case PhysicsModifierType.SpeedRush:
                        baseSlow = Mathf.Max(baseSlow, Mathf.Clamp(spec.strength, 0.5f, 2.2f));
                        break;
                    case PhysicsModifierType.Darkness:
                        if (spec.interval <= 0f || IsPulseActive(spec.interval, spec.duration))
                            darkTarget = Mathf.Max(darkTarget, Mathf.Clamp01(spec.strength));
                        break;
                }
            }

            _speedMultiplier = baseSlow;
            QuakeIntensity = Mathf.Lerp(QuakeIntensity, newQuake, dt * 5f);
            DarknessAlpha = Mathf.Lerp(DarknessAlpha, darkTarget, dt * 3f);
            _quakePhase += dt * 34f;
        }

        private bool IsPulseActive(float interval, float duration)
        {
            if (interval <= 0f) return true;
            float mod = _elapsed % interval;
            return mod >= (interval - Mathf.Max(0.5f, duration));
        }

        public Vector2 GetQuakeOffset()
        {
            if (QuakeIntensity <= 0.005f) return Vector2.zero;
            float amp = QuakeIntensity * 0.14f;
            return new Vector2(Mathf.Sin(_quakePhase) * amp, Mathf.Cos(_quakePhase * 1.37f) * amp * 0.7f);
        }

        public bool HasModifier(PhysicsModifierType type)
        {
            for (int i = 0; i < _activeSpecs.Count; i++)
                if (_activeSpecs[i].ParsedType == type) return true;
            return false;
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<PhysicsController>();
                Instance = null;
            }
        }
    }
}
