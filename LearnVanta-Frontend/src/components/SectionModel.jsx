import {useEffect,useRef} from 'react';

const {sin,cos,PI}=Math;
const shapes=[
  (u,v)=>[u,v,1.25*u*u-.62+.15*v],
  (u,v)=>[u,v,.55*sin(3*u+1.7*v)],
  (u,v)=>[u,v,.83*(u*u-v*v)],
  (u,v)=>[u+.36*v,v,.58*u*v+.32*v]
];
const hues=[14,212,166,259];

// Draw ordered cross-sections of an analytic surface, with the nearest slice last.
// Angles are restricted so sections retain their depth order without a GPU context.
function draw(canvas,index,turn){
  const c=canvas.getContext('2d');
  c.clearRect(0,0,600,480);
  const t=PI*(.18+turn*.095);
  const surface=shapes[index];
  function point(u,v){
    const [x,y,z]=surface(u,v);
    const depth=x*sin(t)+y*cos(t);
    const k=140/(1-depth*.085);
    return [300+k*(x*cos(t)-y*sin(t)),240+k*(depth*.49-z*.87)];
  }
  const rows=42,cols=56;
  const line=v=>Array.from({length:cols+1},(_,i)=>point(i*2/cols-1,v));
  let back=line(-1);
  c.lineJoin='round';
  for(let j=1;j<=rows;j++){
    const v=j*2/rows-1;
    const front=line(v);
    const fill=c.createLinearGradient(85,0,510,0);
    const h=hues[index];
    const l=48+8*v;
    for(const [p,light] of [[0,l-20],[.24,l],[.53,l+26],[.82,l],[1,l-16]]){
      fill.addColorStop(p,'hsl('+h+' '+(index===0?90:60)+'% '+light+'%)');
    }
    c.fillStyle=fill;
    c.beginPath();
    back.forEach(p=>c.lineTo(...p));
    for(let i=cols;i>=0;i--)c.lineTo(...front[i]);
    c.closePath();c.fill();c.strokeStyle=fill;c.lineWidth=1.1;c.stroke();
    c.beginPath();front.forEach(p=>c.lineTo(...p));
    c.strokeStyle=j===rows?'#161522':'#14112290';c.lineWidth=j===rows?3:1.35;c.stroke();
    c.beginPath();
    for(let i=0;i<=cols;i+=2){c.moveTo(...back[i]);c.lineTo(...front[i]);}
    c.strokeStyle='#ffffff90';c.lineWidth=1.3;c.stroke();
    back=front;
  }
}
export default function SectionModel({course}){
  const node=useRef(null);
  const index=Math.max(0,['class-10','class-11','class-12','class-college'].indexOf(course));
  useEffect(()=>{
    const canvas=node.current,host=canvas.parentNode;
    draw(canvas,index,0);
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    let frame=0,angle=0,goal=0;
    function paint(){
      frame=0;
      angle+=(goal-angle)*.21;
      draw(canvas,index,angle);
      if(Math.abs(goal-angle)>.01)frame=requestAnimationFrame(paint);
    }
    const move=e=>{
      const box=host.getBoundingClientRect();
      goal=e.type==='pointerleave'?0:2*(e.clientX-box.left)/box.width-1;
      if(!frame)frame=requestAnimationFrame(paint);
    };
    host.addEventListener('pointermove',move);
    host.addEventListener('pointerleave',move);
    return ()=>{cancelAnimationFrame(frame);host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',move);};
  },[index]);
  return <canvas className="section-model" width="600" height="480" ref={node} aria-hidden="true"/>;
}
