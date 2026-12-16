import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,Play,Clock3} from 'lucide-react';
import {MainLayout} from '../components/layout';
import {useWatchHistory} from '../hooks/useWatchHistory';
import {useAuth} from '../context/AuthContext';
import {apiRequest} from '../config/api';
import {guestHistory} from '../services/guestProgress';
import Curve from '../components/Curve';

function Figure({index}) {
  return <svg className="subject-figure" viewBox="0 0 150 130" fill="none" stroke="currentColor" strokeWidth="1.15" aria-hidden="true">
    <g transform="translate(75 65)">
      {Array.from({length:18},(_,i)=>{
        const rotation='rotate('+(i*10)+')';
        if(index===0) return <rect key={i} x="-38" y="-38" width="76" height="76" transform={'rotate('+i*3.2+') scale('+(1-i*.036)+')'}/>;
        if(index===1) return <ellipse key={i} ry="56" rx="21" transform={rotation}/>;
        if(index===2) return <path key={i} d={'M-55 '+(44-i*4.9)+' Q0 '+(-128+i*15)+' 55 '+(44-i*4.9)} transform="rotate(-20)"/>;
        return <ellipse key={i} cy={(i-8)*4.6} rx={20+Math.abs(i-8)*2.9} ry="13" transform="rotate(30)"/>;
      })}
    </g>
  </svg>;
}
export default function Home(){
  const [courses,setCourses]=useState([]);
  const [videos,setVideos]=useState([]);
  const [status,setStatus]=useState('loading');
  const [filter,setFilter]=useState('All');
  const {history}=useWatchHistory();
  const {user}=useAuth();
  useEffect(()=>{
    let active=true;
    Promise.all([apiRequest('/content/subjects/'),apiRequest('/content/videos/?ordering=-published_at')])
      .then(([subjects,lessons])=>{
        if(!active) return;
        setCourses(subjects);setVideos(lessons);setStatus('ready');
      }).catch(()=>{if(active) setStatus('error');});
    return ()=>{active=false;};
  },[]);
  const levels=[...new Map(courses.map(c=>[c.classId,c.class_name])).entries()].sort((a,b)=>a[1].localeCompare(b[1],undefined,{numeric:true}));
  const featured=videos.find(v=>v.id==='vid-math12-2') || videos[0];
  const recent=(user?history:guestHistory()).filter(item=>item.progress>0 && item.progress<100)
    .map(item=>({...videos.find(v=>v.id===item.videoId),...item,id:item.videoId})).filter(item=>item.title);
  function lesson(v){
    return <Link to={'/video/'+v.id} className="lv-row" key={v.id}>
      <div className="lv-thumb"><img src={v.thumbnail||'/placeholder.svg'} alt="" loading="lazy"/>
        {v.progress>0 && <progress max="100" value={v.progress} aria-label="Watched"/>}</div>
      <div><small>{[v.className,v.chapterName].filter(Boolean).join(' · ')}</small><h3>{v.title}</h3></div>
      <span>{v.progress ? v.progress+'% watched':v.duration}</span><ArrowUpRight size={19}/>
    </Link>;
  }
  return <MainLayout><div className="lv-width lv-home">
    <section className="lv-board">
      <div className="lv-lead">
        <p className="lv-label">{featured?.id==='vid-math12-2'?'Class 12   /   Maths   /   Demo lesson':'Featured lesson'}</p>
        <h1>{featured?.id==='vid-math12-2'?<>The essence<br/><em>of calculus</em></>:featured?.title || <>Explore<br/><em>mathematics</em></>}</h1>
        <div className="lv-actions">
          <Link className="ink-btn" to={featured?'/video/'+featured.id:'/videos'}><Play size={15} fill="currentColor"/>{featured?'Watch lesson':'Browse lessons'}</Link>
          {featured && <span><Clock3 size={16}/>{featured.duration}</span>}
        </div>
      </div>
      <Curve/>
    </section>
    {recent.length>0 && <section className="lv-section">
      <div className="lv-heading"><h2>Continue watching</h2>{user?<Link to="/history">History <ArrowRight size={17}/></Link>:<small>On this device</small>}</div>
      {recent.slice(0,3).map(lesson)}
    </section>}
    <section className="lv-section">
      <div className="lv-heading"><h2>Choose your level</h2><Link to="/classes">All levels <ArrowRight size={17}/></Link></div>
      {status==='loading' && <p role="status">Loading subjects…</p>}
      {status==='error' && <button onClick={()=>window.location.reload()}>Couldn’t load lessons. Retry</button>}
      {status==='ready' && courses.length===0 && <p>No subjects published yet.</p>}
      <div className="lv-courses">{courses.map((c,i)=>
        <Link key={c.id} to={'/class/'+c.classId}>
          <div><h3>{c.class_name}</h3><small>{c.chapterCount} {c.chapterCount===1?"chapter":"chapters"} · {c.videoCount} {c.videoCount===1?"lesson":"lessons"}</small><ArrowRight size={22}/></div>
          <Figure index={i}/>
        </Link>
      )}</div>
    </section>
    {videos.length>0 && <section className="lv-section">
      <div className="lv-heading"><h2>Lesson library</h2><Link to="/videos">View all <ArrowRight size={17}/></Link></div>
      <div className="lv-filters">{['All',...levels.map(([,name])=>name)].map(n=><button key={n} aria-pressed={filter===n} onClick={()=>setFilter(n)}>{n}</button>)}</div>
      <div className="lesson-results">{videos.filter(v=>filter==='All'||v.className===filter).slice(0,6).map(lesson)}</div>
    </section>}
  </div></MainLayout>;
}
