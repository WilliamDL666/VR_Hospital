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
   #include "Realism9.cginc"
   sampler2D _MainTex; float4 _Color, _MainTex_TexelSize; float _Finish, _WalkLevel, _Reflect9, _StudioOR;
   float4x4 _Floor9VP;
   sampler2D _Floor9;
   float hash9(float2 p) {
     float3 a=frac(float3(p.xyx)*float3(.1031,.11369,.13787));
     a+=dot(a,a.yzx+19.19);
     return frac((a.x+a.y)*a.z);
   }
   float occ9(float2 p,float2 c,float2 spread){
     float2 q=(p-c)/spread;return exp2(-1.46*dot(q,q));
   }
   float grounded9(float2 p){
     if(_WalkLevel>.5)return 1;
     float s=0;
     if(_StudioOR>1.5){
       s=.37*occ9(p,float2(.26,.28),float2(.66,.405));
       s+=.123*occ9(p,float2(.32,.19),float2(.65,.28));
       s+=.215*occ9(p,float2(1.66,3.245),float2(1.15,.46));
       s+=.178*occ9(p,float2(3.75,2.91),float2(1.29,.65));
       s+=.23*occ9(p,float2(-.50,-1.17),float2(.32,.20));
       s+=.34*occ9(p,float2(-2.41,1.86),float2(2.26,.42));
       s+=.25*occ9(p,float2(2.54,.54),float2(1,.43));
       s+=.28*occ9(p,float2(3.28,3.18),float2(2,.54));
       s+=.30*occ9(abs(p-float2(.26,.28)),float2(.54,.25),float2(.135,.095));
     } else if(_StudioOR>.5){
       s=.36*occ9(p,float2(0,-.47),float2(.79,1.56));
       s+=.24*occ9(p,float2(0,1.39),float2(.83,.63));
       s+=.35*occ9(p,float2(-3.67,-.165),float2(.84,.85));
       s+=.36*occ9(p,float2(3.71,1.215),float2(.56,.49));
       s+=.3*occ9(p,float2(-2.16,1.71),float2(.69,.59));
       s+=.25*occ9(p,float2(-2.47,-.1),float2(.29,.26));
       s+=.25*occ9(p,float2(2.125,.86),float2(.29,.26));
       s+=.24*occ9(p,float2(3.80,3.12),float2(1.27,.6));
     }
     return 1-min(.585,s);
   }
   struct Input {float4 pos:POSITION;float3 normal:NORMAL;float4 color:COLOR;float2 uv:TEXCOORD0;float2 baked:TEXCOORD1;UNITY_VERTEX_INPUT_INSTANCE_ID};
   struct Output {float4 pos:SV_POSITION; float4 color:COLOR; float2 uv:TEXCOORD0;float3 n:TEXCOORD1;float3 wp:TEXCOORD2;float4 lp:TEXCOORD3;UNITY_VERTEX_OUTPUT_STEREO};
   Output vert(Input v){
     Output o;
     UNITY_SETUP_INSTANCE_ID(v);
     UNITY_INITIALIZE_OUTPUT(Output,o);
     UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
     o.pos=UnityObjectToClipPos(v.pos);o.uv=v.uv;
     o.n=UnityObjectToWorldNormal(v.normal);o.wp=mul(unity_ObjectToWorld,v.pos).xyz;
     // Object position for surface detail, and the occlusion baked in Blender (0 = open).
     o.lp=float4(v.pos.xyz,saturate(v.baked.x));
     o.color=v.color;return o;
   }
   float3 softbox(float3 v,float3 n,float3 dir,float gloss){
     float3 h=normalize(v+dir);
     float d=saturate(dot(n,h));
     return (pow(d,26)*.14+pow(d,145)*.52)*gloss;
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
     if(abs(_Finish-3)<.25){
       float diffuse=.93+.116*saturate(dot(n,normalize(float3(-.2,.65,-.65))));
       return float4(col*diffuse*float3(1.018,1.012,1),1);
     }
     bool shell=abs(_Finish-4)<.25;
     bool body=abs(_Finish-5)<.25;
     bool drape=abs(_Finish-6)<.25;
     float noise9=hash9(floor(float2(wp.x+wp.y*.537,wp.z+wp.y*.976)*931))-.5;
     if(shell&&wp.y>.004){
       float gray=dot(col,float3(.31,.57,.12));
       if(gray>.41)col=lerp(col,gray.xxx,.78)*float3(1.025,1.019,1.006);
       if(gray>.47&&gray<.81&&wp.y>1.2)col=lerp(col,float3(.806,.82,.83),.4);
       if(wp.y>2.34&&wp.y<3.2&&gray>.74&&abs(wp.x)<2.19)col+=.105;
     }
     if(drape&&col.g>col.r+.156&&col.b>col.r+.14){
       col=lerp(float3(.133,.31,.52),float3(.374,.623,.85),saturate(col.g*1.55-.17));
     }
     if(emissive>.99)return float4(emit9(col),1);
     float energy=max(max(col.x,col.y),col.z);
     float dark=saturate((.9-energy)*1.3);
     float grey=1-saturate((max(energy-col.r,energy-col.b)-.055)*6);
     float alloy=saturate(grey*(.94-smoothstep(.74,.96,energy))*smoothstep(.26,.56,energy)+step(.8,_Finish)*step(_Finish,1.25));
     float fabric=(body||drape||abs(_Finish-2)<.3)?1:0;
     float gloss=lerp(.31+.47*alloy,.135,fabric);
     float3 key=normalize(float3(-.58,.94,-.52));
     float3 fill=normalize(float3(.73,.44,.46));
     float3 r=reflect(-view,n);
     float fres=pow(saturate(1-dot(view,n)),3);
     float3 amb=lerp(float3(.404,.421,.467),float3(.90,.919,.942),n.y*.5+.5);
     float3 light=amb+.24*saturate(dot(n,key))*float3(1.04,1,.96)+.117*saturate(dot(n,fill));
     float ceiling=smoothstep(2.86,3.57,wp.y);
     light+=ceiling*.18;
     float grid=max(0,cos(wp.x*1.74)*.45+cos((wp.z+.45)*2.12)*.5);
     light+=grid*.079;
     float ceilingGrid=saturate(.55+.25*cos(wp.x*2.2)+.2*cos((wp.z+.45)*2.23));
     light*=.937+.101*ceilingGrid;
     if(shell){
       float vertical=1-abs(n.y);
       float d=min(3.6-wp.y,wp.y);
       light*=lerp(1,.784+.235*smoothstep(.0,.81,d),vertical);
       light+=float3(.092,.085,.08)*smoothstep(.84,2.8,wp.y)*vertical;
     }
     if(body){
       float skin=smoothstep(.09,.225,col.r-col.b);
       light=lerp(.152+light*.895,.685+light*.353,skin);
       col*=lerp(float3(1,1,1),float3(.949,.993,1.047),skin);
     }
     float wallDist=min(4.99-abs(wp.x),min(3.635-wp.z,6.34+wp.z));
     wallDist = lerp(wallDist,1.0,_WalkLevel);float corner=.82+.18*smoothstep(0,.46,wallDist);
     light*=lerp(1,corner,saturate(abs(n.y)));
     light*=.76+.24*smoothstep(-.05,.52,wp.y);
     // Creases, undersides and gaps between parts, baked per vertex.
     float calm=saturate(1.2-length(fwidth(i.lp.xyz))*26);
     float occluded=i.lp.w;
     light*=1-(shell?.42:.68)*occluded;
     float3 lit=col*light;
     float3 sheen=softbox(view,n,key,gloss)+softbox(view,n,fill,gloss*.65);
     if(probeLive9()){
       // Physically based response against the reflection of the actual room.
       float polished=step(.8,_Finish)*step(_Finish,1.25);
       float tone=saturate(grey*(.94-smoothstep(.74,.96,energy))*smoothstep(.26,.56,energy));
       // Neutral mid greys are bare or brushed metal. White, coloured and dark parts are paint, plastic or rubber.
       float metal=(shell||fabric>.5)?0:tone*lerp(.82,.7,polished);
       float darkGloss=grey*(1-smoothstep(.10,.26,energy));
       float rough=lerp(lerp(.52,.34,polished),.48,metal);
       rough=lerp(rough,.38,darkGloss*(1-metal));
       if(shell)rough=.7;
       rough=lerp(rough,.96,fabric);
       float3 ns=normalize(n+ripple9(i.lp.xyz)*((shell?0:.0012)*calm*(1-fabric)));
       float3 rs=reflect(-view,ns);
       float nv=saturate(dot(ns,view));
       // Lacquered housings keep their pale pearl finish under the clear coat.
       lit=lerp(lit,lit*.51+float3(.93,.986,1)*(.21+.13*(n.y*.5+.5)),polished*(1-metal));
       // Satin, brushed metal: about half mirror, half surface colour.
       float3 f0=lerp(float3(.04,.04,.04),col*.52+.06,metal);
       float3 F=fresnel9(f0,nv,rough);
       float3 env=probe9(wp,rs,rough);
       // Reflections fade inside creases and where the mirror direction dips below the surface.
       float open=saturate(1-occluded*(.9-.35*nv))*saturate(1+1.6*dot(rs,n));
       float3 mirror=env*F*open*(1-.9*fabric);
       lit=lit*(1-.5*metal*open)*(1-F*(1-metal))+mirror;
       // The key softbox stays as a small direct highlight; the panels themselves come from the probe.
       lit+=sheen*lerp(.42,.25,metal)+fabric*float3(.65,.83,.88)*fres*(.062+.185*gloss);
     }else{
     float top=lerp(.44,.93,r.y*.5+.5);
     float band=(1-smoothstep(.02,.18,abs(r.y-.47)))*.31+(1-smoothstep(.01,.11,abs(r.y+.32)))*.13;
     lit=lerp(lit,lit*.51+float3(.93,.986,1)*(top*.395+band*.61),alloy);
     float spec=pow(abs(saturate(r.y*.68+.28)),12);
     float edgeLight=1-smoothstep(.013,.127,abs(r.y-.14));
     lit+=alloy*(spec*.125+edgeLight*.046);
     lit+=sheen+float3(.65,.83,.88)*fres*(.062+.185*gloss);
     }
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
         float m=2.6+1.3*fres;
         float3 reflected=tex2Dlod(_Floor9,float4(saturate(q),0,m)).rgb;
         lit=lerp(lit,reflected,weight*(.092+.2*fres));
       }else if(probeLive9()){
         // Headset and low detail: the room probe stands in for the planar reflection.
         float f=1-saturate(dot(n,view));f*=f;
         lit=lerp(lit,probe9(wp,r,.30),.05+.30*f*f);
       }
       lit+=float3(1,.984,.953)*panels*(.036+.085*fres);
       lit*=grounded9(wp.xz);
       lit*=.78+.22*smoothstep(.012,.69,wallDist);
     }
     if(fabric>.5){
       float2 q=i.uv*float2(130,175);
       float weave=sin(q.x*6.283)*sin(q.y*6.283);
       float weaveMask=saturate((col.b-col.r)*7);
       lit*=1+weaveMask*(.043*weave*saturate(1-length(fwidth(q)))+noise9*.054);
       if(body||drape){
         float2 texCoord=float2(wp.x+wp.z*.91,wp.y+wp.z*.25);
         float rib=sin(64*texCoord.x+sin(texCoord.y*22)*1.8)+.86*cos(49*texCoord.y+sin(12*texCoord.x)*2.4);
         float ridge=sin((texCoord.x+texCoord.y*.4)*155+1.8*rib);
         lit*=1+weaveMask*(.011*ridge+.032*rib+noise9*.025);
       }
       if(drape)lit+=float3(.09,.133,.172)*pow(1-saturate(dot(n,view)),2);
       if(body){
          lit*=1+.011*cos(wp.y*140+wp.x*33+wp.z*54);
          float neckShade=exp(-pow(abs(wp.y-1.425)*24,2))*smoothstep(.094,.225,col.r-col.b);
          lit*=1-.143*neckShade;
       }
       
     }
     lit=lerp(lit,float3(.77,.796,.807),.028*smoothstep(4,10,distance(wp,_WorldSpaceCameraPos)));
          // A soft highlight shoulder preserves creases on pale scrubs and powder-coated metal.
     lit=(lit-.43)*1.045+.43;
     float3 excess=max(lit-.795,0);
     lit=min(lit,.795)+.205*(1-exp(-excess*4.88));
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


