using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.XR;
using UnityEngine.XR.Management;

public sealed class Viewer {
    public Transform rig,origin;
    public Camera eye;
    public bool vr, failed;
    public Vector3 position=>eye.transform.position;
    public Ray aim;
    public bool down,held,leftHeld,rightHeld,go,back,secondary,cancel;
    public Vector2 move,inspectAxis;
    public bool manual;
    public bool uniform;
    FirstPersonHands handModel;
    public string Mode=>vr?(Application.isMobilePlatform?"PICO  ·  一体机":"PC VR  ·  OpenXR"):failed?"OpenXR 未连接":"桌面  ·  键鼠";
    float pitch,turnRest;
    public float heading;
    public bool locked;
    public readonly Transform[] hands=new Transform[2];
    public bool[] tracked=new bool[2];
    public int hand=1;
    readonly bool[] last=new bool[2];
    bool wasGo,wasBack,wasSecondary,wasCancel;
    readonly LineRenderer[] lasers=new LineRenderer[2];
    readonly Transform[] tips=new Transform[2];
    readonly Ray[] pointerRays=new Ray[2];
    static readonly InputFeatureUsage<Quaternion> AimRotation = new InputFeatureUsage<Quaternion>("PointerRotation");
    static readonly InputFeatureUsage<Vector3> AimPosition = new InputFeatureUsage<Vector3>("PointerPosition");
    float beamLength=1.65f;
    bool manualXR;
    XRManagerSettings manager;
    public static bool Arg(string arg)=>Array.IndexOf(Environment.GetCommandLineArgs(),arg)>=0;
    public Viewer(Transform owner){
        rig=LabAssets.Node("Player",owner);origin=LabAssets.Node("Tracking",rig);
        eye=LabAssets.Node("Eyes",origin,Vector3.up*1.62f).gameObject.AddComponent<Camera>();
        eye.tag="MainCamera";eye.gameObject.AddComponent<AudioListener>();eye.fieldOfView=65;eye.nearClipPlane=.035f;
        eye.farClipPlane=60;eye.clearFlags=CameraClearFlags.SolidColor;eye.backgroundColor=LabAssets.Tint(0x102C40);
        for(int i=0;i<2;i++){hands[i]=LabAssets.Node(i==0?"Left hand":"Right hand",origin);hands[i].gameObject.SetActive(false);}
        Application.runInBackground=true;QualitySettings.vSyncCount=0;QualitySettings.antiAliasing=2;
        Application.targetFrameRate=Application.isMobilePlatform?-1:75;
    }
    public IEnumerator Connect(){
#if !UNITY_ANDROID || UNITY_EDITOR
        if(Arg("-desktop")||!Arg("-pcvr"))yield break;
#endif
        var xr=XRGeneralSettings.Instance;
        manager=xr?.Manager;
        if(manager==null){failed=true;Debug.LogError("LAB missing XR manager");yield break;}
        // Android's XR manager starts before Unity displays the splash screen. The
        // PC player is opt-in, so initializing both would allocate two sessions.
        manualXR=!xr.InitManagerOnStart;
        if(manualXR){
            Debug.Log("LAB requesting OpenXR");
            yield return manager.InitializeLoader();
            if(manager.activeLoader!=null)manager.StartSubsystems();
        }
        if(manager.activeLoader==null){failed=true;Debug.LogWarning("LAB OpenXR loader unavailable");yield break;}
        float until=Time.realtimeSinceStartup+(manualXR?8f:20f);
        var displays=new List<XRDisplaySubsystem>();
        while(Time.realtimeSinceStartup<until){
            SubsystemManager.GetInstances(displays);
            if(displays.Exists(d=>d.running)){vr=true;break;}
            yield return null;
        }
        if(!vr){failed=true;Close();yield break;}
        var inputs=new List<XRInputSubsystem>();SubsystemManager.GetInstances(inputs);
        bool floor=false;
        foreach(var i in inputs)if(i.running)floor|=i.TrySetTrackingOriginMode(TrackingOriginModeFlags.Floor)||
            (i.GetTrackingOriginMode()&TrackingOriginModeFlags.Floor)!=0;
        origin.localPosition=floor?Vector3.zero:Vector3.up*1.62f;eye.transform.localPosition=Vector3.zero;
        Application.targetFrameRate=-1;
        XRSettings.eyeTextureResolutionScale=Application.isMobilePlatform?.82f:.92f;
        Screen.sleepTimeout=SleepTimeout.NeverSleep;
        Snap();
        Debug.Log("LAB OpenXR running, floor="+floor+" stereo="+XRSettings.stereoRenderingMode);
    }
    public void Hands(LabAssets assets){
        if(!vr)return;
        handModel=new FirstPersonHands(this,assets);
        handModel.Dress(uniform);
        for(int i=0;i<2;i++){
            var color=i==0?0x8DCFFF:0x53FFE2;
            var laser=lasers[i]=LabAssets.Node(i==0?"Left ray":"Right ray",rig).gameObject.AddComponent<LineRenderer>();
            laser.enabled=false;laser.useWorldSpace=true;
            laser.positionCount=2;laser.startWidth=.0024f;laser.endWidth=.0042f;
            laser.sharedMaterial=new Material(Resources.Load<Shader>("Soft")){color=LabAssets.Tint(color,.78f)};
            tips[i]=assets.Shape(rig,Vector3.zero,Vector3.one*.013f,color,PrimitiveType.Sphere);
            tips[i].gameObject.SetActive(false);
        }
    }
    public void Beam(float distance){
        if(!vr)return;
        beamLength=distance>.07f?Mathf.Min(distance,5f):1.65f;
        UpdateLasers();
    }
    void UpdateLasers(){
        if(lasers[0]==null)return;
        for(int i=0;i<2;i++){
            bool visible=tracked[i]&&(i==hand||(i==0&&leftHeld));
            var laser=lasers[i];
            laser.enabled=visible;
            if(tips[i].gameObject.activeSelf!=visible)tips[i].gameObject.SetActive(visible);
            if(!visible)continue;
            var ray=HandRay(i);
            var end=ray.GetPoint(beamLength);
            laser.SetPosition(0,ray.GetPoint(.055f));laser.SetPosition(1,end);
            tips[i].position=end;
            tips[i].localScale=Vector3.one*Mathf.Clamp(.0075f*beamLength,.009f,.023f);
        }
    }
    public void Place(Vector3 feet, Vector3 look){
        var old=eye.transform.eulerAngles.y-rig.eulerAngles.y;
        Vector3 dir=look-feet;heading=Mathf.Atan2(dir.x,dir.z)*Mathf.Rad2Deg-(vr?old:0);
        pitch=vr?0:Mathf.Clamp(-Mathf.Atan2(look.y-1.62f,new Vector2(dir.x,dir.z).magnitude)*Mathf.Rad2Deg,-65,60);
        rig.rotation=Quaternion.Euler(0,heading,0);
        if(!vr)eye.transform.localRotation=Quaternion.Euler(pitch,0,0);
        var offset=eye.transform.position-rig.position;offset.y=0;rig.position=feet-offset;
    }
    public void SetLock(bool value){
        locked=value&&!vr;Cursor.lockState=locked?CursorLockMode.Locked:CursorLockMode.None;Cursor.visible=!locked&&!vr;
    }
    public void Snap(){
        if(!vr)return;
        var h=InputDevices.GetDeviceAtXRNode(XRNode.Head);
        if(h.TryGetFeatureValue(CommonUsages.centerEyePosition,out var hp))eye.transform.localPosition=hp;
        else if(h.TryGetFeatureValue(CommonUsages.devicePosition,out hp))eye.transform.localPosition=hp;
        if(h.TryGetFeatureValue(CommonUsages.centerEyeRotation,out var hr))eye.transform.localRotation=hr;
        else if(h.TryGetFeatureValue(CommonUsages.deviceRotation,out hr))eye.transform.localRotation=hr;
        for(int i=0;i<2;i++){
            var d=Device(i);
            bool old=tracked[i];
            var node=hands[i];
            if(d.isValid&&(!d.TryGetFeatureValue(CommonUsages.isTracked,out bool active)||active)
                &&d.TryGetFeatureValue(CommonUsages.devicePosition,out var pos)
                &&d.TryGetFeatureValue(CommonUsages.deviceRotation,out var rot)){
                tracked[i]=true;
                node.localPosition=pos;
                node.localRotation=rot;
                bool hasAim=d.TryGetFeatureValue(AimRotation,out var pointer)&&Quaternion.Dot(pointer,pointer)>.5f;
                var offset=hasAim&&d.TryGetFeatureValue(AimPosition,out var aimPos)&&aimPos.sqrMagnitude>.0001f?aimPos:pos;
                pointerRays[i]=new Ray(offset,(hasAim?pointer:rot)*Vector3.forward);
            }else tracked[i]=false;
            if(old!=tracked[i]){
                node.gameObject.SetActive(tracked[i]);
                Debug.Log("LAB XR controller "+i+" "+(tracked[i]?d.name:"untracked"));
            }
        }
        UpdateLasers();
    }
    public Ray HandRay(int i) {
        var local=pointerRays[i];
        return new Ray(origin.TransformPoint(local.origin),origin.TransformDirection(local.direction));
    }
    static InputDevice Device(int i)=>InputDevices.GetDeviceAtXRNode(i==0?XRNode.LeftHand:XRNode.RightHand);
    static bool Btn(InputDevice d,InputFeatureUsage<bool> key)=>d.TryGetFeatureValue(key,out bool v)&&v;
    static bool Press(InputDevice d)=>Btn(d,CommonUsages.triggerButton)||Btn(d,CommonUsages.gripButton)||
        (d.TryGetFeatureValue(CommonUsages.trigger,out var t)&&t>.6f)||(d.TryGetFeatureValue(CommonUsages.grip,out var g)&&g>.65f);
    static bool Edge(bool v,ref bool prev){bool e=v&&!prev;prev=v;return e;}
    static int Key(KeyCode c)=>LabInput.GetKey(c)?1:0;
    public void Read(bool canLook){
        Snap();
        if(!vr&&canLook&&LabInput.GetKeyDown(KeyCode.F))SetLock(!locked);
        var dl=Device(0);var dr=Device(1);
        bool a=vr&&tracked[0]&&Press(dl),b=vr&&tracked[1]&&Press(dr);
        bool le=Edge(a,ref last[0]),re=Edge(b,ref last[1]);
        if(a&&b)hand=1;
        else if(le||re)hand=re?1:0;
        if(vr&&handModel!=null){
            handModel.Dress(uniform);
            for(int i=0;i<2;i++)if(tracked[i]){
                var d=i==0?dl:dr;
                var trigger=d.TryGetFeatureValue(CommonUsages.trigger,out var t)?t:Btn(d,CommonUsages.triggerButton)?1f:0f;
                var grip=d.TryGetFeatureValue(CommonUsages.grip,out var g)?g:Btn(d,CommonUsages.gripButton)?1f:0f;
                handModel.PoseTracked(i,trigger,grip);
            }
        }
        if(!tracked[hand]&&tracked[1-hand])hand=1-hand;
        leftHeld=a||(!vr&&LabInput.GetKey(KeyCode.Q));rightHeld=b||(!vr&&(LabInput.GetKey(KeyCode.E)||LabInput.GetMouseButton(0)));
        down=vr?le||re:LabInput.GetKeyDown(KeyCode.E)||LabInput.GetMouseButtonDown(0);
        held=leftHeld||rightHeld;
        go=LabInput.GetKeyDown(KeyCode.G)||Edge(vr&&Btn(dr,CommonUsages.primaryButton),ref wasGo);
        back=LabInput.GetKeyDown(KeyCode.Escape)||Edge(vr&&Btn(dr,CommonUsages.secondaryButton),ref wasBack);
        secondary=LabInput.GetKeyDown(KeyCode.R)||Edge(vr&&Btn(dl,CommonUsages.primaryButton),ref wasSecondary);
        cancel=LabInput.GetKeyDown(KeyCode.X)||Edge(vr&&Btn(dl,CommonUsages.secondaryButton),ref wasCancel);
        move=new Vector2(Key(KeyCode.D)-Key(KeyCode.A),Key(KeyCode.W)-Key(KeyCode.S));
        if(vr&&tracked[0]&&dl.TryGetFeatureValue(CommonUsages.primary2DAxis,out Vector2 axis)&&axis.sqrMagnitude>.0324f)move=axis;
        inspectAxis=vr&&tracked[1]&&dr.TryGetFeatureValue(CommonUsages.primary2DAxis,out var right)&&right.sqrMagnitude>.0324f?right:Vector2.zero;
        float dt=Time.unscaledDeltaTime;
        if(canLook){
            if(vr){
                if(Mathf.Abs(inspectAxis.x)<.34f)turnRest=0;
                if(Mathf.Abs(inspectAxis.x)>.65f&&turnRest==0){
                    rig.RotateAround(position,Vector3.up,30*Mathf.Sign(inspectAxis.x));turnRest=1;
                    heading=rig.eulerAngles.y;
                }
            }else{
                if(LabInput.GetMouseButton(1)||locked){heading+=LabInput.GetAxisRaw("Mouse X")*2.35f;pitch-=LabInput.GetAxisRaw("Mouse Y")*2.15f;}
                heading+=dt*87*(Key(KeyCode.RightArrow)-Key(KeyCode.LeftArrow));
                pitch=Mathf.Clamp(pitch+dt*73*(Key(KeyCode.DownArrow)-Key(KeyCode.UpArrow)),-78,78);
                rig.rotation=Quaternion.Euler(0,heading,0);eye.transform.localRotation=Quaternion.Euler(pitch,0,0);
            }
        }
        aim=vr&&tracked[hand]?HandRay(hand):
            (vr||locked||LabInput.GetKey(KeyCode.E)||LabInput.GetMouseButton(1))?new Ray(position,eye.transform.forward):eye.ScreenPointToRay(LabInput.mousePosition);
    }
    public void Vibrate(){
        if(!vr||!tracked[hand])return;
        var d=Device(hand);if(d.TryGetHapticCapabilities(out var cap)&&cap.supportsImpulse)d.SendHapticImpulse(0,.27f,.06f);
    }
    public void Close(){
        if(manualXR&&manager&&manager.activeLoader!=null){manager.StopSubsystems();manager.DeinitializeLoader();}
    }
}
