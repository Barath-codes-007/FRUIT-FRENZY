"""
FRUIT FRENZY — Deterministic Game Data Generator
Generates:
  - FruitFrenzyUnity/Assets/Resources/Data/fruits.json (14 standard + 5 special fruits)
  - FruitFrenzyUnity/Assets/Resources/Data/levels.json (6 worlds x 11 levels = 66 distinct levels)
  - FruitFrenzyUnity/Assets/Resources/Data/progression.json (skins, trails, launchers, achievements, daily templates)
"""

import os
import json

DATA_DIR = r"D:\Documents\projects\fuits\FruitFrenzyUnity\Assets\Resources\Data"
os.makedirs(DATA_DIR, exist_ok=True)


def build_fruits():
    standard = [
        ("apple", "Crisp Apple", "juicy", 0.44, 1.0, 100, 1, "#E53935", "#F9F3D8", "sfx_splat_crisp", 1, "Fruit_Apple"),
        ("watermelon", "Juicy Watermelon", "dense", 0.56, 1.65, 160, 2, "#2E7D32", "#EB2B42", "sfx_splat_juicy", 1, "Fruit_Watermelon"),
        ("orange", "Sunny Orange", "citrus", 0.43, 0.95, 110, 1, "#FB8C00", "#FFA726", "sfx_splat_citrus", 1, "Fruit_Orange"),
        ("pineapple", "Crown Pineapple", "dense", 0.50, 1.45, 175, 2, "#F9A825", "#FDE047", "sfx_splat_dense", 1, "Fruit_Pineapple"),
        ("banana", "Curved Banana", "soft", 0.42, 0.78, 105, 1, "#FDD835", "#FEF08A", "sfx_splat_crisp", 1, "Fruit_Banana"),
        ("strawberry", "Sweet Strawberry", "berry", 0.36, 0.55, 125, 1, "#D81B60", "#FB7185", "sfx_splat_juicy", 1, "Fruit_Strawberry"),
        ("coconut", "Hard Coconut", "dense", 0.48, 1.85, 200, 3, "#6D4C41", "#F8FAFC", "sfx_splat_dense", 2, "Fruit_Coconut"),
        ("mango", "Golden Mango", "soft", 0.44, 1.05, 130, 1, "#F59E0B", "#FBBF24", "sfx_splat_juicy", 2, "Fruit_Mango"),
        ("grapes", "Vine Grapes", "berry", 0.46, 0.88, 145, 1, "#7E22CE", "#C084FC", "sfx_splat_juicy", 2, "Fruit_Grapes"),
        ("kiwi", "Emerald Kiwi", "soft", 0.39, 0.72, 135, 1, "#8D6E63", "#84CC16", "sfx_splat_juicy", 3, "Fruit_Kiwi"),
        ("lemon", "Zesty Lemon", "citrus", 0.39, 0.75, 120, 1, "#FACC15", "#FEF9C3", "sfx_splat_citrus", 3, "Fruit_Lemon"),
        ("dragonfruit", "Dragon Fruit", "exotic", 0.49, 1.30, 190, 2, "#DB2777", "#F8FAFC", "sfx_splat_juicy", 4, "Fruit_DragonFruit"),
        ("peach", "Velvet Peach", "soft", 0.42, 0.86, 125, 1, "#FB923C", "#FDBA74", "sfx_splat_juicy", 4, "Fruit_Peach"),
        ("cherry", "Twin Cherry", "berry", 0.35, 0.50, 150, 1, "#BE123C", "#E11D48", "sfx_splat_crisp", 5, "Fruit_Cherry"),
    ]
    fruits = []
    for fid, name, family, radius, mass, pts, hp, skin_hex, juice_hex, sfx, unlock_w, mesh in standard:
        fruits.append({
            "id": fid,
            "displayName": name,
            "family": family,
            "specialType": "None",
            "radius": radius,
            "mass": mass,
            "basePoints": pts,
            "hitPoints": hp,
            "speedMultiplier": round(1.32 - min(mass, 1.8) * 0.25, 2),
            "sliceImpulse": round(3.8 + 1.2 / max(mass, 0.5), 2),
            "skinHex": skin_hex,
            "juiceHex": juice_hex,
            "sfxKey": sfx,
            "unlockWorld": unlock_w,
            "meshWhole": f"{mesh}_Whole",
            "meshHalfL": f"{mesh}_HalfL",
            "meshHalfR": f"{mesh}_HalfR",
            "description": f"{name} — {family} profile, {hp} HP, {pts} base points."
        })

    specials = [
        ("special_golden", "Golden Crown Fruit", "Golden", 0.46, 1.0, 500, 1, "#F5B700", "#FDE047", "sfx_special_golden", "Special_Golden_Whole", "Grants 5x score bonus and +25 bonus coins."),
        ("special_frozen", "Frozen Crystal Fruit", "Frozen", 0.45, 1.1, 220, 1, "#38BDF8", "#E0F2FE", "sfx_special_freeze", "Special_Frozen_Whole", "Slows all target movement to 40% for 5 seconds."),
        ("special_rainbow", "Rainbow Star Fruit", "Rainbow", 0.46, 0.9, 300, 1, "#EC4899", "#F472B6", "sfx_special_rainbow", "Special_Rainbow_Whole", "Doubles active combo multiplier and extends combo timer."),
        ("special_giant", "Giant Melon Titan", "Giant", 0.72, 2.2, 420, 4, "#15803D", "#EF4444", "sfx_armor_crack", "Special_Giant_Whole", "High-value 4-HP giant target that bursts into bonus coins."),
        ("special_mystery", "Mystery Fruit", "Mystery", 0.46, 1.0, 260, 1, "#7C3AED", "#E879F9", "sfx_special_mystery", "Special_Mystery_Whole", "Triggers a random bonus: Frenzy, Magnet Coins, Shield Break, or Slow-Mo."),
    ]
    for fid, name, st, radius, mass, pts, hp, skin_hex, juice_hex, sfx, mesh, desc in specials:
        fruits.append({
            "id": fid,
            "displayName": name,
            "family": "special",
            "specialType": st,
            "radius": radius,
            "mass": mass,
            "basePoints": pts,
            "hitPoints": hp,
            "speedMultiplier": 1.05,
            "sliceImpulse": 4.8,
            "skinHex": skin_hex,
            "juiceHex": juice_hex,
            "sfxKey": sfx,
            "unlockWorld": 1,
            "meshWhole": mesh,
            "meshHalfL": "Fruit_Watermelon_HalfL",
            "meshHalfR": "Fruit_Watermelon_HalfR",
            "description": desc,
        })
    return {"schemaVersion": 1, "fruits": fruits}


