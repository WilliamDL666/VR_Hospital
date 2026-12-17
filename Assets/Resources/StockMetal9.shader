Shader "Nursing/SupplySteel" {
 SubShader {
  Tags { "RenderType"="Opaque" "Queue"="Geometry" }
  Pass {
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma multi_compile_instancing
   #pragma target 3.0
   #include "UnityCG.cginc"
   #include "Realism9.cginc"
   struct app { float4 v:POSITION;float3 n:NORMAL;float4 c:COLOR;float2 baked:TEXCOORD0;UNITY_VERTEX_INPUT_INSTANCE_ID };
   struct v2f { float4 pos:SV_POSITION;float3 n:TEXCOORD0;float3 p:TEXCOORD1;float3 c:COLOR;float ao:TEXCOORD2;UNITY_VERTEX_OUTPUT_STEREO };
   v2f vert(app v){
     v2f o;UNITY_SETUP_INSTANCE_ID(v);UNITY_INITIALIZE_OUTPUT(v2f,o);UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
     o.pos=UnityObjectToClipPos(v.v);o.p=mul(unity_ObjectToWorld,v.v).xyz;
     o.n=UnityObjectToWorldNormal(v.n);o.c=v.c.rgb;o.ao=saturate(v.baked.x);return o;
   }
   float _WalkLevel;
   float glint(float p,float w){return 1-smoothstep(w*.22,w,abs(p));}
   fixed4 frag(v2f i):SV_Target{
     UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
     float3 p=i.p,n=normalize(i.n),v=normalize(_WorldSpaceCameraPos.xyz-p),r=reflect(-v,n);
     float range=max(i.c.r,max(i.c.g,i.c.b))-min(i.c.r,min(i.c.g,i.c.b));
     float alloy=(1-smoothstep(.09,.19,range))*smoothstep(.22,.42,i.c.r)*(1-smoothstep(.81,.86,i.c.r));
     float oc=.82+.18*smoothstep(.02,.42,p.y);
     oc*=1.069-.343*i.ao;
     float3 world=p;
     float3 local=mul(unity_WorldToObject,float4(p,1)).xyz;
     if(_WalkLevel>.5)p=local;
     if((p.z>1.44&&p.z<2.24&&p.x<-.32)||(p.x<-4.12&&p.z<0&&p.z>-1.72)){
       float interior=smoothstep(0,.50,p.z>0?p.z-1.48:-p.x-4.13);
       float level=frac((p.y-.19)/.405);
       float edge=smoothstep(.59,1,level)+1-smoothstep(0,.27,level);
       oc*=.992-.24*interior-.126*edge;
       float back=smoothstep(1.88,2.09,p.z);
       oc*=1-.29*back;
     }
     if(p.z>2.56){
       float bay=step(.74,p.x)+step(p.x,-2.84);
       float deep=smoothstep(3.06,3.52,p.z);
       oc*=1-bay*(deep*.44+.117*smoothstep(.26,.5,abs(frac((p.y-.143)/.433)-.5)));
     }
     if(abs(p.x-.26)<.53&&abs(p.z-.28)<.239&&p.y<.89){
       oc*=.82+.17*smoothstep(.28,.60,p.y);
     }
     float3 key=normalize(float3(-.51,.68,-.74));
     float3 fill=normalize(float3(.78,.27,.53));
     float3 light=lerp(float3(.40,.45,.5),float3(.94,.94,.95),n.y*.5+.5);
     light+=.26*saturate(dot(n,key))+.12*saturate(dot(n,fill));
     float rim=pow(saturate(1-dot(n,v)),3);
     float sheen=pow(saturate(dot(n,normalize(v+key))),55)+.6*pow(saturate(dot(n,normalize(v+fill))),47);
     float grain=dot(p,float3(8.1,719.3,12.34))+p.z*852*saturate(n.y);
     float brushed=(sin(grain*4.1)+sin(grain*2.07))*.014*saturate(1.5-fwidth(grain));
     float3 c=i.c*light;
     if(p.x>1.72&&p.z>.06&&p.z<1.02&&p.y>.949&&p.y<.964&&p.x<3.37){
       float2 woven=p.xz*1160;
       c*=.91+.035*cos(woven.x)*cos(woven.y)*saturate(2-length(fwidth(woven)));
     }
     float2 wall=r.xz/max(.12,r.y)*(3.2-p.y)+p.xz;
     float2 tile=abs(frac((wall+.1)/float2(2.4,2.4))-.5);
     float ceiling=glint(tile.x,.285)*glint(tile.y,.24)*smoothstep(.13,.62,r.y);
     float reflection=.05+.08*saturate(r.y+.5)+.145*glint(r.y-.45,.24)+.066*glint(r.y+.28,.1)+.052*glint(r.y-.073,.109)+.286*ceiling;
     float3 steel=c*.596+float3(1,.997,.96)*(reflection+brushed+rim*.135+sheen*.23);
     float3 paint=c+.10*sheen+.066*rim;
     if(probeLive9()){
       // Brushed stainless shelving and painted parts against the reflection of the real room.
       float nv=saturate(dot(n,v));
       float3 ns=normalize(n+ripple9(local)*.0038);
       float3 rs=reflect(-v,ns);
       float open=saturate(1.12-.62*i.ao)*saturate(1+1.6*dot(rs,n));
       float3 f0=i.c*.80+.13;
       steel=c*.13+probe9(world,rs,.31)*fresnel9(f0,nv,.31)*open+float3(1,.997,.96)*(brushed*1.6+sheen*.11);
       paint=c*(1-fresnel9(float3(.045,.045,.045),nv,.4))+probe9(world,rs,.42)*fresnel9(float3(.045,.045,.045),nv,.42)*open+.045*sheen;
     }
     float3 color=lerp(paint,steel,alloy)*oc;
     float textile=saturate((i.c.b-i.c.r-.084)*6);
     float2 t=float2(p.x+p.z*.51,p.y-.021*p.x);
     float crease=sin(88*t.x+sin(47*t.y)*1.05)*.65+sin(56*t.y+sin(35*t.x)*2.13);
     float fine=sin(t.x*355+6*crease)*cos(t.y*243+2.1*sin(t.x*37));
     color*=1+textile*(.039*crease+.033*fine);
     color+=alloy*.063*glint(r.y+.14,.052)*oc;
     float3 excess=max(color-.809,0);
     return float4(saturate(min(color,.809)+.191*(1-exp(-excess*5.22))),1);
   }
   ENDCG
  }
 }
 Fallback "Diffuse"
}
