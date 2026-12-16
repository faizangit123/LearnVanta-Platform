import {apiRequest} from '../config/api';
import {useEffect,useState} from 'react';
import {Link,Navigate,useLocation,useSearchParams} from 'react-router-dom';
import {ArrowLeft,ArrowRight,Eye,EyeOff,LoaderCircle} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {requestPasswordReset,resetPassword,resendVerificationEmail,verifyEmail} from '../services/authService';
import Mark from '../components/layout/Mark';

const titles={
  '/login':['Welcome back','Sign in to pick up where you left off.','Sign in'],
  '/register':['Create your account','Save lessons, track your progress and take notes.','Create account'],
  '/forgot-password':['Forgot your password?','Enter your email to request a reset link.','Send reset link'],
  '/reset-password':['Set a new password','Use at least eight characters.','Update password'],
  '/verify-email':['Confirm your email','Confirm your address to finish creating your account.','Verify email'],
};
export default function AuthPage(){
  const location=useLocation();
  return <AccountForm key={location.pathname+location.search} location={location}/>;
}
function AccountForm({location}){
  const [params]=useSearchParams();
  const {login,signup,user}=useAuth();
  const [show,reveal]=useState(false);
  const [busy,setBusy]=useState(false);
  const [slow,setSlow]=useState(false);
  useEffect(()=>{apiRequest('/content/classes/').catch(()=>{});},[]);
  useEffect(()=>{
    if(!busy){setSlow(false);return;}
    const timer=setTimeout(()=>setSlow(true),2600);
    return ()=>clearTimeout(timer);
  },[busy]);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [resend,setResend]=useState('');
  const path=location.pathname;
  const [title,description,action]=titles[path];
  const signIn=path==='/login', register=path==='/register', reset=path==='/reset-password', verify=path==='/verify-email';
  const from=location.state?.from;
  const back=from?.pathname?.match(/^\/(?![\\/])/) && !titles[from.pathname] ? from.pathname+(from.search||''):'/';
  if(user && (signIn||register)) return <Navigate to={back} replace/>;
  async function submit(e){
    e.preventDefault();
    if(busy) return;
    const data=Object.fromEntries(new FormData(e.currentTarget));
    const email=data.email?.trim();
    const token=params.get('token');
    setError(''); setBusy(true);
    try {
      if((register||reset) && data.password!==data.confirmPassword) throw Error('Passwords do not match.');
      if((reset||verify) && !token) throw Error('This link is incomplete. Open the full link in your email.');
      if(signIn) await login(email,data.password);
      else if(register){
        const account=await signup(data.name.trim(),email,data.password);
        if(account.verificationPending){setResend(email);setNotice('Open the link sent to '+email+' to confirm your account.');}
      } else if(reset){
        await resetPassword(token,data.password);setNotice('Your password has changed. Sign in with your new password.');
      } else if(verify){
        await verifyEmail(token);setNotice('Email verified. You can now sign in.');
      } else {
        await requestPasswordReset(email);
        setNotice('If an account exists for that email, a reset link will arrive shortly.');
      }
    } catch(err){
      if(/verify your email/i.test(err.message)) setResend(email);
      setError(err.message);
    } finally {setBusy(false);}
  }
  async function sendAgain(){
    setBusy(true);setError('');
    try {await resendVerificationEmail(resend);setNotice('Check your inbox for the new link.');setResend('');}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  const secret=show?'text':'password';
  return <main className="lv-access">
    <Mark/>
    <section className="lv-form-side">
      <Link to="/" className="back-link"><ArrowLeft size={17}/> Back to lessons</Link>
      <div className="lv-form">
        <h1>{notice ? (reset||verify?'All set':'Check your email'):title}</h1>
        <p role="status">{notice||description}</p>
        {!notice && <form onSubmit={submit}>
          {register && <label>Full name<input name="name" required maxLength={150} pattern=".*\S.*" autoComplete="name" placeholder="Your name"/></label>}
          {!reset&&!verify&&<label>Email address<input type="email" name="email" autoComplete="email" maxLength={150} required placeholder="you@example.com" onChange={()=>setResend('')}/></label>}
          {(signIn||register||reset) && <>
            <div className="lv-secret"><label>Password<input name="password" required type={secret} autoComplete={signIn?'current-password':'new-password'} minLength={signIn?1:8} placeholder={signIn?'Enter your password':'At least 8 characters'}/></label>
              <button type="button" aria-label={show?'Hide password':'Show password'} aria-pressed={show} onClick={()=>reveal(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button>
            </div>
            {!signIn && <label>Confirm password<input type={secret} name="confirmPassword" autoComplete="new-password" required placeholder="Repeat your password"/></label>}
          </>}
          {signIn && <Link to="/forgot-password" state={location.state}>Forgot password?</Link>}
          {slow&&<p role="status">Connecting to the study server… This can take about a minute after a quiet period.</p>}
          <button type="submit" className="ink-btn" disabled={busy}>{busy?<LoaderCircle aria-label="Connecting" size={19} className="animate-spin"/>:<>{action} <ArrowRight size={18}/></>}</button>
        </form>}
        {error && <p role="alert">{error}</p>}
        {resend && <button className="lv-resend" onClick={sendAgain} disabled={busy}>Resend verification link</button>}
        <div className="lv-switch">{signIn?'New to LearnVanta? ':register?'Already registered? ':''}
          <Link state={location.state} to={signIn?'/register':'/login'}>{signIn?'Create account':'Sign in'}</Link>
        </div>
      </div>
    </section>
  </main>;
}
