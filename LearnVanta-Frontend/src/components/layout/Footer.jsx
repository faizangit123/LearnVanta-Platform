import {Link} from 'react-router-dom';
import Mark from './Mark';
export default function Footer(){
  return <footer className="lv-footer"><div className="lv-width">
    <Mark/><nav><Link to="/about">About</Link><Link to="/contact">Contact</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav>
    <small>© {new Date().getFullYear()} LearnVanta</small>
  </div></footer>;
}
