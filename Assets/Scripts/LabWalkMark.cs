using System.Collections.Generic;
using UnityEngine;
using static UnityEngine.Mathf;
using static LabAssets;

// The marker and trail are transparent world geometry, depth-tested by Nursing/Soft.
// All pixels and material data are created once. Moving the pointer never creates a decal.
internal sealed class LabWalkMark {
    const float FloorOffset=.016f;
    readonly Transform root,disc;
    readonly Material face;
    readonly LineRenderer trail;
    readonly Vector3 up=Vector3.up*FloorOffset;
    int corner;
    float start;
    public bool Visible=>root.gameObject.activeSelf;
    static Texture2D Draw(bool badge){
        int width=badge?128:512,height=badge?128:32;
        var tex=new Texture2D(width,height,TextureFormat.RGBA32,true);
        var data=new Color32[width*height];
        var navy=Tint(PanelUI.Ink);
        var green=Tint(PanelUI.Mint);
        for(int y=0;y<height;y++)for(int x=0;x<width;x++){
            float u=(x+.5f)/width,v=(y+.5f)/height;
            float r=new Vector2((badge?u:Repeat(u*4,1))*2-1,(2*v-1)*(badge?1:.34f)).magnitude;
            var c=badge?
                r<.19f?Color.white:r<.26f?navy:r<.59f?Tint(PanelUI.Green,.38f):
                r<.65f?navy:r<.78f?green:r<.83f?Color.white:r<.90f?navy:Color.clear:
                r<.14f?Color.white:r<.235f?green:r<.311f?Tint(PanelUI.Ink,.8f):Color.clear;
            data[y*width+x]=c;
        }
        tex.SetPixels32(data);tex.filterMode=FilterMode.Trilinear;tex.anisoLevel=4;
        tex.wrapMode=badge?TextureWrapMode.Clamp:TextureWrapMode.Repeat;
        tex.Apply(true,true);return tex;
    }
    public LabWalkMark(Transform owner,LabAssets assets){
        root=Node("Walk target",owner);
        disc=assets.Shape(root,Vector3.zero,Vector3.one,PanelUI.Mint,PrimitiveType.Quad);
        disc.localRotation=Quaternion.Euler(90,0,0);
        var shader=Resources.Load<Shader>("Soft");
        face=new Material(shader){mainTexture=Draw(true),renderQueue=3044};
        disc.GetComponent<MeshRenderer>().sharedMaterial=face;
        var line=Node("Steps",root);line.rotation=disc.rotation;
        trail=line.gameObject.AddComponent<LineRenderer>();
        trail.sharedMaterial=new Material(shader){mainTexture=Draw(false),renderQueue=3043};
        trail.alignment=LineAlignment.TransformZ;
        trail.textureMode=LineTextureMode.Tile;
        trail.useWorldSpace=true;trail.widthMultiplier=.086f;
        trail.numCornerVertices=2;
        Hide();
    }
    public void Show(List<Vector3> route){
        start=Time.unscaledTime;
        root.gameObject.SetActive(true);
        disc.position=route[route.Count-1]+up;
        corner=-1;Update(route,1,route[0]);
    }
    public void Update(List<Vector3> route,int index,Vector3 feet){
        float t=Time.unscaledTime-start;
        float size=.437f+.105f*Exp(-8*t)+.018f*Sin(t*8f);
        disc.localScale=new Vector3(size,size,1);
        if(corner!=index){
            corner=index;
            trail.positionCount=route.Count-index+1;
            for(int i=index;i<route.Count;i++)trail.SetPosition(i-index+1,route[i]+up);
        }
        trail.SetPosition(0,feet+up);
    }
    public void Hide(){if(Visible)root.gameObject.SetActive(false);}
}

