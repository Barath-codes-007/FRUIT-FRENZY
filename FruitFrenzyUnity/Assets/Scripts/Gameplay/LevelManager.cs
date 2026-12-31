using System.Collections.Generic;
using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Data;
using FruitFrenzy.Progression;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Orchestrates loading any of the 66+ levels, spawning world atmosphere, obstacles,
    /// bosses, tracking objective progress, lives/timer/ammo, and evaluating win/loss states.
    /// </summary>
    public class LevelManager : MonoBehaviour
    {
        public static LevelManager Instance { get; private set; }

        public LevelRecord ActiveLevel { get; private set; }
        public float TimeRemaining { get; private set; }
        public int LivesRemaining { get; private set; }
        public int ObjectiveCurrent { get; private set; }
        public int ObjectiveTarget { get; private set; }
        public float ProgressNormalized => ObjectiveTarget > 0 ? Mathf.Clamp01((float)ObjectiveCurrent / ObjectiveTarget) : 0f;

        private readonly List<GameObject> _spawnedObstacles = new List<GameObject>(8);
        private BossController _activeBoss;
        private bool _levelEnded;

        private void Awake()
        {
            Instance = this;
            ServiceRegistry.Register(this);
            GameEventBus.Subscribe<FruitSlicedEvent>(OnFruitSliced);
        }

        private void Start()
        {
            if (FruitManager.Instance != null)
                FruitManager.Instance.OnFruitMissed += HandleFruitMissed;

            int lvlId = GameManager.Instance != null ? GameManager.Instance.SelectedLevelId : 1;
            LoadLevel(lvlId);
        }

        public void LoadLevel(int levelId)
        {
            var gm = GameManager.Instance;
            if (gm == null) return;

            ActiveLevel = gm.GetLevelRecord(levelId) ?? gm.GetLevelRecord(1);
            if (ActiveLevel == null) return;

            _levelEnded = false;
            ClearArena();

            TimeRemaining = ActiveLevel.timeLimitSeconds > 0 ? ActiveLevel.timeLimitSeconds : 60f;
            LivesRemaining = Mathf.Max(1, ActiveLevel.maxLives);
            ObjectiveCurrent = 0;
            ObjectiveTarget = ActiveLevel.targetCount;

            ApplyWorldTheme(ActiveLevel.worldId);
            PhysicsController.Instance?.ConfigureForLevel(ActiveLevel);
            ScoreManager.Instance?.ResetRun();
            ComboManager.Instance?.ResetRun();
            LauncherController.Instance?.ConfigureForLevel(ActiveLevel.maxAmmo, ActiveLevel.ParsedMode == GameMode.Shooter);

            SpawnObstacles();
            if (ActiveLevel.boss != null) SpawnBoss(ActiveLevel.boss);

            FruitSpawner.Instance?.BeginForLevel(ActiveLevel);
            gm.SetState(GameState.Playing, ActiveLevel.levelId);
        }

        private void ApplyWorldTheme(int worldId)
        {
            var world = GameManager.Instance?.GetWorldRecord(worldId);
            if (world == null) return;

            if (Camera.main != null && ColorUtility.TryParseHtmlString(world.skyTopHex, out var bg))
                Camera.main.backgroundColor = bg;

            AudioManager.Instance?.PlayMusic(world.musicKey);
        }

        private void SpawnObstacles()
        {
            if (ActiveLevel.obstacles == null) return;
            foreach (var spec in ActiveLevel.obstacles)
            {
                GameObject go = spec.type == "Bumper" || spec.type == "Shield"
                    ? GameObject.CreatePrimitive(PrimitiveType.Cylinder)
                    : GameObject.CreatePrimitive(PrimitiveType.Cube);

                go.name = $"Obstacle_{spec.type}";
                var col = go.GetComponent<Collider>();
                if (col != null) Destroy(col);

                if (spec.type == "Bumper" || spec.type == "Shield")
                {
                    go.transform.rotation = Quaternion.Euler(90f, 0f, 0f);
                    go.transform.localScale = new Vector3(spec.width, 0.14f, spec.width);
                }
                else if (spec.type == "RotatingRing")
                {
                    go.transform.localScale = new Vector3(spec.width * 2f, 0.08f, 0.08f);
                }
                else
                {
                    go.transform.localScale = new Vector3(spec.width, 0.32f, 0.35f);
                }

                var rend = go.GetComponent<Renderer>();
                if (rend != null)
                {
                    rend.material.color = spec.type switch
                    {
                        "Bumper" => new Color(0.88f, 0.43f, 0.23f),
                        "Shield" => new Color(0.62f, 0.72f, 0.82f),
                        "RotatingRing" => new Color(0.95f, 0.75f, 0.2f),
                        _ => new Color(0.45f, 0.28f, 0.16f)
                    };
                }

                var ctrl = go.AddComponent<ObstacleController>();
                ctrl.Initialize(spec);
                _spawnedObstacles.Add(go);
            }
        }

        private void SpawnBoss(BossSpec spec)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            go.name = spec.meshName;
            go.transform.localScale = Vector3.one * 2.15f;
            var col = go.GetComponent<Collider>();
            if (col != null) Destroy(col);
            var rend = go.GetComponent<Renderer>();
            if (rend != null)
            {
                rend.material.color = spec.bossId switch
                {
                    "boss_melon" => new Color(0.18f, 0.56f, 0.22f),
                    "boss_pineapple" => new Color(0.94f, 0.68f, 0.12f),
                    _ => new Color(0.86f, 0.15f, 0.52f)
                };
            }
            _activeBoss = go.AddComponent<BossController>();
            _activeBoss.Initialize(spec);
            _activeBoss.OnBossDefeated += () =>
            {
                ObjectiveCurrent = ObjectiveTarget;
                CompleteLevel(true, "Boss Defeated!");
            };
        }

        private void OnFruitSliced(FruitSlicedEvent ev)
        {
            if (_levelEnded || ActiveLevel == null) return;
            var obj = ActiveLevel.ParsedObjective;
            if (obj == ObjectiveType.SliceCount || obj == ObjectiveType.HitTargets || obj == ObjectiveType.Precision)
            {
                ObjectiveCurrent++;
                if (ObjectiveCurrent >= ObjectiveTarget)
                    CompleteLevel(true, "Objective Complete!");
            }
            else if (obj == ObjectiveType.Score)
            {
                ObjectiveCurrent = ScoreManager.Instance != null ? ScoreManager.Instance.CurrentScore : 0;
                if (ObjectiveCurrent >= ObjectiveTarget)
                    CompleteLevel(true, "Target Score Reached!");
            }
        }

        private void HandleFruitMissed(int missedTotal)
        {
            if (_levelEnded || ActiveLevel == null) return;
            LivesRemaining = Mathf.Max(0, ActiveLevel.maxLives - missedTotal);
            if (LivesRemaining <= 0)
            {
                CompleteLevel(false, "Out of Lives!");
            }
        }

        private void Update()
        {
            if (_levelEnded || ActiveLevel == null || GameManager.Instance?.CurrentState != GameState.Playing)
                return;

            TimeRemaining -= Time.deltaTime;
            if (ActiveLevel.ParsedObjective == ObjectiveType.SurviveTime)
            {
                ObjectiveCurrent = Mathf.FloorToInt(ActiveLevel.timeLimitSeconds - Mathf.Max(0f, TimeRemaining));
            }
            else if (ActiveLevel.ParsedObjective == ObjectiveType.Endless)
            {
                ObjectiveCurrent = ScoreManager.Instance != null ? ScoreManager.Instance.SlicedCount : 0;
            }

            if (TimeRemaining <= 0f)
            {
                if (ActiveLevel.ParsedObjective == ObjectiveType.SurviveTime || ActiveLevel.ParsedObjective == ObjectiveType.Endless)
                    CompleteLevel(true, "Survived!");
                else
                    CompleteLevel(false, "Time's Up!");
            }
        }

        private void CompleteLevel(bool victory, string reason)
        {
            if (_levelEnded) return;
            _levelEnded = true;
            FruitSpawner.Instance?.StopSpawning();

            int score = ScoreManager.Instance != null ? ScoreManager.Instance.CurrentScore : 0;
            int stars = victory && ScoreManager.Instance != null ? ScoreManager.Instance.ComputeStars(ActiveLevel.starThresholds) : 0;

            ProgressionManager.Instance?.RecordLevelResult(ActiveLevel, victory, score, stars, score / 40);

            if (victory)
            {
                AudioManager.Instance?.PlaySfx("sfx_level_complete", 1.0f);
                HapticManager.Instance?.PlaySuccess();
                GameManager.Instance.SetState(GameState.Victory, ActiveLevel.levelId, stars, reason);
            }
            else
            {
                AudioManager.Instance?.PlaySfx("sfx_level_fail", 0.9f);
                HapticManager.Instance?.PlayError();
                GameManager.Instance.SetState(GameState.Defeat, ActiveLevel.levelId, 0, reason);
            }
        }

        public void RetryLevel()
        {
            LoadLevel(ActiveLevel != null ? ActiveLevel.levelId : 1);
        }

        public void NextLevel()
        {
            int nextId = ActiveLevel != null ? ActiveLevel.levelId + 1 : 1;
            if (GameManager.Instance.GetLevelRecord(nextId) == null) nextId = 1;
            LoadLevel(nextId);
        }

        private void ClearArena()
        {
            FruitManager.Instance?.ClearAll();
            for (int i = 0; i < _spawnedObstacles.Count; i++)
                if (_spawnedObstacles[i] != null) Destroy(_spawnedObstacles[i]);
            _spawnedObstacles.Clear();
            if (_activeBoss != null)
            {
                Destroy(_activeBoss.gameObject);
                _activeBoss = null;
            }
        }

        private void OnDestroy()
        {
            GameEventBus.Unsubscribe<FruitSlicedEvent>(OnFruitSliced);
            if (FruitManager.Instance != null)
                FruitManager.Instance.OnFruitMissed -= HandleFruitMissed;
            if (Instance == this)
            {
                ServiceRegistry.Unregister<LevelManager>();
                Instance = null;
            }
        }
    }
}
