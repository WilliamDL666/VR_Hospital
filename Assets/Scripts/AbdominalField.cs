using UnityEngine;
using static UnityEngine.Mathf;
using static LabAssets;

public sealed partial class NursingLab {
    // All dimensions are in metres in the bed frame. Port placement and the
    // visible training surface share this same continuous height function.
    const float FieldCentreZ=-.645f;
    static float FieldBell(float u)=>Exp(-u*u);
    static float FieldSurface(float x,float z){
        float dz=z-FieldCentreZ;
        float across=x/.262f,along=dz/.188f;
        float rise=1.318f-.076f*across*across-.014f*along*along+.026f*along;
        float curve=x+.0028f*Sin(22*dz);
        float contour=.0041f*FieldBell((Abs(curve)-.061f)/.05f)*FieldBell(dz/.138f)
            -.0021f*FieldBell(curve/.024f)*FieldBell(dz/.21f);
        float fold=.0052f*FieldBell((x+.008f)/.011f)*FieldBell((dz-.016f)/.006f);
        return rise+contour-fold+.0009f*Sin(25*x+13*dz)*Cos(8*dz);
    }

    // Bed4 is an indexed 61 by 75 drape. Within the central region the side
    // and foot drop are zero. Match the actual triangles at the outer hem,
    // including the Three.js to Unity change of sign on Z.
    static float BedWeaveX(int j)=>.586f*Sin((j/30f-1)*1.515f);
    static float BedWeaveVertex(int j,int i){
        float t=j/30f-1,z=-.664f+2.284f*i/74f,x=BedWeaveX(j);
        float pad=.105f*FieldBell((z+.27f)/.60f)+.054f*FieldBell((z-.19f)/.39f)
            +.111f*FieldBell((z-.90f)/.232f);
        float top=1.085f+(.055f+pad)*FieldBell(x/.375f)
            +.03f*FieldBell((Abs(x)-.105f)/.089f)*FieldBell((z-.839f)/.15f);
        float fold=.009f*Cos(t*19+Sin(7*z)+4*z)+.006f*Sin(36*t-z*9)+.006f*Sin(z*28-2*t);
        return top+fold+.008f*Cos(134*(z+.438f)-4*t)*FieldBell((z+.438f)/.04f);
    }
    static float BedWeaveHeight(float x,float z){
        int j=FloorToInt((1+Asin(x/.586f)/1.515f)*30);
        float row=(-z-.47f+.664f)*74/2.284f;
        int i=FloorToInt(row);
        float u=InverseLerp(BedWeaveX(j),BedWeaveX(j+1),x),v=row-i;
        float a=BedWeaveVertex(j,i),d=BedWeaveVertex(j+1,i+1);
        return u>v?a*(1-u)+BedWeaveVertex(j+1,i)*(u-v)+d*v:
            a*(1-v)+BedWeaveVertex(j,i+1)*(v-u)+d*u;
    }

