import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { address, asset, map, phone, projects, services, stages, swatches, tel, vk } from './content';
import { Icon } from './icons';
import './style.css';

const Sofa=lazy(()=>import('./Sofa'));
const Configurator=lazy(()=>import('./forms').then(m=>({default:m.Configurator})));
const Booking=lazy(()=>import('./forms').then(m=>({default:m.Booking})));
const Feedback=lazy(()=>import('./forms').then(m=>({default:m.Feedback})));
type ModalState={kind:'service';id:string}|{kind:'gallery';index:number}|{kind:'project';preset?:string;reference?:string}|{kind:'booking'}|{kind:'privacy'};
const navigation=[['services','Услуги'],['projects','Проекты'],['about','О студии'],['process','Этапы'],['contacts','Контакты']];

function Logo(){return <a className="logo" href="#top" aria-label="D-102, в начало страницы">D<span>–</span>102<i/></a>;}
function Eyebrow({children}:{children:ReactNode}){return <div className="eyebrow"><span aria-hidden="true"/>{children}</div>;}
function Hero({open}:{open:(m:ModalState)=>void}){
  const [material,setMaterial]=useState(0);
  const [reset,setReset]=useState(0);
  const [angle,setAngle]=useState(0);
  const [available,setAvailable]=useState<boolean|null>(null);
  const [load,setLoad]=useState(false);
  useEffect(()=>{
    const timer=window.setTimeout(()=>setLoad(true),120);
    return ()=>window.clearTimeout(timer);
  },[]);
  return <section className="hero" aria-labelledby="headline">
    <div className="hero-inner frame">
      <div className="hero-copy">
        <Eyebrow>МЕБЕЛЬ ПО ИНДИВИДУАЛЬНЫМ РАЗМЕРАМ · С 2003 ГОДА</Eyebrow>
        <h1 id="headline">Мебель, которая<br className="wide-break"/> становится<br className="wide-break"/> <em>частью вашего<br className="wide-break"/> дома.</em></h1>
        <p>Проектируем и изготавливаем мебель в Москве. Под ваши размеры, привычки и архитектуру пространства.</p>
        <div className="actions hero-actions">
          <button className="btn primary" onClick={()=>open({kind:'project'})}>Рассчитать стоимость <Icon name="diagonal"/></button>
          <a className="btn outline" href="#projects">Смотреть проекты <Icon name="down"/></a>
        </div>
      </div>
      <div className="studio">
        <div className="studio-brand" aria-hidden="true">D–102</div>
        <div className="stage-cross cross-a" aria-hidden="true">+</div><div className="stage-cross cross-b" aria-hidden="true">+</div>
        <div className="stage-tag"><i/>{available===false?'СТАТИЧНЫЙ ВИД':'3D-СТУДИЯ'}</div>
        <div className="angle" aria-hidden="true">{String(angle).padStart(3,'0')}° <span>/</span> 360°</div>
        <div className={'stage-model '+(available===true?'model-ready':'')}>
          <img className="sofa-poster" src={asset('sofa')} alt="Демонстрационный диван D-102 в песочной обивке" width="980" height="610" fetchPriority="high"/>
          {load&&available!==false&&<Suspense fallback={null}><Sofa material={material} reset={reset} onAngle={setAngle} onReady={setAvailable}/></Suspense>}
        </div>
        <div className="rotate-caption">{available!==false?<><Icon name="move"/> Покрутите меня</>:'Статичный вид демонстрационной модели'}</div>
        <div className="material-bar">
          <div className="material-meta"><span>ОБИВКА ДИВАНА</span><strong aria-live="polite">{available===false?swatches[0].name:swatches[material].name}</strong></div>
          <div className="swatches" role="group" aria-label="Материал обивки">{swatches.map((item,i)=><button type="button" className={'swatch swatch-'+i} key={item.name} title={item.name} aria-label={item.name} aria-pressed={i===material} disabled={available!==true} style={{backgroundColor:item.color}} onClick={()=>setMaterial(i)}/>)}</div>
          <button type="button" className="icon-btn reset" title="Сбросить ракурс" aria-label="Сбросить ракурс" disabled={available!==true} onClick={()=>setReset(r=>r+1)}><Icon name="rotate"/></button>
        </div>
      </div>
    </div>
    <div className="hero-index frame"><a href="#services"><Icon name="down"/> Листайте вниз</a><p>Диван — демонстрационная модель</p><span>МОСКВА · С 2003</span></div>
  </section>;
}
function Modal({children,title,close,wide=false,onKey}:{children:ReactNode;title:string;close:()=>void;wide?:boolean;onKey?:(key:string)=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const node=dialog.current!;
    const invoker=document.activeElement as HTMLElement|null;
    node.showModal();
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{node.close();document.body.style.overflow=previous;invoker?.focus({preventScroll:true});};
  },[]);
  return <dialog ref={dialog} className={wide?'dialog gallery-dialog':'dialog'} aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}}} onKeyDown={e=>onKey?.(e.key)}>
    <div className="dialog-top"><h2 id="dialog-title">{title}</h2><button className="icon-btn" onClick={close} aria-label="Закрыть окно" autoFocus><Icon name="close"/></button></div>
    {children}
  </dialog>;
}
function CardImage({name,alt=''}:{name:string;alt?:string}){return <img src={asset(name)} alt={alt} loading="lazy" decoding="async"/>;}
function Gallery({items,index,move,open}:{items:typeof projects;index:number;move:(delta:number)=>void;open:(m:ModalState)=>void}){
  const item=items[index];
  const photo=useRef<HTMLDivElement>(null);
  const start=useRef<number|null>(null);
  const [full,setFull]=useState(false);
  useEffect(()=>{
    const sync=()=>setFull(document.fullscreenElement===photo.current);
    document.addEventListener('fullscreenchange',sync);
    return ()=>document.removeEventListener('fullscreenchange',sync);
  },[]);
  async function toggleFullscreen(){
    try{
      if(document.fullscreenElement===photo.current)await document.exitFullscreen();
      else await photo.current?.requestFullscreen();
    }catch{setFull(false);}
  }
  return <>
    <div ref={photo} className="gallery-photo" onPointerDown={e=>{if(e.pointerType==='touch')start.current=e.clientX;}} onPointerUp={e=>{if(start.current!==null&&Math.abs(e.clientX-start.current)>45)move(e.clientX<start.current?1:-1);start.current=null;}} onPointerCancel={()=>{start.current=null;}}>
      <img key={item.image} src={asset(item.image)} alt={item.title}/>
      <div className="gallery-nav">
        {items.length>1&&<>
          <button className="icon-btn" aria-label="Предыдущий проект" onClick={()=>move(-1)}><Icon name="left"/></button>
          <button className="icon-btn" aria-label="Следующий проект" onClick={()=>move(1)}><Icon name="right"/></button>
        </>}
        {document.fullscreenEnabled&&<button className="icon-btn" aria-label={full?'Выйти из полноэкранного режима':'Открыть на весь экран'} onClick={toggleFullscreen}><Icon name={full?'close':'expand'}/></button>}
      </div>
    </div>
    <div className="gallery-detail">
      <div><p className="meta">{item.kind} · {index+1} / {items.length}</p><p>{item.detail}</p></div>
      <button className="btn primary" onClick={()=>open({kind:'project',preset:services.find(s=>s.id===item.type)?.title,reference:item.title})}>Хочу похожий проект <Icon name="diagonal"/></button>
    </div>
  </>;
}

