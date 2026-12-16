// The same twisted strip parametrisation is used in the GPU and 2D renderers.
// Each half-turn swaps the two ends of the transverse coordinate.
const vertex = `
attribute vec2 st;
uniform vec4 pose;
uniform vec2 center;
uniform vec3 shape;
varying vec3 position, normal;
varying vec2 uv;
mat2 rot(float t) {
  return mat2(cos(t),sin(t),-sin(t),cos(t));
}
vec3 strip(float a, float v) {
  float t = a * shape.x * .5 + pose.z;
  float r = 1.0 + .54 * v * cos(t);
  vec3 p = vec3(r * cos(a), r * sin(a), .54 * v * sin(t) + .15 * sin(a * 3. + .4));
  p.xz = rot(pose.x) * p.xz;
  p.yz = rot(pose.y) * p.yz;
  p.xy = rot(.35 + .08 * sin(pose.z)) * p.xy;
  return p;
}
void main(){
  uv = st;
  position = strip(st.x,st.y);
  vec3 t = strip(st.x+.001,st.y)-strip(st.x-.001,st.y);
  vec3 b = strip(st.x,st.y+.01)-strip(st.x,st.y-.01);
  normal = normalize(cross(t,b));
  float w = 1. - .095 * position.z;
  gl_Position = vec4((position.x-center.x*w)*pose.w, (position.y-center.y*w)*pose.w*shape.y,-position.z*.2,w);
}`;
const fragment = `
precision highp float;
varying vec3 position, normal;
varying vec2 uv;
uniform vec3 shape;
float windowLight(float d, float width){
  return 1.-smoothstep(width*.6,width,abs(d));
}
void main() {
  vec3 V = normalize(vec3(0.,0.,10.5)-position);
  vec3 N = normalize(normal);
  if(dot(V,N)<0.) N=-N;
  vec3 R = reflect(-V,N);
  float face=abs(dot(N,V));
  float rim=pow(1.-face,3.);
  float border = abs(uv.y);
  float line = uv.y*21.;
  float px = max(fwidth(line),.01);
  float groove = cos(line * 6.2831853);
  float detail = 1.-smoothstep(.28,1.2,px);
  float sky = dot(R,vec3(-.45,.78,.43));
  float shade = clamp(.49+.45*N.y-.18*N.x+.22*position.z,0.,1.);
  float bend=sin(uv.x*2.+position.z*2.);
  // Studio reflections: overhead softbox, vertical cards and a narrow blue bounce.
  float window = windowLight(sky-.61,.28) * .52 + windowLight(R.x-.52+.1*bend,.09)*.48;
  float edge = windowLight(sky+.43,.075) * .65 + windowLight(R.y-.92,.06)*.48;
  float core = .5+.5*sin(8.*sky+R.x*2.+bend);
  float ao = smoothstep(.38,1.18,length(position));
  vec3 deep = vec3(.014,.042,.24);
  vec3 mid = vec3(.055,.268,.98);
  vec3 pale = vec3(.6,.85,1.);
  vec3 c=mix(deep,mid,clamp(.18+.92*shade-.32*core+.16*R.z,0.,1.));
  c=mix(c,pale,pow(shade,3.)*.66+rim*.34+.16*core*core);
  c*=.68+.32*ao;
  c+=vec3(.58,.75,.9)*(window*window+edge*edge*.65);
  float rib = pow(.5+.5*groove,4.)*detail;
  c*=1.-.24*detail*pow(.5-.5*groove,3.);
  c+=vec3(.38,.54,.78)*rib*(.26+.54*shade+.45*window);
  c+=vec3(.48,.62,.8)*pow(.5+.5*cos(line*6.2831853+.96),16.)*detail*(.24+edge);
  c=mix(c,vec3(.78,.94,1.),smoothstep(.984,1.,border)*.86);
  c+=rim*vec3(.24,.38,.52);
  // A travelling highlight sweeps along the boundary in study mode.
  float cycle = mod(shape.x,2.)>.5 ? 12.56637:6.283185;
  float u = uv.x + (uv.y<0.?6.283185:0.);
  float arc = mod(u-shape.z+cycle*2.,cycle);
  if(shape.z>=0. && (uv.y>0.||cycle>7.)){
    c=mix(c,mix(vec3(1.,.38,.035),vec3(1.,1.,.8),smoothstep(.955,1.,arc/cycle)),smoothstep(.92,.975,border));
  }
  gl_FragColor=vec4(c,1.);
}`;

function geometry(gl,columns,rows){
  const vertices=[],triangles=[];
  for(let i=0;i<=columns;i++) for(let j=0;j<=rows;j++){
    vertices.push(Math.PI*2*i/columns, 2*j/rows-1);
    if(i* j>0){
      const p=i*(rows+1)+j,q=p-rows-1;
      triangles.push(q-1,q,p, p,p-1,q-1);
    }
  }
  const buffer=(type,data)=>{
    const obj=gl.createBuffer();
    gl.bindBuffer(type,obj);
    gl.bufferData(type,data,gl.STATIC_DRAW);
    return obj;
  };
  const coords=buffer(gl.ARRAY_BUFFER,new Float32Array(vertices));
  const indices=buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles));
  return {count:triangles.length,coords,indices};
}

