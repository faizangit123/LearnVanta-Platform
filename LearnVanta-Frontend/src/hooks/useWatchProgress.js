import {useState,useCallback,useEffect,useRef} from 'react';
import {getWatchProgress,updateWatchProgress} from '../services/videoService';
import {guestHistory,remember} from '../services/guestProgress';
import {useAuth} from '../context/AuthContext';
import {getAuthToken} from '../config/api';

const blank={currentTime:0,duration:0,percentage:0};

export function useWatchProgress(videoId) {
  const {user}=useAuth();
  const [progress,setProgress]=useState(blank);
  const [status,setStatus]=useState('loading');
  const nextSave=useRef(0);
  const session=useRef(null);
  const queue=useRef(Promise.resolve());
  useEffect(()=>{
    let active=true;
    session.current=getAuthToken();
    setStatus('loading');
    nextSave.current=0;
    if (!user) {
      const row=guestHistory().find(item=>item.videoId===videoId);
      setProgress(row ? {...row,percentage:row.progress} : blank);
      setStatus('device');
    } else {
      getWatchProgress(videoId).then(data=>{
        if(active){setProgress(data);setStatus('synced');}
      }).catch(()=>{if(active){setProgress(blank);setStatus('unavailable');}});
    }
    return ()=>{active=false;};
  },[user,videoId]);

  const save=useCallback((seconds,duration,force=false)=>{
    if (!videoId||!Number.isFinite(seconds)||seconds<0||!Number.isFinite(duration)||duration<=0) return;
    const currentTime=Math.min(seconds,duration);
    const percentage=Math.floor(currentTime/duration*100);
    setProgress({currentTime,duration,percentage});
    if (!force && currentTime<duration && Date.now()<nextSave.current) return;
    nextSave.current=Date.now()+(user ? 5000 : 1000);
    if (!user) {
      setStatus(remember(videoId,currentTime,duration)?'device':'unavailable');
      return;
    }
    const token=session.current;
    if(!token || token!==getAuthToken()) return;
    const persist=async()=>{
      if(token!==getAuthToken()) return;
      try {
        await updateWatchProgress(videoId,currentTime,duration,force);
        if(token===getAuthToken()) setStatus('synced');
      } catch {if(token===getAuthToken()) setStatus('unavailable');}
    };
    queue.current=force ? persist() : queue.current.then(persist);
    return queue.current;
  },[user,videoId]);

  const forceUpdateProgress=useCallback((t,d)=>save(t,d,true),[save]);
  return {progress,status,isLoading:status==='loading',updateProgress:save,forceUpdateProgress};
}
export default useWatchProgress;
