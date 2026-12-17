Shader "Nursing/Porcelain" {
 Properties { _MainTex("Surface",2D)="white"{} _Color("Tint",Color)=(1,1,1,1) _Finish("Finish",Float)=0 }
 SubShader {
  Tags {"RenderType"="Opaque" "Queue"="Geometry"}
  Pass {
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma multi_compile_instancing
   #pragma target 3.0
   #include "UnityCG.cginc"
   #include "WardLight12.cginc"
   sampler2D _MainTex; float4 _Color, _MainTex_TexelSize; float _Finish, _WalkLevel, _Reflect9, _StudioOR;
   float4x4 _Floor9VP;
   sampler2D _Floor9, _ContactPlan;
   float _ContactPlanReady;
   float hash9(float2 p) {
     float3 a=frac(float3(p.xyx)*float3(.1031,.11369,.13787));
     a+=dot(a,a.yzx+19.19);
     return frac((a.x+a.y)*a.z);
   }
   float grounded9(float2 p,float2 dx,float2 dy){
     // Two rooms share their 10 m local frame. The tour uses world coordinates.
     if(_WalkLevel>.5 || _StudioOR<.5 || _ContactPlanReady<.5)return 1;
     float2 plan=tex2Dgrad(_ContactPlan,(p+float2(5,6.35))*.1,dx*.1,dy*.1).rg;
     return 1-min(.64,lerp(plan.r,plan.g,step(1.5,_StudioOR)));
   }
   struct Input {float4 pos:POSITION;float3 normal:NORMAL;float4 color:COLOR;float2 uv:TEXCOORD0;UNITY_VERTEX_INPUT_INSTANCE_ID};
   struct Output {float4 pos:SV_POSITION; float4 color:COLOR; float2 uv:TEXCOORD0;float3 n:TEXCOORD1;float3 wp:TEXCOORD2;float3 localPoint:TEXCOORD3;UNITY_VERTEX_OUTPUT_STEREO};
   Output vert(Input v){
     Output o;
     UNITY_SETUP_INSTANCE_ID(v);
     UNITY_INITIALIZE_OUTPUT(Output,o);
     UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
     o.pos=UnityObjectToClipPos(v.pos);o.uv=v.uv;
     o.n=UnityObjectToWorldNormal(v.normal);o.wp=mul(unity_ObjectToWorld,v.pos).xyz;
     o.color=v.color;o.localPoint=v.pos.xyz;return o;
   }
   float softbox(float3 v,float3 n,float3 dir,float gloss){
     float3 h=v+dir;
     h*=rsqrt(max(dot(h,h),1e-5));
     float d=saturate(dot(n,h));
     float d2=d*d, d4=d2*d2, d8=d4*d4;
     float lobe=d8*d8*d8;
     return lobe*(.19+.31*lobe*lobe)*gloss;
   }
   // The ward's seamless vinyl sample has a grey-green backing. Keep its
   // coloured flecks, and give the backing the light blue of the floor sample.
   float3 vinyl9(float2 p,float2 dx,float2 dy,float3 sampleA){
     const float2x2 turn=float2x2(.8,-.6,.6,.8);
     float3 sampleB=tex2Dgrad(_MainTex,mul(turn,p)*1.19+float2(.37,.72),
                              mul(turn,dx)*1.19,mul(turn,dy)*1.19).rgb;
     float3 sampleC=tex2Dgrad(_MainTex,p.yx*2.84+float2(.16,.43),dx.yx*2.84,dy.yx*2.84).rgb;
     // Mip-filtered layers in metres. Do not add unfiltered pixel noise here.
     const float3 backing=float3(.647,.718,.733);
     float3 chips=(sampleA-backing)*1.38+(sampleB-backing)*1.07+(sampleC-backing)*.88;
     // Suppress low-contrast clouding without losing discrete aggregate dots.
     float fleck=smoothstep(.019,.098,abs(chips.g));
     chips*=.69+.38*fleck;
     float value=dot(chips,float3(.55,.34,.11));
     return float3(.553,.675,.74)+clamp(lerp(value.xxx,chips,.22),-.32,.27);
   }
   fixed4 frag(Output i):SV_Target{
     UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
     float3 n=normalize(i.n),wp=i.wp,view=normalize(_WorldSpaceCameraPos.xyz-wp);
     // Only the main sheet and OR inset use the 512-square floor map at y=0.
     // Preserve raised boundary stripes, yellow lines and navigation overlays.
     bool isFloor=abs(wp.y)<.003 && n.y>.93 && all(abs(_MainTex_TexelSize.zw-512)<.5);
     float2 dx=ddx(wp.xz),dy=ddy(wp.xz);
     float3 surface=tex2D(_MainTex,isFloor?wp.xz*.635:i.uv).rgb;
     float3 col=i.color.rgb*_Color.rgb*surface;
     if(abs(_Finish-5)<.25&&i.color.r-i.color.b>.14)col=i.color.rgb;
     float emissive=i.color.a*step(.99,_Color.a)*max(step(_Finish,.5),1-step(.25,abs(_Finish-4)));
     float3 key=normalize(float3(-.57,.96,-.48));
     float3 fill=normalize(float3(.72,.55,.51));
     float facing=saturate(dot(view,n));
     if(abs(_Finish-3)<.25){
       // The portrait texture already contains a soft light and a cast shadow.
       float wrap=saturate((dot(n,key)+.38)*.725);
       float diffuse=.862+.128*wrap+.035*saturate(n.y);
       return float4(saturate(col*diffuse*float3(1.014,1.006,1)),1);
     }
     bool shell=abs(_Finish-4)<.25;
     bool body=abs(_Finish-5)<.25;
     bool drape=abs(_Finish-6)<.25;
     bool hardware=abs(_Finish-1)<.25;
     if(emissive>.99)return float4(col,1);
     if(shell&&wp.y>.004){
       float gray=dot(col,float3(.31,.57,.12));
       float neutral=smoothstep(.37,.63,gray);
       col=lerp(col,gray*float3(1.015,1.013,1.006),.73*neutral);
       // Keep the soft off-white laminate separate from the coloured bumper.
       col=lerp(col,float3(.81,.827,.84),.18*neutral*smoothstep(.61,1.9,wp.y));
     }
     if(drape&&col.g>col.r+.156&&col.b>col.r+.14){
       col=lerp(float3(.127,.283,.451),float3(.343,.575,.786),saturate(col.g*1.55-.17));
     }
     float energy=max(max(col.x,col.y),col.z);
     float chroma=energy-min(col.r,min(col.g,col.b));
     float neutral=1-smoothstep(.073,.214,chroma);
     float fabric=(body||drape||abs(_Finish-2)<.3)?1:0;
     float skin=(body||abs(_Finish-2)<.3)?smoothstep(.09,.225,col.r-col.b):0;
     // Imported housings, painted shells and the darker rails share a draw
     // call. Applying the same metallic response to all three lifts blacks.
     float alloy=neutral*smoothstep(.32,.58,energy)*(1-smoothstep(.77,.938,energy));
     alloy*=hardware?.96:(shell?.22:.54);
     alloy*=1-fabric;
     float coat=hardware?.23:(shell?.102:.172);
     float gloss=lerp(coat+.5*alloy,.033+.026*skin,fabric);
     float3 r=reflect(-view,n);
     float fres=(1-facing)*(1-facing)*(1-facing);
     float3 amb=lerp(float3(.383,.413,.455),float3(.817,.84,.867),n.y*.5+.5);
     float3 light=amb+.225*saturate(dot(n,key))*float3(1.065,1.018,.956)
                      +.114*saturate(dot(n,fill))*float3(.884,.956,1.043);
     float ceiling=smoothstep(2.86,3.57,wp.y);
     light+=ceiling*.165;
     float grid=max(0,cos(wp.x*1.74)*.45+cos((wp.z+.45)*2.12)*.5);
     light+=grid*.063;
     float ceilingGrid=saturate(.55+.25*cos(wp.x*2.2)+.2*cos((wp.z+.45)*2.23));
     light*=.949+.085*ceilingGrid;
     if(shell){
       float vertical=1-abs(n.y);
       float d=min(3.6-wp.y,wp.y);
       float cove=.75+.155*smoothstep(.0,.12,d)+.095*smoothstep(.08,.76,d);
       light*=lerp(1,cove,vertical);
       light+=float3(.091,.085,.078)*smoothstep(.72,2.73,wp.y)*vertical;
       float coveSide=abs(n.x)>.7?wp.z:wp.x;
       float pool=1-.5*abs(cos(coveSide*1.02+.35));
       light+=float3(.083,.085,.086)*vertical*pool*smoothstep(1.36,2.93,wp.y);
     }
     if(body){
       float3 tissue=.384+light*.62+float3(.046,.018,.008)*(1-facing);
       light=lerp(.057+light*.996,tissue,skin);
       col*=lerp(float3(1,1,1),float3(.963,.993,1.016),skin);
     }
     float wallDist=min(4.99-abs(wp.x),min(3.635-wp.z,6.34+wp.z));
     wallDist = lerp(wallDist,1.0,_WalkLevel);
     float corner=.812+.188*smoothstep(.015,.476,wallDist);
     light*=lerp(1,corner,abs(n.y));
     // Darken the toe of an object, retaining bounce on its top face.
     float toe=.735+.152*smoothstep(-.014,.096,wp.y)+.113*smoothstep(.025,.49,wp.y);
     light*=toe;
     float3 lit=col*light;
     float3 sheen=softbox(view,n,key,gloss)*float3(1,.954,.89)
                 +softbox(view,n,fill,gloss*.63)*float3(.75,.9,1);
     // Two reflected cards separated by a dark horizon. No additional probes.
     float strip=1-smoothstep(.018,.164,abs(r.y+.085*r.x-.48));
     float rail=1-smoothstep(.008,.083,abs(r.y-.057*r.z+.287));
     float horizon=1-smoothstep(.02,.189,abs(r.y-.147));
     float env=.227+.315*smoothstep(-.61,.91,r.y)+.224*strip+.11*rail-.117*horizon;
     float3 metal=lit*.55+float3(.914,.967,1)*env*(.30+.196*energy)*toe;
     if(_WardProbe.w>.5 && _WalkLevel<.5 && alloy>.24){
       metal+=.268*(WardLight12(wp,r,3.22)-.558);
     }
     lit=lerp(lit,metal,alloy);
     lit+=toe*(sheen+float3(.68,.83,.94)*fres*(.021+.151*gloss)*(1-.55*fabric));
     if(isFloor){
       float2 ref=wp.xz+r.xz*3.55/max(r.y,.06);
       float2 cells=abs(frac((ref+float2(0,1.012))/float2(2,3))-.5);
       float panels=(1-smoothstep(.10,.32,cells.x))*(1-smoothstep(.055,.23,cells.y))*saturate(3.9-abs(ref.x)*.57)*saturate(3.8-abs(ref.y)*.53);
       float3 vinyl=vinyl9(wp.xz,dx,dy,surface);
       float inset=saturate((1-i.color.r)*2);
       lit=vinyl*(.97+grid*.042+.035*ceilingGrid)*lerp(float3(1,1,1),float3(.918,.962,.99),inset);
       if(_Reflect9>.5){
         float4 proj=mul(_Floor9VP,float4(wp.x,0,wp.z,1));
         float2 q=proj.xy/max(.001,proj.w)*.5+.5;
         #if UNITY_UV_STARTS_AT_TOP
         q.y=1-q.y;
         #endif
         // Fade at the reflected camera border instead of stretching the
         // outermost texel across the floor when the player turns.
         float2 edge=smoothstep(0,.052,min(q,1-q));
         float weight=edge.x*edge.y*step(.001,proj.w);
         float m=2.85+1.26*fres;
         float3 reflected=tex2Dlod(_Floor9,float4(saturate(q),0,m)).rgb;
         lit=lerp(lit,reflected,weight*(.078+.129*fres));
       }
       lit+=float3(1,.984,.953)*panels*(.026+.057*fres);
       lit*=grounded9(wp.xz,dx,dy);
       lit*=.695+.144*smoothstep(.022,.148,wallDist)+.161*smoothstep(.075,.64,wallDist);
     }
     if(fabric>.5){
       // Screen-filtered, object-space weave stays attached to moving sleeves.
       float3 local=i.localPoint;
       float2 texCoord=float2(local.x+local.z*.91,local.y+local.z*.25);
       float2 q=texCoord*float2(429,560);
       float weave=sin(q.x*6.283)*sin(q.y*6.283);
       float weaveMask=saturate((col.b-col.r)*7);
       float footprint=length(fwidth(q));
       float noise9=hash9(floor(q))-.5;
       lit*=1+weaveMask*(.032*weave*saturate(1-2*footprint)+noise9*.035*saturate(1-footprint));
       if(body||drape){
         float rib=sin(66*texCoord.x+sin(texCoord.y*22)*1.8)+.78*cos(49*texCoord.y+sin(12*texCoord.x)*2.4);
         lit*=1+weaveMask*.023*rib*saturate(1-.058*footprint);
         // Fabric under the pair of theatre lights: diffuse edge, no bloom.
         if(drape && _StudioOR>.5 && _StudioOR<1.5 && _WalkLevel<.5){
           float2 offset=(wp.xz-float2(.02,-.42))*float2(1.54,1.03);
           float spill=rcp(1+dot(offset,offset)*2.23);
           float overhead=saturate(.48+.57*n.y);
           lit*=.896+.464*spill*overhead;
           lit+=float3(.037,.064,.061)*overhead*spill*weaveMask;
         }
         lit+=weaveMask*float3(.036,.059,.077)*(1-facing)*(1-facing)*toe;
         if(body){
           float neck=(local.y-1.425)*24;
           lit*=1-.213*exp2(-neck*neck)*skin;
           float rim=(1-facing)*(1-facing)*saturate(.43+.64*n.y-.33*n.x);
           lit+=float3(.058,.073,.085)*rim;
         }
       }
     }
     lit=lerp(lit,float3(.73,.766,.798),.024*smoothstep(4,10,distance(wp,_WorldSpaceCameraPos)));
     // Gamma workflow. The shoulder leaves mid-tones unchanged and rolls off
     // white diffuse surfaces smoothly without discarding highlight colours.
     lit=(lit-.415)*1.033+.415;
     float3 excess=max(lit-.775,0);
     lit=min(lit,.775)+.225*excess/(.225+excess);
     return float4(saturate(lit),1);
   }
   ENDCG
  }
  Pass {
   Tags { "LightMode"="ShadowCaster" }
   ZWrite On ZTest LEqual
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma multi_compile_shadowcaster
   #pragma multi_compile_instancing
   #include "UnityCG.cginc"
   struct v2f {V2F_SHADOW_CASTER;};
   v2f vert(appdata_base v){v2f o;UNITY_SETUP_INSTANCE_ID(v);TRANSFER_SHADOW_CASTER_NORMALOFFSET(o);return o;}
   float4 frag(v2f i):SV_Target {SHADOW_CASTER_FRAGMENT(i)}
   ENDCG
  }
 }
}


