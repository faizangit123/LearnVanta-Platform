import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Play, Clock3, Telescope } from "lucide-react";
import { MainLayout } from "../components/layout/index.js";
import Orbit from "../components/Orbit";
import { useWatchHistory } from "../hooks/useWatchHistory.js";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../config/api";

function LessonList({items}) {
  return <div className="lesson-shelf">
    {items.map(item => (
      <Link key={item.videoId ?? item.id} to={'/video/' + (item.videoId ?? item.id)} className="library-lesson">
        <div className="lesson-cover">
          <img loading="lazy" src={item.thumbnail || '/placeholder.svg'} alt="" />
          {item.duration && <span>{item.duration}</span>}
          {item.progress > 0 && <progress aria-label="Watched" value={item.progress} max="100"/>}
        </div>
        <div className="lesson-caption">
          <small>{[item.className, item.subjectName || item.chapterName].filter(Boolean).join(' · ')}</small>
          <h3>{item.title}</h3>
        </div>
      </Link>
    ))}
  </div>;
}

function Home() {
  const [classes, setClasses] = useState([]);
  const [videos, setVideos] = useState([]);
  const [filter, setFilter] = useState('All');
  const [status, setStatus] = useState('loading');
  const { history } = useWatchHistory();
  const { isAuthenticated } = useAuth();
  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest("/content/classes/"),
      apiRequest("/content/videos/?ordering=-published_at"),
    ]).then(([grades, lessons]) => {
      if (!active) return;
      setClasses(grades || []);
      setVideos(lessons || []);
      setStatus('ready');
    }).catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, []);
  const subjects = [...new Set(videos.map(v => v.subjectName).filter(Boolean))];
  const visible = videos.filter(v => filter === 'All' || v.subjectName === filter);
  return (
    <MainLayout>
      <div className="library">
        <section className="observatory">
          <div className="shelf-width sky">
            <div className="sky-copy">
              <p className="sky-kicker"><Telescope size={20}/> LearnVanta study library</p>
              <h1>What will you<br/><em>learn today?</em></h1>
              <p>Explore physics, chemistry and maths. Save a lesson, take notes and jump back to the exact moment it clicked.</p>
              <div className="sky-links">
                <Link to="/videos"><Play size={16} fill="currentColor"/>Browse lessons</Link>
                <Link to={isAuthenticated ? '/notes' : '/register'}>{isAuthenticated ? 'My notes' : 'Join free'} <ArrowRight size={18}/></Link>
              </div>
            </div>
            <Orbit/>
          </div>
        </section>
        <div className="shelf-width">
          {isAuthenticated && history.length > 0 && <section className="shelf">
            <div className="shelf-heading"><h2>Continue watching</h2><Link to="/continue-watching">View all <ArrowRight size={18}/></Link></div>
            <LessonList items={history.slice(0,4)}/>
          </section>}
          <section className="shelf">
            <div className="shelf-heading"><h2>Choose your class</h2><Link to="/classes">All classes <ArrowRight size={18}/></Link></div>
            {status === 'loading' && <div role="status" className="grade-grid" aria-label="Loading classes"><div/><div/></div>}
            {status === 'error' && <p role="alert">Couldn’t load the library. <button onClick={() => window.location.reload()}>Try again</button></p>}
            {status === 'ready' && !classes.length && <p>No classes have been published yet.</p>}
            <div className="grade-grid">
              {classes.map(grade => {
                const lessons = videos.filter(v => v.classId === grade.id);
                const count = grade.subjectCount ?? new Set(lessons.map(v => v.subjectId)).size;
                return <Link key={grade.id} to={'/class/' + grade.id}>
                  <strong aria-hidden="true">{grade.grade ?? <BookOpen/>}</strong>
                  <div><h3>{grade.name}</h3>
                    <p>{count} {count === 1 ? 'subject' : 'subjects'} · {lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}</p>
                  </div>
                  <ArrowRight aria-hidden="true"/>
                </Link>;
              })}
            </div>
          </section>
          {videos.length > 0 && <section className="shelf">
            <div className="shelf-heading"><h2>Recent lessons</h2><Link to="/videos">All videos <ArrowRight size={18}/></Link></div>
            <div className="subject-picks" role="group" aria-label="Filter recent lessons">
              {['All', ...subjects].map(name => <button key={name} aria-pressed={name === filter} onClick={() => setFilter(name)}>{name}</button>)}
            </div>
            <LessonList items={visible.slice(0,4)}/>
          </section>}
          {!isAuthenticated && <aside className="study-note">
            <Clock3/><div><h2>Keep your place</h2><p>Sign in to resume lessons and revisit your timestamped notes.</p></div>
            <Link to="/login">Sign in <ArrowRight size={18}/></Link>
          </aside>}
        </div>
      </div>
    </MainLayout>
  );
}

export default Home;
