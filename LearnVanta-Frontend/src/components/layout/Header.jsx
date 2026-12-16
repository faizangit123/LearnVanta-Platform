import {useEffect,useRef,useState} from 'react';
import {Link,NavLink,useLocation,useNavigate} from 'react-router-dom';
import {Moon,Sun,Menu,X,Search,LogOut,ChevronDown} from 'lucide-react';
import {useAuth} from '../../context/AuthContext';
import {useTheme} from '../../context/ThemeContext';
import Mark from './Mark';

const study = [['/continue-watching','Continue watching'],['/history','History'],['/favorites','Saved lessons'],['/progress','Progress'],['/playlists','Playlists'],['/notes','Notes']];
const routes = [['/','Explore'],['/classes','Classes'],['/videos','Lessons']];
export default function Header(){
  const [open,setOpen]=useState('');
  const root=useRef(null);
  const {user,isAdmin,logout}=useAuth();
  const {theme,toggleTheme}=useTheme();
  const location=useLocation();
  const navigate=useNavigate();
  const toggle=name=>setOpen(open===name?'':name);
  const links=items=>items.map(([to,label])=><NavLink end key={to} to={to} onClick={()=>setOpen('')}>{label}</NavLink>);
  useEffect(()=>{
    const close=e=>{if(!root.current?.contains(e.target)||e.key==='Escape') setOpen('');};
    document.addEventListener('pointerdown',close);
    document.addEventListener('keydown',close);
    return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',close);};
  },[]);
  useEffect(()=>{setOpen('');},[location]);
  const account=user ? <>
    <Link to="/profile">My profile</Link>
    {isAdmin && <Link to="/admin">Teacher dashboard</Link>}
    <button onClick={()=>{logout();setOpen('');navigate('/',{replace:true});}}><LogOut size={16}/> Sign out</button>
  </>:<><Link to="/login" state={{from:location}}>Sign in</Link><Link to="/register" state={{from:location}} className="ink-btn">Create account</Link></>;
  return <header className="lv-top" ref={root}>
    <div className="lv-width lv-bar">
      <Mark/>
      <nav className="lv-desk" aria-label="Primary">
        {links(routes)}
        <NavLink to={{pathname:'/practice',search:location.pathname==='/'?location.search:''}}>Practice</NavLink>
        <div className="lv-anchor">
          <button onClick={()=>toggle('study')} aria-expanded={open==='study'}>My study <ChevronDown size={15}/></button>
          {open==='study' && <div className="lv-menu">{links(study)}</div>}
        </div>
      </nav>
      <div className="lv-tools">
        <button aria-label="Search lessons" onClick={()=>toggle('search')} aria-expanded={open==='search'}><Search/></button>
        <button aria-label="Toggle theme" onClick={toggleTheme}>{theme==='dark'?<Sun/>:<Moon/>}</button>
        <div className="lv-desk lv-user">{user?<div className="lv-anchor">
          <button className="lv-account" aria-label="Account menu" aria-expanded={open==='account'} onClick={()=>toggle('account')}>{user.name?.[0]?.toUpperCase()}<ChevronDown size={15}/></button>
          {open==='account' && <div className="lv-menu">{account}</div>}
        </div>:account}</div>
        <button className="lv-mobile" aria-label="Toggle menu" aria-expanded={open==='mobile'} onClick={()=>toggle('mobile')}>{open==='mobile'?<X/>:<Menu/>}</button>
      </div>
    </div>
    {open==='mobile' && <nav className="lv-menu lv-drawer">{links(routes)}<NavLink to={{pathname:'/practice',search:location.pathname==='/'?location.search:''}}>Practice</NavLink><hr/>{links(study)}<hr/>{account}</nav>}
    {open==='search' && <form className="lv-search" onSubmit={e=>{
      e.preventDefault();
      const term=e.currentTarget.elements.query.value.trim();
      if(term) navigate('/search?q='+encodeURIComponent(term));
    }}><Search/><input name="query" autoFocus required aria-label="Lesson search" placeholder="Search maths lessons"/><button type="submit" className="ink-btn">Search</button></form>}
  </header>;
}
