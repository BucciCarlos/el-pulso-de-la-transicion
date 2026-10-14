import {describe,it,expect,vi} from 'vitest';
import {act,renderHook,waitFor} from '@testing-library/react';
import {useDataset,useQuery,validateQuery} from '../src/hooks';
import {MemoryRouter} from 'react-router-dom';
import type {ReactNode} from 'react';
import {defaults} from '../src/domain';
import {loadModule} from '../src/data';
import type {Dataset,ModuleId} from '../src/types';
vi.mock('../src/data',()=>({loadModule:vi.fn()}));
const dataset=(module:ModuleId):Dataset=>({module,releaseId:'test',source:{label:'Fixture',url:'https://example.org',coverage:'Test',note:'Test'},energy:[{year:2015,technology:'total',provinceId:'06',province:'Test',value:0,quality:'observed',share:null,source:'Test'},{year:2025,technology:'total',provinceId:'06',province:'Test',value:1,quality:'observed',share:100,source:'Test'}],capacity:[],climate:[],parks:[]});
describe('Carga y consulta',()=>{
  it('conserva filtros pendientes al alternar Antes/Ahora y seleccionar provincias',async()=>{
    const d=dataset('atlas');d.energy=[2013,2015,2019].map(year=>({...d.energy[0],year}));
    const wrapper=({children}:{children:ReactNode})=><MemoryRouter initialEntries={['/atlas']}>{children}</MemoryRouter>;
    const {result}=renderHook(()=>useQuery('atlas',d),{wrapper});
    act(()=>result.current.setDraft({...result.current.draft,start:2013,measure:'aporte'}));
    act(()=>result.current.updateApplied({...result.current.query,visible:'antes'}));
    await waitFor(()=>expect(result.current.query.visible).toBe('antes'));
    expect(result.current.query.start).toBe(2015);expect(result.current.draft).toMatchObject({start:2013,measure:'aporte',visible:'antes'});expect(result.current.message).toContain('Hay cambios sin aplicar');
    act(()=>result.current.updateApplied({...result.current.query,provinces:['06']}));
    await waitFor(()=>expect(result.current.query.provinces).toEqual(['06']));
    expect(result.current.draft).toMatchObject({start:2013,measure:'aporte',provinces:['06']});
    act(()=>result.current.apply(result.current.draft));
    await waitFor(()=>expect(result.current.query.start).toBe(2013));expect(result.current.dirty).toBe(false);expect(result.current.query.measure).toBe('aporte');
  });
  it('Restablecer descarta el borrador mediante una acción explícita',async()=>{
    const d=dataset('atlas');d.energy=[2013,2015,2019].map(year=>({...d.energy[0],year}));
    const wrapper=({children}:{children:ReactNode})=><MemoryRouter initialEntries={['/atlas']}>{children}</MemoryRouter>;
    const {result}=renderHook(()=>useQuery('atlas',d),{wrapper});
    act(()=>result.current.setDraft({...result.current.draft,start:2013}));
    act(()=>result.current.reset());
    await waitFor(()=>expect(result.current.draft.start).toBe(2015));expect(result.current.dirty).toBe(false);
  });
  it('cancela el recurso anterior y descarta su respuesta tardía',async()=>{
    const pending:((value:Dataset)=>void)[]=[],signals:AbortSignal[]=[];
    vi.mocked(loadModule).mockImplementation((_,signal)=>{signals.push(signal);return new Promise(resolve=>pending.push(resolve));});
    const {result,rerender}=renderHook(({module})=>useDataset(module),{initialProps:{module:'atlas' as ModuleId}});
    rerender({module:'matriz'});expect(signals[0].aborted).toBe(true);
    await act(async()=>pending[0](dataset('atlas')));expect(result.current.state.status).toBe('loading');
    await act(async()=>pending[1](dataset('matriz')));expect(result.current.state).toMatchObject({status:'ready',data:{module:'matriz'}});
  });
  it('permite reintentar un error sin conservar números viejos',async()=>{
    vi.mocked(loadModule).mockRejectedValueOnce(new Error('Fallo')).mockResolvedValueOnce(dataset('atlas'));
    const {result}=renderHook(()=>useDataset('atlas'));await waitFor(()=>expect(result.current.state.status).toBe('error'));
    act(()=>result.current.retry());await waitFor(()=>expect(result.current.state.status).toBe('ready'));
  });
  it('rechaza períodos invertidos y provincias desconocidas',()=>{
    expect(validateQuery({...defaults('atlas'),start:2025,end:2015},dataset('atlas'))).toContain('inicial');
    expect(validateQuery({...defaults('atlas'),provinces:['99']},dataset('atlas'))).toContain('desconocida');
  });
  it('un destino nacional no hereda una provincia del Atlas',()=>expect(validateQuery({...defaults('matriz'),provinces:['06']},dataset('matriz'))).toContain('no admite'));
  it('no elige un método climático sin un recurso compatible',()=>expect(validateQuery({...defaults('clima'),start:2015,end:2025,method:'bm'},dataset('clima'))).toContain('no está aprobado'));
});
