import {useEffect,useState} from 'react';
import {Link,useLocation,useSearchParams} from 'react-router-dom';
import {ArrowRight,ArrowDown,Check} from 'lucide-react';
import {MainLayout} from '../components/layout';
import TopicMap from '../components/TopicMap';
import Practice from '../components/Practice';
import {apiRequest} from '../config/api';
import starter from '../config/starter.json';

export default function Home(){
  const [params,update]=useSearchParams();
  const location=useLocation();
  useEffect(()=>{
    if(location.hash==='#practice'||location.hash==='#chapters'){
      const frame=requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
      return ()=>cancelAnimationFrame(frame);
    }
  },[location]);
  const [data,setData]=useState(starter);
  const [error,setError]=useState(false);
  useEffect(()=>{
    let active=true;
    Promise.all([apiRequest('/content/subjects/'),apiRequest('/content/chapters/')])
      .then(([subjects,chapters])=>{if(active)setData({subjects,chapters});})
      .catch(()=>{if(active)setError(true);});
    return ()=>{active=false;};
  },[]);
  const classes=data.subjects.slice().sort((a,b)=>a.class_name.localeCompare(b.class_name,undefined,{numeric:true}));
  const index=Math.max(0,classes.findIndex(c=>c.classId===params.get('level')));
  const current=classes[index];
  const topics=data.chapters.filter(c=>c.subjectId===current?.id);
  return <MainLayout>
    <section className="atlas">
      <div className="atlas-intro">
        <h1>Explore maths<span>.</span></h1>
        <p>Pick your class and a topic to begin.</p>
        <div className="levels" role="group" aria-label="Choose your class">
          {classes.map((c,i)=><button key={c.id} aria-pressed={index===i}
            onClick={()=>update({level:c.classId},{replace:true})}>{index===i&&<Check size={15}/>}{c.class_name}</button>)}
        </div>
      </div>
      <TopicMap level={index} topics={topics}/>
      <a className="skip-map" href="#chapters"><ArrowDown size={15}/> All chapters</a>
    </section>
    <div className="lv-width course-work" id="chapters">
      <section className="topic-index">
        <h2>{current?.class_name} chapters</h2>
        {error&&<p role="alert">Showing sample chapters. <button onClick={()=>window.location.reload()}>Retry</button></p>}
        {topics.map((c,i)=><Link key={c.id} to={'/chapter/'+c.id}>
          <small>{String(i+1).padStart(2,'0')}</small><span>{c.name}</span><ArrowRight size={20}/>
        </Link>)}
        {!topics.length&&<p>New chapters will appear here.</p>}
        <Link to="/classes" className="index-link">Browse all classes <ArrowRight size={16}/></Link>
      </section>
      {current&&<Practice key={current.classId} course={current.classId}/>}
    </div>
  </MainLayout>;
}
