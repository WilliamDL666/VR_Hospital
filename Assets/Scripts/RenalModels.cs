using System.Collections.Generic;
using UnityEngine;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    // Eleven props followed by the cabinet, trolley and two pocket frames. A rebuild
    // only instances each mesh. Each prop and each frame has a single draw surface.
    readonly Mesh[] renalMeshes=new Mesh[15];
    Material renalCloth,renalSolid;
    Mesh RenalGeometry(int id){
        if(!renalMeshes[id]){
            var builder=new RenalMesh();
            if(id<11)builder.Prop(id);else builder.Frame(id);
            renalMeshes[id]=builder.Build(id);
        }
        return renalMeshes[id];
    }
    Transform RenalFixture(string label,Vector3 center,int id,Transform parent=null){
        var node=Node(label,parent?parent:stations,center);
        node.gameObject.AddComponent<MeshFilter>().sharedMesh=RenalGeometry(id);
        if(!renalSolid){
            var shader=Resources.Load<Shader>("Lab");
            renalSolid=new Material(shader);
            renalCloth=new Material(shader);renalCloth.SetFloat("_Finish",2);
        }
        node.gameObject.AddComponent<MeshRenderer>().sharedMaterial=
            (id==0||id==1||id==5||id==8||id==9||id==10)?renalCloth:renalSolid;
        return node;
    }
    Transform RenalProp(Transform parent,int id,Vector3 pos,float scale){
        var prop=RenalFixture("K"+(id+1).ToString("00"),pos,id,parent);
        prop.localScale=Vector3.one*scale;return prop;
    }

    // Meshes use metres, a central pivot, +Y up and the longest edge along X.
    sealed class RenalMesh {
        readonly List<Vector3> points=new List<Vector3>(),normals=new List<Vector3>();
        readonly List<Vector2> uv=new List<Vector2>();
        readonly List<Color32> colors=new List<Color32>();
        readonly List<int> tris=new List<int>();
        const int Steel=0xA9BDCB,Shadow=0x354F61,Pearl=0xD5E5ED,Dark=0x19364B,Blue=0x287191,
            Ocean=0x12647D,Sea=0x298C92,Aqua=0x76C5C3,Snow=0xF1F3E9;
        public Mesh Build(int id){
            var mesh=new Mesh{name="Renal accessory "+id};
            mesh.SetVertices(points);mesh.SetNormals(normals);mesh.SetColors(colors);mesh.SetUVs(0,uv);
            mesh.SetTriangles(tris,0);mesh.RecalculateBounds();
            if(Application.isPlaying)mesh.UploadMeshData(true);
            return mesh;
        }
        void Vertex(Vector3 p,Vector3 n,Vector2 tex,int rgb){
            points.Add(p);normals.Add(n);uv.Add(tex);colors.Add(Tint(rgb,0));
        }
        void Quad(int a,int b,int c,int d){
            tris.Add(a);tris.Add(b);tris.Add(c);
            tris.Add(c);tris.Add(d);tris.Add(a);
        }
        // Project a subdivided box onto a smaller box with an offset skin. Shared
        // normals along the six patches give soft highlights on padded edges.
        static float Coord(int index,float edge,float radius){
            switch(index){
                case 0:return -edge;
                case 1:return radius==0?edge:-edge+radius*.53f;
                case 2:return -edge+radius;
                case 3:return edge-radius;
                case 4:return edge-radius*.53f;
                default:return edge;
            }
        }
        void Pad(Vector3 center,Vector3 size,int color,float radius=0){
            Vector3 half=size*.5f;
            float r=Mathf.Min(radius,.985f*Mathf.Min(half.x,Mathf.Min(half.y,half.z)));
            var core=half-Vector3.one*r;
            int steps=r==0?2:6;
            for(int f=0;f<6;f++){
                int axis=f/2,u=(axis+1)%3,v=(axis+2)%3,sign=f%2==0?1:-1;
                for(int j=0;j<steps;j++)for(int i=0;i<steps;i++){
                    var p=Vector3.zero;
                    p[axis]=sign*half[axis];
                    p[u]=Coord(i,half[u],r);
                    p[v]=sign*Coord(j,half[v],r);
                    var q=Vector3.Max(-core,Vector3.Min(core,p));
                    var normal=Vector3.zero;
                    if(r==0)normal[axis]=sign;else normal=(p-q).normalized;
                    var point=q+normal*r;
                    Vertex(center+point,normal,new Vector2(point[u]*1.8f,point[v]*1.8f),color);
                    if(i>0&&j>0){
                        int k=points.Count-1;
                        Quad(k-steps-1,k-steps,k,k-1);
                    }
                }
            }
        }
        void Ring(float diameter,float bore,float height,int shell,int trim){
            const int slices=56,segments=20;
            float mid=(diameter+bore)*.25f,rad=(diameter-bore)*.25f;
            for(int i=0;i<=slices;i++){
                float a=i*Mathf.PI*2/slices;
                var outward=V(Mathf.Cos(a),0,Mathf.Sin(a));
                for(int j=0;j<=segments;j++){
                    float b=j*Mathf.PI*2/segments,t=Mathf.Cos(b),h=Mathf.Sin(b);
                    var n=(outward*(t/rad)+Vector3.up*(2*h/height)).normalized;
                    Vertex(outward*(mid+t*rad)+Vector3.up*(height*.5f*h),n,
                        new Vector2(i/(float)slices,j/(float)segments),j==0||j==segments||j==segments/2?trim:shell);
                    if(i>0&&j>0){
                        int k=points.Count-1;
                        Quad(k-segments-2,k-segments-1,k,k-1);
                    }
                }
            }
        }
        // Rounded metal fasteners and wheels have separate cap normals for a
        // crisp edge. Rotate the axial direction by cycling XYZ.
        void Disc(Vector3 pos,int axis,float radius,float length,int color){
            const int rays=24;
            var d=Vector3.zero;d[axis]=1;
            for(int sign=-1;sign<=1;sign+=2){
                var end=pos+d*(sign*.5f*length);
                int start=points.Count;
                Vertex(end,d*sign,default,color);
                for(int j=0;j<=rays;j++){
                    float a=j*Mathf.PI*2/rays;
                    var edge=Vector3.zero;
                    edge[(axis+1)%3]=Mathf.Cos(a);edge[(axis+2)%3]=Mathf.Sin(a);
                    Vertex(end+edge*radius,d*sign,default,color);
                    Vertex(end+edge*radius,edge,default,color);
                    if(j==0)continue;
                    int k=points.Count-1;
                    tris.Add(start);tris.Add(k-2-sign);tris.Add(k-2+sign);
                    if(sign==1)Quad(k-rays*2-5,k-rays*2-3,k,k-2);
                }
            }
        }
        public void Prop(int id){
            switch(id){
                case 0: // Two-tone back cushion with a welt, fold and zipper pull.
                    Pad(V(0,-.012f,0),V(.52f,.096f,.28f),Ocean,.031f);
                    Pad(V(0,.025f,0),V(.513f,.07f,.276f),Sea,.028f);
                    Pad(V(0,.002f,0),V(.518f,.005f,.279f),Aqua,.002f);
                    Pad(V(.163f,.001f,-.139f),V(.038f,.008f,.002f),Steel);
                    Pad(V(.205f,.059f,.074f),V(.042f,.0016f,.04f),Snow);
                    break;
                case 1: // Raised padded sides with a longitudinal cradle.
                    Pad(V(0,-.02f,0),V(.64f,.08f,.25f),0x275B81,.028f);
                    Pad(V(0,.004f,0),V(.636f,.053f,.235f),0x64AEC9,.024f);
                    for(int side=-1;side<=1;side+=2){
                        Pad(V(0,.023f,.085f*side),V(.636f,.074f,.08f),0x4B96B3,.036f);
                        Pad(V(.198f,-.018f,.124f*side),V(.045f,.028f,.002f),Pearl);
                    }
                    break;
                case 2:Ring(.175f,.085f,.045f,0xD6A463,0xFFDC93);break;
                case 3: // Rigid backing, padded face and flanged attachment post.
                    Pad(V(0,.031f,.030f),V(.208f,.142f,.034f),Steel,.013f);
                    Pad(V(0,.031f,-.014f),V(.22f,.158f,.102f),Ocean,.033f);
                    Pad(V(0,.031f,-.047f),V(.211f,.146f,.036f),Sea,.017f);
                    Pad(V(0,-.035f,.049f),V(.041f,.15f,.032f),Shadow,.005f);
                    Pad(V(0,-.019f,.049f),V(.051f,.025f,.032f),Steel,.004f);
                    for(int side=-1;side<=1;side+=2)Disc(V(.075f*side,.038f,.048f),2,.009f,.004f,Dark);
                    break;
                case 4: // Clamp jaws, screw, handle and ribbed locking knob.
                    Pad(V(-.066f,0,0),V(.039f,.13f,.089f),Steel,.007f);
                    for(int side=-1;side<=1;side+=2){
                        Pad(V(-.029f,side*.051f,0),V(.114f,.028f,.094f),Steel,.006f);
                        Pad(V(.005f,side*.035f,0),V(.044f,.004f,.076f),Dark);
                    }
                    Disc(V(.014f,0,0),0,.012f,.154f,Shadow);
                    Disc(V(.079f,0,0),0,.038f,.062f,Blue);
                    Disc(V(.109f,0,0),0,.022f,.002f,Pearl);
                    for(int j=0;j<10;j++){
                        float t=j*Mathf.PI*.2f;
                        Disc(V(.078f,.037f*Mathf.Sin(t),.037f*Mathf.Cos(t)),0,.005f,.047f,Ocean);
                    }
                    Disc(V(-.088f,.002f,0),0,.0525f,.044f,Shadow);
                    Disc(V(-.109f,.002f,0),0,.027f,.002f,Steel);
                    break;
                case 5:
                    for(int j=0;j<3;j++)Pad(V(0,(j-1)*.017f,0),V(.225f-j*.002f,.021f,.185f),j==1?0xE5DBC5:Snow,.01f);
                    for(int j=-5;j<=5;j++)Pad(V(.018f*j,.027f,0),V(.001f,.001f,.153f),0xD0C8B5);
                    break;
                case 6:Ring(.265f,.116f,.068f,0x4C96B2,0x94CCE9);break;
                case 7:
                    Pad(V(0,-.018f,0),V(.675f,.022f,.20f),Steel,.01f);
                    Pad(V(0,.011f,0),V(.665f,.044f,.196f),0x274E6A,.018f);
                    Pad(V(-.276f,-.028f,0),V(.116f,.010f,.148f),Shadow,.004f);
                    for(int i=-1;i<=1;i+=2)Disc(V(-.276f,-.032f,i*.049f),1,.007f,.002f,Pearl);
                    break;
                case 8:
                    Pad(V(0,-.009f,0),V(.31f,.019f,.08f),0x477089,.008f);
                    Pad(V(-.052f,.004f,0),V(.201f,.012f,.074f),0x78B4C1,.005f);
                    Pad(V(.098f,.001f,0),V(.072f,.008f,.063f),Dark,.003f);
                    for(int side=-1;side<=1;side+=2){
                        Pad(V(.052f,.006f,side*.035f),V(.052f,.026f,.01f),Pearl,.004f);
                        Pad(V(.052f+.021f*side,.011f,0),V(.009f,.014f,.07f),Pearl,.004f);
                    }
                    for(int i=0;i<14;i++)Pad(V(-.132f+i*.011f,.010f,-.029f),V(.006f,.001f,.001f),Snow);
                    break;
                case 9:
                    Pad(V(0,0,0),V(.29f,.108f,.145f),0x517E86,.041f);
                    Pad(V(0,0,0),V(.289f,.006f,.144f),0x86AAAF,.0029f);
                    for(int side=-1;side<=1;side+=2){
                        Pad(V(.084f*side,.002f,.071f),V(.03f,.067f,.003f),Shadow);
                        Pad(V(.084f*side,.002f,-.071f),V(.03f,.067f,.003f),Shadow);
                    }
                    break;
                case 10:
                    for(int i=-1;i<=1;i++)Pad(V(0,.037f*i,0),V(.375f-.004f*i*i,.041f,.27f),i==0?0x8DCEC9:0xB8E0D9,.02f);
                    for(int i=-3;i<=3;i++)Pad(V(i*.046f,.056f,0),V(.002f,.003f,.24f),0x97CFCB,.0009f);
                    Pad(V(.13f,.057f,-.084f),V(.039f,.001f,.031f),Snow);
                    break;
            }
        }
        public void Frame(int id){
            if(id==11){
                // Back panel and powder-coated shelves. Each front board aligns
                // exactly with a row of inventory labels and its interaction points.
                Pad(V(0,1.113f,.221f),V(2.096f,1.538f,.024f),0xA8C5D1,.008f);
                for(int i=0;i<4;i++){
                    float h=1.761f-i*.398f;
                    Pad(V(0,h-.017f,0),V(2.091f,.034f,.477f),Pearl,.011f);
                    Pad(V(0,h-.029f,-.235f),V(2.101f,.06f,.022f),Ocean,.006f);
                }
                for(int i=-2;i<=2;i++){
                    float x=i*.513f;
                    Pad(V(x,1.173f,.005f),V(.016f,1.193f,.452f),Pearl);
                    if(i==-2||i==2)for(int s=-1;s<=1;s+=2){
                        Pad(V(x,.943f,s*.214f),V(.042f,1.864f,.039f),Steel,.007f);
                        Pad(V(x,.034f,s*.214f),V(.058f,.068f,.055f),Shadow,.006f);
                    }
                }
                Pad(V(0,1.825f,-.23f),V(2.086f,.131f,.044f),Ocean,.014f);
                Pad(V(0,.314f,0),V(2.017f,.451f,.435f),Pearl,.009f);
                for(int i=-1;i<=1;i++){
                    Pad(V(i*.662f,.31f,-.225f),V(.652f,.412f,.02f),0xBCD1D9,.008f);
                    Pad(V(i*.662f,.459f,-.244f),V(.176f,.022f,.021f),Shadow,.007f);
                }
                return;
            }
            if(id==12){
                for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2){
                    float x=s*.465f,z=t*.239f;
                    Disc(V(x,.064f,z),0,.062f,.046f,Shadow);
                    Disc(V(x,.064f,z),0,.041f,.049f,Steel);
                    Disc(V(x,.064f,z),0,.021f,.06f,Blue);
                    Pad(V(x,.124f,z-.031f),V(.061f,.068f,.019f),Steel,.006f);
                    Disc(V(x,.535f,z),1,.023f,.777f,Steel);
                    Disc(V(x,.182f,z),1,.033f,.022f,Shadow);
                }
                foreach(float y in new[]{.207f,.524f,.914f}){
                    Pad(V(0,y,0),V(1.046f,.05f,.623f),Pearl,.019f);
                    Pad(V(0,y-.022f,0),V(1.032f,.018f,.612f),Ocean,.007f);
                    if(y<.8f){
                        Pad(V(0,y+.041f,.273f),V(.96f,.066f,.024f),Steel,.01f);
                        Pad(V(0,y+.033f,-.29f),V(.987f,.027f,.018f),Blue,.008f);
                    }
                }
                for(int sign=-1;sign<=1;sign+=2){
                    Pad(V(.518f*sign,.86f,0),V(.039f,.143f,.481f),Sea,.017f);
                    Disc(V(.518f*sign,.919f,0),2,.022f,.405f,Dark);
                }
                return;
            }
            bool source=id==13;
            if(!source){
                for(int s=-1;s<=1;s+=2){
                    Pad(V(s*.466f,.471f,0),V(.054f,.899f,.068f),Steel,.011f);
                    Pad(V(s*.466f,.027f,0),V(.157f,.054f,.319f),Shadow,.011f);
                }
                Pad(V(0,.479f,0),V(.92f,.049f,.056f),Steel,.009f);
                Pad(V(0,.915f,0),V(1.084f,.05f,.319f),Pearl,.01f);
            }
            Pad(V(0,1.357f,.138f),V(1.028f,.828f,.025f),source?0x90B2C1:0xB3C9D3,.008f);
            for(int i=-2;i<=2;i++){
                Pad(V(.25f*i,1.312f,0),V(.013f,.742f,.309f),Steel,.004f);
            }
            for(int j=0;j<3;j++){
                float y=1.447f-.245f*j;
                Pad(V(0,y,-.003f),V(1.029f,.018f,.308f),Pearl,.006f);
                Pad(V(0,y,-.151f),V(1.026f,.052f,.019f),Shadow,.006f);
            }
            Pad(V(0,1.73f,0),V(1.035f,.099f,.325f),source?Blue:Sea,.012f);
        }
    }
}

