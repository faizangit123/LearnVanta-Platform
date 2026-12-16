import {apiRequest} from './api';
import {starterData} from './starter';

// Paint a complete public view immediately, then reconcile with the teacher's catalogue.
// Only request paths from the bundled public seed can resolve without the API.
export function browse(load, show, fail) {
  let settled=false;
  const snapshot=async path=>{
    const row=starterData('/content/'+path);
    if(row===undefined)throw new Error('No public preview');
    return row;
  };
  load(snapshot).then(data=>{if(!settled)show(data);},()=>{});
  return load(path=>apiRequest('/content/'+path)).then(data=>{
    settled=true;show(data);
  },error=>{settled=true;fail(error);});
}
