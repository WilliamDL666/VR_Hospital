using UnityEngine;
using System.IO;
using System.Collections.Generic;

// Optional art-review export, executed only with both -plates9 and -export9.
// Game resources stay GPU-only in standard builds. Object names are descriptive.
public sealed partial class NursingLab {
    void ExportStudy9(string shot) {
        if(!Viewer.Arg("-export9"))return;
        var path=Path.Combine(CaptureDir,shot+"_review");
        Directory.CreateDirectory(path);
        using(var w=new BinaryWriter(File.Create(Path.Combine(path,"scene.bin")))){
            void V3(Vector3 p){w.Write(p.x);w.Write(p.z);w.Write(p.y);}
            V3(player.position);V3(player.eye.transform.forward);w.Write(player.eye.fieldOfView);
            var texids=new Dictionary<int,int>();
            int number=0;
            foreach(var root in new[]{room,stations}){
                if(!root)continue;
                foreach(var mf in root.GetComponentsInChildren<MeshFilter>()){
                    var r=mf.GetComponent<MeshRenderer>();
                    if(!r||!r.enabled||!mf.sharedMesh||!mf.sharedMesh.isReadable||!r.sharedMaterial)continue;
                    var m=mf.sharedMesh;var mat=r.sharedMaterial;
                    var x=mf.transform;
                    var nm=x.parent.name+" / "+x.name;
                    if(nm.Contains("Marking ")||nm.Contains("Laser"))continue;
                    var mesh=m.triangles;
                    if(mesh.Length<3)continue;
                    var t=mat.HasProperty("_MainTex")?mat.mainTexture as Texture2D:null;
                    int tx=-1;
                    if(t&&t.isReadable){
                        if(!texids.TryGetValue(t.GetInstanceID(),out tx)){
                            tx=texids.Count;texids.Add(t.GetInstanceID(),tx);
                            File.WriteAllBytes(Path.Combine(path,tx+".png"),t.EncodeToPNG());
                        }
                    }else if(nm.Contains("rn9Face"))tx=-2;
                    byte[] label=System.Text.Encoding.UTF8.GetBytes(nm);
                    w.Write(label.Length);w.Write(label);w.Write(tx);
                    var tint=mat.HasProperty("_Color")?mat.color:Color.white;
                    var vertices=m.vertices;var colors=m.colors32;var uv=m.uv;
                    w.Write(vertices.Length);w.Write(mesh.Length);
                    for(int i=0;i<vertices.Length;i++){
                        V3(x.TransformPoint(vertices[i]));var c=colors.Length==0?Color.white:(Color)colors[i];c*=tint;
                        if(nm.Contains("bed4")&&c.g>c.r+.156f&&c.b>c.r+.14f)c=Color.Lerp(new Color(.133f,.31f,.52f),new Color(.374f,.623f,.85f),c.g*1.55f-.17f);
                        if(nm.Contains("sterile")||nm.Contains("base /")||nm.Contains("wards /"))c=Color.Lerp(c,new Color(c.grayscale,c.grayscale,c.grayscale),.65f);
                        w.Write(c.r);w.Write(c.g);w.Write(c.b);
                        w.Write(uv.Length>0?uv[i].x:0);w.Write(uv.Length>0?uv[i].y:0);
                    }
                    for(int j=0;j<mesh.Length;j+=3){w.Write(mesh[j]);w.Write(mesh[j+2]);w.Write(mesh[j+1]);}
                    number++;
                }
            }
            w.Write(0);Debug.Log("EXPORT 9 "+shot+" "+number+" meshes");
        }
    }
}
