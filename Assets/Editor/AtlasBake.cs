using UnityEngine;
using System.IO;
using System.Collections.Generic;
using System.Reflection;
using static LabAssets;

public static class AtlasBake{
 public static void Run(){
   var output=Path.GetFullPath(Path.Combine(Application.dataPath,"../../art"));Directory.CreateDirectory(output);
   var library=Node("Catalogue",null);var a=new LabAssets(library);
   var lab=library.gameObject.AddComponent<NursingLab>();
   var flags=BindingFlags.NonPublic|BindingFlags.Instance;
   var cls=typeof(NursingLab);cls.GetField("assets",flags).SetValue(lab,a);
   var util=(Dictionary<string,GameObject>)typeof(LabAssets).GetField("parts",flags).GetValue(a);
   File.WriteAllLines(Path.Combine(output,"keys.txt"),util.Keys);
   var list=new List<string>(util.Keys){"FourArm"};
   for(int i=0;i<15;i++)list.Add("K"+(i+1).ToString("00"));for(int i=0;i<7;i++)list.Add("vis"+i);
   var cam=Node("Studio",null).gameObject.AddComponent<Camera>();
   cam.enabled=false;cam.orthographic=true;cam.clearFlags=CameraClearFlags.SolidColor;cam.backgroundColor=new Color32(235,241,244,255);cam.cullingMask=1<<28;cam.nearClipPlane=.01f;cam.farClipPlane=120;
   var rt=new RenderTexture(1200,740,24){antiAliasing=4};rt.Create();cam.targetTexture=rt;
   var texture=new Texture2D(rt.width,rt.height,TextureFormat.RGB24,false);
   var stats=new List<string>();
   foreach(var key in list){
    var root=Node("Item",null);
    try{
    bool parcel=key.StartsWith("pkg")||key.StartsWith("M0"); bool instr=key.StartsWith("in0")||key.StartsWith("in1");bool big=key.StartsWith("or")||key.StartsWith("dv")||key=="FourArm";
    if(key=="FourArm"){ImportedCart.Body(a,root);for(int i=0;i<4;i++)ImportedCart.Linkage(a,root,i,ImportedCart.ParkedTip(i),out _,out _,out _);}
    else if(key.Length==3&&key.StartsWith("K"))cls.GetMethod("RenalFixture",flags).Invoke(lab,new object[]{key,Vector3.zero,int.Parse(key.Substring(1))-1,root});
    else if(key.Length==4&&key.StartsWith("vis"))cls.GetMethod("VisionPart",flags).Invoke(lab,new object[]{key,root,Vector3.zero,int.Parse(key.Substring(3))});
    else if(key=="dvConsole")ImportedCart.Console(a,root);
    else if(key!="wards")a.Piece(key,root);else continue;
    var rot=parcel?Quaternion.Euler(11,-13,0):instr?Quaternion.Euler(23,-8,-13):big?Quaternion.Euler(14,-26,0):Quaternion.Euler(24,-18,0);
    if(key.StartsWith("vis"))rot=Quaternion.Euler(9,-16,0);
    var inv=Quaternion.Inverse(rot);bool init=false;Bounds b=new Bounds();
    int verts=0,faces=0;
    foreach(var mf in root.GetComponentsInChildren<MeshFilter>()){
     mf.gameObject.layer=28;
     var m=mf.sharedMesh;verts+=m.vertexCount;faces+=(int)m.GetIndexCount(0)/3;
     var box=m.bounds;
     for(int i=0;i<8;i++){
       var p=inv*mf.transform.TransformPoint(new Vector3((i&1)==0?box.min.x:box.max.x,(i&2)==0?box.min.y:box.max.y,(i&4)==0?box.min.z:box.max.z));
       if(!init){b=new Bounds(p,Vector3.zero);init=true;}else b.Encapsulate(p);
     }
    }
    if(!init) continue;
    stats.Add(key+","+verts+","+faces);
    cam.transform.SetPositionAndRotation(rot*(b.center-Vector3.forward*(5+b.size.z)),rot);
    cam.orthographicSize=1.08f*Mathf.Max(b.extents.y,b.extents.x*rt.height/rt.width);
    var old=RenderTexture.active;cam.Render();RenderTexture.active=rt;texture.ReadPixels(new Rect(0,0,rt.width,rt.height),0,0);texture.Apply();RenderTexture.active=old;
    File.WriteAllBytes(Path.Combine(output,key+".jpg"),texture.EncodeToJPG(96));
    }catch(System.Exception ex){Debug.LogWarning(key+" catalogue issue "+ex.Message);}
    finally{Object.DestroyImmediate(root.gameObject);}
   }
   File.WriteAllLines(Path.Combine(output,"mesh.csv"),stats);Debug.Log("STUDIO OK "+stats.Count);
 }
}
