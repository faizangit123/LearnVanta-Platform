import {useEffect,useState} from 'react';
import {MessageSquare} from 'lucide-react';
import {apiRequest} from '../config/api';
import {readDevice,onDevice} from '../services/guestProgress';
import {useAuth} from '../context/AuthContext';

export default function Discussion({videoId}){
  const {isAdmin}=useAuth();
  const key='learnvanta:comments:'+videoId;
  const endpoint='/userdata/discussion/'+encodeURIComponent(videoId)+'/';
  const [local,setLocal]=useState(()=>readDevice(key));
  const [rows,setRows]=useState([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [revision,reload]=useState(0);
  const [loading,setLoading]=useState(true);
  const [body,write]=useState('');
  useEffect(()=>{
    let active=true;
    setLoading(true);setError('');
    apiRequest(endpoint).then(items=>{if(active)setRows(items);})
      .catch(()=>{if(active)setError('Comments could not be loaded.');})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[endpoint,revision,isAdmin]);
  const shown=[...local.filter(item=>!rows.some(row=>row.id===item.id)),...rows];
  function persist(items){onDevice(key,items);setLocal(items);}
  async function submit(event){
    event.preventDefault();
    if(!body.trim()||busy)return;
    setBusy(true);setError('');
    try{
      const row=await apiRequest(endpoint,{method:'POST',body:JSON.stringify({message:body.trim()})});
      persist([row,...local]);write('');
    }catch(e){setError(e.message);}
    finally{setBusy(false);}
  }
  async function change(id,method,receipt){
    setBusy(true);
    try{
      await apiRequest('/userdata/comments/'+id+'/',{method,body:JSON.stringify({receipt})});
      if(method==='DELETE')persist(local.filter(item=>item.id!==id));
      reload(v=>v+1);
    }catch(e){
      if(method==='DELETE'&&e.status===404)persist(local.filter(item=>item.id!==id));
      else setError(e.message);
    }finally{setBusy(false);}
  }
  return <section className="discussion">
    <h2><MessageSquare size={21}/> Comments</h2>
    <p>Ask about this lesson. Comments appear anonymously after teacher review. Leave out personal details.</p>
    <form onSubmit={submit}>
      <textarea maxLength={600} value={body} required aria-label="Comment" placeholder="Ask a question or share a solution" onChange={e=>write(e.target.value)}/>
      <div><small>{body.length} / 600</small><button disabled={!body.trim()||busy} className="ink-btn">Post comment</button></div>
    </form>
    {error&&<p role="alert">{error} <button onClick={()=>reload(v=>v+1)}>Retry</button></p>}
    {loading&&<p role="status">Loading discussion…</p>}
    {shown.map(row=>{
      const receipt=local.find(item=>item.id===row.id)?.receipt;
      return <article key={row.id}><strong>{receipt?'You':'Anonymous'}</strong>
        <small> · {row.approved?new Date(row.created_at).toLocaleDateString():'Awaiting review'}</small>
        <p>{row.message}</p>
        {isAdmin&&!row.approved&&<button disabled={busy} onClick={()=>change(row.id,'PATCH')}>Approve</button>}
        {(receipt||isAdmin)&&<button disabled={busy} onClick={()=>change(row.id,'DELETE',receipt)}>Delete comment</button>}
      </article>;
    })}
  </section>;
}
