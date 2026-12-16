import {useId} from 'react';

// An orthographic stack of sections. Each class has its own cross section.
export default function Solid({index=0}){
  const id=useId().replace(/[^a-zA-Z0-9]/g,'');
  const hue=[223,266,173,22][index%4];
  const tone=(l,s=88)=>'hsl('+hue+' '+s+'% '+l+'%)';
  return <svg viewBox="-80 -80 160 160" aria-hidden="true" className="solid">
    <defs>
      <linearGradient id={id}>
        {[36,62,80,58,48,35,27,52,82].map((light,i)=><stop key={i} offset={i/8} stopColor={tone(light)}/>)}
      </linearGradient>
    </defs>
    <g transform={'rotate('+[-24,28,-25,29][index%4]+')'}>
      {Array.from({length:32},(_,i)=>{
        const t=i/31;
        const y=51-102*t;
        const radius=[
          42, 24+30*Math.pow(2*t-1,2), 56*Math.sqrt(1-Math.pow(t*1.96-.98,2)), 34+18*Math.sin(2*Math.PI*t)
        ][index%4];
        const fill=i===31?tone(77):'url(#'+id+')';
        const common={fill,stroke:tone(92),strokeWidth:.55};
        if(index%4===0)return <rect key={i} {...common} width="84" height="84" x="-42" y="-42" rx="5" transform={'translate(0 '+y+') scale(1 .38) rotate('+t*110+')'}/>;
        return <ellipse key={i} {...common} cy={y} rx={radius} ry={radius*.42}/>;
      })}
    </g>
  </svg>;
}
