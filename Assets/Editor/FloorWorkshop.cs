using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using Obj=UnityEngine.Object;

// Room instances share native mesh/material assets. Collisions use the same plan indices
// as the first-person tour. Publishing affects the tour, never the authored assessments.
public static class FloorWorkshop {
    const string Source="Assets/Resources/floorplan.json";
    [Serializable] class Room { public string name;public float x,z,w,d; }
    [Serializable] class Part { public string key;public int i; public float x,y,z,sx,sz,rx,ry; }
    [Serializable] class Plan { public Room[] rooms,blocks; public Part[] parts; }
    static Plan Read()=>JsonUtility.FromJson<Plan>(File.ReadAllText(Source));
    static Transform Root(string label,Transform parent=null)=>LabAssets.Node(label,parent);

    [MenuItem("Nursing Lab/Create editable floor copy")]
    public static void Create(){
        if(!Application.isBatchMode&&!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())return;
        var scene=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single);
        var plan=Read();
        var dir=AssetDatabase.GUIDToAssetPath(AssetDatabase.CreateFolder("Assets","HospitalFloor"));
        var temp=Root("Library");
        var src=new LabAssets(temp);
        var areas=plan.rooms.Select((r,i)=>Root((i+1).ToString("00")+"  "+r.name)).ToArray();
        var building=Root("00  主体与走廊");
        var ceilings=Root("09  天花与层流板");
        var barriers=Root("10  漫游碰撞");
        var refs=new HashSet<Obj>();
        int n=0;
        foreach(var p in plan.parts){
            var group=p.key=="roof"||p.key=="airCanopy"?ceilings:p.i<0?building:areas[p.i];
            var instance=src.Piece(p.key,group,new Vector3(p.x,p.y,p.z));
            instance.name="Part_"+n.ToString("000")+"_"+p.key;n++;
            instance.localRotation=Quaternion.Euler(p.rx,p.ry,0);
            instance.localScale=new Vector3(p.sx,1,p.sz);
            foreach(var renderer in instance.GetComponentsInChildren<MeshRenderer>()){
                var mf=renderer.GetComponent<MeshFilter>();
                refs.Add(mf.sharedMesh);
                var m=renderer.sharedMaterial;
                refs.Add(m); if(m.mainTexture)refs.Add(m.mainTexture);
            }
        }
        int k=0;
        foreach(var r in plan.blocks){
            var target=Root("Box_"+(k++).ToString("000"),barriers);
            target.position=new Vector3(r.x,0,r.z);
            var col=target.gameObject.AddComponent<BoxCollider>();
            col.center=new Vector3(0,1,0);col.size=new Vector3(r.w,2,r.d);
        }
        var camera=Root("整层俯视").gameObject.AddComponent<Camera>();
        camera.orthographic=true;camera.orthographicSize=11.6f;
        camera.transform.position=new Vector3(15.285f,28,10.1f);
        camera.transform.rotation=Quaternion.Euler(90,0,0);
        camera.clearFlags=CameraClearFlags.SolidColor;camera.backgroundColor=new Color(.08f,.16f,.2f);
        ceilings.gameObject.SetActive(false);
        Obj.DestroyImmediate(temp.gameObject);
        string file=dir+"/FloorAssets.asset";
        var first=refs.OfType<Mesh>().First();
        AssetDatabase.CreateAsset(first,file);
        int serial=0;
        foreach(var r in refs){
            if(r==first||EditorUtility.IsPersistent(r))continue;
            r.name=(r is Mesh?r.name:r.GetType().Name)+"_"+(serial++).ToString("000");
            AssetDatabase.AddObjectToAsset(r,file);
        }
        AssetDatabase.SaveAssets();
        string path=dir+"/Hospital.unity";
        if(!EditorSceneManager.SaveScene(scene,path))throw new InvalidOperationException("Save failed");
        AssetDatabase.ImportAsset(file,ImportAssetOptions.ForceUpdate);
        Verify(path);
    }
    static void Verify(string path){
        var scene=EditorSceneManager.OpenScene(path);
        var surfaces=scene.GetRootGameObjects().SelectMany(t=>t.GetComponentsInChildren<MeshRenderer>(true)).ToList();
        if(surfaces.Count==0||surfaces.Any(t=>!t.sharedMaterial||!t.GetComponent<MeshFilter>().sharedMesh||t.GetComponent<MeshFilter>().sharedMesh.vertexCount==0))throw new Exception("Incomplete mesh library");
        Debug.Log("FLOOR VERIFIED "+path+" renderers="+surfaces.Count);
    }
    [MenuItem("Nursing Lab/Publish current floor to tour")]
    static void Publish(){
        var sc=SceneManager.GetActiveScene();
        if(!sc.name.StartsWith("Hospital"))throw new InvalidOperationException("Open the floor scene first.");
        var data=Read();
        var all=sc.GetRootGameObjects().SelectMany(o=>o.GetComponentsInChildren<Transform>(true)).ToDictionary(t=>t.GetInstanceID());
        var names=all.Values.Where(t=>t.name.StartsWith("Part_")||t.name.StartsWith("Box_")).ToDictionary(t=>t.name);
        for(int i=0;i<data.parts.Length;i++){
            var p=data.parts[i];var t=names["Part_"+i.ToString("000")+"_"+p.key];
            p.x=t.position.x;p.y=t.position.y;p.z=t.position.z;
            if(Mathf.Abs(t.lossyScale.y-1)>.0001f||Mathf.Abs(Mathf.DeltaAngle(t.eulerAngles.z,0))>.01f)
                throw new InvalidOperationException("Only X and Z scaling and X and Y rotation are supported for "+t.name);
            p.sx=t.lossyScale.x;p.sz=t.lossyScale.z;p.rx=t.eulerAngles.x;p.ry=t.eulerAngles.y;
        }
        for(int i=0;i<data.blocks.Length;i++){
            var b=names["Box_"+i.ToString("000")].GetComponent<BoxCollider>();
            if(!b.enabled||!b.gameObject.activeInHierarchy)throw new InvalidOperationException("Enable collision boxes before publishing.");
            var r=data.blocks[i];r.x=b.bounds.center.x;r.z=b.bounds.center.z;r.w=b.bounds.size.x;r.d=b.bounds.size.z;
        }
        if(!EditorUtility.DisplayDialog("楼层漫游","将当前物件位置和碰撞框写入 floorplan.json，保留上次备份。","写入","取消"))return;
        File.Copy(Source,"Tools/floorplan_"+DateTime.Now.ToString("yyyyMMdd_HHmmss_fff")+".bak");
        File.WriteAllText(Source,JsonUtility.ToJson(data,true));AssetDatabase.ImportAsset(Source);
    }
    public static void BakeAndBuild(){Create();BuildLab.BuildPCVR();}
}
