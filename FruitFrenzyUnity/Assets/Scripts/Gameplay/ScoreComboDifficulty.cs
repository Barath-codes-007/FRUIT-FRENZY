using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Progression;
using FruitFrenzy.VFX;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    public class ComboManager : MonoBehaviour
    {
        public static ComboManager Instance { get; private set; }

        [SerializeField] private float comboWindowSeconds = 2.1f;

        public int ComboCount { get; private set; }
        public int Multiplier { get; private set; } = 1;
        public int BestComboThisRun { get; private set; }
        private float _timer;
        private bool _rainbowActive;

        private void Awake()
        {
            Instance = this;
            ServiceRegistry.Register(this);
        }

        public void ResetRun()
        {
            ComboCount = 0;
            Multiplier = 1;
            BestComboThisRun = 0;
            _timer = 0f;
            _rainbowActive = false;
            GameEventBus.Publish(new ComboChangedEvent(0, 1, 0f));
        }

        public int RegisterHit(bool isCritical)
        {
            ComboCount += isCritical ? 2 : 1;
            BestComboThisRun = Mathf.Max(BestComboThisRun, ComboCount);
            _timer = comboWindowSeconds;

            int baseMult = Mathf.Clamp(1 + ComboCount / 3, 1, 8);
            Multiplier = _rainbowActive ? Mathf.Min(16, baseMult * 2) : baseMult;

            if (ComboCount >= 2)
                AudioManager.Instance?.PlayComboSfx(ComboCount);

            GameEventBus.Publish(new ComboChangedEvent(ComboCount, Multiplier, 1f));
            return Multiplier;
        }

        public void BoostRainbowCombo()
        {
            _rainbowActive = true;
            _timer = comboWindowSeconds + 2.5f;
            Multiplier = Mathf.Min(16, Multiplier * 2);
            GameEventBus.Publish(new ComboChangedEvent(ComboCount, Multiplier, 1f));
        }

        private void Update()
        {
            if (ComboCount <= 0 || GameManager.Instance?.CurrentState != GameState.Playing) return;
            _timer -= Time.deltaTime;
            if (_timer <= 0f)
            {
                ResetRun();
            }
            else
            {
                GameEventBus.Publish(new ComboChangedEvent(ComboCount, Multiplier, Mathf.Clamp01(_timer / comboWindowSeconds)));
            }
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<ComboManager>();
                Instance = null;
            }
        }
    }

    public class ScoreManager : MonoBehaviour
    {
        public static ScoreManager Instance { get; private set; }

        public int CurrentScore { get; private set; }
        public int SlicedCount { get; private set; }
        public int CriticalCount { get; private set; }

        private void Awake()
        {
            Instance = this;
            ServiceRegistry.Register(this);
            GameEventBus.Subscribe<FruitSlicedEvent>(OnFruitSliced);
        }

        public void ResetRun()
        {
            CurrentScore = 0;
            SlicedCount = 0;
            CriticalCount = 0;
            GameEventBus.Publish(new ScoreChangedEvent(0, 0, Vector3.zero, false));
        }

        private void OnFruitSliced(FruitSlicedEvent ev)
        {
            SlicedCount++;
            if (ev.IsCritical) CriticalCount++;

            int mult = ComboManager.Instance != null ? ComboManager.Instance.RegisterHit(ev.IsCritical) : 1;
            int critBonus = ev.IsCritical ? 2 : 1;
            int gained = ev.BasePoints * critBonus * mult;

            CurrentScore += gained;
            ProgressionManager.Instance?.RecordSlice(ev.IsCritical, ComboManager.Instance != null ? ComboManager.Instance.ComboCount : 1);

            string label = ev.IsCritical ? $"CRIT! +{gained}" : $"+{gained}";
            Color col = ev.IsCritical ? new Color(1f, 0.85f, 0.1f) : Color.white;
            VFXManager.Instance?.SpawnFloatingText(ev.WorldPosition, label, col);
            GameEventBus.Publish(new ScoreChangedEvent(CurrentScore, gained, ev.WorldPosition, ev.IsCritical));
        }

        public void AddDirectScore(int amount, Vector3 worldPos, bool isCritical)
        {
            CurrentScore += amount;
            VFXManager.Instance?.SpawnFloatingText(worldPos, $"+{amount}", isCritical ? new Color(1f, 0.85f, 0.1f) : Color.white);
            GameEventBus.Publish(new ScoreChangedEvent(CurrentScore, amount, worldPos, isCritical));
        }

        public int ComputeStars(int[] thresholds)
        {
            if (thresholds == null || thresholds.Length < 3) return 1;
            if (CurrentScore >= thresholds[2]) return 3;
            if (CurrentScore >= thresholds[1]) return 2;
            if (CurrentScore >= thresholds[0]) return 1;
            return 1; // Clearing objective always awards at least 1 star
        }

        private void OnDestroy()
        {
            GameEventBus.Unsubscribe<FruitSlicedEvent>(OnFruitSliced);
            if (Instance == this)
            {
                ServiceRegistry.Unregister<ScoreManager>();
                Instance = null;
            }
        }
    }

    public class DifficultyManager : MonoBehaviour
    {
        public static DifficultyManager Instance { get; private set; }

        private void Awake()
        {
            Instance = this;
            ServiceRegistry.Register(this);
        }

        public int GetEffectiveDifficulty(int baseDifficulty, int waveIndex)
        {
            bool endless = PhysicsController.Instance != null && (PhysicsController.Instance.EndlessMode || PhysicsController.Instance.SurvivalMode);
            if (!endless) return Mathf.Clamp(baseDifficulty, 1, 10);
            return Mathf.Clamp(baseDifficulty + waveIndex / 5, 1, 14);
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<DifficultyManager>();
                Instance = null;
            }
        }
    }
}