def lvl(lid, world, idx, name, mode, objective, target_count, time_limit, ammo, lives,
        difficulty, star1, star2, star3, pattern, pool, modifiers, obstacles, boss=None, special_chance=0.14):
    return {
        "levelId": lid,
        "worldId": world,
        "worldIndex": idx,
        "name": name,
        "mode": mode,              # "Slice", "Shooter"
        "objectiveType": objective, # "Score", "SliceCount", "HitTargets", "Precision", "SurviveTime", "DefeatBoss", "Endless"
        "targetCount": target_count,
        "timeLimitSeconds": time_limit,
        "maxAmmo": ammo,
        "maxLives": lives,
        "difficulty": difficulty,  # 1..10
        "starThresholds": [star1, star2, star3],
        "movementPattern": pattern,
        "fruitPool": pool,
        "physicsModifiers": modifiers, # list of { type, strength, interval, duration }
        "obstacles": obstacles,        # list of { type, x, y, width, speed, range, rotationSpeed }
        "boss": boss,
        "specialFruitChance": special_chance,
        "coinReward": 20 + difficulty * 8 + (60 if boss else 0),
        "description": f"{name} ({mode}) — {objective}: {target_count}"
    }


def mod(mtype, strength=1.0, interval=0.0, duration=0.0):
    return {"type": mtype, "strength": strength, "interval": interval, "duration": duration}


def obs(otype, x=0.0, y=1.0, width=1.4, speed=0.0, rng=1.5, rot=0.0):
    return {"type": otype, "x": x, "y": y, "width": width, "speed": speed, "range": rng, "rotationSpeed": rot}


