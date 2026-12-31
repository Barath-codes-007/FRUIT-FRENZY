using System.Collections;
using FruitFrenzy.Core;
using FruitFrenzy.Gameplay;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.TestTools;

namespace FruitFrenzy.Tests.PlayMode
{
    public class FruitFrenzyPlayModeTests
    {
        [UnityTest]
        public IEnumerator ScoreManager_ComputesComboAndCriticalBonus()
        {
            var go = new GameObject("TestManagers");
            var combo = go.AddComponent<ComboManager>();
            var score = go.AddComponent<ScoreManager>();
            yield return null;

            score.ResetRun();
            combo.ResetRun();

            GameEventBus.Publish(new FruitSlicedEvent("apple", SpecialFruitType.None, Vector3.zero, Vector2.right, false, 100, Color.red));
            Assert.AreEqual(100, score.CurrentScore);

            GameEventBus.Publish(new FruitSlicedEvent("apple", SpecialFruitType.None, Vector3.zero, Vector2.right, true, 100, Color.red));
            Assert.Greater(score.CurrentScore, 300);

            Object.Destroy(go);
        }
    }
}
