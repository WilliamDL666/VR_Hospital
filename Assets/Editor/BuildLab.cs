using UnityEngine;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine.Rendering;
using UnityEditor.XR.Management;
using UnityEditor.XR.Management.Metadata;
using UnityEditor.XR.OpenXR.Features;
using UnityEngine.XR.OpenXR;
using System;
using System.Linq;
using System.Reflection;
using System.IO;

public static class BuildLab {
    const BuildTargetGroup Group = BuildTargetGroup.Standalone;
    const string Scene = "Assets/Training.unity";
    [MenuItem("Nursing Lab/Configure desktop")]
    public static void Configure()=>ConfigurePlayer(false);
    static void ConfigurePlayer(bool streaming){
        PlayerSettings.companyName="SurgicalSkillsLab";
        PlayerSettings.productName="机器人手术护理实训";
        PlayerSettings.bundleVersion="0.11.0";
        PlayerSettings.defaultScreenWidth=1440;
        PlayerSettings.defaultScreenHeight=810;
        PlayerSettings.fullScreenMode=FullScreenMode.Windowed;
        PlayerSettings.runInBackground=true;
        PlayerSettings.resizableWindow=true;
        PlayerSettings.SetScriptingBackend(Group,ScriptingImplementation.Mono2x);
        PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.StandaloneWindows64,false);
        PlayerSettings.SetGraphicsAPIs(BuildTarget.StandaloneWindows64,new []{GraphicsDeviceType.Direct3D11});
        PlayerSettings.colorSpace=ColorSpace.Gamma;
        PlayerSettings.SetManagedStrippingLevel(Group,ManagedStrippingLevel.Disabled);
        var settings=(XRGeneralSettingsPerBuildTarget)typeof(XRGeneralSettingsPerBuildTarget)
           .GetMethod("GetOrCreate",BindingFlags.Static|BindingFlags.NonPublic|BindingFlags.Public).Invoke(null,null);
        if(!settings.HasSettingsForBuildTarget(Group))settings.CreateDefaultSettingsForBuildTarget(Group);
        if(!settings.HasManagerSettingsForBuildTarget(Group))settings.CreateDefaultManagerSettingsForBuildTarget(Group);
        var general=settings.SettingsForBuildTarget(Group);
        general.InitManagerOnStart=false;
        var manager=settings.ManagerSettingsForBuildTarget(Group);
        foreach(var obj in new UnityEngine.Object[]{settings,general,manager})EditorUtility.SetDirty(obj);
        if(!File.Exists(Scene)){
            var stage=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
            EditorSceneManager.SaveScene(stage,Scene);
        }
        EditorBuildSettings.scenes=new []{new EditorBuildSettingsScene(Scene,true)};
        if(streaming)PicoBuild.SetupPC();
        else if(manager.activeLoaders.Any(l=>l is OpenXRLoader)){
            XRPackageMetadataStore.RemoveLoader(manager,typeof(OpenXRLoader).FullName,Group);
            EditorUtility.SetDirty(manager);
        }
        AssetDatabase.SaveAssets();
        Debug.Log("LAB configured "+String.Join(",", manager.activeLoaders.Select(t=>t.name)));
    }
    [MenuItem("Nursing Lab/Build Windows x64")]
    public static void Build()=>BuildPlayer(false);
    [MenuItem("Nursing Lab/Build Windows PC VR")]
    public static void BuildPCVR()=>BuildPlayer(true);
    static void BuildPlayer(bool streaming){
        ConfigurePlayer(streaming);
        var folder=Environment.GetEnvironmentVariable("LAB_BUILD");
        if(String.IsNullOrWhiteSpace(folder))folder=streaming?"Build/PCVR":"Build/Keyboard";
        Directory.CreateDirectory(folder);
        var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{
            scenes=new []{Scene},locationPathName=Path.Combine(folder,"NursingVR.exe"),
            target=BuildTarget.StandaloneWindows64,options=BuildOptions.CompressWithLz4});
        Debug.Log("LAB BUILD "+report.summary.result+" "+report.summary.totalSize);
        if(report.summary.result!=BuildResult.Succeeded)throw new Exception("Build failed");
    }
}




