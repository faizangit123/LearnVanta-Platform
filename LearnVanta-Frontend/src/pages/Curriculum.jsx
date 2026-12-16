import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {ArrowUpRight,ChevronRight} from 'lucide-react';
import SectionModel from '../components/SectionModel';
import LessonCover from '../components/LessonCover';
import {MainLayout} from '../components/layout';
import {browse} from '../config/catalog';
import {apiRequest} from '../config/api';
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
    const load=get=>{
    const byClass=async()=>{
      const [level,subjects]=await Promise.all([get('classes/'+classId+'/'),get('subjects/'+classId+'/')]);
      const [chapters,videos]=await Promise.all([
        Promise.all(subjects.map(s=>get('chapters/?subject='+s.id))),get('videos/')
      ]);
      return [level,chapters.flat().map(c=>({...c,preview:videos.filter(v=>v.chapterId===c.id).map(v=>v.title).join('  ·  ')}))];
    };
    return chapterId ? Promise.all([get('chapters/detail/'+chapterId+'/'),get('videos/chapter/'+chapterId+'/')])
      :subjectId ? Promise.all([get('subjects/detail/'+subjectId+'/'),get('chapters/?subject='+subjectId)])
      :classId ? byClass()
      :Promise.all([get('classes/'),get('subjects/'),get('chapters/')]).then(([levels,subjects,chapters])=>[null,levels.map(level=>{
        const ids=subjects.filter(s=>s.classId===level.id).map(s=>s.id);
        return {...level,topics:chapters.filter(c=>ids.includes(c.subjectId))};
      })]);
    };
    browse(load,([item,rows])=>{if(active)setData({item,rows});},()=>{if(active)setError('We couldn’t open this collection.');});
    if(chapterId) apiRequest('/resources/chapters/'+chapterId+'/')
      .then(rows=>{if(active)setResources(rows.map(row=>({...row,url:row.file_url})));}).catch(()=>{});
    return ()=>{active=false;};
  },[classId,subjectId,chapterId]);

  const {item,rows=[]}=data||{};
  const parent=chapterId?item?.subject:item;
  const grade=parent?.class_ref;
  const type=chapterId?'video':subjectId||classId?'chapter':'class';
  const course=classId||grade?.id||parent?.classId;
  return <MainLayout><div className="lv-width syllabus">
    {type!=="class"&&<nav aria-label="Breadcrumb"><Link to="/">Explore</Link>
      {item&&<><ChevronRight/><Link to="/classes">Classes</Link></>}
      {grade?.name&&<><ChevronRight/><Link to={'/class/'+grade.id}>{grade.name}</Link></>}
    </nav>}
    {error?<p role="alert">{error} <button onClick={()=>window.location.reload()}>Retry</button></p>:
      !data?<p role="status">Loading…</p>:<>
        <div className={"folio "+(classId?"level-cover":"")}>
          <p>{item?label(rows.length,chapterId?'lesson':'chapter'):'Mathematics'}</p>
          <h1>{item?.name||'Classes'}</h1>
          {!item&&<span>Choose a level to see its chapters and lessons.</span>}
          {course&&<Link className="set-link" to={'/practice?level='+course}>Practise {grade?.name||item?.name} <ArrowUpRight size={17}/></Link>}
          {course&&<SectionModel course={course}/>}
        </div>
        {type==='class'?<div className="syllabus-list class-grid">
          {rows.map(row=><Link className="class-card" key={row.id} to={'/class/'+row.id}>
            <small>{label(row.topics.length,'chapter')} · {label(row.topics.reduce((n,c)=>n+c.videoCount,0),'lesson')}</small>
            <h2>{row.name}</h2>
            <p>{row.topics.map(c=>c.name).join(' · ')}</p>
            <span>Open class <ArrowUpRight size={18}/></span>
            <SectionModel course={row.id}/>
          </Link>)}
        </div>:<div className="syllabus-list detail-list">
          {rows.map((row,i)=><Link className="lv-row" key={row.id} to={'/'+type+'/'+row.id}>
            {chapterId?<div className="lv-thumb"><LessonCover video={row}/></div>:<b>{String(i+1).padStart(2,'0')}</b>}
            <div><h3>{row.name||row.title}</h3>{row.preview&&<p>{row.preview}</p>}
              <small>{chapterId?row.duration:subjectId||classId?label(row.videoCount,'lesson'):'View chapters'}</small></div>
            <ArrowUpRight/>
          </Link>)}
        </div>}
        <VideoResources resources={resources}/>
      </>}
  </div></MainLayout>;
}
