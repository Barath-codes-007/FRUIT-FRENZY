#if UNITY_EDITOR
using System.IO;
using FruitFrenzy.Core;
using FruitFrenzy.UI;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.Rendering.Universal;

namespace FruitFrenzy.EditorTools
{
    /// <summary>
    /// One-click Unity 6 Editor project builder:
    /// Configures iOS Portrait Metal IL2CPP ARM64 PlayerSettings, creates URP Mobile asset,
    /// generates FruitJuiceLit materials wired to Blender PBR textures, builds Boot / MainMenu / Gameplay scenes,
    /// and registers them in Build Settings.
    /// </summary>
    public static class FruitFrenzyProjectBuilder
    {
        [MenuItem("Fruit Frenzy/Build Complete Project (One-Click)")]
        public static void BuildAll()
        {
            ConfigureIosSettings();
            CreateUrpAsset();
            BuildMaterialsFromTextures();
            BuildPrefabsFromModels();
            BuildScenes();
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("[FruitFrenzy] One-click project setup complete! Open Boot.unity and press Play.");
        }

        private static void BuildPrefabsFromModels()
        {
            string fbxDir = "Assets/Art/Models/Fruits";
            string outDir = "Assets/Resources/Prefabs/Fruits";
            if (!Directory.Exists(outDir)) Directory.CreateDirectory(outDir);
            if (!Directory.Exists(fbxDir)) return;

            foreach (var fbx in Directory.GetFiles(fbxDir, "*.fbx"))
            {
                string name = Path.GetFileNameWithoutExtension(fbx);
                string prefabPath = $"{outDir}/{name}.prefab";
                var model = AssetDatabase.LoadAssetAtPath<GameObject>(fbx);
                if (model == null) continue;

                var instance = Object.Instantiate(model);
                instance.name = name;
                if (instance.GetComponent<FruitFrenzy.Gameplay.FruitEntity>() == null)
                    instance.AddComponent<FruitFrenzy.Gameplay.FruitEntity>();

                foreach (var rend in instance.GetComponentsInChildren<Renderer>())
                {
                    var mats = rend.sharedMaterials;
                    for (int i = 0; i < mats.Length; i++)
                    {
                        if (mats[i] == null) continue;
                        string cleanName = mats[i].name.Replace(" (Instance)", "");
                        var mapped = AssetDatabase.LoadAssetAtPath<Material>($"Assets/Art/Materials/{cleanName}.mat");
                        if (mapped != null) mats[i] = mapped;
                    }
                    rend.sharedMaterials = mats;
                }

                PrefabUtility.SaveAsPrefabAsset(instance, prefabPath);
                Object.DestroyImmediate(instance);
            }
        }

        [MenuItem("Fruit Frenzy/Configure iOS PlayerSettings")]
        public static void ConfigureIosSettings()
        {
            PlayerSettings.companyName = "FruitFrenzyStudio";
            PlayerSettings.productName = "FRUIT FRENZY";
            PlayerSettings.bundleVersion = "1.0.0";
            PlayerSettings.SetApplicationIdentifier(BuildTargetGroup.iOS, "com.fruitfrenzystudio.fruitfrenzy");
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait;
            PlayerSettings.allowedAutorotateToPortrait = true;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = false;
            PlayerSettings.allowedAutorotateToLandscapeRight = false;

            PlayerSettings.SetScriptingBackend(BuildTargetGroup.iOS, ScriptingImplementation.IL2CPP);
            PlayerSettings.SetArchitecture(BuildTargetGroup.iOS, 1); // ARM64
            PlayerSettings.iOS.targetOSVersionString = "15.0";
            PlayerSettings.iOS.appleEnableAutomaticSigning = true;
            PlayerSettings.iOS.requiresFullScreen = true;
            PlayerSettings.iOS.statusBarStyle = iOSStatusBarStyle.LightContent;
        }

