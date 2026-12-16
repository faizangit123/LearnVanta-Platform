import {useEffect,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {Bookmark,Search,X} from 'lucide-react';
import LessonCover from '../components/LessonCover';
import {MainLayout} from '../components/layout';
import {useAuth} from '../context/AuthContext';
import {useAuthPrompt} from '../context/AuthPromptContext';
import {useWatchHistory} from '../hooks/useWatchHistory';
import {useFavorites} from '../hooks/useFavorites';
import {guestHistory} from '../services/guestProgress';
import {apiRequest} from '../config/api';

function seconds(video){
  return video.duration.split(':').reduce((t,n)=>60*t+Number(n),0);
}

export default function VideosPage(){
  const [params,update]=useSearchParams();
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  const {user}=useAuth();
  const {showLoginPrompt}=useAuthPrompt();
  const {history}=useWatchHistory();
  const {toggleFavorite,isFavorite}=useFavorites();
  const positions=new Map((user?history:guestHistory()).map(h=>[h.videoId,h.progress]));
  const query=params.get('q')||'';
  const level=params.get('class')||'';
  const status=params.get('progress')||'';
  const order=params.get('order')||'';
  const duration=params.get('length')||'';
  function change(key,value){
    const next=new URLSearchParams(params);
    if(value) next.set(key,value);else next.delete(key);
    update(next,{replace:true});
  }
  useEffect(()=>{
    let active=true;
    Promise.all([apiRequest('/content/videos/'),apiRequest('/content/classes/')])
      .then(([videos,classes])=>{if(active)setData({videos,classes});})
      .catch(()=>{if(active)setError('The lesson library is unavailable.');});
    return ()=>{active=false;};
  },[]);
  const rows=(data?.videos||[]).filter(v=>{
    const time=seconds(v);
    const watched=positions.get(v.id)||0;
    const terms=[v.title,v.chapterName,v.className,v.description,...(v.tags||[])].join(' ').toLowerCase();
    return (!level||level===v.classId)
      && (!status||(status==='new'?watched===0:status==='started'?watched>0&&watched<100:watched===100))
      && (!duration||(duration==='short'?time<600:duration==='medium'?time>=600&&time<1200:time>=1200))
      && query.trim().toLowerCase().split(/\s+/).every(word=>terms.includes(word));
  });
  if(order==='title') rows.sort((a,b)=>a.title.localeCompare(b.title));
  if(order==='short') rows.sort((a,b)=>seconds(a)-seconds(b));
  if(order==='long') rows.sort((a,b)=>seconds(b)-seconds(a));
  if(order==='views') rows.sort((a,b)=>b.views-a.views);
  return <MainLayout><div className="lv-width lesson-index">
    <div className="syllabus-title"><h1>Lesson <em>library</em></h1><p>{data && rows.length+' of '+data.videos.length+' lessons'}</p></div>
    <div className="lv-query">
      <label><Search size={20}/><input type="search" placeholder="Search by topic or chapter" value={query} onChange={e=>change('q',e.target.value)} aria-label="Find a lesson"/></label>
      <select aria-label="Level" value={level} onChange={e=>change('class',e.target.value)}><option value="">All levels</option>
        {data?.classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <select aria-label="Duration" value={duration} onChange={e=>change('length',e.target.value)}><option value="">Any duration</option>
        <option value="short">Under 10 min</option><option value="medium">10–20 min</option><option value="long">20 min or more</option></select>
      <select aria-label="Progress" value={status} onChange={e=>change('progress',e.target.value)}><option value="">All progress</option>
        <option value="new">Unwatched</option><option value="started">In progress</option><option value="done">Finished</option></select>
      <select aria-label="Order" value={order} onChange={e=>change('order',e.target.value)}><option value="">Newest first</option>
        <option value="short">Shortest first</option><option value="long">Longest first</option><option value="views">Most viewed</option><option value="title">Title A–Z</option></select>
    </div>
    {!!params.size && <button className="clear-query" onClick={()=>update({})}><X size={16}/>Clear filters</button>}
    {!data?<p role="status">{error||'Loading lessons…'}</p>:!rows.length?<p>No matching lessons. Try another topic or level.</p>:
    <div className="lv-grid">{rows.map(v=><article key={v.id}>
      <Link to={'/video/'+v.id}>
        <div className="lv-thumb"><LessonCover video={v}/><span>{v.duration}</span>
          {!!positions.get(v.id)&&<progress value={positions.get(v.id)} max="100" aria-label="Lesson progress"/>}</div>
        <small>{v.className} · {v.chapterName}</small><h2>{v.title}</h2>
      </Link>
      <button aria-label={(isFavorite(v.id)?'Unsave ':'Save ')+v.title} aria-pressed={isFavorite(v.id)}
        onClick={()=>user?toggleFavorite(v):showLoginPrompt('favorites')}><Bookmark size={17} fill={isFavorite(v.id)?'currentColor':'none'}/></button>
    </article>)}</div>}
  </div></MainLayout>;
}
