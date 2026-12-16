import {surfaces,projector} from './height';

const fragmentShader=`#version 300 es
precision highp float;
in vec3 point;
out vec4 fragColor;
uniform float night;
uniform float section;
uniform vec3 paper;
float stroke(float f,float size) {
  float aa=max(.00001,fwidth(f));
  return 1.-smoothstep(size-.55,size+.55,abs(f)/aa);
}
void main(){
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  if (n.y<0.)n=-n;
  vec3 light=normalize(vec3(-.68,.79,-.5));
  float shade=clamp(.44+.47*dot(n,light)+.085*point.y,0.,1.);
  vec3 dark=vec3(.11,.135,.155), white=vec3(1.,1.,.985);
  vec3 base=mix(dark,white,pow(shade,.54));
  if(night>.5)base=mix(vec3(.027,.037,.06),vec3(.47,.54,.6),shade*shade);
  vec2 g=point.xz*vec2(6.,6.);
  vec2 delta=abs(fract(g+.5)-.5);
  vec2 aa=max(vec2(.0001),fwidth(g));
  vec2 line=(1.-smoothstep(vec2(.04),vec2(.94),delta/aa))*(1.-smoothstep(.38,1.2,aa));
  float grid=max(line.x,line.y);
  vec2 bold=abs(fract(g/6.+.5)-.5)*6./aa;
  grid+=.34*(1.-smoothstep(.35,1.05,min(bold.x,bold.y)));
  vec3 col=mix(base,mix(vec3(.11,.14,.17),vec3(.8,.84,.9),night),grid*(.43+night*.11));
  // Raking highlights and fine contour lines articulate the moving ridges.
  float rim=pow(1.-abs(dot(n,normalize(vec3(0.,.67,.74)))),3.);
  vec3 sheen=mix(vec3(.69,.8,.9),vec3(.45,.62,.86),night);
  col=mix(col,sheen,.23*rim*(1.-grid));
  float contour=stroke(fract(point.y*2.+.5)-.5,.45);
  col=mix(col,mix(vec3(.18,.21,.22),vec3(.97),night),.19*contour);
  float trace=stroke(point.z-section,1.53);
  float minor=stroke(point.z-section-.085,.55);
  col=mix(col,vec3(1.,.285,.074),max(trace,minor*.48));
  float fade=(1.-smoothstep(2.95,4.15,abs(point.z)))*(1.-smoothstep(5.85,7.,abs(point.x)));
  fragColor=vec4(mix(paper,col,fade),1.);
}`;

// Keep projection and all four chapter surfaces in one small, immutable mesh.
// Morph and lighting run on the GPU. No library, external textures or frame downloads.
const vertexShader=`#version 300 es
in vec2 coords;
in vec4 heights;
uniform vec4 weights;
uniform vec4 view;
uniform vec2 pitch;
uniform float time;
out vec3 point;
void main(){
  float x=coords.x, z=coords.y;
  float y=dot(heights,weights)+.085*sin(time*.52+1.4*x-z)*cos(z*.8+time*.15);
  float u=x*view.x-z*view.y, d=x*view.y+z*view.x;
  float v=y*pitch.x-d*pitch.y;
  point=vec3(x,y,z);
  gl_Position=vec4(u/view.z,(v-.28)/view.w,-(d*pitch.x+y*pitch.y)*.08,1.);
}`;

export function graph(canvas){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});
  if(!gl)return null;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertexShader],[gl.FRAGMENT_SHADER,fragmentShader]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null;}
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
  const cols=165,rows=89;
  const vertices=new Float32Array(6*(cols+1)*(rows+1));
  const indices=new Uint16Array(cols*rows*6);
  let offset=0;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const k=j*(cols+1)+i, x=14*i/cols-7, z=8.3*j/rows-4.15;
    vertices.set([x,z,...surfaces(x,z)],k*6);
    if(i&&j){
      const a=k-cols-1;
      indices.set([a-1,k-1,a,a,k-1,k],offset);offset+=6;
    }
  }
  const vertex=gl.createBuffer(),elements=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertex);
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  for(const [name,n,start] of [['coords',2,0],['heights',4,8]]){
    const attr=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr,n,gl.FLOAT,false,24,start);
  }
  const uniform=name=>gl.getUniformLocation(program,name);
  const view=uniform('view'),weights=uniform('weights'),color=uniform('paper');
  const clock=uniform('time'),mode=uniform('night'),slice=uniform('section');
  const altitude=Math.atan2(6.9,16);
  gl.uniform2f(uniform('pitch'),Math.cos(altitude),Math.sin(altitude));
  return {
    resize(w,h){
      const scale=Math.min(2,devicePixelRatio,2200/w);
      canvas.width=w*scale;canvas.height=h*scale;
      gl.viewport(0,0,canvas.width,canvas.height);
    },
    draw(state){
      const {night,level,time,section,angle,span,vertical}=state;
      const rgb=night?[16,20,23]:[255,255,255];
      const [r,g,b]=rgb.map(c=>c/255);
      gl.clearColor(r,g,b,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(color,r,g,b);
      gl.uniform1f(mode,night?1:0);
      gl.uniform1f(clock,time);
      gl.uniform1f(slice,section);
      gl.uniform4f(view,Math.cos(angle),Math.sin(angle),span,vertical);
      gl.uniform4f(weights,...[0,1,2,3].map(i=>Math.max(0,1-Math.abs(level-i))));
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      return projector(state);
    },
    dispose(){gl.deleteBuffer(vertex);gl.deleteBuffer(elements);gl.deleteProgram(program);}
  };
}
