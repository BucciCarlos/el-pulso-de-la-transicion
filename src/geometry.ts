import {geoArea} from 'd3-geo';
import type {ProvincesGeo} from './types';
import type {Polygon} from 'geojson';

// RFC 7946 rings use the opposite winding from D3's spherical convention.
// Reverse only the rendering copy, preserving holes and the source file.
export function forD3(geometry:ProvincesGeo):ProvincesGeo {
  const polygon=(coordinates:Polygon['coordinates'])=>geoArea({type:'Polygon',coordinates})>2*Math.PI?coordinates.map(ring=>[...ring].reverse()):coordinates;
  return {...geometry,features:geometry.features.map(f=>({...f,geometry:f.geometry.type==='Polygon'?{type:'Polygon',coordinates:polygon(f.geometry.coordinates)}:{type:'MultiPolygon',coordinates:f.geometry.coordinates.map(polygon)}}))};
}