    // A softly rounded aperture, bound tape, two welt lines and a gently
    // gathered oversheet. The centre and the cloth are separate submeshes.
    Mesh abdominalPanel;
    Material[] abdominalLayers;
    void DrawAbdominalField(){
        if(!abdominalPanel){
            abdominalPanel=BuildAbdominalPanel();
            var shader=Resources.Load<Shader>("Lab");
            abdominalLayers=new[]{new Material(shader),new Material(shader)};
            abdominalLayers[0].SetFloat("_Finish",1.5f);
            abdominalLayers[1].SetFloat("_Finish",2);
        }
        var field=Node("模拟腹部与开孔铺单",stations);
        field.gameObject.AddComponent<MeshFilter>().sharedMesh=abdominalPanel;
        field.gameObject.AddComponent<MeshRenderer>().sharedMaterials=abdominalLayers;
    }
    static Mesh BuildAbdominalPanel(){
        const int facets=192,radial=40;
        // Elements are radial distance from cut edge, extra thickness, and tint.
        var edge=new (float mm,float rise,int color)[]{
            (1,-2,0x337880),(0,1,0x488C8E),(.6f,3.8f,0x89C6C3),
            (2,5.6f,0xBEDFDC),(4,6.2f,0xC8E6DF),(6,5,0x91CFC7),
            (8,4.2f,0x7AC2BD),(9.5f,4.3f,0x99DCD0),(10,3.8f,0x5DAEA7),
            (11,3.7f,0x6FBCB4),(14,4.5f,0x92CBC5),(16,4.8f,0x88C5C4),
            (17,3.6f,0x4A9E9D),(18,2.5f,0x276E79),(20,3.3f,0x258594),
            (22,3.9f,0x2A929F),(27,3.4f,0x238794),(30,3.2f,0x248C9A),
            (34,3.1f,0x278D9A),(41,3.1f,0x278D9B),(49,3,0x258797),
            (57,3,0x278C99),(65,3,0x278D9C),(73,3,0x288E9D),
            (81,3,0x268D9A),(89,3,0x268D9A),(97,3,0x278F9C),
            (105,3,0x278E9A),(113,3,0x278E9A),(119,2.9f,0x278E9A),
            (121,2.6f,0x217B8D),(122,3.2f,0x399C9F),(124,3.6f,0x51A9AC),
            (126,2.5f,0x348D9D),(127,1.2f,0x21697B),(127.5f,-1.6f,0x1F6A78)
        };
        int clothStart=1+facets*radial;
        int count=clothStart+facets*edge.Length;
        var p=new Vector3[count];
        var uv=new Vector2[count];
        var colors=new Color32[count];
        var centre=new int[facets*(radial*6-3)];
        var fabric=new int[facets*6*(edge.Length-1)];
        int a=0,b=0;
        void Put(int id,float x,float dz,float y,Color color){
            p[id]=V(x,y,FieldCentreZ+dz);
            uv[id]=new Vector2(.5f+x,.5f+dz);
            color.a=0;colors[id]=color;
        }
        void Join(int[] triangles,ref int cursor,int inner,int outer,int i,int next){
            triangles[cursor++]=inner+i;triangles[cursor++]=inner+next;triangles[cursor++]=outer+next;
            triangles[cursor++]=inner+i;triangles[cursor++]=outer+next;triangles[cursor++]=outer+i;
        }
        Put(0,0,0,FieldSurface(0,FieldCentreZ),Tint(0xC88F73));
        for(int i=0;i<facets;i++){
            int next=(i+1)%facets;
            float theta=i*(2*PI/facets),cx=Cos(theta),cz=Sin(theta);
            float k=Pow(Pow(Abs(cx),4.5f)+Pow(Abs(cz),4.5f),-1/4.5f);
            float cut=k*(1+.005f*Sin(5*theta)+.003f*Sin(11*theta));
            float x0=.262f*cx*cut,z0=.188f*cz*cut;
            float radius=Sqrt(x0*x0+z0*z0);
            float dx=x0/radius,dz=z0/radius;
            centre[a++]=0;centre[a++]=1+next;centre[a++]=1+i;
            for(int row=0;row<radial;row++){
                int start=1+row*facets;
                float f=(row+1f)/radial;
                float x=(radius+.002f)*dx*f,z=(radius+.002f)*dz*f;
                float variation=PerlinNoise(x*27+4,z*27+2)-.5f;
                float tone=PerlinNoise(x*6+13,z*5+7)+.085f*Sin(41*x-8*z);
                float shadow=1-.14f*Pow(f,24)+.039f*variation;
                shadow-=.12f*FieldBell((x+.008f)/.012f)*FieldBell((z-.016f)/.0075f);
                Color tint=Color.Lerp(Tint(0xC78B70),Tint(0xE0AA88),tone)*shadow;
                Put(start+i,x,z,FieldSurface(x,FieldCentreZ+z),tint);
                if(row!=0)Join(centre,ref a,start-facets,start,i,next);
            }
            for(int row=0;row<edge.Length;row++){
                int start=clothStart+row*facets;
                var band=edge[row];
                float d=band.mm*.001f;
                float x=x0+d*dx,z=z0+d*dz;
                float baseY=BedWeaveHeight(x,FieldCentreZ+z);
                float cover=SmoothStep(0,1,(d-.009f)/.106f);
                float skin=FieldSurface(x,FieldCentreZ+z);
                float spread=Sin(PI*cover);
                float pleat=.0043f*Sin(theta*22+36*d)+.0035f*Cos(15*theta-29*d)
                    +.0019f*Sin(theta*37+9*d)+.0022f*Cos(7*theta+16*d);
                float draped=Lerp(Max(skin,baseY),baseY,cover)+(.006f+pleat)*spread;
                float y=(row==edge.Length-1?baseY:Max(draped,baseY))+.001f*band.rise;
                float shade=.976f+.026f*Sin(22*theta+26*d)+.016f*Cos(9*theta-14*d);
                if(row==7&&i%3==0)shade*=.79f;
                Put(start+i,x,z,y,Tint(band.color)*shade);
                if(row!=0)Join(fabric,ref b,start-facets,start,i,next);
            }
        }
        var mesh=new Mesh{name="腹部模拟垫 · 包边开孔巾"};
        mesh.vertices=p;mesh.colors32=colors;mesh.uv=uv;
        mesh.subMeshCount=2;
        mesh.SetTriangles(centre,0);mesh.SetTriangles(fabric,1);
        mesh.RecalculateNormals();mesh.RecalculateBounds();
        mesh.UploadMeshData(true);
        return mesh;
    }
}

