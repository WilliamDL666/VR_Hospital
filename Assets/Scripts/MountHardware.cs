using System.Collections.Generic;
using UnityEngine;
using static LabAssets;

public sealed partial class NursingLab {
    // Simulated fixtures, with the same pivots as the course interaction volumes.
    // Local dimensions below are in mm. The face of each station looks down -Z.
    readonly Dictionary<int,Mesh> fittingMeshes=new Dictionary<int,Mesh>();
    Material fittingPaint;
    Transform Fitting(Vector3 p,int id,string name,System.Action<Die> form){
        if(!fittingMeshes.TryGetValue(id,out Mesh mesh)){
            var die=new Die();
            form(die);
            mesh=die.Bake(name);
            fittingMeshes.Add(id,mesh);
        }
        if(!fittingPaint)fittingPaint=new Material(Resources.Load<Shader>("Lab")){name="Mount finishes"};
        var t=Node(name,stations,p);
        t.gameObject.AddComponent<MeshFilter>().sharedMesh=mesh;
        t.gameObject.AddComponent<MeshRenderer>().sharedMaterial=fittingPaint;
        return t;
    }
    // Forms bevelled, closed parts. All finishes and indicator lamps share one
    // vertex-coloured mesh per body so detailed screws and ribs add no draw calls.
    sealed class Die {
        public const int Pearl=0xe7f0f5, Chrome=0xb7c5ce, Nickel=0x8599a8, Ink=0x163445,
            Charcoal=0x294b5d, Gasket=0x0e2533, Panel=0x0a2130, Glow=0x15dffd0, Waiting=0x1ffb653;
        readonly List<Vector3> vertices=new List<Vector3>(4096),normals=new List<Vector3>(4096);
        readonly List<Color32> colors=new List<Color32>(4096);
        readonly List<int> indices=new List<int>(10240);
        public Mesh Bake(string name){
            var m=new Mesh{name=name};
            m.SetVertices(vertices);m.SetNormals(normals);m.SetColors(colors);
            m.SetTriangles(indices,0);
            m.UploadMeshData(true);
            return m;
        }
        static Vector3 Point(float x,float y,float z)=>V(.001f*x,.001f*y,.001f*z);
        void Vertex(Vector3 vertex,Vector3 normal,int rgb){
            vertices.Add(vertex);normals.Add(normal);
            colors.Add(new Color32((byte)(rgb>>16),(byte)(rgb>>8),(byte)rgb,(byte)((rgb>>24)*255)));
        }
        void Tri(int a,int b,int c){indices.Add(a);indices.Add(b);indices.Add(c);}
        // Each ring is parameterised counterclockwise, with optional straight
        // sections between the four rounded corners of a rectangular extrusion.
        int Band(float x,float y,float z,float r,int col,int count,float dx,float dy,float radial,float axial){
            int start=vertices.Count;
            bool corners=dx>0||dy>0;
            for(int j=0;j<count;j++){
                int quarter=4*j/count;
                float a=(corners ? (quarter+(j%(count/4))/(count/4f-1))*.5f : j*2f/count)*Mathf.PI;
                float u=Mathf.Cos(a),v=Mathf.Sin(a);
                var pt=Point(x+(quarter==0||quarter==3?dx:-dx)+r*u,
                             y+(quarter<2?dy:-dy)+r*v,z);
                Vertex(pt,V(u*radial,v*radial,axial),col);
            }
            return start;
        }
        void Join(int a,int b,int count){
            for(int j=0;j<count;j++){
                int k=(j+1)%count;
                Tri(a+j,b+j,b+k);
                Tri(a+j,b+k,a+k);
            }
        }
        void Cap(float x,float y,float z,float r,int col,int n,float dx,float dy,bool front){
            int a=Band(x,y,z,r,col,n,dx,dy,0,front?-1:1);
            for(int j=1;j<n-1;j++)
                if(front)Tri(a,a+j+1,a+j);else Tri(a,a+j,a+j+1);
        }
        // Front surface at z, depth extends towards the rear.
        public void Form(float x,float y,float z,float w,float h,float d,float r,int col,int n=16){
            // Keep a short flat between adjacent quarter arcs on narrow grips.
            if(w!=h)r=Mathf.Min(r,.48f*Mathf.Min(w,h));
            float dx=w*.5f-r,dy=h*.5f-r;
            float bevel=Mathf.Min(r*.34f,Mathf.Min(d*.43f,4));
            Cap(x,y,z+d,r,col,n,dx,dy,false);
            int a=Band(x,y,z+d,r,col,n,dx,dy,1,0);
            int b=Band(x,y,z+bevel,r,col,n,dx,dy,1,0);
            int c=Band(x,y,z,r-bevel,col,n,dx,dy,.32f,-.9474f);
            Join(a,b,n);Join(b,c,n);
            Cap(x,y,z,r-bevel,col,n,dx,dy,true);
        }
        public void Disc(float x,float y,float z,float r,float d,int col,int n=32){
            Form(x,y,z,r*2,r*2,d,r,col,n);
        }
        public void Bezel(float x,float y,float z,float r,float hole,float d,int col,int n=40){
            float bevel=Mathf.Min(d*.38f,Mathf.Min((r-hole)*.29f,3));
            int a=Band(x,y,z+d,r,col,n,0,0,1,0);
            int b=Band(x,y,z+bevel,r,col,n,0,0,1,0);
            int c=Band(x,y,z,r-bevel,col,n,0,0,.24f,-.971f);
            int e=Band(x,y,z,hole+bevel,col,n,0,0,-.24f,-.971f);
            int f=Band(x,y,z+bevel,hole,col,n,0,0,-1,0);
            int g=Band(x,y,z+d,hole,col,n,0,0,-1,0);
            Join(a,b,n);Join(b,c,n);Join(c,e,n);Join(e,f,n);Join(f,g,n);
            Join(Band(x,y,z+d,hole,col,n,0,0,0,1),Band(x,y,z+d,r,col,n,0,0,0,1),n);
        }
        public void Bolt(float x,float y,float z){
            Disc(x,y,z-1,6.4f,2,Gasket,12);
            Disc(x,y,z-2.5f,5.2f,2,Chrome,12);
            Disc(x,y,z-3.1f,2.6f,1,Ink,6);
        }
        public void Tick(float x,float y,float z,float w,int col){
            int a=vertices.Count;
            Vertex(Point(x-w,y,z),Vector3.back,col);
            Vertex(Point(x+w,y,z),Vector3.back,col);
            Vertex(Point(x,y-w,z),Vector3.back,col);
            Tri(a,a+1,a+2);
        }
        // The shallow circular seat and its indexing tab are the same centre
        // as the incoming object. Small dark recesses make the fit visible.
        public void CircularSeat(int n,int color){
            Disc(0,0,-51,70,7,Gasket,n);
            Bezel(0,0,-62,66,52,12,Chrome,n);
            Bezel(0,0,-65,60,54,4,color,n);
            Bezel(0,0,-58,51,43,8,Charcoal,n);
            Disc(0,0,-52,36,2,Panel,32);
            Bezel(0,0,-56,31,26,5,Nickel,32);
            for(int j=0;j<4;j++){
                float a=Mathf.PI*.5f*(.5f+j);
                Disc(46*Mathf.Cos(a),46*Mathf.Sin(a),-59,3.4f,4,Gasket,10);
            }
            Form(0,52,-66,13,11,11,2,Pearl,12);
        }
        public void Rails(bool arm,int i,bool seated,bool locked){
            int trim=Ports[i];
            int lamp=locked?Glow:seated?Waiting:0x55788a;
            // Output chassis, floating seal and rolled front cover.
            Form(0,7,5,208,232,arm?80:99,28,Nickel,24);
            Form(0,8,-19,253,254,37,31,Gasket,24);
            Form(0,9,-43,268,272,38,34,Pearl,28);
            Form(0,1,-47,231,178,8,24,Charcoal,24);
            Form(0,1,-49,212,160,6,17,Ink,20);
            // A printed ID strip plus separate status lens. The plate does
            // not identify the requested object in assessment mode.
            Form(0,114,-49,196,50,8,13,Ink,20);
            Form(-81,114,-51,10,34,4,5,trim);
            Disc(76,114,-52,12,6,Nickel,20);
            Disc(76,114,-54,8.5f,4,lamp,20);
            for(int sign=-1;sign<=1;sign+=2){
                float x=sign*96;
                Form(x,4,-52,31,148,6,9,Gasket);
                Form(x,4,-61,21,135,11,7,Chrome);
                Form(x,4,-63,9,106,4,3,Nickel);
                Form(x,46,-67,25,22,7,5,Pearl);
                Form(x,47,-69,17,5,4,2,trim);
                Bolt(sign*112,107,-43);Bolt(sign*112,-102,-43);
            }
            Form(0,-103,-46,130,18,4,8,Nickel);
            Form(0,-103,-48,121,12,4,6,Panel);
            for(int k=-2;k<=2;k++)
                Form(k*21,-103,-49,16,6,2,2,locked?Glow:seated&&k<=0?Waiting:Charcoal,12);
            Tick(0,82,-51,9,Pearl);
            if(arm){
                CircularSeat(48,trim);
                for(int sign=-1;sign<=1;sign+=2){
                    Form(67*sign,0,-64,16,62,16,5,Nickel);
                    Form(67*sign,0,-67,10,44,4,4,Chrome);
                    for(int j=-2;j<=2;j++)Form(67*sign,j*8,-68,12,3,2,1,Charcoal,12);
                }
            }else if(i==0){
                // Long oval saddle with parallel rests and a V-shaped centre mark.
                Form(0,0,-55,164,85,7,37,Chrome,28);
                Form(0,0,-57,148,68,4,32,Gasket,28);
                Form(0,0,-58,128,46,3,20,Panel,24);
                for(int j=-1;j<=1;j+=2){
                    Form(j*39,0,-63,17,53,6,5,Nickel);
                    for(int s=-1;s<=1;s+=2)Form(j*39,s*28,-68,24,17,12,6,trim);
                }
            }else if(i==1){
                CircularSeat(44,trim);
                for(int sign=-1;sign<=1;sign+=2)
                    Form(65*sign,0,-66,28,24,18,7,Nickel);
            }else{
                CircularSeat(6,trim);
                for(int j=-1;j<=1;j+=2)
                    Form(0,60*j,-64,23,9,17,4,Chrome);
            }
        }
    }

