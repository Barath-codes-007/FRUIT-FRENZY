using FruitFrenzy.Audio;
using FruitFrenzy.Core;
using FruitFrenzy.Progression;
using FruitFrenzy.VFX;
using UnityEngine;

namespace FruitFrenzy.Gameplay
{
    /// <summary>
    /// Swept ballistic projectile handling fruit hits, bounce bumpers, steel shields,
    /// moving barriers, bosses, and special payloads (Piercing, Explosive, Freeze).
    /// </summary>
    public class ProjectileController : MonoBehaviour
    {
        public Vector3 Velocity;
        public ProjectileType Type { get; private set; }
        public float Radius { get; private set; } = 0.20f;

        private int _bounces;
        private int _pierceRemaining;
        private float _age;
        private bool _hitSomething;

        public void Initialize(Vector3 initialVelocity, ProjectileType type)
        {
            Velocity = initialVelocity;
            Type = type;
            _bounces = 0;
            _pierceRemaining = type == ProjectileType.Piercing ? 3 : 0;
            _age = 0f;
            _hitSomething = false;
        }

        private void Update()
        {
            if (GameManager.Instance == null || GameManager.Instance.CurrentState != GameState.Playing)
                return;

            float dt = Time.deltaTime;
            _age += dt;
            var phys = PhysicsController.Instance;
            float g = phys != null ? phys.ActiveGravity : -12.5f;
            float wx = phys != null ? phys.WindAccelX : 0f;

            Vector3 prev = transform.position;
            Velocity.x += wx * 0.45f * dt;
            Velocity.y += g * dt;
            Vector3 next = prev + Velocity * dt;

            // Arena side bounce for satisfying bank shots
            if (next.x < TargetMovementSystem.ArenaMinX && _bounces < 3)
            {
                next.x = TargetMovementSystem.ArenaMinX;
                Velocity.x = Mathf.Abs(Velocity.x) * 0.85f;
                _bounces++;
                AudioManager.Instance?.PlaySfx("sfx_proj_bounce", 0.55f);
            }
            else if (next.x > TargetMovementSystem.ArenaMaxX && _bounces < 3)
            {
                next.x = TargetMovementSystem.ArenaMaxX;
                Velocity.x = -Mathf.Abs(Velocity.x) * 0.85f;
                _bounces++;
                AudioManager.Instance?.PlaySfx("sfx_proj_bounce", 0.55f);
            }

            transform.position = next;

            if (CheckObstacles(prev, next)) return;
            if (CheckBoss(prev, next)) return;
            if (CheckFruits(prev, next)) return;

            if (_age > 4.5f || next.y < -6.8f || next.y > 10.5f)
            {
                if (!_hitSomething)
                    ProgressionManager.Instance?.RecordShot(false, false, 0);
                Destroy(gameObject);
            }
        }

        private bool CheckObstacles(Vector3 prev, Vector3 next)
        {
            var obstacles = ObstacleController.AllActive;
            for (int i = 0; i < obstacles.Count; i++)
            {
                var ob = obstacles[i];
                if (ob == null) continue;
                if (ob.TestHit(prev, next, Radius, out var normal, out bool isBumper, out bool isShield))
                {
                    if (isBumper)
                    {
                        Velocity = Vector3.Reflect(Velocity, normal) * 1.08f;
                        transform.position = next + normal * 0.14f;
                        _bounces++;
                        AudioManager.Instance?.PlaySfx("sfx_proj_bounce", 0.85f);
                        HapticManager.Instance?.PlayLight();
                        VFXManager.Instance?.SpawnJuiceBurst(next, new Color(1f, 0.82f, 0.25f), 8);
                        return false;
                    }
                    if (isShield && Type != ProjectileType.Piercing)
                    {
                        AudioManager.Instance?.PlaySfx("sfx_shield_clang", 0.9f);
                        HapticManager.Instance?.PlayMedium();
                        VFXManager.Instance?.SpawnJuiceBurst(next, new Color(0.7f, 0.85f, 1f), 10);
                        GameEventBus.Publish(new ProjectileHitEvent("shield", Type, next, 0, false, true, false));
                        Destroy(gameObject);
                        return true;
                    }
                    if (!isShield && Type != ProjectileType.Piercing)
                    {
                        Velocity = Vector3.Reflect(Velocity, normal) * 0.65f;
                        transform.position = next + normal * 0.12f;
                        AudioManager.Instance?.PlaySfx("sfx_armor_crack", 0.7f);
                        _bounces++;
                        if (_bounces >= 2) { Destroy(gameObject); return true; }
                        return false;
                    }
                }
            }
            return false;
        }

