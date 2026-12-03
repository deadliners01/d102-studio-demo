import { useId, useRef, useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { Icon } from './icons';
import { services } from './content';
import { requests, downloadBrief, type RequestEntry, type RequestKind } from './storage';

const allowed=/\.(jpe?g|png|webp|pdf|dwg|dxf)$/i;
const moscow=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'});
const today=()=>moscow.format(new Date());
const ruDate=(iso:string)=>new Date(iso+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
const labels=['Тип мебели','Размеры','Материал','Цвет и стиль','Пожелания и бюджет','Файлы','Контакты и проверка'];
const materials=['ЛДСП','МДФ','Стекло','Металл','Нужна консультация'];
const bookingTypes=['Консультация по телефону','Консультация по проекту','Выезд на замер'];

function Field({label,...props}:InputHTMLAttributes<HTMLInputElement>&{label:string}) {
  return <label className="field">{label}<input {...props}/></label>;
}
function Choices({title,value,options,change}:{title:string;value:string;options:string[];change:(s:string)=>void}){
  const id=useId();
  return <fieldset className="choices"><legend>{title}</legend><div>{options.map(option=><label key={option} className={value===option?'chosen':''}><input type="radio" name={id} value={option} checked={value===option} onChange={()=>change(option)} required/>{option}</label>)}</div></fieldset>;
}
function Review({fields}:{fields:Record<string,string>}) {
  return <dl className="review">{Object.entries(fields).filter(([,value])=>value).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}
function useSave(kind:RequestKind){
  const [record,setRecord]=useState<RequestEntry>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const pending=useRef(false);
  const id=useRef('');
  async function save(fields:Record<string,string>,attachments:File[]=[]){
    if(pending.current||record)return;
    pending.current=true;setBusy(true);setError('');
    try{
      id.current ||= crypto.randomUUID();
      const entry={id:id.current,kind,date:new Date().toISOString(),fields,attachments};
      await requests.save(entry);setRecord(entry);
    }catch{setError('Сохранить заявку не удалось. Проверьте доступ к хранилищу браузера и попробуйте ещё раз.');}
    finally{pending.current=false;setBusy(false);}
  }
  return {record,busy,error,save};
}
function Success({record,close}:{record:RequestEntry;close?:()=>void}){
  return <div className="success" role="status"><Icon name="check"/><h3>{record.kind==='project'?'Техническое задание готово':'Заявка сохранена'}</h3>
    <p>{record.kind==='booking'?'Желаемая дата и время сохранены в этом браузере. Для согласования записи свяжитесь с D-102.':'Данные сохранены в этом браузере. Для связи с D-102 воспользуйтесь телефоном или сообществом ВКонтакте.'}</p>
    <div className="actions">{record.kind==='project'&&<button className="btn primary" onClick={()=>downloadBrief(record)}>Скачать техническое задание</button>}{close&&<button className="btn outline" onClick={close}>Готово</button>}</div>
  </div>;
}
const cleanPhone=(value:string)=>value.replace(/[^\d+]/g,'');
const phonePattern='[+0-9\\s\\(\\)\\-]{10,22}';
const phoneValid=(value:string)=>/^\+?\d{10,15}$/.test(cleanPhone(value));
function Contacts({name,phone,change}:{name:string;phone:string;change:(k:string,v:string)=>void}){
  return <div className="fields two">
    <Field label="Имя" autoComplete="name" required maxLength={70} value={name} onChange={e=>change('name',e.target.value)}/>
    <Field label="Телефон" autoComplete="tel" type="tel" inputMode="tel" placeholder="+7 (___) ___-__-__" required pattern={phonePattern} maxLength={22} value={phone} onChange={e=>{e.currentTarget.setCustomValidity('');change('phone',e.target.value);}}/>
  </div>;
}
function validateContact(form:HTMLFormElement,name:string,phone:string){
  const field=form.querySelector<HTMLInputElement>('input[type=tel]');
  if(!name.trim()){form.querySelector('input')?.focus();return 'Укажите имя.';}
  if(!phoneValid(phone)){
    field?.setCustomValidity('Введите номер из 10–15 цифр.');field?.reportValidity();
    return 'Проверьте номер телефона.';
  }
  return '';
}

export function Configurator({preset,reference,close}:{preset?:string;reference?:string;close:()=>void}){
  const [step,setStep]=useState(0);
  const [data,setData]=useState<Record<string,string>>({type:preset||'',width:'',height:'',depth:'',material:'',color:'',style:'',notes:'',budget:'',name:'',phone:''});
  const [files,setFiles]=useState<File[]>([]);
  const [validation,setValidation]=useState('');
  const [review,setReview]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const saving=useSave('project');
  function change(key:string,value:string){setData(prev=>({...prev,[key]:value}));setValidation('');}
  const fields={
    'Тип мебели':data.type,'Референс':reference||'','Ширина, мм':data.width,'Высота, мм':data.height,'Глубина, мм':data.depth,
    'Материал':data.material,'Цветовая гамма':data.color,'Стиль':data.style,'Пожелания':data.notes.trim(),'Ориентировочный бюджет':data.budget?data.budget+' ₽':'',
    'Имя':data.name.trim(),'Телефон':cleanPhone(data.phone)
  };
  function go(next:number){setStep(next);setValidation('');requestAnimationFrame(()=>heading.current?.focus());}
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(step<6){go(step+1);return;}
    if(!review){
      const message=validateContact(e.currentTarget,data.name,data.phone);
      if(message){setValidation(message);return;}
      setReview(true);requestAnimationFrame(()=>heading.current?.focus());return;
    }
    void saving.save(fields,files);
  }
  function add(incoming:File[]){
    if(!incoming.length)return;
    const merged=[...files];
    for(const file of incoming) if(!merged.some(f=>f.name===file.name&&f.size===file.size&&f.lastModified===file.lastModified))merged.push(file);
    if(merged.length>5||merged.some(f=>f.size>8*1024*1024||!allowed.test(f.name))){
      setValidation('До 5 файлов, каждый до 8 МБ. Форматы JPG, PNG, WebP, PDF, DWG и DXF.');return;
    }
    setValidation('');setFiles(merged);
  }
  if(saving.record)return <Success record={saving.record} close={close}/>;
  return <form className="form" onSubmit={submit}>
    <div className="progress-title"><span>Шаг {step+1} из 7</span><span>{labels[step]}</span></div>
    <progress max={7} value={step+1} aria-label="Прогресс заявки"/>
    <h3 ref={heading} tabIndex={-1}>{review?'Проверка заявки':labels[step]}</h3>
    {step===0&&<Choices title="Что вы хотите изготовить?" value={data.type} options={services.map(s=>s.title)} change={v=>change('type',v)}/>}
    {step===1&&<div className="fields three">{[['width','Ширина, мм'],['height','Высота, мм'],['depth','Глубина, мм']].map(([key,label])=><Field key={key} label={label} type="number" min={1} max={100000} step={1} required value={data[key]} onChange={e=>change(key,e.target.value)}/>)}</div>}
    {step===2&&<Choices title="Предпочтительный материал" value={data.material} options={materials} change={v=>change('material',v)}/>}
    {step===3&&<><Choices title="Цветовая гамма" value={data.color} options={['Светлая','Тёмная','Натуральное дерево','Нужен совет']} change={v=>change('color',v)}/>
      <Choices title="Стиль" value={data.style} options={['Минимализм','Современный','Неоклассика','Нужен совет']} change={v=>change('style',v)}/></>}
    {step===4&&<><label className="field">Пожелания<textarea rows={4} maxLength={2000} value={data.notes} onChange={e=>change('notes',e.target.value)}/></label>
      <Field label="Ориентировочный бюджет, ₽" type="number" min={0} step={1} max={999999999} value={data.budget} onChange={e=>change('budget',e.target.value)}/></>}
    {step===5&&<><label className="upload"><Icon name="upload"/> Выбрать фотографии, чертежи или референсы<input type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.dwg,.dxf" onChange={e=>{add(Array.from(e.target.files||[]));e.target.value='';}}/></label><p className="hint">До 5 файлов по 8 МБ. JPG, PNG, WebP, PDF, DWG, DXF.</p>
      {files.length>0&&<ul className="file-list">{files.map((f,i)=><li key={f.name+i}><span>{f.name}</span><button type="button" className="icon-btn" aria-label={'Убрать '+f.name} onClick={()=>setFiles(files.filter((_,idx)=>idx!==i))}><Icon name="close"/></button></li>)}</ul>}</>}
    {step===6&&(review?<Review fields={{...fields,'Вложения':files.map(f=>f.name).join(', ')}}/>:<Contacts name={data.name} phone={data.phone} change={change}/>)}
    {step===6&&<p className="hint">Демо-режим. Заявка и файлы сохраняются локально. Для проверки можно указать вымышленные контакты.</p>}
    {(validation||saving.error)&&<p className="error" role="alert">{validation||saving.error}</p>}
    <div className="form-actions"><button type="button" className="btn outline" disabled={saving.busy} onClick={()=>review?setReview(false):step?go(step-1):close()}>{review?'Изменить':step?'Назад':'Закрыть'}</button>
    <button className="btn primary" disabled={saving.busy}>{saving.busy?'Сохраняем…':review?'Сохранить заявку':step===6?'Проверить заявку':'Продолжить'}</button></div>
  </form>;
}

function Calendar({value,change}:{value:string;change:(s:string)=>void}){
  const current=today();
  const [month,setMonth]=useState(()=>new Date((value||current).slice(0,7)+'-01T12:00:00'));
  const [y,m]=[month.getFullYear(),month.getMonth()];
  const days=new Date(y,m+1,0).getDate();
  const offset=(new Date(y,m,1).getDay()+6)%7;
  const monthId=y+'-'+String(m+1).padStart(2,'0');
  return <fieldset className="calendar"><legend>Желаемая дата</legend>
    <div className="calendar-top"><button type="button" className="icon-btn" aria-label="Предыдущий месяц" disabled={monthId<=current.slice(0,7)} onClick={()=>setMonth(new Date(y,m-1,1))}><Icon name="left"/></button>
      <span aria-live="polite">{month.toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</span>
      <button type="button" className="icon-btn" aria-label="Следующий месяц" onClick={()=>setMonth(new Date(y,m+1,1))}><Icon name="right"/></button></div>
    <div className="calendar-grid">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=><span key={d}>{d}</span>)}{Array.from({length:offset},(_,i)=><span key={'gap'+i}/>)}
    {Array.from({length:days},(_,i)=>{
      const iso=monthId+'-'+String(i+1).padStart(2,'0');
      return <button type="button" key={iso} disabled={iso<current} aria-label={ruDate(iso)} aria-pressed={value===iso} onClick={()=>change(iso)}>{i+1}</button>;
    })}</div>
  </fieldset>;
}

export function Booking({close}:{close:()=>void}){
  const [data,setData]=useState<Record<string,string>>({type:bookingTypes[0],date:'',time:'',address:'',name:'',phone:'',comment:''});
  const [review,setReview]=useState(false);
  const [error,setError]=useState('');
  const saving=useSave('booking');
  const title=useRef<HTMLHeadingElement>(null);
  const change=(key:string,value:string)=>{setData(prev=>({...prev,[key]:value}));setError('');};
  const fields={'Тип консультации':data.type,'Желаемая дата':data.date?ruDate(data.date):'','Время по Москве':data.time,'Имя':data.name.trim(),'Телефон':cleanPhone(data.phone),'Адрес':data.type===bookingTypes[2]?data.address.trim():'','Комментарий':data.comment.trim()};
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!data.date||data.date<today()){setReview(false);setError('Выберите сегодняшнюю или будущую дату.');return;}
    if(data.date===today()&&data.time<=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date())){setReview(false);setError('Выберите будущее время по Москве.');return;}
    if(review){void saving.save(fields);return;}
    const message=validateContact(e.currentTarget,data.name,data.phone);
    if(message){setError(message);return;}
    if(data.type===bookingTypes[2]&&!data.address.trim()){setError('Укажите адрес для замера.');return;}
    setReview(true);requestAnimationFrame(()=>title.current?.focus());
  }
  if(saving.record)return <Success record={saving.record} close={close}/>;
  return <form className="form" onSubmit={submit}>
    <h3 tabIndex={-1} ref={title}>{review?'Проверка записи':'Удобные дата и время'}</h3>
    {review?<Review fields={fields}/>:<>
      <Choices title="Тип консультации" value={data.type} options={bookingTypes} change={v=>change('type',v)}/>
      <Calendar value={data.date} change={v=>change('date',v)}/>
      <Field label="Предпочтительное время по Москве" type="time" required value={data.time} onChange={e=>change('time',e.target.value)}/>
      <Contacts name={data.name} phone={data.phone} change={change}/>
      {data.type===bookingTypes[2]&&<Field label="Адрес для замера" autoComplete="street-address" required maxLength={220} value={data.address} onChange={e=>change('address',e.target.value)}/>}
      <label className="field">Комментарий<textarea rows={3} maxLength={1200} value={data.comment} onChange={e=>change('comment',e.target.value)}/></label>
    </>}
    <p className="hint">Демо-режим. Запись сохраняется локально. Дату и время нужно согласовать с компанией.</p>
    {(error||saving.error)&&<p className="error" role="alert">{error||saving.error}</p>}
    <div className="form-actions"><button type="button" className="btn outline" disabled={saving.busy} onClick={()=>review?setReview(false):close()}>{review?'Изменить':'Закрыть'}</button>
      <button className="btn primary" disabled={saving.busy}>{saving.busy?'Сохраняем…':review?'Сохранить запись':'Проверить запись'}</button>
    </div>
  </form>;
}

export function Feedback(){
  const [data,setData]=useState<Record<string,string>>({name:'',phone:'',message:''});
  const [error,setError]=useState('');
  const saving=useSave('feedback');
  const change=(key:string,value:string)=>{setData(prev=>({...prev,[key]:value}));setError('');};
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const message=validateContact(e.currentTarget,data.name,data.phone);
    if(message||!data.message.trim()){setError(message||'Введите сообщение.');return;}
    void saving.save({'Имя':data.name.trim(),'Телефон':cleanPhone(data.phone),'Сообщение':data.message.trim()});
  }
  if(saving.record)return <Success record={saving.record}/>;
  return <form className="form" onSubmit={submit}><h3>Обратная связь</h3>
    <Contacts name={data.name} phone={data.phone} change={change}/>
    <label className="field">Что хотите обсудить?<textarea required rows={3} maxLength={1200} value={data.message} onChange={e=>change('message',e.target.value)}/></label>
    <p className="hint">Демо-режим. Сообщение сохраняется в этом браузере.</p>
    {(error||saving.error)&&<p className="error" role="alert">{error||saving.error}</p>}
    <button className="btn primary" disabled={saving.busy}>{saving.busy?'Сохраняем…':'Сохранить сообщение'}</button>
  </form>;
}
