import {Link} from 'react-router-dom';
export default function Mark(){
  return <Link className="lv-mark" aria-label="LearnVanta home" to="/">
    <svg width="35" height="34" viewBox="0 0 36 34" fill="currentColor" aria-hidden="true">
      <path fill="#315bff" d="M2 10Q0 6 4 6H11L19 22L26 6H35L23 31Q19 37 15 31Z"/>
    <path fill="#809dff" d="M2 10Q0 6 4 6H11L21 26Q23 30 26 25L23 31Q19 37 15 31Z"/>
    <path fill="#1432b0" d="M14 6L20 6L23 12L20 19Z"/>
    </svg>LearnVanta
  </Link>;
}
