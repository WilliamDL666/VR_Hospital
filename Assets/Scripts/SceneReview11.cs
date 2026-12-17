using System;
using System.IO;
using System.Collections;
using UnityEngine;

public sealed partial class NursingLab {
    // The screen captures use the same cameras, shaders and models as the desktop app.
    IEnumerator ReviewScene11(){
        dry=true;photoMode=true;exam=false;
        Directory.CreateDirectory(CaptureDir);
        yield return null;
        Home();
        yield return null;
        yield return Capture("11-home");
        IEnumerator Photo(string name,Vector3 feet,Vector3 point,float fov){
            player.Place(feet,point);player.eye.fieldOfView=fov;
            for(int i=0;i<6;i++)yield return null;
            yield return Capture(name);
        }
        Begin("C","C03");
        player.Place(WireStand,WireFocus);Rebuild();
        yield return null;yield return Capture("11-station");
        ui.Clear();
        yield return Photo("11-wide",V(.32f,0,-4.84f),V(.195f,1.42f,-.27f),54);
        yield return Photo("11-bay",V(4.65f,0,1.95f),V(3.89f,1.40f,2.95f),72);
        yield return Photo("11-cabinet",V(3.453f,0,1.698f),V(3.78f,1.397f,3.10f),49);
        yield return Photo("11-floor",V(2.75f,0,-1.672f),V(2.977f,.428f,.82f),65);
        yield return Photo("11-vinyl",V(-1.35f,0,-3.58f),V(-2.55f,.0f,-1.59f),61);
        yield return Photo("11-angle",V(.124f,0,-3.13f),V(3.73f,1.04f,1.40f),60);
        Home();Begin("S","S01");
        yield return null;yield return Capture("11-stock");
        // Material review cameras, fixed across releases. Only the HUD is hidden.
        ui.Clear();
        yield return Photo("12-tray",V(-.235f,0,-.565f),V(.255f,1.053f,.262f),47);
        yield return Photo("12-tray-right",V(.83f,0,-.63f),V(.26f,.945f,.22f),43);
        yield return Photo("12-cart",V(1.28f,0,-1.52f),V(.26f,.755f,.28f),50);
        yield return Photo("12-cart-grain",V(.841f,0,-.421f),V(.392f,1.009f,.33f),25);
        yield return Photo("12-shelf",V(-2.09f,0,.26f),V(-2.873f,1.45f,1.78f),42);
        yield return Photo("12-wraps",V(3.28f,0,1.578f),V(3.723f,1.466f,3.01f),42);
        yield return Photo("12-staff",V(.58f,0,-2.82f),V(-.49f,1.38f,-1.15f),32);
        Home();Begin("C","C03");ui.Clear();
        yield return Photo("12-unit",V(3.76f,0,-.037f),V(3.705f,1.446f,1.02f),45);
        yield return Photo("12-or",V(-1.97f,0,-2.805f),V(.05f,1.35f,.335f),55);
        Home();Begin("S");ui.Clear();
        yield return Photo("12-entry",V(-1.79f,0,-2.18f),V(.26f,1.012f,-.15f),62);
        Home();Begin("S");yield return null;yield return Capture("11-gate");
        Debug.Log("SCENE11 PASS home, bay, operating room, stock and entrance");
        Application.Quit(0);
    }
}
