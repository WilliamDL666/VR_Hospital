using UnityEngine;
// A single soft reflection for the continuous vinyl floor. No reflection probes,
// light sources or projectors are added to the player's original imported models.
public sealed class ClinicReflection : MonoBehaviour {
    Camera eyes, auxiliary;
    RenderTexture floor;
    ContactLight quality;
    int last=-100;
    static readonly int live=Shader.PropertyToID("_Reflect9");
    void Awake(){
        eyes=GetComponent<Camera>();quality=GetComponent<ContactLight>();
        var o=new GameObject("地面反射 · 半哑光");o.hideFlags=HideFlags.HideAndDontSave;
        auxiliary=o.AddComponent<Camera>();auxiliary.enabled=false;
        floor=new RenderTexture(448,252,16,RenderTextureFormat.ARGB32){
           name="Floor scatter",filterMode=FilterMode.Trilinear,useMipMap=true,autoGenerateMips=true,
           wrapMode=TextureWrapMode.Clamp};
        floor.Create();
    }
    void OnPreCull(){
        Shader.SetGlobalFloat(live,0);
        if(!quality||!quality.enabled||!eyes||eyes.orthographic||eyes.stereoEnabled||eyes.transform.position.y<.12f||!floor)return;
        if(Time.frameCount-last>=3||eyes.targetTexture!=null){
            last=Time.frameCount;
            auxiliary.CopyFrom(eyes);auxiliary.enabled=false;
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
            Shader.SetGlobalTexture("_Floor9",floor);
            Shader.SetGlobalMatrix("_Floor9VP",GL.GetGPUProjectionMatrix(auxiliary.projectionMatrix,true)*m);
        }
        Shader.SetGlobalFloat(live,1);
    }
    void OnDisable(){Shader.SetGlobalFloat(live,0);}
    void OnDestroy(){
        if(auxiliary){auxiliary.targetTexture=null;Destroy(auxiliary.gameObject);}
        if(floor){floor.Release();Destroy(floor);}
    }
}
