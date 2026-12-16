// Cover art is keyed to the exact demo video. Replacements use the teacher's thumbnail.
const topics={
  IWigvJcCAJ0:[225,'y = x²','parabola'],
  Jsiy4TxgIME:[211,'sin θ','wave'],
  WbWlUUkjJVQ:[263,'A ∪ B','union'],
  WHfef_NghN8:[283,'A ∩ B','sets'],
  DAEVTXfRWDA:[247,'A × B','product'],
  WUvTyaaNkzM:[176,'∫ f(x) dx','area'],
  '9vKqVkMQHKk':[193,'dy / dx','slope'],
  zOxaUlRkFG0:[167,'∫ x² dx','sum'],
  kfF40MiS7zA:[202,'lim f(x)','limit'],
  fNk_zzaMoSs:[18,'u + v','vectors'],
  'k7RM-ot2NWY':[346,'au + bv','span'],
  kYB8IZa5AuE:[25,'T(v)','map']
};

function Illustration({type}){
  const ticks=[0,1,2,3,4,5,6,7,8];
  switch(type){
    case 'union':
    case 'sets':
      return <>
        {[-24,24].map(x=><circle key={x} cx={x} r="48" fill="#ffffff" fillOpacity={type==='union'?.4:.1}/>)}
        {type==='sets'&&<path fill="white" d="M0 -41.57A48 48 0 0 1 0 41.57 A48 48 0 0 1 0 -41.57"/>}
      </>;
    case 'product':
      return ticks.map(i=><circle key={i} cx={i%3*36-36} cy={Math.floor(i/3)*36-36} r="6" fill="white"/>);
    case 'vectors':
      return <>
        <path strokeDasharray="4 4" opacity=".7" d="M-52 28L-27 -44L54 -30"/>
        <path d="M-52 28l81 14 -6 -8m6 8 -9 6m9 -6 25 -72 -10 7m10 -7 3 11"/>
        <path stroke="#ffe586" strokeWidth="4" d="M-52 28L54 -30"/>
      </>;
    case 'map':
    case 'span':
      return <g transform={type==='map'?'skewX(-21) rotate(12)':'rotate(-25)'}>
        {ticks.map(i=><path key={i} opacity={i===4?1:.38} d={'M'+(i*13-52)+' -52v104 M-52 '+(i*13-52)+'h104'}/>)}
        <path strokeWidth="4" d="M0 0L39 -39h-10m10 0v10"/>
      </g>;
    default:
      return <>
        <path opacity=".42" strokeWidth="1.3" d="M-70 32H70 M0 -64V60"/>
        {type==='sum'&&ticks.map(i=><path key={i} opacity=".6" fill="#fff4" d={'M'+(i*8-8)+' 32v-'+i*i*1.22+'h8V32'}/>)}
        {['parabola','sum'].includes(type)&&<path d="M-64 -46Q0 110 64 -46"/>}
        {type==='wave'&&<path d="M-75 0C-62 51 -13 51 0 0S62 -51 75 0"/>}
        {type==='area'&&<path fill="#fff4" d="M-60 32Q-6 -110 56 -16V32Z"/>}
        {type==='slope'&&<><path d="M-67 50Q26 50 62 -54"/><path stroke="#ffd987" d="M-32 59.27L65 -18.93"/><circle cx="11.75" cy="24" r="4" fill="white"/></>}
        {type==='limit'&&<><path d="M-64 44L64 -44"/><circle r="7" fill="#163171"/></>}
      </>;
  }
}

export default function LessonCover({video}){
  const topic=topics[video.youtube_id];
  if(!topic)return <img src={video.thumbnail||'/placeholder.svg'} alt="" loading="lazy"/>;
  const [hue,formula,type]=topic;
  return <svg className="lesson-cover" aria-hidden="true" viewBox="0 0 320 180" style={{'--tone':hue}}>
    <text x="21" y="104" fill="white" fontFamily="Newsreader,Georgia,serif" fontSize="34" fontStyle="italic">{formula}</text>
    <g transform="translate(222 84)" strokeWidth="2.4" strokeLinecap="round" stroke="white" fill="none">
      <Illustration type={type}/>
    </g>
  </svg>;
}
