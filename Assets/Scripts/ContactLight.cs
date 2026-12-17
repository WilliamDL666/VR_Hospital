using UnityEngine;
public sealed class ContactLight:MonoBehaviour {
    Material surface;Camera view;
    Texture2D footprint;
    bool ownsDepth;
    static readonly int Plan=Shader.PropertyToID("_ContactPlan");
    static readonly int Ready=Shader.PropertyToID("_ContactPlanReady");
    static readonly int Shade=Shader.PropertyToID("_Shade");
    static readonly int Texel=Shader.PropertyToID("_ShadeParams");
    static readonly int Projection=Shader.PropertyToID("_ContactProjection");

    // Fixed contacts are sampled even with desktop effects disabled or in XR.
    // R is the theatre, G the stockroom. Generate once in their common 10 m
    // local frame. No per-frame mesh scans, decals or additional shadow passes.
    void BakePlan(){
        const int size=384;
        const float scale=size/10f;
        var data=new Color32[size*size];
        bool stock=false;
        void Spot(float x,float z,float sx,float sz,float strength,float yaw=0){
            float a=yaw*Mathf.Deg2Rad,c=Mathf.Cos(a),s=Mathf.Sin(a);
            float u=(x+5)*scale-.5f,v=(z+6.35f)*scale-.5f;
            float du=2.25f*scale*(Mathf.Abs(c)*sx+Mathf.Abs(s)*sz);
            float dv=2.25f*scale*(Mathf.Abs(s)*sx+Mathf.Abs(c)*sz);
            int x0=Mathf.Max(0,Mathf.FloorToInt(u-du)),x1=Mathf.Min(size-1,Mathf.CeilToInt(u+du));
            int y0=Mathf.Max(0,Mathf.FloorToInt(v-dv)),y1=Mathf.Min(size-1,Mathf.CeilToInt(v+dv));
            float ix=1/(scale*sx),iz=1/(scale*sz);
            for(int j=y0;j<=y1;j++){
                for(int i=x0;i<=x1;i++){
                    float dx=i-u,dz=j-v;
                    float p=(c*dx-s*dz)*ix,q=(s*dx+c*dz)*iz;
                    float d=p*p+q*q;
                    if(d>5.08f)continue;
                    int index=i+j*size;
                    byte old=stock?data[index].g:data[index].r;
                    byte occlusion=(byte)Mathf.RoundToInt(old+(255-old)*strength*Mathf.Exp(-d));
                    if(stock)data[index].g=occlusion;
                    else data[index].r=occlusion;
                }
            }
        }
        void Casters(float x,float z,float side,float depth,float yaw,float strength){
            float c=Mathf.Cos(yaw*Mathf.Deg2Rad),s=Mathf.Sin(yaw*Mathf.Deg2Rad);
            for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
                float u=x+side*i*c+depth*j*s,v=z-side*i*s+depth*j*c;
                Spot(u,v,.132f,.105f,.205f,yaw);
                Spot(u,v,.056f,.044f,strength,yaw);
            }
        }
        void Shoes(float x,float z,float yaw){
            float c=Mathf.Cos(yaw*Mathf.Deg2Rad),s=Mathf.Sin(yaw*Mathf.Deg2Rad);
            Spot(x,z,.295f,.215f,.197f,yaw);
            for(int i=-1;i<=1;i+=2){
                float u=x+i*.105f*c-.034f*s,v=z-i*.105f*s-.034f*c;
                Spot(u,v,.082f,.152f,.367f,yaw);
            }
        }
        // Wheels use the actual bed, console and tower footprints. The moving
        // patient robot receives desktop depth shading, not a fixed footprint.
        Spot(0,-.47f,.768f,1.48f,.29f);
        Spot(0,-.47f,.405f,.78f,.211f);
        Casters(0,-.47f,.353f,.768f,0,.39f);
        Spot(-3.648f,-.165f,.75f,.674f,.325f,-62);
        Casters(-3.648f,-.165f,.39f,.39f,-62,.24f);
        Spot(3.711f,1.212f,.488f,.372f,.316f);
        Casters(3.711f,1.212f,.26f,.175f,0,.32f);
        Spot(-2.16f,1.71f,.69f,.59f,.257f);
        Spot(3.8f,3.12f,1.12f,.45f,.278f);
        Spot(-3.89f,-4.76f,.505f,.458f,.244f);
        Spot(4.42f,-1.13f,.32f,.454f,.245f);
        Spot(-4.31f,-2.35f,.375f,.493f,.237f);
        Spot(3.35f,-5.47f,.50f,.372f,.184f);
        Spot(-2.96f,-.656f,.313f,.313f,.183f);
        Spot(-4.527f,-3.372f,.312f,.38f,.299f);
        Shoes(-2.47f,-.10f,-54);Shoes(2.125f,.86f,52);
        stock=true;
        Spot(.26f,.28f,.69f,.406f,.335f);
        Spot(.32f,.19f,.56f,.26f,.125f);
        Casters(.26f,.28f,.535f,.25f,0,.415f);
        Spot(1.66f,3.245f,1.15f,.46f,.206f);
        Spot(-2.41f,1.86f,2.26f,.42f,.321f);
        Spot(2.54f,.54f,.971f,.424f,.241f);
        Spot(3.28f,3.18f,1.88f,.495f,.29f);
        Spot(3.75f,2.91f,1.29f,.65f,.128f);
        Shoes(-.479f,-1.15f,-33);
        footprint=new Texture2D(size,size,TextureFormat.RGBA32,true,true){
            name="Room contact plan",filterMode=FilterMode.Trilinear,
            wrapMode=TextureWrapMode.Clamp,hideFlags=HideFlags.HideAndDontSave};
        footprint.SetPixels32(data);
        footprint.Apply(true,true);
        Shader.SetGlobalTexture(Plan,footprint);
        Shader.SetGlobalFloat(Ready,1);
    }
    void Awake(){
        view=GetComponent<Camera>();
        BakePlan();
        var shader=Resources.Load<Shader>("Contact");
        if(!shader||!shader.isSupported||!SystemInfo.SupportsRenderTextureFormat(RenderTextureFormat.RGHalf)
            ||!SystemInfo.SupportsRenderTextureFormat(RenderTextureFormat.Depth)){
            enabled=false;return;
        }
        surface=new Material(shader){hideFlags=HideFlags.HideAndDontSave};
    }
    void OnEnable(){
        if(!surface||!view||view.stereoEnabled){enabled=false;return;}
        ownsDepth=(view.depthTextureMode&DepthTextureMode.Depth)==0;
        view.depthTextureMode|=DepthTextureMode.Depth;
    }
    void OnDisable(){
        if(view&&ownsDepth)view.depthTextureMode&=~DepthTextureMode.Depth;
        ownsDepth=false;
    }
    void OnDestroy(){
        if(surface)Destroy(surface);
        if(footprint){
            if(Shader.GetGlobalTexture(Plan)==footprint){
                Shader.SetGlobalFloat(Ready,0);
                Shader.SetGlobalTexture(Plan,(Texture)null);
            }
            Destroy(footprint);
        }
    }
    [ImageEffectOpaque]
    void OnRenderImage(RenderTexture src,RenderTexture dst){
        if(!surface||!view||view.stereoEnabled||view.orthographic){Graphics.Blit(src,dst);return;}
        float scale=Mathf.Min(.5f,1024f/Mathf.Max(src.width,src.height));
        int w=Mathf.Max(1,Mathf.RoundToInt(src.width*scale)),h=Mathf.Max(1,Mathf.RoundToInt(src.height*scale));
        // Graphics.Blit may install its own orthographic projection. Use the
        // eye's real projection to reconstruct perspective at every FOV.
        var projection=view.projectionMatrix;
        float fx=Mathf.Max(.001f,Mathf.Abs(projection.m00)),fy=Mathf.Max(.001f,Mathf.Abs(projection.m11));
        surface.SetVector(Projection,new Vector4(1/fx,1/fy,fx,fy));
        var shade=RenderTexture.GetTemporary(w,h,0,RenderTextureFormat.RGHalf,RenderTextureReadWrite.Linear);
        try{
            shade.filterMode=FilterMode.Point;
            shade.wrapMode=TextureWrapMode.Clamp;
            surface.SetVector(Texel,new Vector4(w,h,1f/w,1f/h));
            Graphics.Blit(src,shade,surface,0);
            surface.SetTexture(Shade,shade);
            Graphics.Blit(src,dst,surface,1);
        }finally{
            surface.SetTexture(Shade,null);
            RenderTexture.ReleaseTemporary(shade);
        }
    }
}
