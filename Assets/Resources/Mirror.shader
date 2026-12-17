Shader "Nursing/ChangingMirror" {
 Properties { _MainTex("Mirror",2D)="white"{} }
 SubShader {
  Tags { "RenderType"="Opaque" }
  Pass {
   CGPROGRAM
   #pragma vertex vert
   #pragma fragment frag
   #include "UnityCG.cginc"
   sampler2D _MainTex;
   struct v2f {float4 pos:SV_POSITION;float2 uv:TEXCOORD0;};
   v2f vert(appdata_base v){v2f o;o.pos=UnityObjectToClipPos(v.vertex);o.uv=float2(1-v.texcoord.x,v.texcoord.y);return o;}
   fixed4 frag(v2f i):SV_Target{
     float3 scene=tex2D(_MainTex,i.uv).rgb;
     return float4(scene*float3(.86,.92,.925)+float3(.067,.073,.092),1);
   }
   ENDCG
  }
 }
}