        private bool CheckBoss(Vector3 prev, Vector3 next)
        {
            var boss = BossController.Instance;
            if (boss == null || !boss.IsAlive) return false;

            float d = FruitSlicingSystem.DistancePointToSegment2D(boss.transform.position, prev, next);
            if (d <= boss.HitRadius + Radius)
            {
                _hitSomething = true;
                int dmg = Type == ProjectileType.Explosive ? 3 : (Type == ProjectileType.Piercing ? 2 : 1);
                bool crit = d <= boss.HitRadius * 0.35f;
                if (crit) dmg += 1;

                boss.ApplyDamage(dmg, next, crit);
                if (Type == ProjectileType.Freeze) PhysicsController.Instance?.TriggerFreezeEffect(3.5f, 0.45f);
                if (Type == ProjectileType.Explosive) TriggerExplosion(next);

                GameEventBus.Publish(new ProjectileHitEvent(boss.BossId, Type, next, dmg, !boss.IsAlive, false, crit));
                ProgressionManager.Instance?.RecordShot(true, crit, ComboManager.Instance != null ? ComboManager.Instance.ComboCount : 1);
                Destroy(gameObject);
                return true;
            }
            return false;
        }

        private bool CheckFruits(Vector3 prev, Vector3 next)
        {
            var fm = FruitManager.Instance;
            if (fm == null) return false;

            for (int i = fm.ActiveFruits.Count - 1; i >= 0; i--)
            {
                var fruit = fm.ActiveFruits[i];
                if (fruit == null || fruit.IsSliced || fruit.IsHalf) continue;

                float d = FruitSlicingSystem.DistancePointToSegment2D(fruit.transform.position, prev, next);
                if (d <= fruit.HitRadius + Radius)
                {
                    _hitSomething = true;
                    bool crit = d <= fruit.HitRadius * 0.38f;
                    int dmg = Type == ProjectileType.Explosive ? 3 : (crit ? 2 : 1);
                    bool destroyed = fruit.TakeDamage(dmg);

                    if (Type == ProjectileType.Freeze) PhysicsController.Instance?.TriggerFreezeEffect(4.5f, 0.42f);
                    if (Type == ProjectileType.Explosive) TriggerExplosion(next);

                    if (destroyed)
                        fm.HandleFruitSliced(fruit, Velocity.normalized, crit);
                    else
                    {
                        AudioManager.Instance?.PlaySfx("sfx_armor_crack", 0.9f);
                        HapticManager.Instance?.PlayMedium();
                        VFXManager.Instance?.SpawnJuiceBurst(fruit.transform.position, Color.white, 10);
                    }

                    GameEventBus.Publish(new ProjectileHitEvent(fruit.Record.id, Type, next, dmg, destroyed, false, crit));
                    ProgressionManager.Instance?.RecordShot(true, crit, ComboManager.Instance != null ? ComboManager.Instance.ComboCount : 1);

                    if (_pierceRemaining > 0)
                    {
                        _pierceRemaining--;
                        return false;
                    }
                    Destroy(gameObject);
                    return true;
                }
            }
            return false;
        }

        private void TriggerExplosion(Vector3 center)
        {
            AudioManager.Instance?.PlaySfx("sfx_explosion_juice", 0.95f);
            VFXManager.Instance?.SpawnJuiceBurst(center, new Color(1f, 0.45f, 0.1f), 28);
            VFXManager.Instance?.ShakeCamera(0.26f, 0.25f);

            var fm = FruitManager.Instance;
            if (fm == null) return;
            for (int i = fm.ActiveFruits.Count - 1; i >= 0; i--)
            {
                var f = fm.ActiveFruits[i];
                if (f != null && !f.IsSliced && Vector3.Distance(f.transform.position, center) <= 1.85f)
                {
                    if (f.TakeDamage(2)) fm.HandleFruitSliced(f, (f.transform.position - center).normalized, false);
                }
            }
        }
    }
}
