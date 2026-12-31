using System.Collections.Generic;
using FruitFrenzy.Core;
using FruitFrenzy.Data;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Wave & formation scheduler supporting simultaneous arcs, fans, mirrored pairs,
    /// stationary shooter racks, survival escalation, and endless loops.
    /// </summary>
    public class FruitSpawner : MonoBehaviour
    {
        public static FruitSpawner Instance { get; private set; }

        private LevelRecord _level;
        private float _spawnTimer;
        private int _waveIndex;
        private bool _spawning;

        private void Awake()
        {
            Instance = this;
            ServiceRegistry.Register(this);
        }

        public void BeginForLevel(LevelRecord level)
        {
            _level = level;
            _waveIndex = 0;
            _spawnTimer = 0.45f;
            _spawning = true;

            // In Shooter mode with static/patrol patterns, pre-populate initial target gallery
            if (level.ParsedMode == GameMode.Shooter && level.ParsedObjective != ObjectiveType.DefeatBoss)
            {
                SpawnShooterFormation(Mathf.Min(level.targetCount, 6));
            }
        }

        public void StopSpawning()
        {
            _spawning = false;
        }

        private void Update()
        {
            if (!_spawning || _level == null || GameManager.Instance.CurrentState != GameState.Playing)
                return;

            var fm = FruitManager.Instance;
            if (fm == null) return;

            if (_level.ParsedMode == GameMode.Shooter)
            {
                if (_level.ParsedObjective != ObjectiveType.DefeatBoss && fm.ActiveFruits.Count < 4)
                {
                    _spawnTimer -= Time.deltaTime;
                    if (_spawnTimer <= 0f)
                    {
                        SpawnShooterFormation(3);
                        _spawnTimer = 1.6f;
                    }
                }
                return;
            }

            // Slice mode continuous waves
            _spawnTimer -= Time.deltaTime * (PhysicsController.Instance != null ? PhysicsController.Instance.SpeedMultiplier : 1f);
            if (_spawnTimer <= 0f)
            {
                _waveIndex++;
                int diff = DifficultyManager.Instance != null
                    ? DifficultyManager.Instance.GetEffectiveDifficulty(_level.difficulty, _waveIndex)
                    : _level.difficulty;

                int count = Mathf.Clamp(2 + (_waveIndex % 3) + diff / 4, 2, 6);
                SpawnSliceWave(count);

                float baseInterval = Mathf.Lerp(2.15f, 1.05f, (diff - 1) / 9f);
                _spawnTimer = baseInterval * Random.Range(0.86f, 1.14f);
            }
        }

        private void SpawnSliceWave(int count)
        {
            var fm = FruitManager.Instance;
            var gm = GameManager.Instance;
            bool mirror = PhysicsController.Instance != null && PhysicsController.Instance.MirrorMovement;

            for (int i = 0; i < count; i++)
            {
                var rec = PickFruitRecord(gm);
                if (rec == null) continue;

                float spreadX = count > 1 ? Mathf.Lerp(-1.85f, 1.85f, (float)i / (count - 1)) : 0f;
                spreadX += Random.Range(-0.28f, 0.28f);

                bool reverseGrav = PhysicsController.Instance != null && PhysicsController.Instance.ActiveGravity > 0f;
                Vector3 startPos = reverseGrav
                    ? new Vector3(spreadX, 5.2f, 0f)
                    : new Vector3(spreadX, -5.2f, 0f);

                float launchSpeed = Random.Range(10.6f, 12.8f) * (reverseGrav ? -1f : 1f);
                float driftX = -spreadX * Random.Range(0.45f, 0.85f) + Random.Range(-0.9f, 0.9f);
                Vector3 vel = new Vector3(driftX, launchSpeed, 0f);

                MovementPattern pat = _level.ParsedPattern;
                if (pat == MovementPattern.Stationary) pat = MovementPattern.ArcBallistic;

                fm.SpawnFruit(rec, pat, startPos, vel, i * 0.7f, mirror && (i % 2 == 1));
            }
        }

        private void SpawnShooterFormation(int count)
        {
            var fm = FruitManager.Instance;
            var gm = GameManager.Instance;
            bool mirror = PhysicsController.Instance != null && PhysicsController.Instance.MirrorMovement;

            for (int i = 0; i < count; i++)
            {
                var rec = PickFruitRecord(gm);
                if (rec == null) continue;

                float x = count > 1 ? Mathf.Lerp(-1.75f, 1.75f, (float)i / (count - 1)) : 0f;
                float y = 1.6f + (i % 2) * 1.15f + Random.Range(-0.25f, 0.25f);
                Vector3 vel = _level.ParsedPattern == MovementPattern.BounceArena
                    ? new Vector3(Random.Range(-2.6f, 2.6f), Random.Range(1.2f, 3.2f), 0f)
                    : Vector3.zero;

                fm.SpawnFruit(rec, _level.ParsedPattern, new Vector3(x, y, 0f), vel, i * 1.05f, mirror && (i % 2 == 1));
            }
        }

        private FruitRecord PickFruitRecord(GameManager gm)
        {
            if (Random.value < _level.specialFruitChance)
            {
                string[] specials = { "special_golden", "special_frozen", "special_rainbow", "special_giant", "special_mystery" };
                return gm.GetFruitRecord(specials[Random.Range(0, specials.Length)]);
            }

            List<string> pool = _level.fruitPool;
            if (pool == null || pool.Count == 0) return gm.GetFruitRecord("apple");
            string id = pool[Random.Range(0, pool.Count)];
            return gm.GetFruitRecord(id) ?? gm.GetFruitRecord("apple");
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<FruitSpawner>();
                Instance = null;
            }
        }
    }
}