    void AssemblySocket(Vector3 p,int i,bool seated,bool locked){
        int key=100+i*4+(seated?1:0)+(locked?2:0);
        var hub=Fitting(p,key,"Module bay "+(i+1),die=>die.Rails(false,i,seated,locked));
        hub.localScale=Vector3.one*.78f;
        SurfaceLabel(hub,V(-.004f,.114f,-.051f),"槽位 0"+(i+1),.122f,.038f,Die.Pearl);
    }
    void ArmSocket(Vector3 p,int i,bool seated,bool locked){
        int key=200+i*4+(seated?1:0)+(locked?2:0);
        var hub=Fitting(p,key,"Arm carriage "+(i+1),die=>die.Rails(true,i,seated,locked));
        hub.localScale=Vector3.one*.78f;
        SurfaceLabel(hub,V(-.004f,.114f,-.051f),(i+1)+" 号臂",.122f,.038f,Die.Pearl);
    }
    void ControlHousing(Vector3 p,int i,bool lit){
        var joint=ArmPort(i);
        Block(joint+V(0,.135f,.043f),V(.107f,.344f,.085f),0xD5E2EA);
        Block(joint+V(0,.144f,.001f),V(.083f,.23f,.017f),0x395367);
        Block(joint+V(0,.13f,-.011f),V(.024f,.17f,.009f),Alloy);
        Block(p+V(0,0,.075f),V(.103f,.087f,.12f),Alloy);
        var wrist=fore[i].position;
        PortBand(stations,joint+V(0,.185f,.06f),wrist,.032f,Alloy);
        PortBand(stations,joint+V(0,.173f,.06f),wrist,.022f,0xD5E8F3);
        PortBand(stations,joint+V(0,0,.018f),joint+V(0,0,.125f),.043f,MetalShade);
        var hub=Fitting(p,300+i*2+(lit?1:0),"Actuator "+(i+1),d=>{
            int trim=Ports[i];
            d.Disc(0,0,4,55,139,Die.Nickel);
            d.Form(0,0,-13,190,157,39,45,Die.Charcoal,24);
            d.Form(0,0,-28,197,168,23,50,Die.Pearl,28);
            d.Disc(0,0,-30,79,8,Die.Ink,48);
            d.Bezel(0,0,-43,75,57,15,Die.Chrome,48);
            d.Bezel(0,0,-45,66,60,4,lit?Die.Glow:trim,48);
            d.Bezel(0,0,-39,57,51,11,Die.Gasket,48);
            d.Disc(0,0,lit?-42:-49,50,23,lit?0x096b69:Die.Charcoal,48);
            for(int j=-1;j<=1;j+=2){
                d.Bolt(78*j,-46,-28);d.Bolt(78*j,46,-28);
                for(int k=-2;k<=2;k++)
                    d.Form(86*j,k*8,-30,10,4,3,2,Die.Nickel,12);
            }
            d.Tick(0,76,-44,5,Die.Ink);
        });
        hub.localScale=Vector3.one*.726f;
        SurfaceLabel(hub,V(0,0,lit?-.0435f:-.0505f),"0"+(i+1),.077f,.052f,lit?0xbaffef:Die.Pearl);
    }
    void LockHardware(Vector3 p,bool locked){
        // Quarter-turn cam. A horizontal lever indicates seated and a vertical
        // one indicates locked; the grip and lens also differ in colour.
        Fitting(p,400+(locked?1:0),"Lock cam",d=>{
            int lamp=locked?Die.Glow:Die.Waiting;
            d.Disc(0,0,12,21,46,Die.Nickel);
            d.Disc(0,0,5,31,14,Die.Ink);
            d.Bezel(0,0,-5,30,20,12,Die.Chrome,32);
            d.Bezel(0,0,-7,26,22,4,lamp,32);
            d.Disc(0,0,-12,19,21,Die.Charcoal);
            d.Form(locked?0:15,locked?15:0,-17,locked?23:53,locked?53:23,8,10,Die.Ink);
            d.Form(locked?0:28,locked?28:0,-20,21,21,5,7,lamp);
            for(int k=-1;k<=1;k++){
                d.Form(locked?0:28+5*k,locked?28+5*k:0,-21,locked?13:2,locked?2:13,2,1,Die.Charcoal,12);
            }
            d.Bolt(0,0,-17);
        });
    }
}
