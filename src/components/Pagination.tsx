type Props={total:number;page:number;pageSize:number;onPage:(page:number)=>void;onPageSize:(size:number)=>void;label:string};
export function Pagination({total,page,pageSize,onPage,onPageSize,label}:Props){
 const pages=Math.max(1,Math.ceil(total/pageSize)),current=Math.min(page,pages),first=total===0?0:(current-1)*pageSize+1,last=Math.min(total,current*pageSize);
 return <nav className="pagination" aria-label={`Paginación: ${label}`}>
  <label>Filas por página<select value={pageSize} onChange={e=>{onPageSize(Number(e.target.value));onPage(1);}}><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></label>
  <p role="status" aria-live="polite">{`Página ${current} de ${pages} · ${first}–${last} de ${total} registros`}</p>
  <div><button type="button" className="secondary" onClick={()=>onPage(Math.max(1,current-1))} disabled={current<=1}>Anterior</button><button type="button" className="secondary" onClick={()=>onPage(Math.min(pages,current+1))} disabled={current>=pages}>Siguiente</button></div>
 </nav>;
}
