// Shared by the room, storage and equipment shaders.
// RoomProbe.cs renders the current room into _Probe9 and supplies the room box,
// so reflections line up with the real walls, ceiling panels and floor.
#ifndef REALISM9_INCLUDED
#define REALISM9_INCLUDED
samplerCUBE _Probe9;
float4 _Probe9Pos,_Probe9Min,_Probe9Max;
float _Probe9On,_Probe9Capture;
// True while a surface may read the probe: it exists and is not being rendered right now.
bool probeLive9(){return _Probe9On>.5&&_Probe9Capture<.5;}
// Box-projected, roughness-blurred reflection of the room.
float3 probe9(float3 wp,float3 r,float rough){
  float3 rr=r+(step(0,r)*2-1)*1e-4;
  float3 t=(lerp(_Probe9Min.xyz,_Probe9Max.xyz,step(0,rr))-wp)/rr;
  float d=max(.05,min(t.x,min(t.y,t.z)));
  float3 dir=lerp(rr,wp+rr*d-_Probe9Pos.xyz,_Probe9Pos.w);
  return texCUBElod(_Probe9,float4(dir,rough*6.4)).rgb;
}
// Fresnel with a roughness-limited grazing term.
float3 fresnel9(float3 f0,float nv,float rough){
  float f=1-nv;float f2=f*f;
  return f0+(max(1-rough,f0)-f0)*f2*f2*f;
}
// Slow waviness of sheet metal and moulded plastic, in object space so it travels with the part.
float3 ripple9(float3 lp){
  float3 q=lp*float3(31,37,29);
  return float3(sin(q.y+1.3*sin(q.z)),sin(q.z+1.7*sin(q.x)),sin(q.x+1.1*sin(q.y)));
}
// Light panels are stored brighter in the probe so polished parts can show them as highlights.
float3 emit9(float3 c){return c*(1+2.1*_Probe9Capture);}
#endif
