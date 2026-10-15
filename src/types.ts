import type {OpenAtlasBundle,AtlasState} from './atlasOpen';
import type { EmberBundle } from './ember';
import type { FeatureCollection, Polygon, MultiPolygon } from 'geojson';
export type ModuleId = 'atlas' | 'matriz' | 'potencia' | 'clima';
export type Quality = 'observed' | 'published' | 'estimated' | 'missing' | 'not_applicable' | 'partial' | 'anomaly';
export interface Datum { value: number | null; quality: Quality; note?: string }
export interface EnergyRow extends Datum { year: number; technology: string; provinceId?: string; province?: string; share: number | null; source: string; atlasState?:AtlasState; partialYear?:boolean; monthsWithRecords?:number; nationalDenominator?:number; validatedRank?:number|null }
export interface CapacityRow { year: number; technology: string; installed: Datum; generation: Datum; factor: Datum; method: string; source: string }
export interface ParkRow { year: number; id: string; name: string; technology: string; capacity: Datum; generation: Datum; factor: Datum; source: string }
export interface ClimateRow extends Datum { year: number; method: string }
export interface Source { label: string; url: string; coverage: string; note: string; license?:string; licenseUrl?:string; methodologyUrl?:string; attribution?:string }
export interface GeometryProperties { provinceId: string; name: string; anchor?: [number,number]; punto_seleccion?:[number,number]; selector_puntual?:boolean; grupo_representacion?:string; geometria_parcial?:boolean }
export type ProvincesGeo = FeatureCollection<Polygon | MultiPolygon, GeometryProperties>;
export interface Dataset { module: ModuleId; releaseId: string; energy: EnergyRow[]; atlasTotals?:EnergyRow[]; capacity: CapacityRow[]; parks: ParkRow[]; climate: ClimateRow[]; geometry?: ProvincesGeo; geometryInsets?:ProvincesGeo; geometrySource?:Source; geometryMessage?: string; source: Source; defaultMethod?: string; ember?:EmberBundle; atlasOpen?:OpenAtlasBundle }
export interface Query { technology: string; measure: 'gwh' | 'aporte'; start: number; end: number; visible: 'antes' | 'ahora'; provinces: string[]; method: string; view: 'area' | 'linea' }
export type LoadState = {status:'loading'} | {status:'unavailable'|'error'; message:string} | {status:'ready'; data:Dataset};
export interface ReadyModule { status:'ready'; publicationApproved:true; path:string; source:Source; geometryPath?:string; geometryInsetsPath?:string; geometrySource?:Source; defaultMethod?:string }
export interface Manifest { schemaVersion:1; releaseId:string; modules:Record<ModuleId, ReadyModule | {status:'atlas-open-r1';integrationApproved:true;publicationApproved:boolean;path:string;metadataPath:string;centralesPath:string;geometryPath:string;geometryInsetsPath:string;geometrySource:Source} | {status:'ember-r1';integrationApproved:true;publicationApproved:boolean;path:string} | {status:'unavailable';message:string}> }
