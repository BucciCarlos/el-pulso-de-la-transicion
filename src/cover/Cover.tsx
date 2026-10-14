import {useEffect,useRef,type ReactNode} from 'react';
import {Link,NavLink} from 'react-router-dom';
import './cover.css';
import {questions,titles} from '../catalog';
import {useDataset} from '../hooks';
import {Status} from '../components/Common';
import type {LoadState,ModuleId} from '../types';
import {NationalChapter} from './NationalChapter';
import {TerritoryChapter} from './TerritoryChapter';
import {ClimateChapter} from './ClimateChapter';

const modules:ModuleId[]=['atlas','matriz','potencia','clima'];

function Pending({eyebrow,title,state,retry}:{eyebrow:string;title:string;state:LoadState;retry:()=>void}){
 return <section className="cover-chapter cover-pending" aria-label={title}>
  <div className="cover-inner"><p className="cover-eyebrow">{eyebrow}</p><h2>{title}</h2><div className="cover-state"><Status state={state} retry={retry}/></div></div>
 </section>;
}
const Block=({children}:{children:ReactNode})=><div className="cover-inner">{children}</div>;

export function Cover(){
 const ember=useDataset('matriz');
 const atlas=useDataset('atlas');
 const title=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{
  document.title='El pulso de la transición — Cómo cambió la electricidad argentina';
  title.current?.focus({preventScroll:true});
 },[]);
 const emberData=ember.state.status==='ready'&&ember.state.data.ember?ember.state.data:null;
 const atlasData=atlas.state.status==='ready'&&atlas.state.data.atlasOpen?atlas.state.data:null;
 return <>
  <header className="cover-bar">
   <Block>
    <nav aria-label="Módulos" className="cover-nav">
     <NavLink to="/" end>Portada</NavLink>
     {modules.map(id=><NavLink key={id} to={`/${id}`}>{titles[id]}</NavLink>)}
    </nav>
   </Block>
  </header>
  <main id="contenido" className="cover">
   <div className="cover-hero">
    <Block>
     <div className="cover-title">
      <p className="cover-kicker">Electricidad, territorio y clima en Argentina</p>
      <h1 ref={title} tabIndex={-1}>El pulso de la transición</h1>
      <p className="cover-lead">Recorré los años y mirá cómo cambió de qué está hecha la electricidad que se genera en Argentina.</p>
     </div>
     {emberData?<NationalChapter data={emberData}/>:<div className="cover-state cover-chart-state"><Status state={ember.state} retry={ember.retry}/></div>}
    </Block>
   </div>
   {atlasData?<TerritoryChapter data={atlasData} retry={atlas.retry}/>:<Pending eyebrow="Capítulo 2 · El territorio" title="Dónde comenzó el despegue renovable" state={atlas.state} retry={atlas.retry}/>}
   {emberData?<ClimateChapter data={emberData}/>:<Pending eyebrow="Capítulo 3 · La huella climática" title="La intensidad de las emisiones de la electricidad, estimada" state={ember.state} retry={ember.retry}/>}
   <section id="modulos" className="cover-gateway" aria-labelledby="modulos-titulo">
    <Block>
     <h2 id="modulos-titulo">Explorá los datos en detalle</h2>
     <ul>{modules.map(id=><li key={id}><Link to={`/${id}`}><strong>{titles[id]}</strong><span>{questions[id]}</span><em aria-hidden="true">Abrir →</em></Link></li>)}</ul>
    </Block>
   </section>
   <section id="fuentes" className="cover-sources" aria-labelledby="fuentes-titulo">
    <Block>
     <h2 id="fuentes-titulo">Fuentes y límites de lectura</h2>
     <div className="cover-source-grid">
      <div>
       <h3>Capítulos 1 y 3 · Ember</h3>
       <p>Generación bruta anual de Argentina, 2015–2025, sin importaciones. Las emisiones y la intensidad son estimaciones de ciclo de vida de Ember.</p>
       {emberData&&<p><a href={emberData.source.url}>{emberData.source.label}</a> · <a href={emberData.source.licenseUrl}>CC BY 4.0</a> · <a href={emberData.source.methodologyUrl}>Metodología</a></p>}
      </div>
      <div>
       <h3>Capítulo 2 · Secretaría de Energía</h3>
       <p>Generación neta del mercado eléctrico mayorista de las renovables de la Ley 27.191, 2013–2019, ubicada según la instalación.</p>
       {atlasData&&<p><a href={atlasData.source.url}>{atlasData.source.label}</a> · <a href={atlasData.source.licenseUrl}>CC BY 4.0</a>{atlasData.geometrySource&&<> · Límites: <a href={atlasData.geometrySource.url}>Georef/IGN</a></>}</p>}
      </div>
      <div>
       <h3>Qué no se mezcla</h3>
       <p>Ember y la Secretaría de Energía miden universos y denominadores distintos (bruta frente a neta, otra clasificación, otros años). Sus cifras no se suman ni se comparan entre sí.</p>
      </div>
     </div>
     {(emberData?.source.attribution||atlasData?.source.attribution)&&<details className="cover-details">
      <summary>Atribuciones completas</summary>
      {emberData?.source.attribution&&<p>{emberData.source.attribution}</p>}
      {atlasData?.source.attribution&&<p>{atlasData.source.attribution}</p>}
     </details>}
    </Block>
   </section>
  </main>
 </>;
}