def build_levels():
    levels = []
    # WORLD 1 — CLASSIC ORCHARD (L1–L11)
    w1_pool = ["apple", "orange", "watermelon", "banana", "strawberry", "pineapple"]
    levels += [
        lvl(1, 1, 1, "First Harvest", "Slice", "SliceCount", 12, 50, 0, 4, 1, 900, 1600, 2400, "ArcBallistic", ["apple", "orange"], [], [], special_chance=0.10),
        lvl(2, 1, 2, "Orchard Toss", "Shooter", "HitTargets", 8, 55, 14, 3, 1, 800, 1500, 2200, "Stationary", ["apple", "orange", "watermelon"], [], [], special_chance=0.08),
        lvl(3, 1, 3, "Crisp Ribbon", "Slice", "Score", 1800, 50, 0, 4, 1, 1200, 1800, 2800, "ArcBallistic", ["apple", "banana", "strawberry"], [], []),
        lvl(4, 1, 4, "Golden Aim", "Shooter", "HitTargets", 10, 60, 15, 3, 2, 1000, 1800, 2700, "Stationary", ["apple", "orange", "banana"], [], [obs("Crate", -1.4, 1.2, 0.85)], special_chance=0.16),
        lvl(5, 1, 5, "Triple Fan", "Slice", "SliceCount", 18, 55, 0, 3, 2, 1600, 2600, 3800, "ArcBallistic", w1_pool[:4], [], []),
        lvl(6, 1, 6, "Calm Breeze", "Shooter", "Precision", 9, 60, 12, 3, 2, 1200, 2200, 3300, "Stationary", ["apple", "orange", "pineapple"], [mod("Wind", 1.2), mod("Precision", 0.75)], []),
        lvl(7, 1, 7, "Sweet Cascade", "Slice", "SliceCount", 22, 60, 0, 3, 2, 2000, 3200, 4500, "ArcBallistic", w1_pool, [mod("SlowMotion", 0.65, 14, 4)], []),
        lvl(8, 1, 8, "Melon Lineup", "Shooter", "HitTargets", 12, 60, 16, 3, 3, 1600, 2600, 3900, "Stationary", ["watermelon", "pineapple", "apple"], [], [obs("Crate", 1.3, 0.6, 0.85)]),
        lvl(9, 1, 9, "Harvest Gust", "Slice", "Score", 2800, 55, 0, 3, 3, 1800, 2800, 4200, "ArcBallistic", w1_pool, [mod("Wind", 1.8)], []),
        lvl(10, 1, 10, "Precision Orchard", "Shooter", "Precision", 10, 60, 12, 3, 3, 1700, 2900, 4300, "Stationary", ["strawberry", "banana", "apple"], [mod("Precision", 0.8)], [obs("Barrier", 0.0, 0.2, 1.1, 0.0, 0.0)]),
        lvl(11, 1, 11, "Sunset Survival", "Slice", "SurviveTime", 45, 45, 0, 3, 3, 2200, 3500, 5200, "ArcBallistic", w1_pool, [mod("Survival", 1.0)], [], special_chance=0.20),
    ]

    # WORLD 2 — MOVING JUNGLE (L12–L22)
    w2_pool = ["coconut", "mango", "grapes", "pineapple", "banana", "watermelon"]
    levels += [
        lvl(12, 2, 1, "Canopy Sweep", "Shooter", "HitTargets", 10, 60, 16, 3, 3, 1600, 2600, 3800, "HorizontalPatrol", ["mango", "coconut"], [], []),
        lvl(13, 2, 2, "Vine Arcs", "Slice", "SliceCount", 24, 60, 0, 3, 3, 2200, 3600, 5100, "HorizontalPatrol", w2_pool[:4], [], []),
        lvl(14, 2, 3, "Rising Tides", "Shooter", "HitTargets", 11, 60, 17, 3, 4, 1800, 2900, 4200, "VerticalPatrol", ["mango", "grapes", "banana"], [], []),
        lvl(15, 2, 4, "Monsoon Wind", "Slice", "Score", 3600, 60, 0, 3, 4, 2400, 3600, 5400, "ArcBallistic", w2_pool, [mod("Wind", 2.8)], []),
        lvl(16, 2, 5, "Jungle Drift", "Shooter", "HitTargets", 12, 65, 18, 3, 4, 2000, 3200, 4800, "RandomDrift", ["coconut", "mango", "grapes"], [], [obs("Barrier", 0.0, 0.5, 1.3, 1.1, 1.4)]),
        lvl(17, 2, 6, "Mirror Canopy", "Slice", "SliceCount", 26, 60, 0, 3, 4, 2600, 4000, 5800, "MirroredPair", w2_pool, [mod("MirrorMovement", 1.0)], []),
        lvl(18, 2, 7, "Coconut Crack", "Shooter", "HitTargets", 10, 65, 18, 3, 5, 2200, 3400, 5000, "HorizontalPatrol", ["coconut", "pineapple"], [mod("Earthquake", 0.35, 12, 3)], []),
        lvl(19, 2, 8, "Tempest Blitz", "Slice", "Score", 4200, 55, 0, 3, 5, 2800, 4200, 6200, "ArcBallistic", w2_pool, [mod("SpeedRush", 1.35)], [], special_chance=0.20),
        lvl(20, 2, 9, "Twin Vines", "Shooter", "Precision", 12, 65, 15, 3, 5, 2400, 3800, 5600, "MirroredPair", ["mango", "grapes", "strawberry"], [mod("MirrorMovement", 1.0), mod("Precision", 0.8)], []),
        lvl(21, 2, 10, "Nightfall Mist", "Slice", "SliceCount", 28, 60, 0, 3, 5, 2800, 4300, 6400, "RandomDrift", w2_pool, [mod("Darkness", 0.72)], []),
        lvl(22, 2, 11, "Jungle Endless", "Slice", "Endless", 35, 90, 0, 3, 6, 3200, 5000, 7400, "ArcBallistic", w2_pool, [mod("Endless", 1.0), mod("Wind", 2.0)], []),
    ]

    # WORLD 3 — BOUNCE ARENA (L23–L33)
    w3_pool = ["kiwi", "lemon", "orange", "watermelon", "mango", "grapes"]
    levels += [
        lvl(23, 3, 1, "Terrace Rebound", "Shooter", "HitTargets", 11, 65, 18, 3, 4, 1900, 3100, 4600, "BounceArena", ["kiwi", "lemon", "orange"], [], [obs("Bumper", -1.4, 0.8), obs("Bumper", 1.4, 0.8)]),
        lvl(24, 3, 2, "Spring Volleys", "Slice", "SliceCount", 26, 60, 0, 3, 5, 2600, 4100, 6000, "BounceArena", w3_pool[:4], [], [obs("Bumper", 0.0, -1.2)]),
        lvl(25, 3, 3, "Float Court", "Shooter", "HitTargets", 12, 65, 18, 3, 5, 2100, 3400, 5000, "BounceArena", w3_pool, [mod("ReverseGravity", -0.65)], [obs("Bumper", -1.2, 2.2), obs("Bumper", 1.2, 2.2)]),
        lvl(26, 3, 4, "Pinball Citrus", "Slice", "Score", 4800, 60, 0, 3, 5, 3100, 4800, 7000, "BounceArena", ["lemon", "orange", "kiwi"], [mod("SpeedRush", 1.28)], [obs("Bumper", -1.5, 0.0), obs("Bumper", 1.5, 0.0)]),
        lvl(27, 3, 5, "Bank Shot", "Shooter", "Precision", 10, 65, 14, 3, 6, 2300, 3800, 5500, "BounceArena", ["watermelon", "kiwi", "lemon"], [mod("Precision", 0.85)], [obs("Bumper", -1.6, 1.4), obs("Bumper", 1.6, 1.4), obs("Barrier", 0.0, 0.3, 1.2, 0.0, 0.0)]),
        lvl(28, 3, 6, "Quake Court", "Slice", "SliceCount", 30, 60, 0, 3, 6, 3000, 4700, 6900, "BounceArena", w3_pool, [mod("Earthquake", 0.45, 9, 3.2)], [obs("Bumper", 0.0, 0.0)]),
        lvl(29, 3, 7, "Inverted Bounce", "Shooter", "HitTargets", 13, 65, 19, 3, 6, 2500, 4000, 5900, "BounceArena", w3_pool, [mod("ReverseGravity", -0.8)], [obs("Bumper", -1.4, -0.4), obs("Bumper", 1.4, -0.4)]),
        lvl(30, 3, 8, "Slow Ricochet", "Slice", "Score", 5200, 60, 0, 3, 6, 3300, 5200, 7600, "BounceArena", w3_pool, [mod("SlowMotion", 0.55, 11, 4.0)], [obs("Bumper", -1.1, 1.5), obs("Bumper", 1.1, 1.5)]),
        lvl(31, 3, 9, "Cross Bumper", "Shooter", "HitTargets", 14, 70, 20, 3, 6, 2700, 4300, 6400, "BounceArena", ["coconut", "lemon", "kiwi"], [mod("Wind", 2.2)], [obs("Bumper", 0.0, 0.9), obs("Barrier", 0.0, -0.4, 1.2, 1.3, 1.6)]),
        lvl(32, 3, 10, "Lights Out Court", "Shooter", "HitTargets", 12, 65, 18, 3, 7, 2700, 4400, 6500, "BounceArena", w3_pool, [mod("Darkness", 0.70)], [obs("Bumper", -1.4, 1.1), obs("Bumper", 1.4, 1.1)]),
        lvl(33, 3, 11, "Arena Survival", "Slice", "SurviveTime", 55, 55, 0, 3, 7, 3600, 5500, 8200, "BounceArena", w3_pool, [mod("Survival", 1.0), mod("Earthquake", 0.35, 12, 2.5)], [obs("Bumper", -1.5, 0.2), obs("Bumper", 1.5, 0.2)], special_chance=0.22),
    ]

    # WORLD 4 — SPINNING GALAXY (L34–L44)
    w4_pool = ["dragonfruit", "peach", "grapes", "kiwi", "strawberry", "pineapple"]
    levels += [
        lvl(34, 4, 1, "Orbital Ring", "Shooter", "HitTargets", 12, 65, 18, 3, 6, 2500, 4000, 6000, "CircularOrbit", ["dragonfruit", "peach", "grapes"], [], [obs("RotatingRing", 0.0, 1.4, 1.15, 0.0, 0.0, 48.0)]),
        lvl(35, 4, 2, "Spiral Slice", "Slice", "SliceCount", 30, 60, 0, 3, 6, 3300, 5100, 7500, "CircularOrbit", w4_pool[:4], [], [obs("RotatingRing", 0.0, 0.8, 1.15, 0.0, 0.0, 55.0)]),
        lvl(36, 4, 3, "Zero-G Drift", "Shooter", "HitTargets", 13, 65, 18, 3, 6, 2700, 4400, 6600, "FigureEight", w4_pool, [mod("ReverseGravity", -0.45)], []),
        lvl(37, 4, 4, "Comet Mirror", "Slice", "Score", 5800, 60, 0, 3, 7, 3700, 5800, 8500, "MirroredPair", w4_pool, [mod("MirrorMovement", 1.0), mod("SpeedRush", 1.25)], []),
        lvl(38, 4, 5, "Eclipse Aim", "Shooter", "Precision", 12, 65, 15, 3, 7, 2900, 4700, 7000, "CircularOrbit", ["dragonfruit", "peach"], [mod("Darkness", 0.78), mod("Precision", 0.85)], [obs("RotatingRing", 0.0, 1.2, 1.15, 0.0, 0.0, 62.0)]),
        lvl(39, 4, 6, "Nebula Eight", "Slice", "SliceCount", 32, 60, 0, 3, 7, 3800, 5900, 8800, "FigureEight", w4_pool, [mod("SlowMotion", 0.55, 12, 3.8)], []),
        lvl(40, 4, 7, "Twin Orbits", "Shooter", "HitTargets", 14, 70, 20, 3, 7, 3100, 4900, 7200, "CircularOrbit", w4_pool, [mod("Wind", 2.5)], [obs("RotatingRing", -1.1, 1.4, 1.0, 0.0, 0.0, 65.0), obs("RotatingRing", 1.1, 1.4, 1.0, 0.0, 0.0, -65.0)]),
        lvl(41, 4, 8, "Solar Surge", "Slice", "Score", 6200, 55, 0, 3, 7, 4000, 6200, 9200, "CircularOrbit", w4_pool, [mod("SpeedRush", 1.4)], [], special_chance=0.22),
        lvl(42, 4, 9, "Gravity Flip", "Shooter", "HitTargets", 15, 70, 21, 3, 8, 3300, 5300, 7800, "FigureEight", ["dragonfruit", "coconut", "peach"], [mod("ReverseGravity", -0.85), mod("Earthquake", 0.35, 11, 2.5)], []),
        lvl(43, 4, 10, "Astral Mirror", "Shooter", "Precision", 13, 65, 16, 3, 8, 3400, 5400, 8000, "MirroredPair", ["dragonfruit", "grapes", "lemon"], [mod("MirrorMovement", 1.0), mod("Darkness", 0.65)], [obs("RotatingRing", 0.0, 1.2, 1.15, 0.0, 0.0, 72.0)]),
        lvl(44, 4, 11, "Galaxy Endless", "Slice", "Endless", 45, 95, 0, 3, 8, 4500, 7000, 10200, "CircularOrbit", w4_pool, [mod("Endless", 1.0), mod("ReverseGravity", -0.4)], [], special_chance=0.24),
    ]

    # WORLD 5 — OBSTACLE FACTORY (L45–L55)
    w5_pool = ["cherry", "coconut", "pineapple", "dragonfruit", "watermelon", "peach"]
    levels += [
        lvl(45, 5, 1, "Steel Gate", "Shooter", "HitTargets", 12, 70, 19, 3, 7, 3000, 4800, 7100, "HorizontalPatrol", ["cherry", "coconut", "pineapple"], [], [obs("Barrier", 0.0, 0.5, 1.6, 1.6, 1.6), obs("Shield", 0.0, 1.8, 0.85, 1.1, 1.5)]),
        lvl(46, 5, 2, "Piston Blitz", "Slice", "SliceCount", 32, 60, 0, 3, 7, 3900, 6100, 9000, "VerticalPatrol", w5_pool, [], [obs("Barrier", -1.2, 0.2, 1.3, 1.8, 1.3)]),
        lvl(47, 5, 3, "Shield Break", "Shooter", "HitTargets", 14, 70, 22, 3, 8, 3300, 5200, 7800, "Stationary", ["coconut", "watermelon", "cherry"], [], [obs("Shield", -1.1, 1.2, 0.8, 0.8, 0.8), obs("Shield", 1.1, 1.2, 0.8, -0.8, 0.8)]),
        lvl(48, 5, 4, "Factory Quake", "Slice", "Score", 6800, 60, 0, 3, 8, 4300, 6700, 9900, "BounceArena", w5_pool, [mod("Earthquake", 0.55, 8, 3.0)], [obs("Barrier", 0.0, 0.6, 1.4, 2.0, 1.4)]),
        lvl(49, 5, 5, "Iron Gauntlet", "Shooter", "Precision", 13, 70, 16, 3, 8, 3500, 5600, 8400, "HorizontalPatrol", ["cherry", "dragonfruit", "peach"], [mod("Precision", 0.9), mod("Wind", 2.8)], [obs("Shield", 0.0, 1.0, 0.9, 1.4, 1.6), obs("Barrier", 0.0, -0.3, 1.5, -1.5, 1.5)]),
        lvl(50, 5, 6, "Blackout Line", "Slice", "SliceCount", 34, 60, 0, 3, 8, 4200, 6600, 9800, "RandomDrift", w5_pool, [mod("Darkness", 0.80), mod("SpeedRush", 1.28)], [obs("Bumper", -1.4, 0.6), obs("Bumper", 1.4, 0.6)]),
        lvl(51, 5, 7, "Double Gate", "Shooter", "HitTargets", 15, 70, 22, 3, 8, 3700, 5900, 8700, "CircularOrbit", w5_pool, [], [obs("Barrier", -0.8, 0.2, 1.3, 1.9, 1.4), obs("Barrier", 0.8, 1.5, 1.3, -1.9, 1.4)]),
        lvl(52, 5, 8, "Overclock", "Slice", "Score", 7400, 55, 0, 3, 9, 4800, 7500, 11000, "MirroredPair", w5_pool, [mod("SpeedRush", 1.48), mod("MirrorMovement", 1.0)], []),
        lvl(53, 5, 9, "Magnet Press", "Shooter", "HitTargets", 16, 70, 23, 3, 9, 3900, 6200, 9200, "FigureEight", w5_pool, [mod("ReverseGravity", -0.7), mod("Wind", 2.4)], [obs("Shield", 0.0, 1.4, 0.9, 1.7, 1.5)]),
        lvl(54, 5, 10, "Vault Precision", "Shooter", "Precision", 14, 70, 17, 3, 9, 4100, 6500, 9600, "BounceArena", ["cherry", "dragonfruit", "coconut"], [mod("Precision", 0.92), mod("Darkness", 0.68)], [obs("Bumper", -1.4, 1.2), obs("Bumper", 1.4, 1.2), obs("Shield", 0.0, 0.8, 0.85, 1.5, 1.4)]),
        lvl(55, 5, 11, "Assembly Survival", "Slice", "SurviveTime", 60, 60, 0, 3, 9, 5000, 7800, 11500, "ArcBallistic", w5_pool, [mod("Survival", 1.0), mod("Earthquake", 0.45, 10, 3.0), mod("SpeedRush", 1.25)], [], special_chance=0.24),
    ]

    # WORLD 6 — FRUIT BOSS ARENA (L56–L66, 3 multi-phase bosses!)
    w6_pool = ["dragonfruit", "cherry", "pineapple", "watermelon", "coconut", "mango", "kiwi"]
    levels += [
        lvl(56, 6, 1, "Arena Warmup", "Slice", "SliceCount", 36, 60, 0, 3, 8, 4600, 7200, 10500, "ArcBallistic", w6_pool, [mod("SpeedRush", 1.3)], [], special_chance=0.24),
        lvl(57, 6, 2, "Shield Breakers", "Shooter", "HitTargets", 16, 70, 22, 3, 9, 4200, 6700, 9900, "CircularOrbit", w6_pool, [mod("Wind", 2.6)], [obs("Shield", -1.1, 1.1, 0.85, 1.2, 1.2), obs("Shield", 1.1, 1.1, 0.85, -1.2, 1.2)]),
        lvl(58, 6, 3, "BOSS: Mega Watermelon", "Shooter", "DefeatBoss", 1, 90, 32, 4, 9, 5500, 8800, 13000, "HorizontalPatrol", ["watermelon", "apple"], [mod("Earthquake", 0.4, 15, 2.5)], [obs("Shield", 0.0, 0.4, 0.9, 1.6, 1.8)],
            boss={"bossId": "boss_melon", "displayName": "Mega Watermelon Juggernaut", "meshName": "Boss_MegaWatermelon", "totalHp": 24, "phases": 3, "attackInterval": 6.5, "minionFruit": "watermelon"}),
        lvl(59, 6, 4, "Aftershock Blitz", "Slice", "Score", 8200, 60, 0, 3, 9, 5200, 8200, 12000, "BounceArena", w6_pool, [mod("Earthquake", 0.5, 9, 2.8), mod("SpeedRush", 1.35)], [obs("Bumper", -1.5, 0.5), obs("Bumper", 1.5, 0.5)]),
        lvl(60, 6, 5, "Phantom Orbit", "Shooter", "Precision", 15, 70, 18, 3, 9, 4500, 7200, 10800, "CircularOrbit", w6_pool, [mod("Darkness", 0.72), mod("Precision", 0.9)], [obs("RotatingRing", 0.0, 1.3, 1.15, 0.0, 0.0, 78.0)]),
        lvl(61, 6, 6, "BOSS: Royal Pineapple", "Slice", "DefeatBoss", 1, 95, 0, 4, 9, 6200, 9800, 14500, "FigureEight", ["pineapple", "mango", "banana"], [mod("Wind", 2.8)], [obs("Barrier", 0.0, -0.4, 1.3, 1.8, 1.5)],
            boss={"bossId": "boss_pineapple", "displayName": "Royal Pineapple Colossus", "meshName": "Boss_RoyalPineapple", "totalHp": 28, "phases": 3, "attackInterval": 5.8, "minionFruit": "pineapple"}),
        lvl(62, 6, 7, "Gravity Vortex", "Shooter", "HitTargets", 18, 70, 24, 3, 10, 4800, 7700, 11400, "FigureEight", w6_pool, [mod("ReverseGravity", -0.75), mod("Wind", 3.0)], [obs("Bumper", 0.0, 0.8)]),
        lvl(63, 6, 8, "Twin Mirror Chaos", "Slice", "SliceCount", 42, 60, 0, 3, 10, 5600, 8800, 13000, "MirroredPair", w6_pool, [mod("MirrorMovement", 1.0), mod("SpeedRush", 1.42)], [], special_chance=0.25),
        lvl(64, 6, 9, "Crown Trials", "Shooter", "Precision", 16, 75, 20, 3, 10, 5200, 8400, 12500, "BounceArena", ["dragonfruit", "cherry", "coconut"], [mod("Precision", 0.95), mod("Darkness", 0.65), mod("Earthquake", 0.35, 11, 2.2)], [obs("Shield", 0.0, 1.2, 0.9, 1.8, 1.6)]),
        lvl(65, 6, 10, "Master Survival", "Slice", "SurviveTime", 75, 75, 0, 3, 10, 6500, 10200, 15000, "CircularOrbit", w6_pool, [mod("Survival", 1.0), mod("SpeedRush", 1.38), mod("Wind", 2.2)], [], special_chance=0.26),
        lvl(66, 6, 11, "BOSS: Dragon Sovereign", "Shooter", "DefeatBoss", 1, 120, 40, 5, 10, 8000, 12800, 18500, "CircularOrbit", ["dragonfruit", "cherry", "kiwi"], [mod("Earthquake", 0.45, 14, 2.5), mod("Darkness", 0.55, 18, 4.0)], [obs("RotatingRing", 0.0, 1.3, 1.2, 0.0, 0.0, 68.0), obs("Shield", 0.0, 0.2, 0.85, 1.9, 1.8)],
            boss={"bossId": "boss_dragon", "displayName": "Dragon Fruit Sovereign", "meshName": "Boss_DragonSovereign", "totalHp": 36, "phases": 3, "attackInterval": 5.0, "minionFruit": "dragonfruit"}),
    ]

    worlds = [
        {"worldId": 1, "name": "Classic Orchard", "themeKey": "orchard", "musicKey": "music_orchard", "skyTopHex": "#7FD0F2", "skyBottomHex": "#EAF6D4", "accentHex": "#78B833", "starsRequired": 0, "description": "Sunlit morning orchard — master clean slicing & crisp launcher shots."},
        {"worldId": 2, "name": "Moving Jungle", "themeKey": "jungle", "musicKey": "music_jungle", "skyTopHex": "#1F6E5C", "skyBottomHex": "#BFE09A", "accentHex": "#F59E0B", "starsRequired": 12, "description": "Shifting vines, drifting targets, crosswinds & mirrored formations."},
        {"worldId": 3, "name": "Bounce Arena", "themeKey": "bounce", "musicKey": "music_bounce", "skyTopHex": "#2D4A8C", "skyBottomHex": "#7BC8F6", "accentHex": "#E06D3B", "starsRequired": 26, "description": "Terracotta bumpers, bank shots, gravity flips & quake courts."},
        {"worldId": 4, "name": "Spinning Galaxy", "themeKey": "galaxy", "musicKey": "music_galaxy", "skyTopHex": "#131633", "skyBottomHex": "#3C2A6E", "accentHex": "#67E8F9", "starsRequired": 42, "description": "Orbital rings, figure-eight trajectories, zero-G drift & eclipses."},
        {"worldId": 5, "name": "Obstacle Factory", "themeKey": "factory", "musicKey": "music_factory", "skyTopHex": "#2B303A", "skyBottomHex": "#5E6B7A", "accentHex": "#D97706", "starsRequired": 60, "description": "Steel shields, moving gates, blackout assembly lines & overclocked speed."},
        {"worldId": 6, "name": "Fruit Boss Arena", "themeKey": "boss", "musicKey": "music_boss", "skyTopHex": "#4C1130", "skyBottomHex": "#D9532F", "accentHex": "#F5C542", "starsRequired": 80, "description": "Royal showdown featuring 3 giant multi-phase fruit bosses!"},
    ]
    return {"schemaVersion": 1, "worlds": worlds, "levels": levels}


