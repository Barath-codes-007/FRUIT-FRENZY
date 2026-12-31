using System;
using System.Collections.Generic;
using UnityEngine;

namespace FruitFrenzy.Core
{
    public readonly struct FruitSlicedEvent
    {
        public readonly string FruitId;
        public readonly SpecialFruitType SpecialType;
        public readonly Vector3 WorldPosition;
        public readonly Vector2 SliceDirection;
        public readonly bool IsCritical;
        public readonly int BasePoints;
        public readonly Color JuiceColor;

        public FruitSlicedEvent(string fruitId, SpecialFruitType specialType, Vector3 pos, Vector2 dir, bool crit, int pts, Color juice)
        {
            FruitId = fruitId;
            SpecialType = specialType;
            WorldPosition = pos;
            SliceDirection = dir;
            IsCritical = crit;
            BasePoints = pts;
            JuiceColor = juice;
        }
    }

    public readonly struct ProjectileHitEvent
    {
        public readonly string TargetId;
        public readonly ProjectileType ProjectileType;
        public readonly Vector3 WorldPosition;
        public readonly int Damage;
        public readonly bool Destroyed;
        public readonly bool WasShieldBlock;
        public readonly bool IsCritical;

        public ProjectileHitEvent(string targetId, ProjectileType projType, Vector3 pos, int dmg, bool destroyed, bool shieldBlock, bool crit)
        {
            TargetId = targetId;
            ProjectileType = projType;
            WorldPosition = pos;
            Damage = dmg;
            Destroyed = destroyed;
            WasShieldBlock = shieldBlock;
            IsCritical = crit;
        }
    }

    public readonly struct ScoreChangedEvent
    {
        public readonly int Score;
        public readonly int Delta;
        public readonly Vector3 WorldPosition;
        public readonly bool IsCritical;

        public ScoreChangedEvent(int score, int delta, Vector3 pos, bool crit)
        {
            Score = score;
            Delta = delta;
            WorldPosition = pos;
            IsCritical = crit;
        }
    }

    public readonly struct ComboChangedEvent
    {
        public readonly int ComboCount;
        public readonly int Multiplier;
        public readonly float RemainingNormalized;

        public ComboChangedEvent(int count, int mult, float rem)
        {
            ComboCount = count;
            Multiplier = mult;
            RemainingNormalized = rem;
        }
    }

    public readonly struct LevelStateEvent
    {
        public readonly GameState NewState;
        public readonly int LevelId;
        public readonly int StarsEarned;
        public readonly string Reason;

        public LevelStateEvent(GameState state, int levelId, int stars = 0, string reason = "")
        {
            NewState = state;
            LevelId = levelId;
            StarsEarned = stars;
            Reason = reason;
        }
    }

    public readonly struct BossUpdatedEvent
    {
        public readonly string BossName;
        public readonly int CurrentHp;
        public readonly int MaxHp;
        public readonly int Phase;

        public BossUpdatedEvent(string name, int hp, int maxHp, int phase)
        {
            BossName = name;
            CurrentHp = hp;
            MaxHp = maxHp;
            Phase = phase;
        }
    }

    /// <summary>
    /// Lightweight zero-allocation struct-based event bus for decoupled gameplay systems.
    /// </summary>
    public static class GameEventBus
    {
        private static readonly Dictionary<Type, Delegate> Subscribers = new Dictionary<Type, Delegate>(32);

        public static void Subscribe<T>(Action<T> handler) where T : struct
        {
            var key = typeof(T);
            if (Subscribers.TryGetValue(key, out var existing))
                Subscribers[key] = Delegate.Combine(existing, handler);
            else
                Subscribers[key] = handler;
        }

        public static void Unsubscribe<T>(Action<T> handler) where T : struct
        {
            var key = typeof(T);
            if (Subscribers.TryGetValue(key, out var existing))
            {
                var updated = Delegate.Remove(existing, handler);
                if (updated == null) Subscribers.Remove(key);
                else Subscribers[key] = updated;
            }
        }

        public static void Publish<T>(in T payload) where T : struct
        {
            if (Subscribers.TryGetValue(typeof(T), out var existing) && existing is Action<T> callback)
            {
                callback.Invoke(payload);
            }
        }

        public static void ClearAll()
        {
            Subscribers.Clear();
        }
    }
}
