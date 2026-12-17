#ifndef WARD_LIGHT_12_INCLUDED
#define WARD_LIGHT_12_INCLUDED
samplerCUBE _WardEnv;
float4 _WardProbe;

// Intersect the reflected ray with the room shell. Metal on the far shelves
// must see a different patch of ceiling from the trays in the centre.
float3 WardLight12(float3 world,float3 ray,float roughness){
    float3 direction=lerp(-1.0,1.0,step(0,ray))*max(abs(ray),.0001);
    float3 face=lerp(float3(-5,0,-6.35),float3(5,3.6,3.65),step(0,ray));
    float3 dist=(face-world)/direction;
    float t=max(0,min(dist.x,min(dist.y,dist.z)));
    float3 reflected=world+ray*t-_WardProbe.xyz;
    float3 blurred=texCUBElod(_WardEnv,float4(reflected,roughness)).rgb;
    float luminance=dot(blurred,float3(.24,.66,.10));
    return lerp(luminance.xxx,blurred,.64);
}
#endif
