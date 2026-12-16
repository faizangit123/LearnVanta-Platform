import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {ArrowUpRight,Check,RotateCcw} from 'lucide-react';
import {MainLayout} from '../components/layout';
import Practice from '../components/Practice';
import starter from '../config/starter.json';

const tools=[
  ['Quadratic roots','Move the curve up and down. Where does it cross the x-axis?','Vertical shift',-3,3,-1],
  ['Functions','Change the slope. Which point stays fixed?','Slope',-3,3,1],
  ['Tangent line','Slide the point along the curve. Watch the slope change sign.','Point x',-2,2,1],
  ['Linear transformations','Shear a unit square. Does the enclosed area change?','Shear factor',-2,2,1]
];
const fmt=n=>String(Number(n.toFixed(2))).replace('-','−');
function Workbench({index}){
  const [title,task,label,min,max,initial]=tools[index];
  const [a,set]=useState(initial);
  const eq=['y = x² '+(a<0?'−':'+')+' '+fmt(Math.abs(a)),'y = '+fmt(a)+'x + 1','y = x² / 2','(x, y) → (x '+(a<0?'−':'+')+' '+fmt(Math.abs(a))+'y, y)'][index];
  const result=[a<0?'Roots at ±'+fmt(Math.sqrt(-a)):a===0?'One repeated root at 0':'No real roots','Fixed point (0, 1)','Slope = '+fmt(a),'Area = 1 unit²'][index];
  return <section className="workbench">
    <div><h2>{title}</h2><button aria-label="Reset graph" onClick={()=>set(initial)}><RotateCcw size={18}/></button></div>
    <p>{task}</p>
    <svg viewBox="-4.9 -3.25 9.8 6" role="img" aria-label={eq+'. '+result}>
      <g transform="scale(1,-1)" stroke="currentColor" fill="none" strokeWidth=".018">
        {Array.from({length:19},(_,i)=><path key={i} opacity={i===9?.55:.1} d={'M'+(i-9)/2+' -3V3 M-5 '+(i-9)/2+'H5'}/>)}
        <g stroke="var(--signal)" strokeWidth=".067" strokeLinejoin="round">
          {index===0&&<><path d={'M-3 '+(9+a)+' Q0 '+(a-9)+' 3 '+(9+a)}/>{a<=0&&[-1,1].map(sign=><circle key={sign} r=".12" cx={sign*Math.sqrt(-a)} fill="white"/>)}</>}
          {index===1&&<><path d={'M-5 '+(1-5*a)+'L5 '+(1+5*a)}/><circle cy="1" r=".12" fill="white"/></>}
          {index===2&&<><path d="M-4 8 Q0 -8 4 8" stroke="currentColor"/><path d={'M-5 '+(-5*a-a*a/2)+'L5 '+(5*a-a*a/2)}/><circle r=".12" cx={a} cy={a*a/2} fill="white"/></>}
          {index===3&&<g transform="scale(1.5)"><rect width="1" height="1" stroke="currentColor" strokeDasharray=".07 .06" strokeWidth=".025"/><path d={'M0 0 H1 L'+(1+a)+' 1 H'+a+'Z'} fill="#f4512533"/></g>}
        </g>
      </g>
      <g fontSize=".28" fill="currentColor">
        <text x="4.34" y="-.16">x</text><text x=".13" y="-2.77">y</text>
        {[-2,-1,1,2].map(n=><text key={n} textAnchor="middle" x={n*(index===3?1.5:1)} y=".36">{n}</text>)}
        <text x="-.22" y={index===3?-1.4:-.96}>1</text>
      </g>
    </svg>
    <div className="readout"><b>{eq}</b><span aria-live="polite">{result}</span></div>
    <label>{label}<b>{fmt(a)}</b><input type="range" min={min} max={max} step=".1" value={a} onChange={e=>set(+e.target.value)}/></label>
  </section>;
}
export default function PracticePage(){
  const [params,update]=useSearchParams();
  const levels=starter.classes;
  const index=Math.max(0,levels.findIndex(c=>c.id===params.get('level')));
  const course=levels[index];
  return <MainLayout><div className="lv-width lab">
    <div className="lab-head"><h1>Practice<span>.</span></h1>
      <div className="levels" aria-label="Choose your class" role="group">{levels.map((c,i)=><button key={c.id} aria-pressed={i===index} onClick={()=>update({level:c.id},{replace:true})}>{i===index&&<Check size={15}/>}{c.name}</button>)}</div>
    </div>
    <div className="lab-grid"><div><Practice full course={course.id} key={course.id}/>
      <Link className="set-link" to={'/class/'+course.id}>Review {course.name} chapters <ArrowUpRight size={17}/></Link></div>
      <Workbench key={index} index={index}/>
    </div>
  </div></MainLayout>;
}
