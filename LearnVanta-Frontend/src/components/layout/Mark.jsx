import {Link} from 'react-router-dom';
export default function Mark(){
  return <Link className="lv-mark" aria-label="LearnVanta home" to="/">
    <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><path fill="currentColor" d="M2 33 15 5h6L8 33zm10 0L25 5h6L18 33z"/><circle fill="#f45125" cx="29" cy="27" r="5.5"/></svg>LearnVanta
  </Link>;
}
