Shader "FruitFrenzy/SliceTrail"
{
    Properties
    {
        _ColorStart ("Start Color", Color) = (1,1,1,1)
        _ColorEnd ("End Color", Color) = (1,0.48,0.1,0.0)
        _Glow ("Glow Boost", Range(0.5,3.0)) = 1.6
    }
    SubShader
    {
        Tags { "Queue"="Transparent+10" "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" }
        Blend SrcAlpha OneMinusSrcAlpha
        ZWrite Off
        Cull Off

        Pass
        {
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            CBUFFER_START(UnityPerMaterial)
                half4 _ColorStart;
                half4 _ColorEnd;
                half _Glow;
            CBUFFER_END

            struct Attributes {
                float4 positionOS : POSITION;
                float2 uv : TEXCOORD0;
                half4 color : COLOR;
            };
            struct Varyings {
                float4 positionCS : SV_POSITION;
                float2 uv : TEXCOORD0;
                half4 color : COLOR;
            };

            Varyings vert(Attributes v) {
                Varyings o;
                o.positionCS = TransformObjectToHClip(v.positionOS.xyz);
                o.uv = v.uv;
                o.color = v.color;
                return o;
            }

            half4 frag(Varyings i) : SV_Target {
                half edge = 1.0 - abs(i.uv.y * 2.0 - 1.0);
                half core = pow(saturate(edge), 1.8);
                half4 c = lerp(_ColorEnd, _ColorStart, saturate(i.uv.x)) * i.color;
                c.rgb *= _Glow * (0.65 + 0.6 * core);
                c.a *= core;
                return c;
            }
            ENDHLSL
        }
    }
}
