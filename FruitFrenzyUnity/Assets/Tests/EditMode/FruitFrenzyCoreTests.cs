using FruitFrenzy.Core;
using FruitFrenzy.Gameplay;
using FruitFrenzy.Progression;
using NUnit.Framework;
using UnityEngine;

namespace FruitFrenzy.Tests.EditMode
{
    public class FruitFrenzyCoreTests
    {
        [Test]
        public void SweptSegment_DetectsFastSwipeThroughCenter()
        {
            float d = FruitSlicingSystem.DistancePointToSegment2D(new Vector2(0f, 0f), new Vector2(-3f, 0f), new Vector2(3f, 0f));
            Assert.LessOrEqual(d, 0.001f);
        }

        [Test]
        public void SweptSegment_RejectsMissOutsideRadius()
        {
            float d = FruitSlicingSystem.DistancePointToSegment2D(new Vector2(0f, 1.5f), new Vector2(-2f, 0f), new Vector2(2f, 0f));
            Assert.Greater(d, 1.0f);
        }

        [Test]
        public void Sha256_DetectsTamperedSavePayload()
        {
            string h1 = SaveManager.ComputeSha256("{\"coins\":150}");
            string h2 = SaveManager.ComputeSha256("{\"coins\":99999}");
            Assert.AreNotEqual(h1, h2);
            Assert.AreEqual(64, h1.Length);
        }

        [Test]
        public void TargetMovement_BounceArenaStaysInBounds()
        {
            Vector3 pos = new Vector3(2.8f, 4.9f, 0f);
            Vector3 vel = new Vector3(5f, 6f, 0f);
            TargetMovementSystem.Step(MovementPattern.BounceArena, ref pos, ref vel, Vector3.zero, 0.1f, 0f, 1f, -12.5f, 0f, false, 0.05f);
            Assert.LessOrEqual(pos.x, TargetMovementSystem.ArenaMaxX);
            Assert.LessOrEqual(pos.y, TargetMovementSystem.ArenaMaxY);
        }

        [Test]
        public void LevelDatabase_Contains66LevelsAcross6Worlds()
        {
            var txt = Resources.Load<TextAsset>("Data/levels");
            Assert.IsNotNull(txt);
            var db = JsonUtility.FromJson<FruitFrenzy.Data.LevelDatabase>(txt.text);
            Assert.AreEqual(6, db.worlds.Count);
            Assert.GreaterOrEqual(db.levels.Count, 66);
        }
    }
}
