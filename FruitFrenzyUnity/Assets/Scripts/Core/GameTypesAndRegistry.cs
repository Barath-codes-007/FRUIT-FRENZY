using System;
using System.Collections.Generic;
using UnityEngine;

namespace FruitFrenzy.Core
{
    public enum GameState
    {
        Boot,
        Menu,
        Playing,
        Paused,
        Victory,
        Defeat,
        Transition
    }

    public enum GameMode
    {
        Slice,
        Shooter
    }

    public enum ObjectiveType
    {
        Score,
        SliceCount,
        HitTargets,
        Precision,
        SurviveTime,
        DefeatBoss,
        Endless
    }

    public enum MovementPattern
    {
        Stationary,
        ArcBallistic,
        HorizontalPatrol,
        VerticalPatrol,
        CircularOrbit,
        FigureEight,
        BounceArena,
        MirroredPair,
        RandomDrift
    }

    public enum SpecialFruitType
    {
        None,
        Golden,
        Frozen,
        Rainbow,
        Giant,
        Mystery
    }

    public enum PhysicsModifierType
    {
        Earthquake,
        Wind,
        ReverseGravity,
        SlowMotion,
        SpeedRush,
        MirrorMovement,
        Darkness,
        Precision,
        Survival,
        Endless
    }

    public enum ProjectileType
    {
        Standard,
        Split,
        Piercing,
        Explosive,
        Freeze
    }

    public enum QualityTier
    {
        Low = 0,
        Balanced = 1,
        High = 2
    }

    public static class ServiceRegistry
    {
        private static readonly Dictionary<Type, object> Services = new Dictionary<Type, object>(24);

        public static void Register<T>(T service) where T : class
        {
            Services[typeof(T)] = service;
        }

        public static T Get<T>() where T : class
        {
            return Services.TryGetValue(typeof(T), out var obj) ? (T)obj : null;
        }

        public static bool TryGet<T>(out T service) where T : class
        {
            if (Services.TryGetValue(typeof(T), out var obj))
            {
                service = (T)obj;
                return true;
            }
            service = null;
            return false;
        }

        public static void Unregister<T>() where T : class
        {
            Services.Remove(typeof(T));
        }

        public static void Clear()
        {
            Services.Clear();
        }
    }
}
