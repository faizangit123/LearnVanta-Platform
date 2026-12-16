import {useEffect,useRef} from "react";
import {Link,useLocation} from "react-router-dom";
import {X} from 'lucide-react';
export default function LoginPromptModal({isOpen,onClose}){
  const dialog=useRef(null);
  const location=useLocation();
  useEffect(()=>{
    if(isOpen) dialog.current.showModal();
    else dialog.current.close();
  },[isOpen]);
  return <dialog className="lv-dialog" ref={dialog} onCancel={onClose}>
    <button aria-label="Close" onClick={onClose}><X/></button>
    <h2>Keep your lessons together</h2>
    <p>Sign in to sync notes, save lessons and build playlists across your devices.</p>
    <Link className="ink-btn" state={{from:location}} to="/login" onClick={onClose}>Sign in</Link>
    <Link to="/register" state={{from:location}} onClick={onClose}>Create account</Link>
  </dialog>;
}
