using UnityEngine;

// Continuous circular arc through the elbow, with rigid continuation to the fingers.
// Only this instance can be deformed. The library stays in its straight bind pose.
public sealed class InstructorArm : MonoBehaviour {
    Mesh deform;
    Vector3[] rest,posed;
    float angle=84;
    float last=-100;
    void Awake(){
        var f=GetComponentInChildren<MeshFilter>();
        deform=f.mesh;deform.MarkDynamic();
        rest=deform.vertices;posed=new Vector3[rest.Length];
        Bend(84,0);
    }
    public void Bend(float target,float dt){
        angle=Mathf.Lerp(angle,target,1-Mathf.Exp(-dt*5));
        if(Mathf.Abs(angle-last)<.065f)return;
        last=angle;
        const float span=.14f;
        float a=angle*Mathf.Deg2Rad,k=span/a;
        float sa=Mathf.Sin(a),ca=Mathf.Cos(a);
        for(int i=0;i<rest.Length;i++){
            var p=rest[i]; float l=1.105f-p.y;
            if(l<=0){posed[i]=p;continue;}
            float u=l/span;
            float s=u>=1?sa:Mathf.Sin(u*a),c=u>=1?ca:Mathf.Cos(u*a);
            float x=p.x-.25f,e=Mathf.Max(0,l-span);
            posed[i]=new Vector3(.25f+k*(1-c)+x*c+e*s,1.105f-k*s+x*s-e*c,p.z);
        }
        deform.vertices=posed;deform.RecalculateNormals();deform.RecalculateBounds();
    }
    void OnDestroy(){if(deform)Destroy(deform);}
}
