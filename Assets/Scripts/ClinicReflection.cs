using UnityEngine;
// A single soft reflection for the continuous vinyl floor. No reflection probes,
// light sources or projectors are added to the player's original imported models.
public sealed class ClinicReflection : MonoBehaviour {
    Camera eyes, auxiliary;
    RenderTexture floor;
    ContactLight quality;
    int last=-100;
    int scene=-1;
    Vector3 previous;
    Quaternion rotation;
    float fov,aspect;
    static readonly int live=Shader.PropertyToID("_Reflect9");
    static readonly int floorMap=Shader.PropertyToID("_Floor9");
    static readonly int floorVP=Shader.PropertyToID("_Floor9VP");
    static readonly int studio=Shader.PropertyToID("_StudioOR");
    static readonly int level=Shader.PropertyToID("_WalkLevel");
    void Awake(){
        eyes=GetComponent<Camera>();quality=GetComponent<ContactLight>();
    }
    bool Prepare(){
        if(!SystemInfo.SupportsRenderTextureFormat(RenderTextureFormat.ARGB32))return false;
        if(!auxiliary){
        var o=new GameObject("地面反射 · 半哑光");o.hideFlags=HideFlags.HideAndDontSave;
        auxiliary=o.AddComponent<Camera>();auxiliary.enabled=false;
        }
        if(!floor){
        floor=new RenderTexture(448,252,16,RenderTextureFormat.ARGB32){
           name="Floor scatter",filterMode=FilterMode.Trilinear,useMipMap=true,autoGenerateMips=true,
           wrapMode=TextureWrapMode.Clamp,hideFlags=HideFlags.HideAndDontSave};
        }
        if(floor.IsCreated())return true;
        last=-100;
        return floor.Create();
    }
    void OnPreCull(){
        Shader.SetGlobalFloat(live,0);
        if(!quality||!quality.isActiveAndEnabled||!eyes||eyes.orthographic||eyes.stereoEnabled||
           eyes.transform.position.y<.12f||eyes.transform.forward.y>Mathf.Sin(eyes.fieldOfView*.5f*Mathf.Deg2Rad)){
            last=-100;return;
        }
        if(!Prepare())return;
        // Reproject the last successful capture between updates. Refresh on
        // room changes, zoom and camera cuts, even during a pause.
        int room=Mathf.RoundToInt(Shader.GetGlobalFloat(studio)+4*Shader.GetGlobalFloat(level));
        float move=(eyes.transform.position-previous).sqrMagnitude;
        float turn=Mathf.Abs(Quaternion.Dot(eyes.transform.rotation,rotation));
        bool moved=move>.000025f||turn<.999996f;
        bool cut=scene!=room||move>.21f||turn<.981f||
                 Mathf.Abs(fov-eyes.fieldOfView)>.35f||Mathf.Abs(aspect-eyes.aspect)>.01f;
        if(cut||Time.frameCount-last>=(moved?3:12)){
            auxiliary.CopyFrom(eyes);auxiliary.enabled=false;
            auxiliary.stereoTargetEye=StereoTargetEyeMask.None;
            auxiliary.depthTextureMode=DepthTextureMode.None;
            auxiliary.allowMSAA=false;auxiliary.allowHDR=false;
            auxiliary.cullingMask &= ~(1<<28);
            auxiliary.useOcclusionCulling=false;
            auxiliary.targetTexture=floor;
            var m=eyes.worldToCameraMatrix*Matrix4x4.Scale(new Vector3(1,-1,1));
            auxiliary.worldToCameraMatrix=m;
            var clip=m.inverse.transpose*new Vector4(0,1,0,-.008f);
            auxiliary.projectionMatrix=eyes.CalculateObliqueMatrix(clip);
            var old=GL.invertCulling;
            try{GL.invertCulling=!old;auxiliary.Render();}
            finally{GL.invertCulling=old;}
            Shader.SetGlobalTexture(floorMap,floor);
            Shader.SetGlobalMatrix(floorVP,GL.GetGPUProjectionMatrix(auxiliary.projectionMatrix,true)*m);
            previous=eyes.transform.position;rotation=eyes.transform.rotation;
            fov=eyes.fieldOfView;aspect=eyes.aspect;scene=room;last=Time.frameCount;
        }
        Shader.SetGlobalFloat(live,1);
    }
    void OnDisable(){last=-100;Shader.SetGlobalFloat(live,0);}
    void OnDestroy(){
        if(auxiliary){auxiliary.targetTexture=null;Destroy(auxiliary.gameObject);}
        if(floor){
            if(Shader.GetGlobalTexture(floorMap)==floor)Shader.SetGlobalTexture(floorMap,(Texture)null);
            floor.Release();Destroy(floor);
        }
    }
}