export function surface(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl) return null;
  const program=gl.createProgram();
  for (const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    const source=type===gl.VERTEX_SHADER
      ?code.replace('attribute','in').replaceAll('varying','out')
      :code.replaceAll('varying','in').replace('precision highp float;', 'precision highp float; out vec4 color;').replace('gl_FragColor','color');
    gl.shaderSource(shader,'#version 300 es\n'+source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const mesh=geometry(gl,352,20);
  const attr=gl.getAttribLocation(program,'st');
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
  const center=gl.getUniformLocation(program,'center');
  const pose=gl.getUniformLocation(program,'pose'),shape=gl.getUniformLocation(program,'shape');
  return {
    draw({yaw,pitch,phase,turns,trace,scale,cx,cy}){
      const aspect=canvas.width/canvas.height;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(center,cx,cy);
      gl.uniform4f(pose,yaw,pitch,phase,scale);
      gl.uniform3f(shape,turns,aspect,trace);
      gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
    },
    dispose(){
      gl.deleteProgram(program);
      gl.deleteBuffer(mesh.coords);
      gl.deleteBuffer(mesh.indices);
    }
  };
}

// Depth-sort quadrilaterals on devices without WebGL.
export function paper(canvas){
  const ctx=canvas.getContext('2d');
  const {sin,cos,PI}=Math;
  return {
    draw({yaw,pitch,phase,turns,trace,scale,cx,cy}){
      const size=canvas.width*.5;
      const roll=.35+.08*sin(phase);
      const point=(i,j)=>{
        const a=i*PI/60,t=a*turns*.5+phase,v=.54*j/10;
        const r=1+v*cos(t),x=r*cos(a),y=r*sin(a),z=v*sin(t)+.15*sin(a*3+.4);
        const b=x*cos(yaw)-z*sin(yaw),c=x*sin(yaw)+z*cos(yaw);
        const d=y*cos(pitch)-c*sin(pitch),e=y*sin(pitch)+c*cos(pitch);
        const k=size*scale/(1-.095*e);
        return [size-size*scale*cx+k*(b*cos(roll)-d*sin(roll)),canvas.height*.5+size*scale*cy-k*(b*sin(roll)+d*cos(roll)),e];
      };
      const faces=[];
      for(let i=0;i<120;i++) for(let j=-10;j<10;j++){
        const p=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
        faces.push({p,z:p.reduce((n,a)=>n+a[2],0)/4,i,j});
      }
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for(const {p,z,i,j} of faces.sort((a,b)=>a.z-b.z)){
        const lit=46+15*sin(i*PI/30+phase)+12*z+7*cos(j*2);
        ctx.beginPath();
        for(const pt of p)ctx.lineTo(...pt.slice(0,2));
        ctx.closePath();
        ctx.fillStyle=trace>=0&&(j===9||j===-10&&turns%2)?'#ff8533':'hsl(224 92% '+lit+'%)';
        ctx.strokeStyle=ctx.fillStyle;
        ctx.lineWidth=1.3;
        ctx.stroke();ctx.fill();
        ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);ctx.lineTo(p[1][0],p[1][1]);
        ctx.strokeStyle='#d5f5ff77';ctx.lineWidth=.8;ctx.stroke();
      }
    },dispose(){}
  };
}

// Sample the projected outer edges so the framing follows a drag without clipping.
export function fit(state,aspect){
  const {sin,cos,PI,min,max}=Math;
  const {phase,pitch,yaw,turns}=state;
  const roll=.35+.08*sin(phase);
  let left=2,right=-2,top=-2,bottom=2;
  for(let i=0;i<96;i++){
    const a=i*PI/48,t=a*turns*.5+phase;
    for(const v of [-.54,.54]){
      const r=1+v*cos(t),x=r*cos(a),y=r*sin(a),z=v*sin(t)+.15*sin(a*3+.4);
      const b=x*cos(yaw)-z*sin(yaw),c=x*sin(yaw)+z*cos(yaw);
      const d=y*cos(pitch)-c*sin(pitch),e=y*sin(pitch)+c*cos(pitch);
      const u=(b*cos(roll)-d*sin(roll))/(1-.095*e);
      const w=(b*sin(roll)+d*cos(roll))/(1-.095*e);
      left=min(u,left);right=max(u,right);top=max(w,top);bottom=min(w,bottom);
    }
  }
  state.scale=min(.72,1.77/(right-left),1.84/(top-bottom)/aspect);
  state.cx=(left+right)/2;
  state.cy=(top+bottom)/2;
}
