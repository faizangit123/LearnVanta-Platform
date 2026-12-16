import {useEffect,useRef,useState} from 'react';
import {Pause,Play,RotateCcw,Move3D,ScanLine,X} from 'lucide-react';
import {surface,paper,fit} from './ribbon';

export default function Curve({compact=false,onTrace}){
  const holder=useRef(null);
  const [turns,setTurns]=useState(3);
  const [paused,setPaused]=useState(()=>matchMedia('(prefers-reduced-motion:reduce)').matches);
  const [study,setStudy]=useState(false);
  const view=useRef({reset:0});
  useEffect(()=>{
    const host=holder.current;
    const motion=matchMedia('(prefers-reduced-motion:reduce)');
    let frame,renderer,canvas,visible=true,slow=false,stamp=0;
    const state={yaw:-.21,pitch:.87,phase:.64,trace:-1,turns:3};
    let x=state.yaw,y=state.pitch,drag,reset=0,time=0;
    let width=0,height=0;
    const resize=()=>{
      const dpr=Math.min(devicePixelRatio,slow?1:1.8,1400/host.clientWidth);
      width=Math.round(host.clientWidth*dpr);
      height=Math.round(host.clientHeight*dpr);
      draw();
    };
    function draw(){
      if(!width||!height||!visible||document.hidden)return;
      if(width!==canvas.width||height!==canvas.height){
        canvas.width=width;canvas.height=height;
      }
      fit(state,width/height);
      renderer.draw(state);
    }
    function install(fallback){
      renderer?.dispose();
      canvas=document.createElement('canvas');
      if(!fallback)renderer=surface(canvas);
      if(!renderer||fallback){
        canvas=document.createElement('canvas');
        renderer=paper(canvas);slow=true;
      }
      canvas.addEventListener('webglcontextlost',()=>install(true),{once:true});
      host.replaceChildren(canvas);
      host.dataset.renderer=slow?'canvas':'webgl';
      resize();
    }
    function animate(now){
      frame=0;
      if(!visible||document.hidden)return;
      const props=view.current;
      const playing=props.playing&&!drag;
      if(now-stamp<(slow?58:22)){
        frame=requestAnimationFrame(animate);
        return;
      }
      const dt=Math.min(.06,(now-stamp)/1000);
      stamp=now;
      if(reset!==props.reset){
        reset=props.reset;x=-.21;y=.87;time=0;
      }
      if(playing)time+=dt;
      const mix=motion.matches?1:1-Math.exp(-dt*11);
      const yaw=x+.18*Math.sin(time*.39), pitch=y+.055*Math.sin(time*.53);
      state.yaw+=(yaw-state.yaw)*mix;
      state.pitch+=(pitch-state.pitch)*mix;
      state.phase=.64+time*.15;
      state.turns=props.turns;
      state.trace=props.study?time*1.62:-1;
      draw();
      if(playing||Math.abs(yaw-state.yaw)+Math.abs(pitch-state.pitch)>.001)wake();
    }
    function wake(){
      if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(animate);
    }
    view.current.wake=wake;
    install(false);
    const observer=new ResizeObserver(resize);
    observer.observe(host);
    const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();});
    intersection.observe(host);
    const down=e=>{
      if(e.button!==0)return;
      host.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,a:x,b:y};
    };
    const move=e=>{
      if(!drag)return;
      x=drag.a+(e.clientX-drag.x)*.008;
      y=drag.b+(e.clientY-drag.y)*.008;
      wake();
    };
    const end=()=>{drag=null;wake();};
    const keys=e=>{
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();
      x+=e.key==='ArrowLeft'?-.17:e.key==='ArrowRight'?.17:0;
      y+=e.key==='ArrowDown'?.17:e.key==='ArrowUp'?-.17:0;
      wake();
    };
    const change=()=>setPaused(motion.matches);
    motion.addEventListener('change',change);
    document.addEventListener('visibilitychange',wake);
    const listeners={pointerdown:down,pointermove:move,lostpointercapture:end,keydown:keys};
    for(const [type,fn] of Object.entries(listeners))host.addEventListener(type,fn);
    return ()=>{
      for(const [type,fn] of Object.entries(listeners))host.removeEventListener(type,fn);
      observer.disconnect();intersection.disconnect();
      document.removeEventListener('visibilitychange',wake);
      motion.removeEventListener('change',change);
      cancelAnimationFrame(frame);renderer.dispose();host.replaceChildren();
    };
  },[]);
  useEffect(()=>{
    Object.assign(view.current,{turns,study,playing:!paused});
    view.current.wake();
  },[turns,study,paused]);
  return <div className={'ribbon'+(compact?' ribbon-small':'')}>
    <div className="orbit" aria-hidden="true"><i/><i/></div>
    <div ref={holder} tabIndex={0} role="img" aria-label={'3D strip with '+turns+' half-turns. Drag or use arrow keys to rotate.'} className="ribbon-stage"/>
    {!compact&&<button className="trace" aria-expanded={study} onClick={()=>{setStudy(!study);onTrace(!study?turns:null);}}>
      {study?<X/>:<ScanLine/>}{study?'Close':'Trace the edge'}
    </button>}
    {!compact&&!study&&<small className="drag-hint"><Move3D/>Drag to rotate</small>}
    <div className="ribbon-controls">
      <button aria-label={paused?'Play animation':'Pause animation'} onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}</button>
      <label>Half-turns <input type="range" min="0" max="6" value={turns} onChange={e=>{const value=Number(e.target.value);setTurns(value);if(study)onTrace(value);}}/><b>{turns}</b></label>
      <button aria-label="Reset view" onClick={()=>{setTurns(3);if(study)onTrace(3);view.current.reset++;view.current.wake();}}><RotateCcw/></button>
    </div>
  </div>;
}
