export type RequestKind = 'project' | 'booking' | 'feedback';
export type RequestEntry = { id:string; kind:RequestKind; date:string; fields:Record<string,string>; attachments:File[] };
export interface RequestRepository {
  save(entry:RequestEntry):Promise<void>;
  clear():Promise<void>;
}
function execute(action:(store:IDBObjectStore)=>void):Promise<void> {
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('d102-demo',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('requests',{keyPath:'id'});
    open.onerror=()=>reject(open.error);
    open.onblocked=()=>reject(new Error('Хранилище занято'));
    open.onsuccess=()=>{
      const db=open.result;
      try{
        const tx=db.transaction('requests','readwrite');
        tx.oncomplete=()=>{db.close();resolve();};
        tx.onabort=()=>{db.close();reject(tx.error);};
        try{action(tx.objectStore('requests'));}catch{tx.abort();}
      }catch(error){db.close();reject(error);}
    };
  });
}
export const requests:RequestRepository = {
  save: entry=>execute(store=>{store.put(entry);}),
  clear: ()=>execute(store=>{store.clear();})
};
export function downloadBrief(entry:RequestEntry){
  const files=entry.attachments.map(f=>f.name).join(', ');
  const lines=Object.entries(entry.fields).filter(([,v])=>v).map(([k,v])=>k+' — '+v);
  const title='D-102 — техническое задание\nДемонстрационная заявка '+entry.id+'\n\n';
  const blob=new Blob(['\uFEFF',title,lines.join('\n'),files?'\nВложения — '+files:''],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='D-102-'+entry.id.slice(0,8)+'.txt';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
