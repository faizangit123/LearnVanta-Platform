import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {ArrowUpRight,ChevronRight} from 'lucide-react';
import LessonCover from '../components/LessonCover';
import {MainLayout} from '../components/layout';
import {apiRequest} from '../config/api';
import Solid from '../components/Solid';
import VideoResources from '../components/VideoResources';

const label=(n,word)=>n+' '+word+(n===1?'':word==='class'?'es':'s');
export default function Curriculum(){
  const {classId,subjectId,chapterId}=useParams();
  const [data,setData]=useState(null);
  const [resources,setResources]=useState([]);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    setError('');setResources([]);setData(null);
    const get=path=>apiRequest('/content/'+path);
    const byClass=async()=>{
      const [level,subjects]=await Promise.all([get('classes/'+classId+'/'),get('subjects/'+classId+'/')]);
      const [chapters,videos]=await Promise.all([
        Promise.all(subjects.map(s=>get('chapters/?subject='+s.id))),get('videos/')
      ]);
      return [level,chapters.flat().map(c=>({...c,preview:videos.filter(v=>v.chapterId===c.id).map(v=>v.title).join('  ·  ')}))];
    };
    const task=chapterId ? Promise.all([get('chapters/detail/'+chapterId+'/'),get('videos/chapter/'+chapterId+'/')])
      :subjectId ? Promise.all([get('subjects/detail/'+subjectId+'/'),get('chapters/?subject='+subjectId)])
      :classId ? byClass()
      :Promise.all([null,get('classes/')]);
    task.then(([item,rows])=>{if(active)setData({item,rows});})
      .catch(()=>{if(active)setError('We couldn’t open this collection.');});
    if(chapterId) apiRequest('/resources/chapters/'+chapterId+'/')
      .then(rows=>{if(active)setResources(rows.map(row=>({...row,url:row.file_url})));}).catch(()=>{});
    return ()=>{active=false;};
  },[classId,subjectId,chapterId]);

  const {item,rows=[]}=data||{};
  const parent=chapterId?item?.subject:item;
  const grade=parent?.class_ref;
  const type=chapterId?'video':subjectId||classId?'chapter':'class';
  return <MainLayout><div className="lv-width syllabus">
    <nav aria-label="Breadcrumb"><Link to="/">Overview</Link>
      {item&&<><ChevronRight/><Link to="/classes">Classes</Link></>}
      {grade?.name&&<><ChevronRight/><Link to={'/class/'+grade.id}>{grade.name}</Link></>}
    </nav>
    {error?<p role="alert">{error} <button onClick={()=>window.location.reload()}>Retry</button></p>:
      !data?<p role="status">Loading…</p>:<>
        <div className="syllabus-title syllabus-banner">
          <Solid index={Math.max(0,['class-10','class-11','class-12','class-college'].indexOf(classId||grade?.id))}/>
          <h1>{item?.name||'Classes'}</h1>
          <p>{label(rows.length,type==='video'?'lesson':type==='class'?'class':type)}</p>
        </div>
        <div className="syllabus-list">
          {rows.map((row,i)=><Link className="lv-row" key={row.id} to={'/'+type+'/'+row.id}>
            {chapterId?<div className="lv-thumb"><LessonCover video={row}/></div>:<b>{String(i+1).padStart(2,'0')}</b>}
            <div><h3>{row.name||row.title}</h3>{row.preview&&<p>{row.preview}</p>}
              <small>{chapterId?row.duration:subjectId||classId?label(row.videoCount,'lesson'):'View chapters'}</small></div>
            <ArrowUpRight/>
          </Link>)}
        </div>
        <VideoResources resources={resources}/>
      </>}
  </div></MainLayout>;
}
