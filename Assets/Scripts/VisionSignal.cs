using UnityEngine;
using static LabAssets;
using static PanelUI;

public sealed partial class NursingLab {
    Mesh imageGlass;
    Material imageLight;
    // An original synthetic endoscope test image. No patient video, device link,
    // external screenshot or real camera is needed by the standalone application.
    static Color TestScopePixel(float x,float y){
        float cloud=Mathf.PerlinNoise(x*4.9f+10,y*5.3f+23);
        float grain=Mathf.PerlinNoise(x*35+7,y*43+12);
        float crease=Mathf.Sin(11*x-8*y+cloud*6);
        float fold=Mathf.Abs(y-.36f-.19f*x-.08f*crease);
        float glow=.8f-.5f*((x-.42f)*(x-.42f)+(y-.53f)*(y-.53f));
        float light=Mathf.Clamp01(glow+(cloud-.46f)*.64f+(grain-.5f)*.17f-.31f*Mathf.Exp(-fold*38));
        var col=Color.Lerp(Tint(0x642923),Tint(0xF5C8A4),light);
        if(grain>.69f)col=Color.Lerp(col,Tint(0xFFF6DC),(grain-.69f)*1.71f);
        // Two angled, articulated tool silhouettes. Local u follows the shaft and
        // v measures distance from its centreline, independent of display aspect.
        for(int side=0;side<2;side++){
            float dx=(side==0?x:1-x)*1.4f,dy=y-(side==0?.23f:.82f);
            float u=side==0?.942f*dx+.335f*dy:.85f*dx-.527f*dy;
            float v=side==0?-.335f*dx+.942f*dy:.527f*dx+.85f*dy;
            float l=side==0?.422f:.345f;
            if(u>l+.345f)continue;
            float a=Mathf.Abs(v);
            if(u>l+.032f){
                float t=u-l-.032f;
                float radius=Mathf.Max(.003f,.017f-.037f*t);
                float center=Mathf.Max(0,.034f-.105f*t);
                if(Mathf.Abs(a-center)<radius)
                    col=Color.Lerp(Tint(0x445565),Tint(0xE3E9E8),Mathf.Clamp01(.6f+v*12));
                continue;
            }
            float r=u<l-.178f?.071f:.088f;
            if(u>l-.058f)r*=Mathf.Clamp01(1-(u-l+.058f)*4.8f);
            if(a>r)continue;
            float b=Mathf.Sqrt(Mathf.Max(0,1-a*a/(r*r)));
            float tone=Mathf.Clamp01(.19f+b*.61f+v*.92f+.23f*Mathf.Exp(-Mathf.Abs(v-.032f)*106));
            col=Color.Lerp(Tint(0x44505B),Tint(0xF0F2EF),tone);
            if(Mathf.Abs(u-l+.18f)<.011f||Mathf.Abs(u-l+.099f)<.008f)col*=.48f;
            float joint=(u-l+.036f)*(u-l+.036f)+v*v;
            if(joint<.0009f)col=joint<.00028f?Tint(0x8794A0):Tint(0x414956);
        }
        return col;
    }
    void SimulationVideo(){
        if(!imageGlass){
            const int w=640,h=448;
            var texture=new Texture2D(w,h,TextureFormat.RGB24,true){name="Synthetic endoscope image",wrapMode=TextureWrapMode.Clamp};
            var frame=new Color32[w*h];
            for(int j=0;j<h;j++)for(int i=0;i<w;i++)frame[j*w+i]=TestScopePixel(i/(float)w,j/(float)h);
            texture.SetPixels32(frame);texture.Apply(true,true);
            imageLight=new Material(Resources.Load<Shader>("Lab")){mainTexture=texture};
            imageGlass=new Mesh{name="Monitor pixels"};
            imageGlass.vertices=new[]{V(-.25f,-.174f,0),V(-.25f,.174f,0),V(.25f,.174f,0),V(.25f,-.174f,0)};
            imageGlass.normals=new[]{Vector3.back,Vector3.back,Vector3.back,Vector3.back};
            imageGlass.colors=new[]{Color.white,Color.white,Color.white,Color.white};
            imageGlass.uv=new[]{Vector2.zero,Vector2.up,Vector2.one,Vector2.right};
            imageGlass.triangles=new[]{0,1,2,0,2,3};imageGlass.RecalculateBounds();
            imageGlass.UploadMeshData(true);
        }
        var glass=Node("Simulated image signal",stations,V(-.076f,.008f,-.018f));
        glass.gameObject.AddComponent<MeshFilter>().sharedMesh=imageGlass;
        glass.gameObject.AddComponent<MeshRenderer>().sharedMaterial=imageLight;
        var strip=V(.252f,.008f,-.019f);
        Block(strip,V(.144f,.349f,.005f),0x122847);
        SurfaceLabel(stations,strip+V(0,.138f,-.005f),"模拟影像",.122f,.024f,White);
        SurfaceLabel(stations,strip+V(0,.084f,-.005f),"05 / 05",.115f,.026f,Mint);
        for(int i=0;i<LeadCount;i++){
            var p=strip+V(0,.023f-i*.037f,-.005f);
            Block(p,V(.106f,.018f,.004f),0x276286);
            Block(p+V(-.047f,0,-.003f),V(.011f,.019f,.003f),Mint);
            SurfaceLabel(stations,p-V(0,0,.003f),"CH 0"+(i+1),.075f,.014f,White);
        }
    }
}

