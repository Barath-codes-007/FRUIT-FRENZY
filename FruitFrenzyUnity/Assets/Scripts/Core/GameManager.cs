using System.Collections;
using FruitFrenzy.Audio;
using FruitFrenzy.Data;
using FruitFrenzy.Progression;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace FruitFrenzy.Core
{
    /// <summary>
    /// Top-level application state machine, frame-rate arbitration, pause & hit-stop stack.
    /// </summary>
    [DefaultExecutionOrder(-100)]
    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }

        public GameState CurrentState { get; private set; } = GameState.Boot;
        public int SelectedLevelId { get; private set; } = 1;
        public GameMode SelectedMode { get; private set; } = GameMode.Slice;
        public int SelectedWorldId { get; private set; } = 1;

        public FruitDatabase FruitsDb { get; private set; }
        public LevelDatabase LevelsDb { get; private set; }
        public ProgressionDatabase ProgressionDb { get; private set; }

        private float _activeTimeScale = 1f;
        private float _hitStopTimer;
        private Coroutine _hitStopRoutine;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);

            ServiceRegistry.Register(this);
            LoadDatabases();
            ApplyDevicePreferences();
        }

        private void Start()
        {
            SetState(GameState.Menu);
        }

        private void LoadDatabases()
        {
            var fruitsAsset = Resources.Load<TextAsset>("Data/fruits");
            var levelsAsset = Resources.Load<TextAsset>("Data/levels");
            var progAsset = Resources.Load<TextAsset>("Data/progression");

            FruitsDb = fruitsAsset != null ? JsonUtility.FromJson<FruitDatabase>(fruitsAsset.text) : new FruitDatabase();
            LevelsDb = levelsAsset != null ? JsonUtility.FromJson<LevelDatabase>(levelsAsset.text) : new LevelDatabase();
            ProgressionDb = progAsset != null ? JsonUtility.FromJson<ProgressionDatabase>(progAsset.text) : new ProgressionDatabase();
        }

        public void ApplyDevicePreferences()
        {
            var save = SaveManager.Instance != null ? SaveManager.Instance.Data : new SaveData();
            int refresh = 60;
#if UNITY_IOS
            if (save.highRefreshRate && Screen.currentResolution.refreshRateRatio.value >= 100.0)
                refresh = 120;
#endif
            Application.targetFrameRate = refresh;
            Screen.orientation = ScreenOrientation.Portrait;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
            QualitySettings.vSyncCount = 0;

            ApplyQualityTier((QualityTier)Mathf.Clamp(save.qualityTier, 0, 2));
        }

        public void ApplyQualityTier(QualityTier tier)
        {
            switch (tier)
            {
                case QualityTier.Low:
                    QualitySettings.shadowDistance = 0f;
                    QualitySettings.antiAliasing = 0;
                    break;
                case QualityTier.Balanced:
                    QualitySettings.shadowDistance = 12f;
                    QualitySettings.antiAliasing = 2;
                    break;
                case QualityTier.High:
                    QualitySettings.shadowDistance = 20f;
                    QualitySettings.antiAliasing = 4;
                    break;
            }
        }

        public void SetState(GameState newState, int levelId = -1, int stars = 0, string reason = "")
        {
            CurrentState = newState;
            if (levelId > 0) SelectedLevelId = levelId;

            if (newState == GameState.Paused)
            {
                Time.timeScale = 0f;
            }
            else
            {
                Time.timeScale = _activeTimeScale;
            }

            GameEventBus.Publish(new LevelStateEvent(newState, SelectedLevelId, stars, reason));
        }

        public void SetBaseTimeScale(float scale)
        {
            _activeTimeScale = Mathf.Clamp(scale, 0.2f, 2.0f);
            if (CurrentState == GameState.Playing && _hitStopTimer <= 0f)
            {
                Time.timeScale = _activeTimeScale;
            }
        }

        public void TriggerHitStop(float realSeconds = 0.038f, float freezeScale = 0.06f)
        {
            if (CurrentState != GameState.Playing) return;
            _hitStopTimer = Mathf.Max(_hitStopTimer, realSeconds);
            if (_hitStopRoutine == null)
                _hitStopRoutine = StartCoroutine(HitStopCoroutine(freezeScale));
        }

        private IEnumerator HitStopCoroutine(float freezeScale)
        {
            Time.timeScale = freezeScale;
            while (_hitStopTimer > 0f)
            {
                if (CurrentState != GameState.Playing) break;
                _hitStopTimer -= Time.unscaledDeltaTime;
                yield return null;
            }
            _hitStopTimer = 0f;
            _hitStopRoutine = null;
            if (CurrentState == GameState.Playing)
                Time.timeScale = _activeTimeScale;
        }

        public void SelectMode(GameMode mode)
        {
            SelectedMode = mode;
        }

        public void SelectWorld(int worldId)
        {
            SelectedWorldId = Mathf.Clamp(worldId, 1, 6);
        }

        public void StartLevel(int levelId)
        {
            SelectedLevelId = Mathf.Clamp(levelId, 1, Mathf.Max(1, LevelsDb.levels.Count));
            var rec = GetLevelRecord(SelectedLevelId);
            if (rec != null)
            {
                SelectedMode = rec.ParsedMode;
                SelectedWorldId = rec.worldId;
            }
            _activeTimeScale = 1f;
            Time.timeScale = 1f;
            HapticManager.Instance?.PlaySelection();

            if (SceneManager.GetActiveScene().name != "Gameplay")
            {
                SetState(GameState.Transition, SelectedLevelId);
                SceneManager.LoadScene("Gameplay");
            }
            else
            {
                SetState(GameState.Playing, SelectedLevelId);
            }
        }

        public void ReturnToMainMenu()
        {
            _activeTimeScale = 1f;
            Time.timeScale = 1f;
            if (SceneManager.GetActiveScene().name != "MainMenu")
            {
                SceneManager.LoadScene("MainMenu");
            }
            SetState(GameState.Menu);
        }

        public void TogglePause()
        {
            if (CurrentState == GameState.Playing)
                SetState(GameState.Paused, SelectedLevelId);
            else if (CurrentState == GameState.Paused)
                SetState(GameState.Playing, SelectedLevelId);
        }

        public FruitRecord GetFruitRecord(string fruitId)
        {
            if (FruitsDb == null) return null;
            for (int i = 0; i < FruitsDb.fruits.Count; i++)
                if (FruitsDb.fruits[i].id == fruitId) return FruitsDb.fruits[i];
            return null;
        }

        public LevelRecord GetLevelRecord(int levelId)
        {
            if (LevelsDb == null) return null;
            for (int i = 0; i < LevelsDb.levels.Count; i++)
                if (LevelsDb.levels[i].levelId == levelId) return LevelsDb.levels[i];
            return null;
        }

        public WorldRecord GetWorldRecord(int worldId)
        {
            if (LevelsDb == null) return null;
            for (int i = 0; i < LevelsDb.worlds.Count; i++)
                if (LevelsDb.worlds[i].worldId == worldId) return LevelsDb.worlds[i];
            return null;
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<GameManager>();
                Instance = null;
            }
        }
    }
}
