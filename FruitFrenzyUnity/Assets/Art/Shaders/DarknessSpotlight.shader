Shader "FruitFrenzy/DarknessSpotlight"
{
    Properties
    {
        _Darkness ("Darkness Alpha", Range(0, 0.95)) = 0.78
        _SpotCenter ("Spotlight UV", Vector) = (0.5, 0.5, 0, 0)
        _SpotRadius ("Spotlight Radius", Range(0.05, 0.8)) = 0.24
        _Softness ("Edge Softness", Range(0.02, 0.4)) = 0.14
    }
    SubShader
    {
        Tags { "Queue"="Overlay" "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" }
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
                half _Darkness;
                float4 _SpotCenter;
                half _SpotRadius;
                half _Softness;
            CBUFFER_END

            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; };

            Varyings vert(Attributes v) {
                Varyings o;
                o.positionCS = TransformObjectToHClip(v.positionOS.xyz);
                o.uv = v.uv;
                return o;
            }

            half4 frag(Varyings i) : SV_Target {
                float2 diff = i.uv - _SpotCenter.xy;
                diff.y *= 1.6; // Portrait aspect compensation
                float d = length(diff);
                half alpha = smoothstep(_SpotRadius, _SpotRadius + _Softness, d) * _Darkness;
                return half4(0.03, 0.02, 0.07, alpha);
            }
            ENDHLSL
        }
    }
}