function App(){
  const [modal,open]=useState<ModalState|null>(null);
  const [filter,setFilter]=useState('all');
  const [stage,setStage]=useState(0);
  const [menu,setMenu]=useState(false);
  const [active,setActive]=useState('');
  const [mapLoaded,setMapLoaded]=useState(false);
  const [clearMessage,setClearMessage]=useState('');
  const [clearBusy,setClearBusy]=useState(false);
  const items=filter==='all'?projects:projects.filter(item=>item.type===filter);
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    if(motion.matches)return;
    const reveal=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        entry.target.classList.add('revealed');reveal.unobserve(entry.target);
      }
    },{threshold:.12});
    document.querySelectorAll('.reveal').forEach(el=>{
      if(el.getBoundingClientRect().top>window.innerHeight)el.classList.add('prepare');
      reveal.observe(el);
    });
    const sections=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting)setActive(entry.target.id);
    },{rootMargin:'-23% 0px -60% 0px'});
    document.querySelectorAll('main section[id]').forEach(s=>sections.observe(s));
    const parallax=document.querySelector<HTMLElement>('.about-image img');
    let raf=0;
    const scroll=()=>{
      if(raf)return;
      raf=requestAnimationFrame(()=>{
        raf=0;if(!parallax)return;
        const bounds=parallax.parentElement!.getBoundingClientRect();
        if(bounds.bottom>0&&bounds.top<innerHeight)parallax.style.setProperty('--shift',Math.max(-24,Math.min(24,(bounds.top-innerHeight/2)*.08))+'px');
      });
    };
    addEventListener('scroll',scroll,{passive:true});
    return ()=>{reveal.disconnect();sections.disconnect();cancelAnimationFrame(raf);removeEventListener('scroll',scroll);};
  },[]);
  const close=()=>open(null);
  const show=(m:ModalState)=>{setMenu(false);setClearMessage('');open(m);};
  const move=(delta:number)=>open(m=>m?.kind==='gallery'?{...m,index:(m.index+delta+items.length)%items.length}:m);
  const service=modal?.kind==='service'?services.find(s=>s.id===modal.id):undefined;
  const title=modal?.kind==='project'?'Расчёт проекта':modal?.kind==='booking'?'Запись на консультацию':modal?.kind==='gallery'?items[modal.index].title:modal?.kind==='privacy'?'Данные на этом устройстве':service?.title||'';
  return <>
    <a className="skip" href="#main">Перейти к содержанию</a>
    <header className="site-header" id="top"><div className="nav-row frame"><Logo/>
      <nav aria-label="Главная навигация" className={menu?'open':''}>{navigation.map(([id,label])=><a href={'#'+id} key={id} onClick={()=>setMenu(false)} aria-current={active===id?'location':undefined}>{label}</a>)}</nav>
      <button className="btn nav-cta outline" onClick={()=>show({kind:'booking'})}>Консультация <Icon name="diagonal"/></button>
      <button className="icon-btn menu-toggle" aria-label={menu?'Закрыть меню':'Открыть меню'} aria-expanded={menu} onClick={()=>setMenu(!menu)}><Icon name={menu?'close':'menu'}/></button>
    </div></header>
    <main id="main">
      <Hero open={show}/>
      <section id="services" className="section frame">
        <div className="section-top reveal"><div><Eyebrow>КАТАЛОГ УСЛУГ</Eyebrow><h2>Под ваше<br/> пространство<span>.</span></h2></div><p>От кухни до встроенного хранения. Выберите направление и расскажите, какую задачу должна решить мебель.</p></div>
        <div className="services-grid">{services.map((item,i)=><article className={'service-card reveal service-'+i} key={item.id}>
          <div className="card-media"><CardImage name={item.image}/><span className="photo-tag">Демо-визуализация</span></div>
          <div className="service-info"><h3>{item.title}</h3><p>{item.short}</p>
          {!item.verified&&<p className="hint">Демо-направление · уточняется в D-102</p>}
          <button className="text-btn" onClick={()=>show({kind:'service',id:item.id})}>Обсудить проект <Icon name="diagonal"/></button></div>
        </article>)}</div>
      </section>
      <section id="projects" className="section portfolio"><div className="frame">
        <div className="section-top reveal"><div><Eyebrow>ГАЛЕРЕЯ</Eyebrow><h2>Идеи в деталях<span>.</span></h2></div><p>Изображения с фирменной обложки D-102 и демонстрационные интерьеры для обсуждения вашего проекта.</p></div>
        <div className="filters" role="group" aria-label="Фильтр галереи">{[['all','Все'],['kitchens','Кухни'],['wardrobes','Шкафы'],['dressing','Гардеробные'],['living','Гостиные'],['bedroom','Спальни'],['bath','Ванные']].map(([id,label])=><button type="button" className="filter" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}</div>
        <div className="portfolio-grid" key={filter}>{items.map((item,index)=><button key={item.title} className="project-card" onClick={()=>show({kind:'gallery',index})}>
          <div className="card-media"><CardImage name={item.image}/><span className="photo-tag">{item.kind}</span><span className="expand-icon"><Icon name="expand"/></span></div><span className="project-title">{item.title}</span>
        </button>)}</div>
      </div></section>
      <section id="about" className="section about frame">
        <div className="about-image reveal"><CardImage name="custom" alt="Встроенная мебель и стеллажи из тёмного дерева"/><span className="photo-tag">Демо-визуализация</span></div>
        <div className="about-copy reveal"><Eyebrow>О СТУДИИ D-102</Eyebrow><h2>С 2003 года<span>.</span></h2><p>Изготавливаем мебель по индивидуальным размерам в Москве. Проектируем её вокруг того, как вы живёте и пользуетесь своим пространством.</p>
          <ul>{['Индивидуальное проектирование и изготовление по вашим размерам','Современные материалы: ЛДСП, МДФ, стекло и металл','Функциональное хранение и внимание к деталям'].map(s=><li key={s}><Icon name="check"/>{s}</li>)}</ul>
          <a className="text-btn" href={vk} target="_blank" rel="noopener noreferrer">Сообщество D-102 <Icon name="diagonal"/></a>
        </div>
      </section>
      <section id="process" className="section process"><div className="frame">
        <div className="section-top reveal"><div><Eyebrow>ЭТАПЫ РАБОТЫ</Eyebrow><h2>От идеи<br/> до монтажа<span>.</span></h2></div><p>Пример пути клиента. Порядок работ, доставку и монтаж нужно уточнить при обсуждении проекта.</p></div>
        <div className="timeline" role="group" aria-label="Этапы работы">{stages.map(([label],i)=><button key={label} aria-pressed={stage===i} onClick={()=>setStage(i)}><span>{String(i+1).padStart(2,'0')}</span>{label}</button>)}</div>
        <div className="stage-detail" key={stage}><h3>{stages[stage][0]}</h3><p>{stages[stage][1]}</p></div>
      </div></section>
      <section className="project-banner">
        <div className="frame reveal"><Eyebrow>КОНФИГУРАТОР МЕБЕЛИ</Eyebrow><h2>Начнём с ваших<br/> размеров.</h2><p>Соберите размеры, материалы и пожелания в техническое задание. Его можно скачать после сохранения.</p>
          <button className="btn dark" onClick={()=>show({kind:'project'})}>Рассчитать стоимость <Icon name="diagonal"/></button></div>
      </section>
      <section id="contacts" className="section frame">
        <div className="section-top reveal"><div><Eyebrow>КОНТАКТЫ</Eyebrow><h2>Обсудим ваш<br/> проект<span>?</span></h2></div><p>Расскажите о вашем пространстве и мебели, которую хотите изготовить.</p></div>
        <div className="contact-grid"><div className="contact-info"><a href={tel} className="contact-phone">{phone}</a><p><Icon name="pin"/> {address}</p><a className="text-btn" href={vk} target="_blank" rel="noopener noreferrer">Мы ВКонтакте <Icon name="diagonal"/></a>
          <button className="btn primary" onClick={()=>show({kind:'booking'})}>Записаться на консультацию <Icon name="calendar"/></button></div><div className="contact-form"><Suspense fallback={<p role="status">Загружаем форму…</p>}><Feedback/></Suspense></div></div>
        <div className="map">
          {mapLoaded?<iframe title="Карта проезда, Тихорецкий бульвар, 1, стр. 80" src={'https://maps.google.com/maps?q='+encodeURIComponent(address)+'&z=15&output=embed'} loading="lazy" referrerPolicy="no-referrer"/>:<div className="map-placeholder"><span className="map-pin"><Icon name="pin"/></span><strong>Тихорецкий бульвар, 1, стр. 80</strong><button className="btn outline" onClick={()=>setMapLoaded(true)}>Загрузить карту</button></div>}
          <a className="text-btn" href={map} target="_blank" rel="noopener noreferrer">Открыть в Яндекс Картах <Icon name="diagonal"/></a>
        </div>
      </section>
    </main>
    <footer><div className="frame footer-inner"><Logo/><p>Демонстрационный сайт D-102</p><button className="text-btn" onClick={()=>show({kind:'privacy'})}>Управление локальными данными</button></div></footer>
    <nav className="mobile-actions" aria-label="Быстрые действия"><a href={tel}><Icon name="phone"/>Позвонить</a><button onClick={()=>show({kind:'project'})}><Icon name="layers"/>Рассчитать</button><button onClick={()=>show({kind:'booking'})}><Icon name="calendar"/>Записаться</button></nav>
    {modal&&<Modal key={modal.kind} title={title} close={close} wide={modal.kind==='gallery'} onKey={key=>{if(modal.kind==='gallery'&&(key==='ArrowLeft'||key==='ArrowRight'))move(key==='ArrowLeft'?-1:1);}}>
      {modal.kind==='service'&&service&&<div className="service-modal"><CardImage name={service.image} alt={service.title}/><p className="meta">Демо-визуализация{!service.verified?' · Возможность изготовления уточняется':''}</p><p>{service.detail}</p><button className="btn primary" onClick={()=>show({kind:'project',preset:service.title})}>Перейти к расчёту <Icon name="diagonal"/></button></div>}
      {modal.kind==='gallery'&&<Gallery items={items} index={modal.index} move={move} open={show}/>}
      {modal.kind==='project'&&<Suspense fallback={<p className="dialog-loading" role="status">Загружаем конфигуратор…</p>}><Configurator preset={modal.preset} reference={modal.reference} close={close}/></Suspense>}
      {modal.kind==='booking'&&<Suspense fallback={<p className="dialog-loading" role="status">Загружаем календарь…</p>}><Booking close={close}/></Suspense>}
      {modal.kind==='privacy'&&<div className="form"><p>Заявки и вложения хранятся в этом браузере. Удаление очистит все демо-заявки на этом устройстве.</p><button className="btn primary" disabled={clearBusy||clearMessage==='Локальные данные удалены.'} onClick={async()=>{setClearBusy(true);try{const {requests}=await import('./storage');await requests.clear();setClearMessage('Локальные данные удалены.');}catch{setClearMessage('Не удалось очистить данные. Попробуйте ещё раз.');}finally{setClearBusy(false);}}}>Удалить локальные заявки</button><p role="status">{clearMessage}</p></div>}
    </Modal>}
  </>;
}

createRoot(document.getElementById('root')!).render(<App/>);
