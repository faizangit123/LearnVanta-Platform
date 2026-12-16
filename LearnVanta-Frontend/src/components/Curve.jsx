import {useEffect,useRef,useState} from 'react';
import {Pause,Play,RotateCcw} from 'lucide-react';

const TAU = Math.PI * 2;
// A toroidal surface with a travelling harmonic along its centre line.
// Draw successive cross sections in depth order, using their inclinations for colour.
function paint(ctx,phase,turn,frequency) {
  const rings=[];
  const {sin,cos}=Math;
  const lean=.74+.14*cos(phase*.44);
  const count=ctx.canvas.width<680?124:184;
  for(let j=0;j<count;j++){
    const u=TAU*j/count;
    const h=frequency*u+phase;
    const R=143+22*cos(h);
    const r=51+14*sin(h+.65);
    const cx=R*cos(u+turn), cy=R*sin(u+turn), cz=70*sin(h);
    const z=cy*sin(lean)+cz*cos(lean);
    const scale=1.1*900/(900-z);
    const y=cy*cos(lean)-cz*sin(lean);
    const a=Math.atan2(y,cx);
    const shine=(cos(h+u+.7)+1)/2;
    rings.push({x:cx*scale,y:y*scale,z,r:r*scale,angle:a+.45*cos(h),shine});
  }
  ctx.clearRect(0,0,680,420);
  ctx.save();
  ctx.translate(340,196);
  ctx.scale(1.02,.83);
  ctx.rotate(-.22);
  for(const m of rings.sort((l,r)=>l.z-r.z)){
    const k=Math.min(1,Math.max(0,.5+m.z/390));
    ctx.beginPath();
    ctx.ellipse(m.x,m.y,m.r,m.r*.68,m.angle,0,TAU);
    ctx.fillStyle='rgba(5,34,31,.20)';
    ctx.fill();
    ctx.lineWidth=.75+1.05*k;
    ctx.strokeStyle='hsla('+(32+13*m.shine)+',83%,'+(51+26*m.shine+12*k)+'%,'+(.46+.5*k)+')';
    ctx.stroke();
  }
  ctx.restore();
}

export default function Curve(){
  const ref=useRef(null);
  const phase=useRef(1);
  const turn=useRef(.15);
  const drag=useRef(null);
  const [moving,setMoving]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [frequency,setFrequency]=useState(3);
  useEffect(()=>{
    const canvas=ref.current;
    const ctx=canvas.getContext('2d');
    let frame,last=0,visible=true;
    const draw=now=>{
      if(moving && !drag.current) phase.current+=Math.min(50,now-last)*.00036;
      last=now;
      paint(ctx,phase.current,turn.current,frequency);
    };
    const step=now=>{
      if(!visible) return;
      if(now-last>32) draw(now);
      frame=requestAnimationFrame(step);
    };
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      cancelAnimationFrame(frame);
      if(visible && moving) frame=requestAnimationFrame(step);
    });
    observer.observe(canvas);
    const resize=new ResizeObserver(()=>{
      const ratio=Math.min(2,devicePixelRatio)*canvas.clientWidth/680;
      canvas.width=Math.round(680*ratio);canvas.height=Math.round(420*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      draw(performance.now());
    });
    resize.observe(canvas);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();};
  },[frequency,moving]);
  const render=()=>paint(ref.current.getContext('2d'),phase.current,turn.current,frequency);
  return <div className="experiment">
    <canvas ref={ref} width="680" height="420" role="img" aria-label="Rotating mathematical surface. Drag to turn it or change the number of waves below."
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,t:turn.current};}}
      onPointerMove={e=>{if(drag.current){turn.current=drag.current.t+(e.clientX-drag.current.x)*.012;render();}}}
      onLostPointerCapture={()=>{drag.current=null;}}/>
    <div className="experiment-controls">
      <button aria-label={moving?'Pause animation':'Play animation'} onClick={()=>setMoving(!moving)}>{moving?<Pause/>:<Play/>}</button>
      <label>Waves <input aria-label="Number of waves" type="range" min="1" max="6" value={frequency} onChange={e=>setFrequency(+e.target.value)}/>{frequency}</label>
      <button aria-label="Reset surface" onClick={()=>{phase.current=1;turn.current=.15;setFrequency(3);render();}}><RotateCcw/></button>
    </div>
  </div>;
}
