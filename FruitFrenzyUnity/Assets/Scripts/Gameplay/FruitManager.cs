using System.Collections.Generic;
using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Data;
using FruitFrenzy.Progression;
using FruitFrenzy.VFX;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Tracks all active fruits & separated halves, executes special fruit powers
    /// (Golden, Frozen, Rainbow, Giant, Mystery), and manages clean recycling.
    /// </summary>
    public class FruitManager : MonoBehaviour
    {
        public static FruitManager Instance { get; private set; }

        public List<FruitEntity> ActiveFruits { get; } = new List<FruitEntity>(32);
        private readonly List<FruitEntity> _activeHalves = new List<FruitEntity>(48);
        private readonly Dictionary<string, FruitEntity> _wholePrefabs = new Dictionary<string, FruitEntity>(24);
        private readonly Dictionary<string, FruitEntity> _halfPrefabs = new Dictionary<string, FruitEntity>(32);

        private Transform _container;
        private int _missedCount;

        public event System.Action<int> OnFruitMissed;

        private void Awake()
        {
            Instance = this;
            ServiceRegistry.Register(this);
            _container = new GameObject("FruitContainer").transform;
            _container.SetParent(transform, false);
        }

        public void RegisterPrefabs(string key, FruitEntity wholePrefab, FruitEntity halfLPrefab, FruitEntity halfRPrefab)
        {
            if (wholePrefab != null) _wholePrefabs[key] = wholePrefab;
            if (halfLPrefab != null) _halfPrefabs[key + "_L"] = halfLPrefab;
            if (halfRPrefab != null) _halfPrefabs[key + "_R"] = halfRPrefab;
        }

        public FruitEntity SpawnFruit(FruitRecord record, MovementPattern pattern, Vector3 pos, Vector3 vel, float phase, bool mirrored)
        {
            FruitEntity entity = null;
            if (!_wholePrefabs.TryGetValue(record.id, out var prefab) || prefab == null)
            {
                var resPrefab = Resources.Load<GameObject>($"Prefabs/Fruits/{record.meshWhole}");
                if (resPrefab != null)
                {
                    var fe = resPrefab.GetComponent<FruitEntity>() ?? resPrefab.AddComponent<FruitEntity>();
                    _wholePrefabs[record.id] = fe;
                    prefab = fe;
                }
            }

            if (prefab != null)
            {
                entity = Instantiate(prefab, pos, Quaternion.identity, _container);
            }
            else
            {
                // Procedural fallback mesh if Editor builder has not generated prefabs yet
                var go = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                go.name = $"Fruit_{record.id}";
                go.transform.SetParent(_container, false);
                var col = go.GetComponent<Collider>();
                if (col != null) Destroy(col);
                var rend = go.GetComponent<Renderer>();
                if (rend != null && ColorUtility.TryParseHtmlString(record.skinHex, out var c))
                    rend.material.color = c;
                entity = go.AddComponent<FruitEntity>();
            }

            entity.Initialize(record, pattern, pos, vel, phase, mirrored);
            ActiveFruits.Add(entity);
            return entity;
        }

        public void HandleFruitSliced(FruitEntity fruit, Vector2 sliceDir, bool isCritical)
        {
            var rec = fruit.Record;
            Vector3 pos = fruit.transform.position;
            Quaternion rot = fruit.transform.rotation;

            ColorUtility.TryParseHtmlString(rec.juiceHex, out var juiceCol);
            AudioManager.Instance?.PlaySfx(rec.sfxKey, 0.95f);
            if (isCritical)
            {
                AudioManager.Instance?.PlaySfx("sfx_critical_slice", 0.9f, 0.02f);
                GameManager.Instance?.TriggerHitStop(0.044f, 0.05f);
                HapticManager.Instance?.PlayHeavy();
            }
            else
            {
                GameManager.Instance?.TriggerHitStop(0.026f, 0.14f);
                HapticManager.Instance?.PlayLight();
            }

            VFXManager.Instance?.SpawnJuiceBurst(pos, juiceCol, isCritical ? 22 : 14);
            VFXManager.Instance?.SpawnSplashDecal(pos, juiceCol);
            VFXManager.Instance?.ShakeCamera(isCritical ? 0.16f : 0.07f, 0.16f);

            ApplySpecialEffect(rec.ParsedSpecialType, pos);
            ProgressionManager.Instance?.DiscoverFruit(rec.id, rec.ParsedSpecialType);

            SpawnSlicedHalves(rec, pos, rot, sliceDir, fruit.Velocity);
            GameEventBus.Publish(new FruitSlicedEvent(rec.id, rec.ParsedSpecialType, pos, sliceDir, isCritical, rec.basePoints, juiceCol));

            ActiveFruits.Remove(fruit);
            Destroy(fruit.gameObject);
        }

        private void ApplySpecialEffect(SpecialFruitType st, Vector3 pos)
        {
            switch (st)
            {
                case SpecialFruitType.Golden:
                    ProgressionManager.Instance?.AddCoins(25);
                    VFXManager.Instance?.SpawnFloatingText(pos + Vector3.up * 0.4f, "+25 COINS!", new Color(1f, 0.85f, 0.1f));
                    break;
                case SpecialFruitType.Frozen:
                    PhysicsController.Instance?.TriggerFreezeEffect(5.0f, 0.42f);
                    VFXManager.Instance?.SpawnFloatingText(pos + Vector3.up * 0.4f, "FREEZE!", new Color(0.22f, 0.74f, 0.97f));
                    break;
                case SpecialFruitType.Rainbow:
                    ComboManager.Instance?.BoostRainbowCombo();
                    VFXManager.Instance?.SpawnFloatingText(pos + Vector3.up * 0.4f, "RAINBOW 2x!", new Color(0.95f, 0.3f, 0.65f));
                    break;
                case SpecialFruitType.Giant:
                    ProgressionManager.Instance?.AddCoins(35);
                    VFXManager.Instance?.SpawnFloatingText(pos + Vector3.up * 0.4f, "TITAN BONUS!", new Color(1f, 0.55f, 0.1f));
                    break;
                case SpecialFruitType.Mystery:
                    int roll = Random.Range(0, 3);
                    if (roll == 0) { PhysicsController.Instance?.TriggerFreezeEffect(4f, 0.5f); VFXManager.Instance?.SpawnFloatingText(pos, "TIME WARP!", Color.cyan); }
                    else if (roll == 1) { ProgressionManager.Instance?.AddCoins(40); VFXManager.Instance?.SpawnFloatingText(pos, "JACKPOT +40!", Color.yellow); }
                    else { ComboManager.Instance?.BoostRainbowCombo(); VFXManager.Instance?.SpawnFloatingText(pos, "COMBO SURGE!", Color.magenta); }
                    break;
            }
        }

        private void SpawnSlicedHalves(FruitRecord rec, Vector3 pos, Quaternion rot, Vector2 sliceDir, Vector3 baseVel)
        {
            Vector2 perp = new Vector2(-sliceDir.y, sliceDir.x).normalized;
            float impulse = rec.sliceImpulse;

            SpawnHalf(rec, "_L", pos, rot, baseVel * 0.45f + new Vector3(-perp.x * impulse, Mathf.Abs(perp.y) * impulse * 0.4f + 2.2f, -0.35f),
                new Vector3(Random.Range(-180f, 180f), -260f, 220f));
            SpawnHalf(rec, "_R", pos, rot, baseVel * 0.45f + new Vector3(perp.x * impulse, Mathf.Abs(perp.y) * impulse * 0.4f + 2.2f, -0.35f),
                new Vector3(Random.Range(-180f, 180f), 260f, -220f));
        }

        private void SpawnHalf(FruitRecord rec, string suffix, Vector3 pos, Quaternion rot, Vector3 vel, Vector3 spin)
        {
            FruitEntity halfEntity;
            string meshKey = suffix == "_L" ? rec.meshHalfL : rec.meshHalfR;
            if (!_halfPrefabs.TryGetValue(rec.id + suffix, out var prefab) || prefab == null)
            {
                var resPrefab = Resources.Load<GameObject>($"Prefabs/Fruits/{meshKey}");
                if (resPrefab != null)
                {
                    var fe = resPrefab.GetComponent<FruitEntity>() ?? resPrefab.AddComponent<FruitEntity>();
                    _halfPrefabs[rec.id + suffix] = fe;
                    prefab = fe;
                }
            }

            if (prefab != null)
            {
                halfEntity = Instantiate(prefab, pos, rot, _container);
            }
            else
            {
                var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
                go.transform.SetParent(_container, false);
                go.transform.localScale = new Vector3(rec.radius * 0.7f, rec.radius * 1.1f, rec.radius * 0.45f);
                var col = go.GetComponent<Collider>();
                if (col != null) Destroy(col);
                var rend = go.GetComponent<Renderer>();
                if (rend != null && ColorUtility.TryParseHtmlString(rec.juiceHex, out var c))
                    rend.material.color = c;
                halfEntity = go.AddComponent<FruitEntity>();
            }
            halfEntity.InitializeAsHalf(pos, vel, rot, spin);
            _activeHalves.Add(halfEntity);
        }

        private void Update()
        {
            if (GameManager.Instance == null || GameManager.Instance.CurrentState != GameState.Playing)
                return;

            float dt = Time.deltaTime;
            var phys = PhysicsController.Instance;
            float grav = phys != null ? phys.ActiveGravity : -12.5f;
            float wind = phys != null ? phys.WindAccelX : 0f;
            float speed = phys != null ? phys.SpeedMultiplier : 1f;
            bool frozen = phys != null && phys.FreezeRemaining > 0f;

            for (int i = ActiveFruits.Count - 1; i >= 0; i--)
            {
                var f = ActiveFruits[i];
                if (f == null) { ActiveFruits.RemoveAt(i); continue; }
                f.StepSimulation(dt, grav, wind, speed, frozen);

                if (f.IsOutOfBounds() && !f.IsSliced)
                {
                    bool countsAsMiss = GameManager.Instance.SelectedMode == GameMode.Slice &&
                                        f.Record.ParsedSpecialType == SpecialFruitType.None;
                    ActiveFruits.RemoveAt(i);
                    Destroy(f.gameObject);
                    if (countsAsMiss)
                    {
                        _missedCount++;
                        OnFruitMissed?.Invoke(_missedCount);
                    }
                }
            }

            for (int i = _activeHalves.Count - 1; i >= 0; i--)
            {
                var h = _activeHalves[i];
                if (h == null) { _activeHalves.RemoveAt(i); continue; }
                h.StepSimulation(dt, grav, wind, 1f, false);
                if (h.IsOutOfBounds())
                {
                    _activeHalves.RemoveAt(i);
                    Destroy(h.gameObject);
                }
            }
        }

        public void ClearAll()
        {
            for (int i = 0; i < ActiveFruits.Count; i++) if (ActiveFruits[i] != null) Destroy(ActiveFruits[i].gameObject);
            for (int i = 0; i < _activeHalves.Count; i++) if (_activeHalves[i] != null) Destroy(_activeHalves[i].gameObject);
            ActiveFruits.Clear();
            _activeHalves.Clear();
            _missedCount = 0;
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                ServiceRegistry.Unregister<FruitManager>();
                Instance = null;
            }
        }
    }
}
