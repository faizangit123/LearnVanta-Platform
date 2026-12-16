import {Link,useLocation} from 'react-router-dom';
import {useEffect,useState} from 'react';
import {ArrowRight,Trash2,BookmarkX} from 'lucide-react';
import {MainLayout} from '../components/layout';
import {useWatchHistory} from '../hooks/useWatchHistory';
import {useFavorites} from '../hooks/useFavorites';
import {useAuth} from '../context/AuthContext';
import {apiRequest} from '../config/api';
import {browse} from '../config/catalog';
import LessonCover from '../components/LessonCover';

export default function StudyPage(){
  const {pathname}=useLocation();
  const {user}=useAuth();
  const {history,removeFromHistory,clearHistory,isLoading}=useWatchHistory();
  const {favorites,toggleFavorite,isLoading:waiting}=useFavorites();
  const [catalog,setCatalog]=useState([]);
  const saved=pathname==='/favorites';
  const resume=pathname==='/continue-watching';
  const progress=pathname==='/progress';
  const [confirm,setConfirm]=useState(false);
  const [report,setReport]=useState(null);
  const [error,setError]=useState(false);
  useEffect(()=>{
    if(!progress&&!(user&&resume))return;
    let active=true;
    setError(false);
    apiRequest('/userdata/progress/').then(rows=>{if(active)setReport(rows);})
      .catch(()=>{if(active)setError(true);});
    return ()=>{active=false;};
  },[progress,resume,user]);
  useEffect(()=>{browse(get=>get('videos/'),setCatalog,()=>setCatalog([]));},[]);
  const list=(saved?favorites:(progress||resume&&user)?report||[]:history).map(row=>{
    const video=catalog.find(v=>v.id===row.videoId);
    return video&&{...video,progress:row.progress||0,started:row.currentTime>0||row.progress>0};
  }).filter(v=>v&&(!resume||(v.started&&v.progress<100)));
  const title=saved?'Saved lessons':resume?'Continue watching':progress?'My progress':'Watch history';
  const finished=list.filter(row=>row.progress>=100).length;
  return <MainLayout><section className="lv-width study-page">
    <div className="folio"><p>My study</p><h1>{title}</h1>
      {!user&&<span>Stored only in this browser. <Link to="/login" state={{from:{pathname}}}>Sign in for progress across devices.</Link></span>}
    </div>
    {progress&&report&&<div className="progress-summary"><strong>{finished} of {catalog.length} lessons complete</strong>
      <progress max={catalog.length||1} value={finished} aria-label="Lessons completed"/></div>}
    {!saved&&!resume&&!progress&&!!list.length&&<div className="erase">{confirm?<><span>Remove your watch history?</span><button onClick={()=>{clearHistory();setConfirm(false);}}>Confirm</button><button onClick={()=>setConfirm(false)}>Cancel</button></>:<button onClick={()=>setConfirm(true)}>Clear history</button>}</div>}
    {error?<p role="alert">We couldn't retrieve progress. <button onClick={()=>window.location.reload()}>Retry</button></p>:
      isLoading||waiting||((progress||user&&resume)&&!report)?<p role="status">Loading…</p>:!list.length?<div className="study-empty">
      <h2>{saved?'Save a lesson to find it here.':resume?'No unfinished lessons yet.':'Your lessons will appear here.'}</h2>
      <Link to="/videos" className="ink-btn">Explore lessons <ArrowRight size={17}/></Link>
    </div>:list.map(row=><div key={row.id} className="study-row">
      <Link to={'/video/'+row.id}>
        <div className="lv-thumb"><LessonCover video={row}/></div>
        <div><small>{row.className} · {row.chapterName}</small><h2>{row.title}</h2>
          {!saved&&<progress value={row.progress} max="100" aria-label="Watched"/>}</div>
        <span>{saved?row.duration:row.progress+'%'}</span>
      </Link>
      {!progress&&<button aria-label={'Remove '+row.title} onClick={()=>saved?toggleFavorite(row):removeFromHistory(row.id)}>{saved?<BookmarkX/>:<Trash2/>}</button>}
    </div>)}
  </section></MainLayout>;
}
