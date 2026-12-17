using UnityEngine;
using System.IO;
using System.Reflection;
using System.Text;

public static class ExportPositioners{
 public static void Run(){
  var lab=new GameObject("Library").AddComponent<NursingLab>();
  var fn=typeof(NursingLab).GetMethod("RenalGeometry",BindingFlags.Instance|BindingFlags.NonPublic);
  var path=Path.GetFullPath(Path.Combine(Application.dataPath,"../../art/Positioners.bytes"));
  using(var w=new BinaryWriter(File.Create(path))){
   w.Write(0);w.Write(15);
   for(int i=0;i<15;i++){
    var m=(Mesh)fn.Invoke(lab,new object[]{i});
    var b=Encoding.UTF8.GetBytes("K"+(i+1).ToString("00"));w.Write(b.Length);w.Write(b);w.Write(1);
    w.Write(-1);w.Write(0);w.Write(m.vertexCount);
    var pos=m.vertices;var n=m.normals;var uv=m.uv;var col=m.colors32;
    for(int k=0;k<m.vertexCount;k++){
     w.Write(pos[k].x);w.Write(pos[k].y);w.Write(pos[k].z);
     w.Write(n[k].x);w.Write(n[k].y);w.Write(n[k].z);
     w.Write(uv[k].x);w.Write(uv[k].y);w.Write((col[k].r<<16)+(col[k].g<<8)+col[k].b);
    }
    var triangles=m.triangles;w.Write(triangles.Length);foreach(var idx in triangles)w.Write(idx);
   }
  }
  Debug.Log("EXPORTED "+path);
 }
}
