import {Link} from 'react-router-dom';
export default function Mark(){
  return <Link className="lv-mark" aria-label="LearnVanta home" to="/">
    <svg width="35" height="34" viewBox="0 0 36 34" fill="currentColor" aria-hidden="true">
      <path d="M0 3h8l11 24-3.4 7zM12 3h8l4 9-4 9zM27 3h8l-12 26-4-8z"/>
    </svg>LearnVanta
  </Link>;
}