def build_progression():
    return {
        "schemaVersion": 1,
        "fruitSkins": [
            {"id": "skin_classic", "name": "Fresh Harvest", "cost": 0, "tintHex": "#FFFFFF", "metallic": 0.0, "smoothness": 0.65},
            {"id": "skin_gloss", "name": "Glazed Market", "cost": 250, "tintHex": "#FFF5E1", "metallic": 0.05, "smoothness": 0.92},
            {"id": "skin_frost", "name": "Frostbite Rind", "cost": 500, "tintHex": "#BAE6FD", "metallic": 0.12, "smoothness": 0.90},
            {"id": "skin_gilded", "name": "Artisan Gold Leaf", "cost": 950, "tintHex": "#FDE68A", "metallic": 0.72, "smoothness": 0.88},
        ],
        "sliceTrails": [
            {"id": "trail_ivory", "name": "Ivory Blade", "cost": 0, "startHex": "#FFFFFF", "endHex": "#FFEDD5"},
            {"id": "trail_citrus", "name": "Citrus Flare", "cost": 200, "startHex": "#FDE047", "endHex": "#FF7A1A"},
            {"id": "trail_emerald", "name": "Emerald Breeze", "cost": 350, "startHex": "#BBF7D0", "endHex": "#16A34A"},
            {"id": "trail_aurora", "name": "Aurora Ribbon", "cost": 700, "startHex": "#67E8F9", "endHex": "#EC4899"},
        ],
        "launcherSkins": [
            {"id": "launcher_orchard", "name": "Cedar Orchard", "cost": 0, "meshName": "Launcher_Orchard"},
            {"id": "launcher_bamboo", "name": "Jungle Bamboo", "cost": 400, "meshName": "Launcher_Bamboo"},
            {"id": "launcher_brass", "name": "Royal Brass", "cost": 850, "meshName": "Launcher_Brass"},
        ],
        "achievements": [
            {"id": "ach_first_slice", "title": "First Cut", "description": "Slice your first fruit.", "target": 1, "metric": "totalSlices", "coinReward": 40},
            {"id": "ach_slice_100", "title": "Juice Artisan", "description": "Slice 100 fruits across any mode.", "target": 100, "metric": "totalSlices", "coinReward": 120},
            {"id": "ach_slice_500", "title": "Orchard Legend", "description": "Slice 500 fruits total.", "target": 500, "metric": "totalSlices", "coinReward": 350},
            {"id": "ach_combo_5", "title": "Sweet Rhythm", "description": "Reach a 5x combo multiplier.", "target": 5, "metric": "bestCombo", "coinReward": 80},
            {"id": "ach_combo_10", "title": "Chaos Conductor", "description": "Reach a 10x combo multiplier.", "target": 10, "metric": "bestCombo", "coinReward": 220},
            {"id": "ach_crit_25", "title": "Laser Precision", "description": "Land 25 critical center slices.", "target": 25, "metric": "totalCriticals", "coinReward": 150},
            {"id": "ach_shot_50", "title": "Sharpshooter", "description": "Hit 50 targets with the launcher.", "target": 50, "metric": "totalHits", "coinReward": 120},
            {"id": "ach_stars_30", "title": "Star Collector", "description": "Earn 30 stars across levels.", "target": 30, "metric": "totalStars", "coinReward": 160},
            {"id": "ach_stars_100", "title": "Constellation", "description": "Earn 100 stars across levels.", "target": 100, "metric": "totalStars", "coinReward": 400},
            {"id": "ach_world_3", "title": "Arena Contender", "description": "Unlock World 3: Bounce Arena.", "target": 3, "metric": "highestWorld", "coinReward": 140},
            {"id": "ach_world_6", "title": "Champion's Gate", "description": "Unlock World 6: Fruit Boss Arena.", "target": 6, "metric": "highestWorld", "coinReward": 300},
            {"id": "ach_boss_1", "title": "Melon Crusher", "description": "Defeat Mega Watermelon Juggernaut.", "target": 1, "metric": "bossesDefeated", "coinReward": 250},
            {"id": "ach_boss_3", "title": "Sovereign Slayer", "description": "Defeat all 3 fruit bosses.", "target": 3, "metric": "bossesDefeated", "coinReward": 600},
            {"id": "ach_codex_all", "title": "Master Botanist", "description": "Discover all 14 standard fruits.", "target": 14, "metric": "fruitsDiscovered", "coinReward": 250},
            {"id": "ach_coins_1000", "title": "Golden Harvest", "description": "Earn 1,000 lifetime coins.", "target": 1000, "metric": "lifetimeCoins", "coinReward": 200},
        ],
        "dailyChallenges": [
            {"id": "daily_slice", "title": "Daily Slice Blitz", "metric": "dailySlices", "target": 40, "coinReward": 120},
            {"id": "daily_combo", "title": "Combo Fever", "metric": "dailyBestCombo", "target": 6, "coinReward": 140},
            {"id": "daily_crit", "title": "Centerline Cuts", "metric": "dailyCriticals", "target": 12, "coinReward": 150},
            {"id": "daily_shots", "title": "Bullseye Run", "metric": "dailyHits", "target": 25, "coinReward": 130},
            {"id": "daily_stars", "title": "Three-Star Spark", "metric": "dailyThreeStars", "target": 2, "coinReward": 180},
            {"id": "daily_special", "title": "Rare Harvest", "metric": "dailySpecials", "target": 5, "coinReward": 160},
            {"id": "daily_levels", "title": "Orchard Tour", "metric": "dailyLevelsCleared", "target": 4, "coinReward": 150},
        ],
    }


def main():
    with open(os.path.join(DATA_DIR, "fruits.json"), "w", encoding="utf-8") as fp:
        json.dump(build_fruits(), fp, indent=2)
    levels_doc = build_levels()
    with open(os.path.join(DATA_DIR, "levels.json"), "w", encoding="utf-8") as fp:
        json.dump(levels_doc, fp, indent=2)
    with open(os.path.join(DATA_DIR, "progression.json"), "w", encoding="utf-8") as fp:
        json.dump(build_progression(), fp, indent=2)
    print(f"Generated fruits.json (19 fruits), levels.json ({len(levels_doc['levels'])} levels across {len(levels_doc['worlds'])} worlds), progression.json.")


if __name__ == "__main__":
    main()
