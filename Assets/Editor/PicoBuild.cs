using System;
using System.IO;
using System.Linq;
using System.Reflection;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.XR.Management;
using UnityEditor.XR.Management.Metadata;
using UnityEditor.XR.OpenXR.Features;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.XR.OpenXR;

/// <summary>One shared scene. PC selects the desktop or OpenXR at launch. Android starts directly in the headset.</summary>
public static class PicoBuild {
    const string Scene = "Assets/Training.unity";
    const BuildTargetGroup Android = BuildTargetGroup.Android;
    static void ConfigureRuntime(BuildTargetGroup group, params string[] allowed) {
        var all = (XRGeneralSettingsPerBuildTarget)typeof(XRGeneralSettingsPerBuildTarget)
            .GetMethod("GetOrCreate", BindingFlags.Static|BindingFlags.NonPublic|BindingFlags.Public).Invoke(null, null);
        if (!all.HasSettingsForBuildTarget(group)) all.CreateDefaultSettingsForBuildTarget(group);
        if (!all.HasManagerSettingsForBuildTarget(group)) all.CreateDefaultManagerSettingsForBuildTarget(group);
        var general = all.SettingsForBuildTarget(group);
        var manager = all.ManagerSettingsForBuildTarget(group);
        if (!manager.activeLoaders.Any(l => l is OpenXRLoader) &&
            !XRPackageMetadataStore.AssignLoader(manager, typeof(OpenXRLoader).FullName, group))
            throw new BuildFailedException("OpenXR loader missing for " + group);
        general.InitManagerOnStart = group == Android;
        FeatureHelpers.RefreshFeatures(group);
        var settings = OpenXRSettings.GetSettingsForBuildTargetGroup(group);
        settings.renderMode = group == Android ? OpenXRSettings.RenderMode.SinglePassInstanced : OpenXRSettings.RenderMode.MultiPass;
        foreach (var feature in settings.GetFeatures()) {
            if (!feature) continue;
            feature.enabled = allowed.Contains(feature.GetType().Name);
            EditorUtility.SetDirty(feature);
        }
        var active = settings.GetFeatures().Where(f => f && f.enabled).Select(f => f.GetType().Name).ToArray();
        string[] missing = allowed.Except(active).ToArray();
        if (missing.Length > 0)
            throw new BuildFailedException("Required OpenXR features not installed. Restore dependencies before building: " + string.Join(", ", missing));
        foreach (var obj in new UnityEngine.Object[]{all,general,manager,settings}) EditorUtility.SetDirty(obj);
        AssetDatabase.SaveAssets();
        Debug.Log("LAB OpenXR " + group + " " + settings.renderMode + " " + string.Join(", ", active));
    }
    public static void SetupPC() {
        ConfigureRuntime(BuildTargetGroup.Standalone,
            "OculusTouchControllerProfile", "ValveIndexControllerProfile", "HTCViveControllerProfile",
            "MicrosoftMotionControllerProfile", "KHRSimpleControllerProfile", "MetaQuestTouchPlusControllerProfile");
    }

    [MenuItem("Nursing Lab/Configure PICO 4 Android")]
    public static void Configure() {
        if (EditorUserBuildSettings.activeBuildTarget != BuildTarget.Android)
            throw new BuildFailedException("Switch to Android first (command line: -buildTarget Android).");
        if (!File.Exists(Scene)) throw new BuildFailedException("Missing " + Scene);
        PlayerSettings.companyName = "SurgicalSkillsLab";
        PlayerSettings.productName = "机器人手术护理实训";
        PlayerSettings.bundleVersion = "0.4.0";
        PlayerSettings.SetApplicationIdentifier(Android, "com.surgicalskillslab.nursingvr");
        PlayerSettings.Android.bundleVersionCode = 40;
        PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel29;
        PlayerSettings.Android.targetSdkVersion = (AndroidSdkVersions)34;
        PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
        PlayerSettings.Android.optimizedFramePacing = false;
        PlayerSettings.Android.blitType = AndroidBlitType.Never;
        PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
        PlayerSettings.SetScriptingBackend(Android, ScriptingImplementation.IL2CPP);
        PlayerSettings.SetManagedStrippingLevel(Android, ManagedStrippingLevel.Minimal);
        PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android, false);
        PlayerSettings.SetGraphicsAPIs(BuildTarget.Android, new[] { GraphicsDeviceType.Vulkan });
        PlayerSettings.colorSpace = ColorSpace.Gamma;
        EditorUserBuildSettings.buildAppBundle = false;
        EditorUserBuildSettings.exportAsGoogleAndroidProject = false;
        EditorBuildSettings.scenes = new[] {new EditorBuildSettingsScene(Scene, true)};
        ConfigureRuntime(Android, "PICOFeature", "OpenXRExtensions", "PICO4ControllerProfile", "PICO4UltraControllerProfile");
    }

    [MenuItem("Nursing Lab/Build PICO 4 APK")]
    public static void Build() {
        Configure();
        var folder = Environment.GetEnvironmentVariable("LAB_BUILD");
        if (string.IsNullOrWhiteSpace(folder)) folder = "Build/PICO";
        Directory.CreateDirectory(folder);
        var path = Path.GetFullPath(Path.Combine(folder, "NursingVR.apk"));
        var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions {
            scenes = new[] { Scene }, locationPathName = path, target = BuildTarget.Android,
            options = BuildOptions.CompressWithLz4
        });
        if (report.summary.result != BuildResult.Succeeded || !File.Exists(path))
            throw new BuildFailedException("PICO build failed with " + report.summary.totalErrors + " errors");
        Debug.Log("LAB PICO BUILD " + report.summary.result + " " + report.summary.totalSize + " " + path);
    }
}
