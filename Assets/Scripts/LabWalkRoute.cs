using System;
using System.Collections.Generic;
using UnityEngine;
using static UnityEngine.Mathf;

public sealed partial class NursingLab {
    // One reusable search buffer for both the small training sets and the 30 m tour.
    // Work with the same clearance test as keyboard motion, even when a step moves the barriers.
    sealed class FloorRoute {
        const float Pitch=.10f;
        const int Side=308, Capacity=Side*204;
        readonly int[] parent=new int[Capacity],open=new int[Capacity+1],position=new int[Capacity];
        readonly float[] distance=new float[Capacity],priority=new float[Capacity];
        readonly List<Vector3> reverse=new List<Vector3>(48);
        readonly NursingLab lab;
        int count,width,height;
        Vector3 origin,goal;
        public FloorRoute(NursingLab lab){this.lab=lab;}
        Vector3 Cell(int id)=>origin+V((id%width)*Pitch,0,(id/width)*Pitch);
        bool Inside(int x,int z)=>x>=0&&x<width&&z>=0&&z<height;
        int X(Vector3 p)=>RoundToInt((p.x-origin.x)/Pitch);
        int Z(Vector3 p)=>RoundToInt((p.z-origin.z)/Pitch);
        // position 0 = unseen, -1 = settled/blocked, 1..count = offset in min heap.
        void Set(int n,int id){open[n]=id;position[id]=n;}
        void Offer(int id,int from,float cost){
            if(position[id]<0||position[id]>0&&cost>=distance[id])return;
            parent[id]=from;
            distance[id]=cost;
            priority[id]=cost+Dist(Cell(id),goal);
            int i=position[id]==0?++count:position[id];
            while(i>1&&priority[open[i/2]]>priority[id]){
                Set(i,open[i/2]);i/=2;
            }
            Set(i,id);
        }
        int Take(){
            int result=open[1],last=open[count--],i=1;
            position[result]=-1;
            while(i*2<=count){
                int child=i*2;
                if(child<count&&priority[open[child+1]]<priority[open[child]])child++;
                if(priority[open[child]]>=priority[last])break;
                Set(i,open[child]);i=child;
            }
            if(count>0)Set(i,last);
            return result;
        }
        Location[] prepared;
        readonly int[] flood=new int[Capacity];
        readonly sbyte[] clear=new sbyte[95*93];
        bool inTour;
        // Pre-label the connected parts of the floor once per published plan. The two sides
        // of the shoe bench are disconnected until the user explicitly crosses it.
        public void PrepareTour(){
            if(prepared==lab.tour.blocks)return;
            prepared=lab.tour.blocks;
            for(int n=0;n<Capacity;n++)
                flood[n]=lab.TourClear((n%Side)*Pitch,(n/Side)*Pitch)?0:-1;
            int component=0,tail=0;
            void Visit(int id){
                if(flood[id]!=0)return;
                flood[id]=component;open[tail++]=id;
            }
            // The perimeter is outside the walkable bounds on every side.
            for(int n=0;n<Capacity;n++){
                if(flood[n]!=0)continue;
                component++;tail=0;Visit(n);
                for(int i=0;i<tail;i++){
                    int id=open[i];
                    Visit(id-1);Visit(id+1);Visit(id-Side);Visit(id+Side);
                }
            }
        }
        bool Connected(int start){
            int gx=X(goal),gz=Z(goal);
            for(int x=gx-2;x<=gx+2;x++)for(int z=gz-2;z<=gz+2;z++)
                if(Inside(x,z)&&flood[x+z*width]==flood[start])return true;
            return false;
        }
        bool Available(int id){
            if(inTour)return flood[id]>0;
            if(clear[id]==0)clear[id]=(sbyte)(lab.CanStand(Cell(id))?1:-1);
            return clear[id]>0;
        }
        void Expand(int id){
            for(int dz=-1;dz<=1;dz++)for(int dx=-1;dx<=1;dx++){
                int x=id%width+dx,z=id/width+dz;
                if(!Inside(x,z))continue;
                int next=x+z*width;
                if(position[next]<0)continue;
                bool diagonal=dx!=0&&dz!=0;
                float cost=distance[id]+Pitch*(diagonal?1.414214f:1f);
                if(position[next]>0&&distance[next]<=cost)continue;
                if(!Available(next)){position[next]=-1;continue;}
                if(diagonal&&(!Available(id+dx)||!Available(id+dz*width)))continue;
                Offer(next,id,cost);
            }
        }
        // Test the swept rectangle, not just isolated samples along a diagonal.
        // Each interval is smaller than the thinnest inflated obstacle. A grazing
        // furniture corner can lie between the two samples but never between all four.
        bool ClearSegment(Vector3 a,Vector3 b){
            int count=Max(1,CeilToInt(Dist(a,b)/.045f));
            var prev=a;
            bool diagonal=Abs(a.x-b.x)>.00001f&&Abs(a.z-b.z)>.00001f;
            for(int k=1;k<=count;k++){
                var p=k==count?b:Vector3.Lerp(a,b,k/(float)count);
                if(!lab.CanStand(p))return false;
                if(diagonal&&(!lab.CanStand(V(p.x,0,prev.z))||!lab.CanStand(V(prev.x,0,p.z))))return false;
                prev=p;
            }
            return true;
        }
        bool Reconstruct(int last,List<Vector3> route){
            reverse.Clear();reverse.Add(goal);
            for(int k=last;k>=0;k=parent[k])reverse.Add(Cell(k));
            for(int k=reverse.Count-1;k>=0;){
                var start=route[route.Count-1];
                int n=0;
                while(n<=k&&!ClearSegment(start,reverse[n]))n++;
                if(n>k)return false;
                route.Add(reverse[n]);k=n-1;
            }
            return true;
        }
        public bool Find(Vector3 start,Vector3 target,List<Vector3> route){
            route.Clear();route.Add(start);goal=target;
            if(!lab.CanStand(target))return false;
            if(ClearSegment(start,target)){route.Add(target);return true;}
            inTour=lab.page==Page.Tour;
            if(inTour)PrepareTour();else Array.Clear(clear,0,clear.Length);
            origin=inTour?Vector3.zero:V(-4.7f,0,-5.8f);
            width=inTour?Side:95;height=inTour?204:93;
            count=0;
            Array.Clear(position,0,width*height);
            // Do not teleport to the nearest grid node. Test each seed from the exact foot position.
            for(int x=X(start)-1;x<=X(start)+1;x++)for(int z=Z(start)-1;z<=Z(start)+1;z++){
                if(!Inside(x,z))continue;
                int i=x+z*width;
                Vector3 p=Cell(i);
                if(Available(i)&&(!inTour||Connected(i))&&ClearSegment(start,p))Offer(i,-1,Dist(start,p));
            }
            while(count>0){
                int id=Take();Vector3 p=Cell(id);
                if(Dist(p,target)<2*Pitch&&ClearSegment(p,target))return Reconstruct(id,route);
                Expand(id);
            }
            return false;
        }
    }
}

