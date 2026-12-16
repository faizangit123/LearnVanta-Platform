import {Link} from 'react-router-dom';
import {MainLayout} from '../components/layout';
export default function AboutPage(){
  return <MainLayout><article className="lv-width syllabus">
    <div className="syllabus-title"><h1>About LearnVanta</h1></div>
    <div className="lv-about">
      <p>LearnVanta is a classroom for one maths teacher’s YouTube lessons. Each level is organised by chapter so you can go straight to the concept you need.</p>
      <h2>Study at your pace</h2>
      <p>As a guest, you can resume lessons in this browser. With an account, you can sync your progress, collect videos in playlists and attach notes to specific moments.</p>
      <h2>About the demo</h2>
      <p>The sample lessons come from several YouTube channels. The original publishers retain credit and ownership. Your teacher’s videos will replace these examples.</p>
      <p className="credits"><a href="/third-party.txt">Software and icons</a> · <a href="/dm-sans-LICENSE.txt">DM Sans</a> · <a href="/newsreader-LICENSE.txt">Newsreader</a></p>
      <Link className="ink-btn" to="/classes">Browse classes</Link>
    </div>
  </article></MainLayout>;
}
