import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,Play} from 'lucide-react';
import LessonCover from '../components/LessonCover';
import {MainLayout} from '../components/layout';
import {useWatchHistory} from '../hooks/useWatchHistory';
import {useAuth} from '../context/AuthContext';
import {apiRequest} from '../config/api';
import {guestHistory} from '../services/guestProgress';
import Curve from '../components/Curve';

import Solid from '../components/Solid';

export default function Home(){
  const [courses,setCourses]=useState([]);
  const [videos,setVideos]=useState([]);
  const [status,setStatus]=useState('loading');
  const [trace,setTrace]=useState(null);
  const odd=trace%2===1;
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
      <div className="lv-thumb"><LessonCover video={v}/>
        {v.progress>0 && <progress max="100" value={v.progress} aria-label="Watched"/>}</div>
      <div><small>{[v.className,v.chapterName].filter(Boolean).join(' · ')}</small><h3>{v.title}</h3></div>
      <span>{v.progress ? v.progress+'% watched':v.duration}</span><ArrowUpRight size={19}/>
    </Link>;
  }
  return <MainLayout><div className="lv-home">
    <section className="studio">
      <div className="lv-width studio-inner">
        <div className="intro">
          <div className="intro-lesson" aria-live="polite">
            <p className="kicker"><i/> {trace===null?'Class 10 to college':'Geometry experiment'}</p>
            <h1 key={trace===null?'intro':odd?'odd':'even'}>{trace===null?<>See maths<br/><em>in motion.</em></>:odd?<>One side,<br/><em>one edge.</em></>:<>Two sides,<br/><em>two edges.</em></>}</h1>
            <p className="subline">{trace===null?'Watch maths lessons, take notes and track your progress from one chapter to the next.':
              odd?'An odd number of half-turns joins opposite corners. Follow the orange line around the whole edge.':
              'An even number of half-turns joins matching corners. Only one of the two edges is orange.'}</p>
          </div>
          <div className="launch">
            <Link className="ink-btn" to="/videos">Explore lessons <ArrowRight size={19}/></Link>
            {featured&&<Link className="demo" to={'/video/'+featured.id}><span><Play size={14} fill="currentColor"/></span>Watch demo</Link>}
          </div>
        </div>
        <Curve onTrace={setTrace}/>
      </div>
    </section>
    <div className="lv-width">
    {recent.length>0 && <section className="lv-section">
      <div className="lv-heading"><h2>Continue watching</h2>{user?<Link to="/history">History <ArrowRight size={17}/></Link>:<small>On this device</small>}</div>
      {recent.slice(0,3).map(lesson)}
    </section>}
    <section className="lv-section">
      <div className="lv-heading"><h2>Choose your <em>level</em></h2><Link to="/classes">All levels <ArrowRight size={17}/></Link></div>
      {status==='loading' && <p role="status">Loading classes…</p>}
      {status==='error' && <button onClick={()=>window.location.reload()}>Couldn’t load lessons. Retry</button>}
      {status==='ready' && courses.length===0 && <p>No classes published yet.</p>}
      <div className="lv-courses">{courses.map((c,i)=>
        <Link key={c.id} to={'/class/'+c.classId}>
          <div><h3>{c.class_name}</h3><small>{c.chapterCount} {c.chapterCount===1?"chapter":"chapters"} · {c.videoCount} {c.videoCount===1?"lesson":"lessons"}</small><ArrowRight size={22}/></div>
          <Solid index={i}/>
        </Link>
      )}</div>
    </section>
    {videos.length>0 && <section className="lv-section">
      <div className="lv-heading"><h2>Lesson library</h2><Link to="/videos">View all <ArrowRight size={17}/></Link></div>
      <div className="lv-filters">{['All',...levels.map(([,name])=>name)].map(n=><button key={n} aria-pressed={filter===n} onClick={()=>setFilter(n)}>{n}</button>)}</div>
      <div className="lesson-results">{videos.filter(v=>filter==='All'||v.className===filter).slice(0,6).map(lesson)}</div>
    </section>}
  </div></div></MainLayout>;
}
