using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using UnityEngine;
using UnityEngine.Rendering;

[Serializable] public class Lesson {public string id,title; public float points;}
[Serializable] public class Item {public string id,name,unit; public int qty;}
[Serializable] public class TaskData {
    public string id,m,kind,prompt,model,command;
    public string[] opts;
    public int[] answer;
    public Item[] items;
    public int arm,target,ports;
    public float points,penalty;
}
[Serializable] public class Course { public Lesson[] modules; public TaskData[] questions; }

public class LabAssets {
    readonly Dictionary<string,GameObject> parts=new Dictionary<string,GameObject>();
    readonly Dictionary<int,Material> materials=new Dictionary<int,Material>();
    readonly Dictionary<PrimitiveType,Mesh> primitiveMeshes=new Dictionary<PrimitiveType,Mesh>();
    readonly Shader porcelain=Resources.Load<Shader>("Lab");
    public readonly Course course;
    public static Color Tint(int c,float a=1f)=>new Color(((c>>16)&255)/255f,((c>>8)&255)/255f,(c&255)/255f,a);
    public Material Swatch(int col){
        if(!materials.TryGetValue(col,out var m))materials[col]=m=new Material(porcelain){color=Tint(col)};
        return m;
    }
    public static Transform Node(string name,Transform parent,Vector3 p=default){
        var t=new GameObject(name).transform;
        t.SetParent(parent,false);t.localPosition=p;return t;
    }
    public Transform Piece(string name,Transform parent,Vector3 p=default,float scale=1){
        // The original cart slots use a 1.5 m inspection model. Fit the 560 mm variant into that same display envelope.
        if(name.Length==5&&name.StartsWith("tool")&&name[4]>='1'&&name[4]<='8'){
            name="in0"+name[4];scale*=2.65f;
        }
        if(name=="robot"||name.Length==4&&name.StartsWith("arm")&&char.IsDigit(name[3])||name.Length==5&&name.StartsWith("fore")&&char.IsDigit(name[4]))return ImportedCart.FloorGroup(this,name,parent,p);
        if(name.StartsWith("sc9in"))name=name.Substring(3);
        if(name.Length==4&&name.StartsWith("in")&&char.IsDigit(name[2])&&parts.ContainsKey("tri"+name.Substring(2)+"A")){
            var trioRoot=Node(name,parent,p);trioRoot.localScale=Vector3.one*scale;
            foreach(string part in new[]{"A","B","C"}){
                var seg=Piece("tri"+name.Substring(2)+part,trioRoot);
                seg.name=part;
            }
            return trioRoot;
        }
        if(((name.Length==4&&name.StartsWith("in")&&char.IsDigit(name[2]))||name.StartsWith("fit"))&&parts.ContainsKey("sc9"+name))name="sc9"+name;
        var obj=UnityEngine.Object.Instantiate(parts[name],parent,false);
        obj.name=name;obj.transform.localPosition=p;obj.transform.localScale=Vector3.one*scale;obj.SetActive(true);
        if(name=="wards")OperatingRoom.Details(this,obj.transform);
        return obj.transform;
    }
    public Transform Shape(Transform parent,Vector3 p,Vector3 size,int tint,PrimitiveType kind=PrimitiveType.Cube){
        if(!primitiveMeshes.TryGetValue(kind,out Mesh model)){
            var proto=GameObject.CreatePrimitive(kind);proto.SetActive(false);
            model=primitiveMeshes[kind]=proto.GetComponent<MeshFilter>().sharedMesh;
            UnityEngine.Object.Destroy(proto);
        }
        var t=Node("Part",parent,p);t.localScale=size;
        var go=t.gameObject;go.AddComponent<MeshFilter>().sharedMesh=model;
        var mat=Swatch(tint);mat.SetFloat("_Finish",1.5f);
        go.AddComponent<MeshRenderer>().sharedMaterial=mat;return t;
    }
    static byte[] Buf(BinaryReader br)=>br.ReadBytes(br.ReadInt32());
    static Vector3 ReadVec(BinaryReader br)=>new Vector3(br.ReadSingle(),br.ReadSingle(),br.ReadSingle());
    public LabAssets(Transform owner){
        course=JsonUtility.FromJson<Course>(Resources.Load<TextAsset>("course").text.Replace("\"qty\":null","\"qty\":0"));
        var prefabRoot=Node("Library",owner);prefabRoot.gameObject.SetActive(false);
        var surface=new Material(porcelain);
        var cloth=new Material(porcelain);cloth.SetFloat("_Finish",2);
        var polished=new Material(porcelain);polished.SetFloat("_Finish",1);
        var face=new Material(porcelain){mainTexture=Resources.Load<Texture2D>("Instructor9")};face.SetFloat("_Finish",3);
        var rooms=new Material(porcelain);rooms.SetFloat("_Finish",4);
        var body=new Material(porcelain);body.SetFloat("_Finish",5);
        var sheet=new Material(porcelain);sheet.SetFloat("_Finish",6);
        var scopeMaterial=new Material(Resources.Load<Shader>("Scopes9"));
        foreach(string library in new[]{"ward","installation","daVinci","orDetails","people9","scopes9","vision9","stock9"}){
        var source=Resources.Load<TextAsset>(library);
        if(source==null){Debug.LogError("Missing model library "+library);continue;}
        // Optional normals and occlusion baked in Blender by Tools/realism.py. Same vertex order as the library.
        var shadeSource=Resources.Load<TextAsset>(library+"Shade");
        var shade=shadeSource?new BinaryReader(new MemoryStream(shadeSource.bytes)):null;
        if(shade!=null&&(shade.ReadInt32()!=0x39444853||shade.ReadInt32()<0))shade=null;
        using(var br=new BinaryReader(new MemoryStream(source.bytes))){
            var tex=new Texture2D[br.ReadInt32()];
            for(int i=0;i<tex.Length;i++){
                var t=tex[i]=new Texture2D(2,2,TextureFormat.RGBA32,true);
                t.LoadImage(Buf(br),Application.isPlaying&&!Viewer.Arg("-export9"));t.anisoLevel=3;
            }
            var groups=br.ReadInt32();
            for(int i=0;i<groups;i++){
                var name=Encoding.UTF8.GetString(Buf(br));var parent=Node(name,prefabRoot);parts.Add(name,parent.gameObject);
                int count=br.ReadInt32();
                if(shade!=null&&(Encoding.UTF8.GetString(Buf(shade))!=name||shade.ReadInt32()!=count)){
                    Debug.LogWarning("Baked shading does not match "+library+" at "+name+"; using authored normals.");shade=null;
                }
                for(int k=0;k<count;k++){
                    int tx=br.ReadInt32(),alpha=br.ReadInt32(),nv=br.ReadInt32();
                    var p=new Vector3[nv];var n=new Vector3[nv];var uv=new Vector2[nv];var c=new Color32[nv];
                    for(int j=0;j<nv;j++){
                        p[j]=ReadVec(br);if(name=="davBase")p[j].y=ImportedCart.Extend(p[j].y);n[j]=ReadVec(br);uv[j]=new Vector2(br.ReadSingle(),br.ReadSingle());
                        int rgb=br.ReadInt32();
                        c[j]=new Color32((byte)(rgb>>16),(byte)(rgb>>8),(byte)rgb,(byte)((rgb>>24)==1?255:0));
                    }
                    int[] indices=new int[br.ReadInt32()];Buffer.BlockCopy(br.ReadBytes(indices.Length*4),0,indices,0,indices.Length*4);
                    var mesh=new Mesh{name=name,indexFormat=IndexFormat.UInt32};
                    Vector2[] baked=null;
                    if(shade!=null){
                        if(shade.ReadInt32()!=nv)shade=null;
                        else{
                            // x holds the occluded share, so meshes without a bake read as fully open.
                            baked=new Vector2[nv];
                            for(int j=0;j<nv;j++){
                                baked[j].x=1-shade.ReadByte()/255f;
                                float ox=shade.ReadInt16()/32767f,oy=shade.ReadInt16()/32767f,oz=1-Mathf.Abs(ox)-Mathf.Abs(oy);
                                if(oz<0){float fx=(1-Mathf.Abs(oy))*(ox<0?-1:1);oy=(1-Mathf.Abs(ox))*(oy<0?-1:1);ox=fx;}
                                n[j]=new Vector3(ox,oy,oz).normalized;
                            }
                        }
                    }
                    mesh.vertices=p;mesh.normals=n;mesh.uv=uv;mesh.colors32=c;mesh.triangles=indices;
                    if(baked!=null)mesh.uv2=baked;
                    if(k==0&&(name=="wards"||name=="st9Room"))OperatingRoom.RegisterStorage(name,mesh);
                    if(Application.isPlaying)mesh.UploadMeshData(name!="posture"&&name!="rn9Reach"&&!Viewer.Arg("-export9"));
                    var go=Node(name+" surface",parent).gameObject;
                    go.AddComponent<MeshFilter>().sharedMesh=mesh;
                    Material m=(name.StartsWith("bed")||name=="folded"||name=="long"||name=="short"||name.EndsWith("Body")||name=="drape")?cloth:surface;
                    if(tx>=0){
                        m=new Material(alpha!=0?Resources.Load<Shader>("Soft"):porcelain);m.mainTexture=tex[tx];
                    }
                    if(name=="rn9Face")m=face;
                    else if(name.StartsWith("rn9"))m=body;
                    else if((name.StartsWith("sc9")||name.StartsWith("tri"))&&tx<0)m=scopeMaterial;
                    else if(name=="sterile"||name=="base"||name=="changeShell"||name=="intakeShell"||name=="wards"||name=="airCanopy"||name=="roof"){
                        if(tx<0)m=rooms;else if(alpha==0)m.SetFloat("_Finish",4);
                    }else if(name=="bed4"&&tx<0)m=sheet;
                    else if(name.StartsWith("dv")||name=="davBase"||library=="orDetails"){
                        if(tx<0)m=polished;
                    }
                    var r=go.AddComponent<MeshRenderer>();r.sharedMaterial=m;r.shadowCastingMode=ShadowCastingMode.On;r.receiveShadows=false;
                }
            }
            Debug.Log("LAB assets = "+groups+" modules = "+course.modules.Length+" tasks = "+course.questions.Length);
        }
        Resources.UnloadAsset(source);
        if(shadeSource)Resources.UnloadAsset(shadeSource);
        }
    }
}



