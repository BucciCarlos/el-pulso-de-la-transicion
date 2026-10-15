import {readFileSync,readdirSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// Read-only inspection of public/dist/source assets. Report stays in frontend.
const root=resolve(import.meta.dirname,'..');
const read=path=>readFileSync(resolve(root,path));
const json=path=>JSON.parse(read(path).toString());
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const walk=path=>readdirSync(path).flatMap(name=>{const f=resolve(path,name);return statSync(f).isDirectory()?walk(f):[f];});
const expected=new Set(['data/manifest.json']);
const checks=[];
const compareOriginals=process.argv.includes('--compare-originals');
for(const family of ['atlas-abierto','ember']){
 const integrity=json(`public/data/${family}/integrity.json`);
 const entries=integrity.archivos??integrity.files;
 const allowed=family==='ember'?['matriz-nacional.json','potencia-nacional.json','huella-climatica.json','fuentes-metadatos.json']:['atlas-abierto-provincial.json','atlas-abierto-centrales.json','atlas-abierto-metadatos.json','ATRIBUCION.md','provincias_web.geojson','provincias_web_insulares_antartida.geojson','cartografia_procedencia.json'];
 assert.deepEqual(Object.keys(entries).sort(),allowed.sort(),'El manifiesto de integridad debe conservar la lista autorizada');
 const integrityPath=`data/${family}/integrity.json`;
 expected.add(integrityPath);
 assert.deepEqual(read(`dist/${integrityPath}`),read(`public/${integrityPath}`));
 for(const [name,entry] of Object.entries(entries)){
  const path=`data/${family}/${name}`;
  const bytes=read(`dist/${path}`);
  assert.equal(bytes.length,entry.bytes,path);
  assert.equal(sha(bytes),entry.sha256,path);
  assert.deepEqual(bytes,read(`public/${path}`));
  const source=family==='ember'?`../research/ember/handoff/${name}`:
   name.startsWith('atlas-')||name==='ATRIBUCION.md'?`../research/atlas-abierto/handoff/${name}`:`../data/processed/${name}`;
  if(compareOriginals){
   if(name==='cartografia_procedencia.json'){
    const original=JSON.parse(read(source)),published=JSON.parse(bytes);
    assert.equal(published.limitaciones.length,original.limitaciones.length);
    assert.match(published.limitaciones[5],/métricas diferentes/);
    published.limitaciones[5]=original.limitaciones[5];
    assert.deepEqual(published,original,'Solo se autoriza la aclaración de métricas en limitaciones[5]');
   }else assert.deepEqual(bytes,read(source),`Original alterado o copia distinta: ${path}`);
  }
  expected.add(path);
  checks.push({path,bytes:bytes.length,sha256:sha(bytes),source});
 }
}
const actual=walk(resolve(root,'dist/data')).map(path=>relative(resolve(root,'dist'),path));
assert.deepEqual(actual.sort(),[...expected].sort(),'Archivo de datos no autorizado en dist');
assert.deepEqual(read('dist/data/manifest.json'),read('public/data/manifest.json'));
const manifest=json('dist/data/manifest.json');
assert.equal(manifest.modules.atlas.status,'atlas-open-r1');
for(const module of ['matriz','potencia','clima'])assert.equal(manifest.modules[module].status,'ember-r1');
for(const module of Object.values(manifest.modules))assert.equal(module.integrationApproved,true);
assert.equal(manifest.modules.atlas.publicationApproved,true,'Atlas cuenta con aprobación editorial y licencia pública documentada');
for(const module of ['matriz','potencia','clima'])assert.equal(manifest.modules[module].publicationApproved,true,`${module} debe reflejar la aprobación editorial y la licencia CC BY de Ember`);
const files=walk(resolve(root,'dist')).map(path=>({path:relative(resolve(root,'dist'),path),bytes:statSync(path).size}));
for(const file of files){
 assert(file.path==='index.html'||expected.has(file.path)||/^assets\/index-[\w-]+\.(js|css)$/.test(file.path)||/^assets\/source-(sans-3|serif-4)-latin-wght-normal-[\w-]+\.woff2$/.test(file.path)||/^licenses\/source-(sans-3|serif-4)-OFL\.txt$/.test(file.path),`Archivo fuera del conjunto público: ${file.path}`);
 assert(!/\.(csv|xlsx?|zip|pdf|map)$/i.test(file.path),`Archivo original o no autorizado: ${file.path}`);
 if(!file.path.endsWith('.woff2')){
  const content=read(`dist/${file.path}`).toString();
  assert(!/\/home\/|\/Users\/|file:\/\/|127\.0\.0\.1|__local-review|data\/processed|comparison_cammesa_internal|comparacion_.*INTERNO|-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|sk-proj-[A-Za-z0-9_-]{20}/.test(content),`Referencia privada o posible secreto: ${file.path}`);
 }
 if(file.path.endsWith('.js')){
  const code=read(`dist/${file.path}`).toString();
  for(const forbidden of ['__local-review','renovables_provincia_total_anual.csv','parques_eolicos_solares_anual.csv','cammesaweb.cammesa.com'])assert(!code.includes(forbidden),`Referencia privada en bundle: ${forbidden}`);
 }
}
const report={checkedAt:new Date().toISOString(),status:'passed',compareOriginals,datasets:checks,files,dataFiles:actual,scope:'Assets públicos Atlas/Ember; sin originales restringidos ni puente privado. Escaneo de patrones de secretos y lista cerrada; no equivale a garantía universal. Publicación pendiente.'};
mkdirSync(resolve(root,'reports'),{recursive:true});
writeFileSync(resolve(root,'reports/inspeccion-dist-r4.json'),JSON.stringify(report,null,2)+'\n');
console.log(`Inspección dist: ${files.length} archivos, ${actual.length} assets de datos, hashes coincidentes; originales ${compareOriginals?'comparados (excepción editorial R4 validada)':'no requeridos'}. Sin datasets restringidos detectados.`);
