using System;
using System.Collections.Generic;
using UnityEngine;
using static LabAssets;
using static PanelUI;

// The LCD is generated at runtime, separate from the Blender cabinet, bezel,
// legends, keycaps and sockets. Only its graphic primitives are rasterized.
// Touch zones, readouts and the visible state of every key share coordinates.
public sealed partial class NursingLab {
    sealed class FaceArt {
        readonly int w,h,s;
        readonly Color32[] pixels;
        public FaceArt(int width,int height,int samples){
            s=samples;w=width*s;h=height*s;pixels=new Color32[w*h];
        }
        int Lo(float x)=>Mathf.Max(0,Mathf.FloorToInt(x*s));
        static Color32 ColorOf(int n)=>new Color32((byte)(n>>16),(byte)(n>>8),(byte)n,255);
        void Paint(int x,int y,Color32 c,float a){
            int i=(h-1-y)*w+x;
            pixels[i]=a>=1?c:Color32.Lerp(pixels[i],c,a);
        }
        public void Box(float x,float y,float width,float height,float r,int top,int bottom,float a=1){
            int right=Mathf.Min(w,Mathf.CeilToInt((x+width)*s)),down=Mathf.Min(h,Mathf.CeilToInt((y+height)*s));
            int left=Lo(x);var c0=ColorOf(top);var c1=ColorOf(bottom);
            for(int j=Lo(y);j<down;j++){
                float v=(j+.5f)/s-y;
                float dy=Mathf.Max(0,Mathf.Abs(v-height*.5f)-height*.5f+r);
                var tone=Color32.Lerp(c0,c1,v/height);
                for(int i=left;i<right;i++){
                    float u=(i+.5f)/s-x;
                    float dx=Mathf.Max(0,Mathf.Abs(u-width*.5f)-width*.5f+r);
                    if(dx*dx+dy*dy<=r*r)Paint(i,j,tone,a);
                }
            }
        }
        public void Stroke(float x0,float y0,float x1,float y1,float width,int ink,float opacity=1){
            var c=ColorOf(ink);
            float dx=x1-x0,dy=y1-y0,den=Mathf.Max(.0001f,dx*dx+dy*dy);
            int right=Mathf.Min(w,Mathf.CeilToInt((Mathf.Max(x0,x1)+width)*s));
            int bottom=Mathf.Min(h,Mathf.CeilToInt((Mathf.Max(y0,y1)+width)*s));
            int left=Lo(Mathf.Min(x0,x1)-width);
            for(int j=Lo(Mathf.Min(y0,y1)-width);j<bottom;j++){
                for(int i=left;i<right;i++){
                    float u=(i+.5f)/s-x0,v=(j+.5f)/s-y0;
                    float t=Mathf.Clamp01((u*dx+v*dy)/den);
                    u-=dx*t;v-=dy*t;
                    if(u*u+v*v<=width*width*.25f)Paint(i,j,c,opacity);
                }
            }
        }
        public void Arc(float x,float y,float r,float from,float to,float width,int ink,float a=1){
            int n=Mathf.Max(4,Mathf.CeilToInt((to-from)/6f));
            float lastX=x+r*Mathf.Sin(from*Mathf.Deg2Rad),lastY=y-r*Mathf.Cos(from*Mathf.Deg2Rad);
            for(int i=1;i<=n;i++){
                float v=Mathf.Lerp(from,to,(float)i/n)*Mathf.Deg2Rad;
                float u=x+r*Mathf.Sin(v),b=y-r*Mathf.Cos(v);
                Stroke(lastX,lastY,u,b,width,ink,a);
                lastX=u;lastY=b;
            }
        }
        public void Ring(float x,float y){
            for(int j=Lo(y-19);j<Mathf.Min(h,Lo(y+19));j++)for(int i=Lo(x-19);i<Mathf.Min(w,Lo(x+19));i++){
                float u=(i+.5f)/s-x,v=(j+.5f)/s-y,d=Mathf.Sqrt(u*u+v*v);
                float angle=(Mathf.Atan2(u,v)+Mathf.PI)*14/(2*Mathf.PI);
                if(d>18.6f)continue;
                if(d>=11.4f&&d<=18.1f&&angle-Mathf.Floor(angle)>.102f){
                    float light=.46f-.018f*v+.21f*Mathf.Cos(angle*2.69f);
                    Paint(i,j,Color32.Lerp(ColorOf(0x506774),ColorOf(0xB1BFD0),light),1);
                }else if(d>11.1f)Paint(i,j,ColorOf(0x0D1829),.72f);
            }
        }
        public void Pair(float x,float y,int a,int b,int c,int d){
            Box(x-19.2f,y-5.4f,38.4f,11.2f,5.4f,0x172433,0x253343);
            Box(x-18.8f,y-5.1f,37.6f,10.2f,5.1f,a,b);
            Box(x-1,y-5.1f,19.8f,10.2f,5.1f,c,d);
            Box(x,y-5.1f,5,10.2f,0,c,d);
            Stroke(x,y-5,x,y+5,.92f,0x192E3C);
            Stroke(x-11.3f,y,x-6.7f,y,.89f,Ink);
            Stroke(x+6.8f,y,x+11.3f,y,1.04f,Ink);
            Stroke(x+9.05f,y-2.4f,x+9.05f,y+2.4f,1.04f,Ink);
        }
        public Texture2D Bake(string name){
            var tex=new Texture2D(w,h,TextureFormat.RGBA32,true){name=name,wrapMode=TextureWrapMode.Clamp,filterMode=FilterMode.Trilinear,anisoLevel=4};
            tex.SetPixels32(pixels);tex.Apply(true,true);return tex;
        }
    }
    static Texture2D MakeEnergyLCD(){
        // 198 by 116 design units. The reference top row has unequal tabs.
        var a=new FaceArt(198,116,5);
        a.Box(0,0,198,116,0,0x2F3C52,0x344854);
        a.Box(0,0,198,16,1,0xA3AAB2,0x586275);
        a.Box(0,16,198,55,0,0x3F5068,0x374552);
        a.Box(100,17,98,53,1,0x2F4156,0x3B5058);
        a.Box(100,71,98,45,1,0x2B4450,0x203E46);
        a.Box(0,18,198,13,0,White,0xA4C0EC,.047f);
        int[] stops={3,70,109,156,195};
        for(int j=0;j<4;j++){
            float x=stops[j],width=stops[j+1]-x-.6f;
            a.Box(x,2,width,12,2,0x273342,0x4B5769);
            a.Box(x+.5f,2.7f,width-1,10.9f,2,0x8B9097,0x727B85);
            a.Box(x+.6f,2.8f,j==0?24:14,10.6f,2,0xBBC0C7,0x848D97);
        }
        foreach(float x in new[]{49.4f,99.2f,148.7f}){
            a.Stroke(x,20,x,x==99.2f?114:68,.69f,0xA1B1BD);
            a.Stroke(x+.5f,20,x+.5f,68,.39f,0x162734);
        }
        foreach(float y in new[]{17.2f,70.2f}){
            a.Stroke(1,y,197,y,.87f,0x9BA8B6);
            a.Stroke(1,y+.55f,197,y+.55f,.56f,0x283647);
            foreach(float x in new[]{49.4f,148.7f}){
                a.Box(x-11,y+.6f,22,4.7f,1.8f,0x97A2AC,0x72808A);
                a.Stroke(x-4,y+2.1f,x+4,y+2.1f,.47f,0x526377);
            }
            a.Stroke(96,y,99.2f,y+3.2f,.85f,0xD5E2E6);
            a.Stroke(99.2f,y+3.2f,102.4f,y,.85f,0xD5E2E6);
        }
        a.Pair(25,45.4f,0xFFEB86,0xDDAF45,0xFFE875,0xD6AC52);
        a.Pair(74,45.4f,0x9ADCFB,0x5AA9D6,0x96DBF9,0x4FA3D8);
        a.Pair(123.8f,45.4f,0xBAC5CE,0x849098,0x95BFAC,0x5A8079);
        a.Pair(173.1f,45.4f,0xC6CACE,0x8A9298,0xB6BDC6,0x747E89);
        a.Pair(50.1f,103,0xD0D5DD,0x9AA3AF,0xC1C7CE,0x7E8999);
        a.Box(70.5f,86.3f,24.9f,7.7f,1.2f,0x458D82,0x366B63);
        a.Box(12,57.4f,26,8.2f,1.2f,0x665F54,0x4C4C45);
        a.Ring(148.3f,95.25f);
        return a.Bake("Energy • LCD optics");
    }
    static Texture2D MakeEnergyKey(int button,bool on){
        var a=new FaceArt(24,24,6);
        int ink=on?(button==0?0x83F79A:0x7DF6DE):0xEFF0F7;
        a.Box(0,0,24,24,0,0x292E36,0x171922);
        if(button<2){
            if(on)a.Arc(12,12.4f,5.4f,36,324,3.4f,0x34904C,.4f);
            a.Arc(12,12.4f,5.35f,34,326,on?1.93f:1.39f,ink);
            a.Stroke(12,5.1f,12,11.2f,on?2.1f:1.43f,ink);
        }else if(button==2){
            a.Stroke(12,10.5f,12,17.4f,1.56f,ink);
            a.Stroke(10.3f,17.5f,13.8f,17.5f,1.18f,ink);
            a.Stroke(10.5f,10.5f,12,10.5f,1.26f,ink);
            a.Stroke(12,6.7f,12,7,2.2f,ink);
        }else{
            void Gear(float x,float y,float r){
                a.Arc(x,y,r,0,360,1.24f,ink);
                for(int i=0;i<8;i++){
                    float t=i*Mathf.PI/4;
                    float u=Mathf.Cos(t),v=Mathf.Sin(t);
                    a.Stroke(x+r*u,y+r*v,x+(r+1.2f)*u,y+(r+1.2f)*v,1.08f,ink);
                }
            }
            Gear(8.8f,10.9f,3.45f);Gear(16.3f,14.9f,2.61f);
        }
        return a.Bake("Energy • key "+button);
    }
    Mesh lcdPlate,keyDisc;
    readonly Dictionary<int,Material> lcdMaterials=new Dictionary<int,Material>();
    static Mesh GraphicPlate(bool round){
        const int sectors=48;
        int n=round?sectors:4;
        var p=new Vector3[n+1];var c=new Color32[n+1];var uv=new Vector2[n+1];var tris=new int[n*3];
        c[0]=new Color32(255,255,255,255);uv[0]=new Vector2(.5f,.5f);
        for(int i=0;i<n;i++){
            float phi=(float)i*2*Mathf.PI/n+(round?0:Mathf.PI*.25f);
            p[i+1]=V(Mathf.Sin(phi),Mathf.Cos(phi),0)*(round?.5f:.70710678f);
            uv[i+1]=new Vector2(.5f+p[i+1].x,.5f+p[i+1].y);c[i+1]=c[0];
            tris[i*3]=0;tris[i*3+1]=i+1;tris[i*3+2]=1+(i+1)%n;
        }
        var mesh=new Mesh{name="Display surface",vertices=p,colors32=c,uv=uv,triangles=tris};
        mesh.RecalculateNormals();mesh.UploadMeshData(true);return mesh;
    }
    void ShowEnergyGraphic(Vector3 at,float w,float h,int key,bool on,float brightness=1){
        int id=key<0?0:1+key*2+(on?1:0);
        if(!lcdMaterials.TryGetValue(id,out var ink)){
            ink=new Material(Resources.Load<Shader>("Lab")){mainTexture=key<0?MakeEnergyLCD():MakeEnergyKey(key,on)};
            lcdMaterials.Add(id,ink);
        }
        var t=Node(key<0?"LCD":"Key glyph",stations,at);t.localScale=V(w,h,1);
        if(!lcdPlate)lcdPlate=GraphicPlate(false);
        if(!keyDisc)keyDisc=GraphicPlate(true);
        t.gameObject.AddComponent<MeshFilter>().sharedMesh=key<0?lcdPlate:keyDisc;
        var r=t.gameObject.AddComponent<MeshRenderer>();r.sharedMaterial=ink;
        r.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;
        if(brightness!=1){
            var props=new MaterialPropertyBlock();props.SetColor("_Color",new Color(brightness,brightness,brightness,1));r.SetPropertyBlock(props);
        }
    }
    void ReleaseEnergyArt(){
        if(lcdPlate)Destroy(lcdPlate);
        if(keyDisc)Destroy(keyDisc);
        foreach(var m in lcdMaterials.Values)if(m){if(m.mainTexture)Destroy(m.mainTexture);Destroy(m);}
        lcdMaterials.Clear();
    }
}