        private static void CreateUrpAsset()
        {
            string dir = "Assets/Settings";
            if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
            string assetPath = dir + "/FruitFrenzy_URP.asset";
            if (AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(assetPath) != null) return;

            var rendererData = ScriptableObject.CreateInstance<UniversalRendererData>();
            AssetDatabase.CreateAsset(rendererData, dir + "/FruitFrenzy_Renderer.asset");
            var urp = UniversalRenderPipelineAsset.Create(rendererData);
            urp.renderScale = 1.0f;
            urp.supportsHDR = false;
            urp.msaaSampleCount = 2;
            AssetDatabase.CreateAsset(urp, assetPath);
            UnityEngine.Rendering.GraphicsSettings.defaultRenderPipeline = urp;
            QualitySettings.renderPipeline = urp;
        }

        private static void BuildMaterialsFromTextures()
        {
            string texDir = "Assets/Art/Textures";
            string matDir = "Assets/Art/Materials";
            if (!Directory.Exists(matDir)) Directory.CreateDirectory(matDir);
            Shader shader = Shader.Find("FruitFrenzy/FruitJuiceLit") ?? Shader.Find("Universal Render Pipeline/Lit");
            if (!Directory.Exists(texDir)) return;

            foreach (var file in Directory.GetFiles(texDir, "*_BaseMap.png"))
            {
                string fileName = Path.GetFileName(file);
                string prefix = fileName.Replace("_BaseMap.png", "");
                string matPath = $"{matDir}/M_{prefix.TrimStart('T', '_')}.mat";
                if (AssetDatabase.LoadAssetAtPath<Material>(matPath) != null) continue;

                var mat = new Material(shader);
                mat.SetTexture("_BaseMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"{texDir}/{prefix}_BaseMap.png"));
                mat.SetTexture("_BumpMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"{texDir}/{prefix}_Normal.png"));
                mat.SetTexture("_MaskMap", AssetDatabase.LoadAssetAtPath<Texture2D>($"{texDir}/{prefix}_Mask.png"));
                AssetDatabase.CreateAsset(mat, matPath);
            }
        }

        private static void BuildScenes()
        {
            string sceneDir = "Assets/Scenes";
            if (!Directory.Exists(sceneDir)) Directory.CreateDirectory(sceneDir);

            // Boot
            var boot = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";
            camGo.AddComponent<Camera>().backgroundColor = new Color(0.11f, 0.24f, 0.22f);
            new GameObject("EventSystem").AddComponent<EventSystem>().gameObject.AddComponent<StandaloneInputModule>();
            new GameObject("UIManager").AddComponent<UIManager>();
            EditorSceneManager.SaveScene(boot, sceneDir + "/Boot.unity");

            // MainMenu
            var menu = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var mCam = new GameObject("Main Camera");
            mCam.tag = "MainCamera";
            mCam.AddComponent<Camera>().backgroundColor = new Color(0.13f, 0.28f, 0.34f);
            new GameObject("EventSystem").AddComponent<EventSystem>().gameObject.AddComponent<StandaloneInputModule>();
            new GameObject("UIManager").AddComponent<UIManager>();
            EditorSceneManager.SaveScene(menu, sceneDir + "/MainMenu.unity");

            // Gameplay
            var gp = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var gCam = new GameObject("Main Camera");
            gCam.tag = "MainCamera";
            var cam = gCam.AddComponent<Camera>();
            cam.fieldOfView = 36f;
            cam.transform.position = new Vector3(0f, 0f, -13.5f);
            var sun = new GameObject("SunLight").AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.transform.rotation = Quaternion.Euler(42f, -28f, 0f);
            sun.intensity = 1.25f;
            new GameObject("GameplayInstaller").AddComponent<GameplaySceneInstaller>();
            EditorSceneManager.SaveScene(gp, sceneDir + "/Gameplay.unity");

            EditorBuildSettings.scenes = new[]
            {
                new EditorBuildSettingsScene(sceneDir + "/Boot.unity", true),
                new EditorBuildSettingsScene(sceneDir + "/MainMenu.unity", true),
                new EditorBuildSettingsScene(sceneDir + "/Gameplay.unity", true),
            };
        }
    }
}
#endif
