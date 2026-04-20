import React, { useRef, useEffect, ReactNode } from "react";

interface ShaderHeroProps {
  children?: ReactNode;
  className?: string;
  minHeightClass?: string;
  contentPaddingClass?: string;
}

const defaultShaderSource = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 resolution;
uniform float time;
#define FC gl_FragCoord.xy
#define T time
#define R resolution
#define MN min(R.x,R.y)
float rnd(vec2 p) {
  p=fract(p*vec2(12.9898,78.233));
  p+=dot(p,p+34.56);
  return fract(p.x*p.y);
}
float noise(in vec2 p) {
  vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f);
  float
  a=rnd(i),
  b=rnd(i+vec2(1,0)),
  c=rnd(i+vec2(0,1)),
  d=rnd(i+1.);
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
float fbm(vec2 p) {
  float t=.0, a=1.; mat2 m=mat2(1.,-.5,.2,1.2);
  for (int i=0; i<5; i++) {
    t+=a*noise(p);
    p*=2.*m;
    a*=.5;
  }
  return t;
}
float clouds(vec2 p) {
  float d=1., t=.0;
  for (float i=.0; i<3.; i++) {
    float a=d*fbm(i*10.+p.x*.2+.2*(1.+i)*p.y+d+i*i+p);
    t=mix(t,d,a);
    d=a;
    p*=2./(i+1.);
  }
  return t;
}
vec3 brandPalette(float t) {
  vec3 deep   = vec3(0.047, 0.094, 0.196);
  vec3 mid    = vec3(0.078, 0.345, 0.745);
  vec3 primary= vec3(0.075, 0.486, 0.973);
  vec3 glow   = vec3(0.200, 0.800, 1.000);
  vec3 c = mix(deep, mid, smoothstep(0.0, 0.4, t));
  c = mix(c, primary, smoothstep(0.4, 0.75, t));
  c = mix(c, glow, smoothstep(0.75, 1.0, t));
  return c;
}
void main(void) {
  vec2 uv=(FC-.5*R)/MN, st=uv*vec2(2,1);
  vec3 col=vec3(0);
  float bg=clouds(vec2(st.x+T*.35,-st.y));
  uv*=1.-.3*(sin(T*.2)*.5+.5);
  for (float i=1.; i<12.; i++) {
    uv+=.1*cos(i*vec2(.1+.01*i, .8)+i*i+T*.5+.1*uv.x);
    vec2 p=uv;
    float d=length(p);
    float intensity = .00125/d;
    col += intensity * brandPalette(fract(i*0.13 + T*0.05));
    float b=noise(i+p+bg*1.731);
    col += .002 * b / length(max(p, vec2(b*p.x*.02, p.y))) * brandPalette(b);
    vec3 cloudCol = brandPalette(bg * 0.6);
    col = mix(col, cloudCol * 0.55, d * 0.85);
  }
  col = mix(col, vec3(0.020, 0.055, 0.110), 0.25);
  O=vec4(col,1);
}`;

const vertexSrc = `#version 300 es
precision highp float;
in vec4 position;
void main(){gl_Position=position;}`;

const ShaderHero: React.FC<ShaderHeroProps> = ({ children, className = "", minHeightClass = "min-h-[88vh]", contentPaddingClass = "py-20 md:py-28" }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2");
    if (!gl) return;

    let dpr = Math.max(1, 0.5 * window.devicePixelRatio);
    const resize = () => {
      dpr = Math.max(1, 0.5 * window.devicePixelRatio);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error("Shader error:", gl.getShaderInfoLog(sh));
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vertexSrc);
    const fs = compile(gl.FRAGMENT_SHADER, defaultShaderSource);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 1, -1, -1, 1, 1, 1, -1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "resolution");
    const uTime = gl.getUniformLocation(program, "time");

    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) * 0.001);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <section className={`relative w-full ${minHeightClass} flex items-center justify-center overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ background: "linear-gradient(135deg, hsl(220,40%,12%) 0%, hsl(215,60%,20%) 50%, hsl(200,80%,25%) 100%)" }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[hsl(220,40%,8%)]/40 via-transparent to-[hsl(220,40%,8%)]/70 pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse at center, transparent 40%, hsl(220,40%,8%) 100%)",
        opacity: 0.5,
      }} />
      {/* شعار المعهد يملأ ارتفاع الهيرو كخلفية بارزة */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[5] p-4 md:p-8">
        <img
          src="/logo.png"
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="h-full w-auto max-w-none object-contain opacity-[0.18] md:opacity-[0.22] select-none"
        />
      </div>
      <div className={`relative z-10 container ${contentPaddingClass}`}>{children}</div>
    </section>
  );
};

export default ShaderHero;
