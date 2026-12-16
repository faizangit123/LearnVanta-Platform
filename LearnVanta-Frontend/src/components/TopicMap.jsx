import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight,Pause,Play,RotateCcw} from 'lucide-react';
import {projector} from './height';
import {useTheme} from '../context/ThemeContext';

// Project the same surface on machines with no 3D context.
function fallback(canvas){
  const ctx=canvas.getContext('2d');
  return {
    resize(w,h){
      const scale=Math.min(1.5,devicePixelRatio);
      canvas.width=w*scale;canvas.height=h*scale;ctx.setTransform(scale,0,0,scale,0,0);
    },
    draw(state){
      const {w,h,night,section}=state;
      const project=projector(state);
      ctx.clearRect(0,0,w,h);
      ctx.strokeStyle=night?'#b2c5d599':'#42495294';
      const band=Math.round(section*6);
      for(let i=-24;i<=24;i++){
        const z=i/6;
        ctx.globalAlpha=Math.min(1,(24-Math.abs(i))/5);
        const row=Array.from({length:101},(_,k)=>project(k*.14-7,z));
        ctx.beginPath();
        row.forEach(p=>ctx.lineTo(...p));
        ctx.lineTo(row[100][0],h*2);ctx.lineTo(row[0][0],h*2);
        ctx.fillStyle=night?'#263038':'#e6e9ea';ctx.fill();
        ctx.beginPath();row.forEach(p=>ctx.lineTo(...p));ctx.lineWidth=.8;ctx.stroke();
        for(let k=0;k<=100;k++){
          ctx.beginPath();ctx.moveTo(...row[k]);ctx.lineTo(...project(k*.14-7,z+1/6));ctx.stroke();
        }
        if(i===band){
          ctx.save();ctx.strokeStyle='#ff501a';ctx.lineWidth=3;
          ctx.beginPath();row.forEach(p=>ctx.lineTo(...p));ctx.stroke();ctx.restore();
        }
      }
      ctx.globalAlpha=1;
      return project;
    },
    dispose(){}
  };
}

export default function TopicMap({topics,level}){
  const holder=useRef(null),pins=useRef(null),engine=useRef({level});
  const {theme}=useTheme();
  const [paused,pause]=useState(()=>matchMedia('(prefers-reduced-motion:reduce)').matches);
  useEffect(()=>{
    const host=holder.current,labels=pins.current;
    const media=matchMedia('(prefers-reduced-motion:reduce)');
    let w,h,angle=0,direction=0,grab,time=0,position=engine.current.level;
    let visible=true,frame=0,previous=0,disposed=false,renderer,slow=true;
    const wake=()=>{
      if(!disposed&&!frame&&visible&&!document.hidden)frame=requestAnimationFrame(render);
    };
    const reset=()=>{time=0;direction=0;wake();};
    Object.assign(engine.current,{wake,reset});
    function resize(){
      w=host.clientWidth;h=host.clientHeight;
      if(w&&h)renderer?.resize(w,h);
      wake();
    }
    function render(now){
      frame=0;
      if(!w||!h||!visible||document.hidden||!renderer)return;
      if(now-previous<(slow?60:31)){wake();return;}
      const delta=Math.min(.06,(now-previous)*.001);
      previous=now;
      const controls=engine.current;
      const play=!controls.paused&&!grab&&!labels.matches(':hover, :focus-within');
      const smooth=media.matches?1:1-Math.exp(-delta*7.5);
      if(play)time+=delta;
      angle+=(direction-angle)*smooth;
      position+=(controls.level-position)*smooth;
      if(Math.abs(position-controls.level)<.001)position=controls.level;
      const section=.36*Math.sin(.49*time);
      const span=5.5;
      const vertical=w<650?3.4:2.96;
      const project=renderer.draw({level:position,time,night:controls.night,section,angle,w,h,span,vertical});
      const count=labels.children.length;
      Array.from(labels.children).forEach((pin,i)=>{
        const u=count===1?0:(i/(count-1)-.5)*(count===3?6.9:5.1);
        const [left,top]=project(u,section);
        pin.style.transform='translate3d('+left+'px,'+top+'px,0)';
      });
      if(play||Math.abs(direction-angle)>.0005||position!==controls.level)wake();
    }
    function install(next,canvas,limited){
      renderer?.dispose();
      renderer=next;slow=limited;
      canvas.addEventListener('webglcontextlost',installFallback,{once:true});
      host.replaceChildren(canvas);host.dataset.graphics=slow?'canvas':'webgl';
      resize();
    }
    function installFallback(){
      if(disposed)return;
      const canvas=document.createElement('canvas');
      install(fallback(canvas),canvas,true);
    }
    installFallback();
    import('./graph').then(({graph})=>{
      if(disposed)return;
      const canvas=document.createElement('canvas');
      const model=graph(canvas);
      if(model)install(model,canvas,false);
    }).catch(installFallback);
    const size=new ResizeObserver(resize);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();});
    size.observe(host);observer.observe(host);
    labels.addEventListener('pointerleave',wake);
    labels.addEventListener('focusout',wake);
    const change=()=>pause(media.matches);
    media.addEventListener('change',change);
    document.addEventListener('visibilitychange',wake);
    const turn=value=>{direction=Math.max(-.38,Math.min(.38,value));wake();};
    const events={
      pointerdown(e){if(e.button===0){host.setPointerCapture(e.pointerId);grab={start:e.clientX,angle:direction};}},
      pointermove(e){if(grab)turn(grab.angle+(e.clientX-grab.start)/w*1.7);},
      lostpointercapture(){grab=null;wake();},
      keydown(e){
        if(e.key==='Home')reset();
        else if(['ArrowLeft','ArrowRight'].includes(e.key))turn(direction+(e.key==='ArrowLeft'?-.12:.12));
        else return;
        e.preventDefault();
      }
    };
    for(const [key,fn] of Object.entries(events))host.addEventListener(key,fn);
    return ()=>{
      disposed=true;cancelAnimationFrame(frame);
      size.disconnect();observer.disconnect();
      labels.removeEventListener('pointerleave',wake);
      labels.removeEventListener('focusout',wake);
      media.removeEventListener('change',change);
      document.removeEventListener('visibilitychange',wake);
      for(const [key,fn] of Object.entries(events))host.removeEventListener(key,fn);
      renderer?.dispose();host.replaceChildren();
    };
  },[]);
  useEffect(()=>{
    Object.assign(engine.current,{level,night:theme==='dark',paused});
    engine.current.wake();
  },[level,theme,paused,topics]);
  return <div className="plot">
    <div ref={holder} className="plot-canvas" tabIndex={0} role="img" aria-label="3D topic map. Drag horizontally or use left and right arrows to turn. Home resets the view."/>
    <nav className="pins" aria-label="Chapter links" ref={pins}>
      {topics.slice(0,3).map(c=><Link key={c.id} to={'/chapter/'+c.id}><span>{c.name}<ArrowUpRight size={16}/></span></Link>)}
    </nav>
    <div className="plot-tools">
      <span>Drag to rotate</span>
      <button aria-label="Reset view" title="Reset view" onClick={()=>engine.current.reset()}><RotateCcw/></button>
      <button aria-label={paused?'Play animation':'Pause animation'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>
    </div>
  </div>;
}
