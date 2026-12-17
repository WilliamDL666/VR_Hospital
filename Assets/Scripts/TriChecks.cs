using System;
using System.Collections;
using System.IO;
using UnityEngine;

public sealed partial class NursingLab {
    // -trisection uses the regular desktop camera, UI, runtime meshes and shaders.
    // The build exits nonzero if a view is missing, outside its allotted field,
    // if a named view leaks into recognition or if study changes a score.
    IEnumerator TriChecks(){
        dry=true;photoMode=true;exam=false;
        Directory.CreateDirectory(CaptureDir);
        bool complete=false;
        void Check(bool ok,string label){
            if(!ok)throw new InvalidOperationException("TRISECTION FAIL "+label);
        }
        void Framed(Transform item,float x,float y,float w,float h,string tag){
            foreach(var r in item.GetComponentsInChildren<MeshRenderer>()){
                for(int k=0;k<8;k++){
                    Vector3 corner=r.transform.TransformPoint(TriCorner(r.localBounds,k));
                    Vector3 p=player.eye.transform.InverseTransformPoint(corner);
                    Check(p.z>player.eye.nearClipPlane,tag+" near clip");
                    float f=tri.depth/(p.z*tri.pixel);
                    Check(Mathf.Abs(640+p.x*f-x)<w*.5f+2&&Mathf.Abs(360-p.y*f-y)<h*.5f+2,tag+" outside field");
                }
            }
        }
        try{
            yield return null;
            Home();Begin("S","S02");
            int savedIndex=index,savedStep=step,savedErrors=errors[Code];
            float savedScore=points[Code];
            for(int id=1;id<=15;id++){
                string key="I"+id.ToString("00");
                ShowInstrument(id,false,true);
                yield return null;
                Check(page==Page.Detail&&tri.model.childCount==3&&tri.Trio,key+" parent");
                int vertices=0;
                for(int n=0;n<3;n++){
                    Transform segment=tri.pieces[n];
                    var geometry=segment.GetComponentsInChildren<MeshFilter>(true);
                    Check(segment.name==((char)('A'+n)).ToString()&&geometry.Length==1,key+" segment "+n);
                    Check(geometry[0].sharedMesh&&geometry[0].sharedMesh.vertexCount>0&&tri.boxes[n].size.sqrMagnitude>0,key+" empty part");
                    vertices+=geometry[0].sharedMesh.vertexCount;
                    Framed(segment,230+410*n,412,356,213,key+" trio "+n);
                }
                Framed(tri.overview,640,196,1070,142,key+" assembled");
                yield return Capture(key+"-trio");
                for(int n=0;n<3;n++){
                    TriSelect((TriView)((int)TriView.A+n));
                    Check(tri.pieces[n].gameObject.activeInHierarchy&&tri.model.GetComponentsInChildren<MeshRenderer>().Length==1&&!tri.overview.gameObject.activeSelf,key+" isolation");
                    Framed(tri.model,640,326,1110,404,key+" part "+n);
                    yield return Capture(key+"-"+(char)('A'+n));
                    var start=inspection.localRotation;
                    tri.pitch+=36;TriZoom(1.1f);
                    Check(Quaternion.Angle(start,inspection.localRotation)>20&&tri.factor>1,key+" orbit");
                    TriReset();
                    Check(Quaternion.Angle(start,inspection.localRotation)<.1f&&tri.factor==1,key+" reset");
                }
                TriSelect(TriView.Explode);
                for(int n=0;n<2;n++){
                    float right=tri.boxes[n].max.x+TriSpread(n).x;
                    float left=tri.boxes[n+1].min.x+TriSpread(n+1).x;
                    Check(right<left,key+" exploded overlap");
                }
                Framed(tri.model,640,326,1110,404,key+" exploded");
                yield return Capture(key+"-explode");
                TriSelect(TriView.Full);
                for(int n=0;n<3;n++)Check(tri.pieces[n].gameObject.activeSelf&&tri.pieces[n].localPosition==tri.home[n]&&tri.pieces[n].localScale==tri.size[n]&&tri.pieces[n].localRotation==tri.basis[n],key+" restored");
                Framed(tri.model,640,326,1110,404,key+" full");
                yield return Capture(key+"-full");
                if(id<=8){
                    TriSelect(TriView.Wrist);
                    Check(tri.Wrist&&tri.pieces[0].gameObject.activeSelf&&!tri.pieces[2].gameObject.activeSelf,key+" wrist");
                    yield return Capture(key+"-wrist");
                }
                Debug.Log("TRISECTION "+key+" PASS A B C, vertices "+vertices);
            }
            ExitDetail();
            ShowInstrument(9,false,true,true);
            Check(tri.test&&!tri.Named&&!tri.Browse,"self-test before response");
            OpenTriStudio(9,TriView.A,true,true,9);
            Check(tri.test&&tri.Named&&!tri.Browse,"self-test response");
            ShowScopeTable();InspectFromBoard(15);
            Check(tri.id==15&&tri.board&&tri.Named&&!tri.Browse,"board");
            ExitDetail();
            exam=true;
            ShowInstrument(2,true,false);
            TriSelect(TriView.Wrist);
            TriBrowse(1);
            Check(!tri.Named&&!tri.Browse&&tri.id==2&&tri.Wrist,"unlabelled examination");
            exam=false;ExitDetail();
            Check(page==Page.Work&&step==savedStep&&index==savedIndex&&errors[Code]==savedErrors&&points[Code]==savedScore,"task state");
            complete=true;
            Debug.Log("TRISECTION PASS 15 instruments / 45 isolated sections / 8 wrists / 98 captures");
        }finally{
            Application.Quit(complete?0:1);
        }
    }
}
