using UnityEngine;
using System;
using System.Collections;
using System.Linq;
using System.Diagnostics;
using Debug=UnityEngine.Debug;
public sealed partial class NursingLab {
    IEnumerator MeasureFrames(){
        dry=true; QualitySettings.vSyncCount=0;
        Application.targetFrameRate=75;
        if(Viewer.Arg("-rendercheck")){
            var rt=new RenderTexture(Screen.width,Screen.height,24,RenderTextureFormat.ARGB32);
            rt.antiAliasing=2;rt.Create();player.eye.targetTexture=rt;
        }
        if(Viewer.Arg("-fast")&&contact)contact.enabled=false;
        Debug.Log("PROFILE "+(HighDetail?"quality ":"fast ")+SystemInfo.graphicsDeviceName+" "+Screen.width+"x"+Screen.height);
        foreach(string test in new[]{"S01","C03","S04"}){
            Begin(test.Substring(0,1),test);
            if(test=="S04")player.Place(V(.1f,0,-3.28f),V(0,1.77f,0));
            yield return null;
            for(int j=0;j<40;j++)yield return null;
            var timer=new Stopwatch();
            var ms=new double[220];var workms=new double[55];int n=0;
            var start=player.heading;int gc=GC.CollectionCount(0);
            for(int i=0;i<ms.Length;i++){
                if(i%4==0){
                    timer.Restart();
                    if(test=="S01")ChangeBatch(1+i%9);
                    else if(test=="C03"){carrying=carrying<0?0:-1;Rebuild();}
                    else {carrying=carrying<0?0:-1;Rebuild();}
                    timer.Stop();workms[n++]=timer.Elapsed.TotalMilliseconds;
                }
                player.heading=start+26*Mathf.Sin(i*.047f);
                if(player.eye.targetTexture)player.eye.Render();
                yield return null;ms[i]=Time.unscaledDeltaTime*1000;
            }
            Array.Sort(ms);Array.Sort(workms);
            Debug.Log($"PROFILE {test} avg={ms.Average():F3}ms rate={1000/ms.Average():F2} p95={ms[208]:F2} p99={ms[217]:F2} max={ms.Last():F2} rebuild={workms.Average():F3}ms p95work={workms[52]:F3} gc={GC.CollectionCount(0)-gc}");
            Home();yield return null;
        }
        Application.Quit();
    }
}
