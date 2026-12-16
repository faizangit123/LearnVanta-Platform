const historyKey='learnvanta:guest-progress';
const savedKey='learnvanta:saved';
const listKey='learnvanta:lists';

export function readDevice(key){
  try {
    const rows=JSON.parse(localStorage.getItem(key));
    return Array.isArray(rows)?rows.filter(Boolean):[];
  } catch {return [];}
}
export function onDevice(key,rows){
  try {localStorage.setItem(key,JSON.stringify(rows));return true;}
  catch {window.dispatchEvent(new Event('learnvanta:storage'));return false;}
}
export function guestHistory(){return readDevice(historyKey).filter(row=>row.videoId);}
export function remember(videoId,currentTime,duration){
  const pct=duration>0?Math.floor(currentTime/duration*100):0;
  return onDevice(historyKey,[{videoId,currentTime,duration,progress:pct,watchedAt:new Date().toISOString()},
    ...guestHistory().filter(row=>row.videoId!==videoId)].slice(0,150));
}
export function visit(id){
  const row=guestHistory().find(item=>item.videoId===id);
  remember(id,row?.currentTime||0,row?.duration||0);
}
export function forget(id){
  const rows=id?guestHistory().filter(row=>row.videoId!==id):[];
  onDevice(historyKey,rows);return rows;
}
export function saved(){return readDevice(savedKey);}
export function bookmark(id){
  const rows=saved();
  const next=rows.some(row=>row.videoId===id)?rows.filter(row=>row.videoId!==id):
    [{videoId:id,addedAt:new Date().toISOString()},...rows];
  return onDevice(savedKey,next)?next:rows;
}

export async function localPlaylist(endpoint,options={}){
  const lists=readDevice(listKey);
  const [id,action]=endpoint.split('/playlists/')[1].split('/');
  const body=JSON.parse(options.body||'{}');
  const list=lists.find(p=>p.id===id);
  if(!options.method||options.method==='GET')return lists;
  if(!id){
    const row={id:crypto.randomUUID(),name:body.name,description:body.description,videoIds:[],createdAt:new Date().toISOString()};
    if(!onDevice(listKey,[row,...lists]))throw Error('Storage unavailable.');
    return row;
  }
  if(!list)throw Error('Playlist not found.');
  if(options.method==='PATCH'){
    list.name=body.name??body.title??list.name;
    list.description=body.description??list.description;
  }
  if(action==='add-video')list.videoIds=[...new Set([...list.videoIds,body.video_id])];
  if(action==='remove-video')list.videoIds=list.videoIds.filter(value=>value!==body.video_id);
  if(action==='reorder')list.videoIds=body.video_ids;
  list.updatedAt=new Date().toISOString();
  const next=options.method==='DELETE'?lists.filter(p=>p!==list):lists;
  if(!onDevice(listKey,next))throw Error('Storage unavailable.');
  return list;
}
