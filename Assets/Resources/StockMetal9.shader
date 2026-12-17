Shader "Nursing/SupplySteel" {
 SubShader {
  Tags { "RenderType"="Opaque" "Queue"="Geometry" "DisableBatching"="True" }
  Pass {
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #pragma multi_compile_instancing
   #pragma target 3.0
   #include "UnityCG.cginc"
   #include "WardLight12.cginc"

   float _WalkLevel, _ShelfLightReady;
   sampler3D _ShelfLight12;
   struct app {
     float4 v:POSITION; float3 n:NORMAL; float4 c:COLOR; float2 baked:TEXCOORD0;
     UNITY_VERTEX_INPUT_INSTANCE_ID
   };
   struct v2f {
     float4 pos:SV_POSITION;
     float3 n:TEXCOORD0; float3 world:TEXCOORD1; float3 local:TEXCOORD2;
     half4 tintAO:TEXCOORD3; half4 finish:TEXCOORD4;
     half3 localNormal:TEXCOORD5;
     UNITY_VERTEX_OUTPUT_STEREO
   };
   v2f vert(app v){
     v2f o;
     UNITY_SETUP_INSTANCE_ID(v);
     UNITY_INITIALIZE_OUTPUT(v2f,o);
     UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
     o.pos=UnityObjectToClipPos(v.v);
     o.world=mul(unity_ObjectToWorld,v.v).xyz;
     o.n=UnityObjectToWorldNormal(v.n);
     o.local=v.v.xyz;
     o.localNormal=v.n;
     o.tintAO=half4(v.c.rgb,saturate(v.baked.x));
     // The stock9 library uses discrete sRGB vertex swatches. Trim, sheet,
     // polished trim, blue wraps and enamel lids have independent finishes.
     float3 rgb=v.c.rgb*255;
     float metal=step(126,rgb.r)*step(rgb.g,209)*step(abs(rgb.b-rgb.r),16);
     float cloth=step(80,rgb.r)*step(rgb.r,147)*step(rgb.g,190)*step(176,rgb.b);
     // One blue tint is shared by cartons and linen stacks. Only the
     // front rack uses this tint for paperboard.
     if(v.v.z>1.46 && v.v.z<2.23 && v.v.x<-.32 && abs(rgb.r-100)<.5)cloth=0;
     float enamel=step(54,rgb.r)*step(rgb.r,62)*step(138,rgb.b);
     o.finish=half4(metal,cloth,enamel,step(222,rgb.r));
     return o;
   }

   // Hash in local metres so texture stays attached in the full-floor view
   // and both eyes see the same fibres. Pixel footprints are taken before branching.
   float speck(float2 p){
     float3 s=frac(p.xyx*float3(.1031,.1030,.0973));
     s+=dot(s,s.yzx+33.33);
     return frac((s.x+s.y)*s.z)-.5;
   }
   float clothGrain(float2 uv,float footprint){
     float2 cell=uv*float2(19,59);
     float2 f=frac(cell); f=f*f*(3-2*f);
     float2 p=floor(cell);
     float ripple=lerp(lerp(speck(p),speck(p+float2(1,0)),f.x),
                       lerp(speck(p+float2(0,1)),speck(p+1),f.x),f.y);
     float threads=cos(uv.x*2640+ripple)*cos(uv.y*3110+ripple);
     float fibre=speck(floor(uv*930));
     return 1+.092*ripple*saturate(2-100*footprint)
             +.031*threads*saturate(1.5-1160*footprint)
             +.086*fibre*saturate(1.6-940*footprint);
   }
   // Three padded volumes in local metres. Only static furniture is baked.
   // Step outside the surface before filtering to keep broad sheets bright.
   float stockVisibility(float3 p,float3 normal){
     if(_ShelfLightReady<.5)return 1;
     float3 v;
     if(abs(p.x)<.65 && abs(p.z)<.38 && p.y<1.13)
       v=(p-float3(-.72,-.06,-.39))/.0075;
     else if(p.x>.53 && p.z>2.56)
       v=(p-float3(.368,-.25,2.3))/.024+float3(0,0,104);
     else if(p.x<-.32 && p.z>1.46 && p.z<2.23)
       v=(p-float3(-4.8,-.22,1.25))/.025+float3(0,0,168);
     else return 1;
     float3 q=(v+normal*3.17)/float3(192,160,216);
     float nearField=tex3Dlod(_ShelfLight12,float4(q,0)).r;
     float amount=smoothstep(.235,.86,nearField);
     return 1-.283*amount;
   }
   float layerContact(float y,float first,float pitch){
     float distanceToBoard=abs(frac((y-first)/pitch+.5)-.5)*pitch;
     return 1-smoothstep(.015,.084,distanceToBoard);
   }
   float storageLight(float3 p,float baked){
     // UV0.x is contact obstruction from the original 32-ray bake. Retain
     // fine details while letting soft light enter through the front of each bay.
     float oc=(1-.345*smoothstep(.038,.91,baked))*(.80+.20*smoothstep(.015,.34,p.y));
     bool front=p.z>1.46&&p.z<2.23&&p.x<-.32;
     bool side=p.x<-4.12&&p.z<0&&p.z>-1.72;
     if(front||side){
       float depth=smoothstep(.025,.64,front?p.z-1.50:-p.x-4.14);
       float under=1-smoothstep(2.14,2.25,p.y);
       oc*=1-under*(.315*depth+(.052+.083*depth)*layerContact(p.y,.19,.405));
     }else if(p.z>2.57){
       if(abs(p.x)>2.83){
         // Open shelves above the closed doors of the folded-linen cabinets.
         float depth=smoothstep(2.67,3.21,p.z);
         float bay=smoothstep(.87,.98,p.y)*(1-smoothstep(2.13,2.205,p.y));
         float recess=1-smoothstep(.82,.905,abs(abs(p.x)-3.82));
         oc*=1-bay*recess*(.36*depth+.116*layerContact(p.y,.926,.423));
         oc*=1-.105*(1-smoothstep(.87,.95,p.y))*smoothstep(.69,.91,p.y);
       }else if(p.x>.74){
         float depth=smoothstep(3.04,3.52,p.z);
         oc*=1-(1-smoothstep(2.21,2.31,p.y))*(.32*depth+.12*layerContact(p.y,.143,.433));
       }
     }else if(abs(p.x)<.575&&abs(p.z)<.326){
       // st9Cart has its own local origin. The three inset pans have a
       // common 321 mm pitch. Shadow the inner radii and the bottom tier.
       oc*=1-.155*smoothstep(.18,.29,p.y)*(1-smoothstep(.63,.92,p.y));
       if(p.y>.929&&p.y<.987&&p.z<.065&&abs(p.x)<.475){
         float2 d=abs(float2(frac(p.x/.321+.5)-.5,p.z+.104))*float2(.321,1);
         float inset=min(.1525-d.x,.1675-d.y);
         float floorShade=(1-smoothstep(.001,.042,inset))*(1-smoothstep(.944,.984,p.y));
         oc*=1-.196*floorShade;
       }
     }else if(p.x>4.1&&p.z<-.4){
       oc*=1-.19*smoothstep(4.1,4.55,p.x)*smoothstep(.89,.98,p.y)*(1-smoothstep(1.31,1.43,p.y));
     }
     return oc;
   }
   // Broad elliptical softboxes for satin steel. Axes follow the brushing
   // direction. Avoid projecting a repeated ceiling grid onto every flat pan.
   float softReflection(float3 view,float3 normal,float3 tangent,float3 binormal,float3 lamp,float gloss){
     float3 h=view+lamp;
     float u=dot(h,tangent),w=dot(h,binormal);
     float spec=rcp(1+gloss*(5*u*u+19*w*w)/max(.001,dot(h,h)));
     return spec*spec*saturate(3*dot(normal,lamp));
   }
   fixed4 frag(v2f i):SV_Target{
     UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
     float3 p=i.local,view=normalize(_WorldSpaceCameraPos.xyz-i.world);
     float3 smoothN=normalize(i.n);
     float3 geometric=cross(ddx(i.world),ddy(i.world));
     geometric*=rsqrt(max(1e-22,dot(geometric,geometric)));
     geometric*=dot(geometric,smoothN)<0?-1:1;
     // The source bevel shares vertex normals with large faces. Recover
     // planar faces while keeping pipes, rolled hems and curved corners smooth.
     float3 axis=abs(geometric);
     float planarWeight=smoothstep(.998,.99996,max(axis.x,max(axis.y,axis.z)));
     float3 n=normalize(lerp(smoothN,geometric,planarWeight*(1-.28*i.finish.y)));
     float3 dx=abs(ddx(p)),dy=abs(ddy(p)),span=dx+dy;
     float footprint=max(span.x,max(span.y,span.z));
     float2 uv=axis.y>.76?p.xz:(axis.x>axis.z?p.zy:p.xy);
     float3 ln=i.localNormal*rsqrt(max(.0001,dot(i.localNormal,i.localNormal)));
     float3 tri=cross(ddx(p),ddy(p));
     tri*=rsqrt(max(1e-22,dot(tri,tri)));
     tri*=dot(ln,tri)<0?-1:1;
     float3 outwards=lerp(ln,tri,planarWeight);
     float oc=storageLight(p,i.tintAO.w)*stockVisibility(p,outwards);
     float3 base=i.tintAO.rgb;
     float3 key=normalize(float3(-.48,.76,-.64));
     float3 fill=normalize(float3(.76,.53,.47));
     float upper=saturate(n.y*.5+.5);
     float illumination=.405+.389*upper+.172*saturate(dot(n,key))+.098*saturate(dot(n,fill));
     float facing=saturate(dot(n,view));
     float grazing=1-facing;grazing*=grazing;grazing*=grazing;
     float3 result;
     if(i.finish.x>.5){
       float polish=smoothstep(.49,.80,base.r);
       float3 fibreAxis=abs(n.y)>.76?float3(0,0,1):float3(0,1,0);
       float3 tangent=normalize(cross(n,fibreAxis));
       float3 binormal=cross(tangent,n);
       float gloss=.74+.98*polish;
       float spec=.187*softReflection(view,n,tangent,binormal,key,gloss)
                 +.121*softReflection(view,n,tangent,binormal,fill,gloss);
       float3 ray=reflect(-view,n);
       float lightSide=smoothstep(-.46,.72,ray.y);
       float3 indirect=lerp(float3(.118,.134,.142),float3(.261,.268,.269),lightSide);
       // Broad upper diffusion, a darker band reflected by the returns, and
       // a narrow white roll along the convex grip. Do not alter the silhouette.
       float rolled=(1-planarWeight)*(.41+.59*polish);
       float softKey=1-smoothstep(.02,.41,abs(ray.y+.14*ray.z-.70));
       float softFloor=1-smoothstep(.03,.315,abs(ray.y-.12*ray.x+.29));
       indirect+=rolled*(.158*softKey-.136*softFloor);
       float broad=dot(ray,normalize(float3(-.78,.13,.61)));
       indirect+=.048*broad+.063*grazing;
       float crossGrain=abs(n.y)>.76?span.z:span.y;
       float grain=speck(floor(uv*float2(18,1360)))*saturate(1.4-1240*crossGrain);
       float satin=speck(floor(uv*float2(8,410)))*saturate(1.3-415*crossGrain);
       float brush=(.035*grain+.019*satin)*planarWeight;
       if(abs(p.x)<.477 && abs(p.z+.104)<.171 && p.y>.936 && p.y<.989){
         // Local bounce from each pan wall onto the bottom, and the reflection
         // of the rolled lip into the vertical side. Interior width 301 mm.
         float2 q=float2((frac(p.x/.321+.5)-.5)*.321,p.z+.104);
         float2 gap=float2(.15,.165)-abs(q);
         float edge=min(gap.x,gap.y);
         float wash=(1-smoothstep(.025,.13,edge));
         float horizon=smoothstep(.945,.981,p.y);
         float panFloor=(.064*wash-.048*(1-smoothstep(.003,.012,edge)))
               +.049*dot(q,float2(-2.25,2.28));
         float skirting=1-smoothstep(.003,.025,abs(p.y-.972+.009*ray.y));
         float wall=-.095+.174*horizon+.058*skirting;
         indirect+=lerp(wall,panFloor,abs(n.y));
       }
       if(_WardProbe.w>.5 && _WalkLevel<.5){
         // Box projection keeps the ceiling lamps continuous across adjacent pans.
         float3 room=WardLight12(i.world,ray,lerp(3.75,2.1,polish));
         float reflective=.31+.17*polish+.095*grazing;
         indirect+=(room-.59)*reflective;
       }
       result=base*(.12+.536*illumination)+indirect*(.81+.23*polish)+spec+brush;
     }else if(i.finish.y>.5){
       // Nonwoven wraps, soft fibre edges and small irregular compression.
       float loft=.041*(1-facing)+.041*grazing;
       // The soft sides compress more at the vertical band and folded seam.
       if(abs(p.x)<.252 && p.y>.978 && p.y<1.078 && p.z>.055){
         float band=abs(abs(p.x-.018)-.1514);
         float fold=abs(p.y-1.029f);
         oc*=1-.118*(1-smoothstep(.010,.027,band))-.142*(1-smoothstep(.001,.008,fold));
       }
       // The tape compresses the top bundle. Shallow oblique ripples fade
       // away from each band and out below the projected texel footprint.
       float tension=0;
       if(abs(p.x)<.246 && abs(p.z-.154)<.09 && p.y>1.003 && p.y<1.078) {
         float u=abs(p.x-.018)-.15136;
         float phase=p.x<.018?2.61:.38;
         float thread=sin(uv.y*91+2.51*phase)*.53+sin(uv.y*157+.24)*.21;
         float wave=sin(uv.y*199+u*76+phase+thread)
                    +.54*sin(uv.y*341-u*117+phase);
         tension=(.044*wave+.014*thread)*(1-smoothstep(.016,.108,abs(u)))*saturate(1.4-132*footprint);
         tension-=.086*(1-smoothstep(.001,.021,abs(p.z-.075)))*saturate(n.y);
       }
       float crease=saturate(1.54-184*footprint);
       float undulation=.018*sin(uv.x*102.5+sin(uv.y*63)+uv.y*38.15)+.013*sin(uv.y*218+uv.x*57);
       float loftLight=illumination+.056+.095*saturate(dot(smoothN,key));
       result=base*loftLight*(clothGrain(uv,footprint)+tension+crease*undulation)+loft*float3(.75,.89,1);
     }else{
       // Sealed cartons and ID tapes are matte. Enamel lids take a broad
       // highlight without the fabric weave. Printed label meshes are separate.
       float paper=i.finish.w;
       float tooth=speck(floor(uv*690))*saturate(1.45-720*footprint);
       float3 h=normalize(view+key);
       float highlight=saturate(dot(n,h));
       highlight*=highlight;highlight*=highlight;highlight*=highlight;highlight*=highlight;
       result=base*(illumination+.025+paper*(.04+.042*tooth))
             +(.023+.081*i.finish.z)*highlight+(.023+.053*i.finish.z)*grazing;
       if(i.finish.z>.5){
         float3 reflectDir=reflect(-view,n);
         float glossBand=1-smoothstep(.05,.48,abs(reflectDir.y+.32*reflectDir.x-.72));
         result+=float3(.041,.056,.068)*glossBand;
         result+=.063*base;
       }
     }
     // Light from the centre aisle falls off inside the closed cabinets.
     // Preserve neutral white balance along the front edges of the cart.
     float pool=saturate(1-.077*dot(i.world.xz-float2(.26,.28),i.world.xz-float2(.26,.28)));
     result*=oc*(1+(.078*pool-.018)*(1-_WalkLevel));
     // Slightly cooler skylight in the recessed shelving, warmer direct light
     // on the working plane. Keep the print on separate label meshes neutral.
     result*=lerp(float3(.977,.99,1.01),float3(1.02,1.008,.994),upper*oc);
     float3 high=max(result-.817,0);
     return float4(saturate(min(result,.817)+high/(1+5.55*high)),1);
   }
   ENDCG
  }
 }
 Fallback "Diffuse"
}
