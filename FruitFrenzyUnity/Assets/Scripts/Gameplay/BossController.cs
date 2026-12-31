using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Data;
using FruitFrenzy.VFX;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Multi-phase giant fruit boss encounter controller (Mega Watermelon, Royal Pineapple, Dragon Sovereign).
    /// Supports armor transitions, periodic minion fruit spawns, hit-flash, and victory burst sequence.
    /// </summary>
    public class BossController : MonoBehaviour
    {
        public static BossController Instance { get; private set; }

        public string BossId { get; private set; }
        public string BossName { get; private set; }
        public int MaxHp { get; private set; }
        public int CurrentHp { get; private set; }
        public int CurrentPhase { get; private set; } = 1;
        public float HitRadius { get; private set; } = 1.25f;
        public bool IsAlive => CurrentHp > 0;

        private BossSpec _spec;
        private float _age;
        private float _attackTimer;
        private float _flashTimer;
        private Vector3 _basePos = new Vector3(0f, 2.1f, 0f);
        private Renderer _renderer;

        public event System.Action OnBossDefeated;

        private void Awake()
        {
            Instance = this;
            _renderer = GetComponentInChildren<Renderer>();
        }

        public void Initialize(BossSpec spec)
        {
            _spec = spec;
            BossId = spec.bossId;
            BossName = spec.displayName;
            MaxHp = spec.totalHp;
            CurrentHp = spec.totalHp;
            CurrentPhase = 1;
            _age = 0f;
            _attackTimer = spec.attackInterval;
            transform.position = _basePos;

            AudioManager.Instance?.PlaySfx("sfx_boss_roar", 0.95f);
            GameEventBus.Publish(new BossUpdatedEvent(BossName, CurrentHp, MaxHp, CurrentPhase));
        }

        private void Update()
        {
            if (_spec == null || !IsAlive || GameManager.Instance?.CurrentState != GameState.Playing)
                return;

            float dt = Time.deltaTime;
            float speedMul = (PhysicsController.Instance != null ? PhysicsController.Instance.SpeedMultiplier : 1f)
                             * (1f + (CurrentPhase - 1) * 0.28f);
            _age += dt * speedMul;

            // Phase-escalating movement pattern
            float x = Mathf.Sin(_age * 0.95f) * (1.2f + CurrentPhase * 0.22f);
            float y = _basePos.y + Mathf.Sin(_age * 1.9f) * 0.35f;
            transform.position = new Vector3(x, y, 0f);
            transform.Rotate(0f, 28f * speedMul * dt, Mathf.Sin(_age) * 14f * dt);

            if (_flashTimer > 0f)
            {
                _flashTimer -= dt;
                float s = 1.0f + (_flashTimer * 1.6f);
                transform.localScale = Vector3.one * s;
            }
            else
            {
                transform.localScale = Vector3.one;
            }

            _attackTimer -= dt;
            if (_attackTimer <= 0f)
            {
                _attackTimer = Mathf.Max(2.8f, _spec.attackInterval - (CurrentPhase - 1) * 0.9f);
                SpawnMinionWave();
            }
        }

        private void SpawnMinionWave()
        {
            var fm = FruitManager.Instance;
            var rec = GameManager.Instance?.GetFruitRecord(_spec.minionFruit) ?? GameManager.Instance?.GetFruitRecord("apple");
            if (fm == null || rec == null) return;

            for (int i = -1; i <= 1; i += 2)
            {
                Vector3 vel = new Vector3(i * 2.1f, 3.8f, 0f);
                fm.SpawnFruit(rec, MovementPattern.ArcBallistic, transform.position + new Vector3(i * 0.9f, -0.5f, 0f), vel, 0f, false);
            }
        }

        public void ApplyDamage(int amount, Vector3 hitPos, bool isCritical)
        {
            if (!IsAlive) return;
            CurrentHp = Mathf.Max(0, CurrentHp - amount);
            _flashTimer = 0.14f;

            AudioManager.Instance?.PlaySfx("sfx_boss_hit", 0.95f);
            VFXManager.Instance?.SpawnJuiceBurst(hitPos, isCritical ? Color.yellow : new Color(1f, 0.25f, 0.35f), isCritical ? 24 : 14);
            VFXManager.Instance?.ShakeCamera(isCritical ? 0.24f : 0.14f, 0.18f);
            ScoreManager.Instance?.AddDirectScore(isCritical ? 250 : 120, hitPos, isCritical);

            int newPhase = 1 + Mathf.FloorToInt((1f - (float)CurrentHp / Mathf.Max(1, MaxHp)) * Mathf.Max(1, _spec.phases));
            newPhase = Mathf.Clamp(newPhase, 1, _spec.phases);
            if (newPhase > CurrentPhase)
            {
                CurrentPhase = newPhase;
                AudioManager.Instance?.PlaySfx("sfx_armor_crack", 1.0f);
                AudioManager.Instance?.PlaySfx("sfx_boss_roar", 0.85f);
                VFXManager.Instance?.SpawnFloatingText(transform.position + Vector3.up * 0.8f, $"PHASE {CurrentPhase}!", new Color(1f, 0.82f, 0.1f));
            }

            GameEventBus.Publish(new BossUpdatedEvent(BossName, CurrentHp, MaxHp, CurrentPhase));

            if (CurrentHp <= 0)
            {
                AudioManager.Instance?.PlaySfx("sfx_boss_victory", 1.0f);
                HapticManager.Instance?.PlaySuccess();
                VFXManager.Instance?.SpawnJuiceBurst(transform.position, new Color(1f, 0.85f, 0.2f), 45);
                VFXManager.Instance?.ShakeCamera(0.35f, 0.45f);
                ScoreManager.Instance?.AddDirectScore(1500, transform.position, true);
                OnBossDefeated?.Invoke();
                gameObject.SetActive(false);
            }
        }

        private void OnDestroy()
        {
            if (Instance == this) Instance = null;
        }
    }
}
