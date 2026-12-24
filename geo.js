// Plate Carrée, coordinates in WGS84. No map-specific offsets or crop.
export const WIDTH = 3600, HEIGHT = 1800;
const rad = Math.PI / 180, eps = 1e-10;
export function project(lon, lat) {
  return [((lon + 180) / 360) * WIDTH, ((90 - lat) / 180) * HEIGHT];
}
const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
const norm = v => Math.hypot(...v);
const unit = v => v.map(x=>x/norm(v));
const vector = ({lat,lon}) => [Math.cos(lat*rad)*Math.cos(lon*rad),Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad)];
const lonLat = v => [Math.atan2(v[1],v[0])/rad,Math.atan2(v[2],Math.hypot(v[0],v[1]))/rad];
function arcPoint(a, tangent, angle, t) {
  return lonLat(a.map((x,i)=>x*Math.cos(angle*t)+tangent[i]*Math.sin(angle*t)));
}
const fmt = v => Number(v.toFixed(3));
const path = points => points.map(([x,y],i)=>`${i?'L':'M'}${fmt(x)},${fmt(y)}`).join(' ');
// Sample the unique shortest spherical arc (antipodes have no unique great circle).
// At an antimeridian crossing, bisect the spherical interpolation itself to get latitude.
export function greatCirclePaths(from,to) {
  const a=vector(from), b=vector(to), cos=Math.max(-1,Math.min(1,dot(a,b)));
  const orth=b.map((v,i)=>v-cos*a[i]), sin=norm(orth), angle=Math.atan2(sin,cos);
  if(angle<eps) return [];
  let tangent;
  if(sin<eps) {
    const axis=Math.abs(a[2])<.9?[0,0,1]:[0,1,0];
    tangent=unit(axis.map((v,i)=>v-dot(axis,a)*a[i]));
  } else tangent=orth.map(v=>v/sin);
  const steps=Math.max(2,Math.ceil(angle/rad));
  const at=t=>arcPoint(a,tangent,angle,t);
  const start=[from.lon,from.lat], end=[to.lon,to.lat];
  let prev=start, t0=0, pieces=[], current=[project(...start)];
  for(let i=1;i<=steps;i++){
    const t1=i/steps, p=i===steps?end:at(t1), diff=p[0]-prev[0];
    if(Math.abs(diff)>180){
      const edge=diff<0?180:-180;
      let lo=t0,hi=t1;
      const unwrap=lon=>{while(lon-prev[0]>180)lon-=360;while(lon-prev[0]<-180)lon+=360;return lon;};
      for(let j=0;j<36;j++){const mid=(lo+hi)/2; if((unwrap(at(mid)[0])-edge)*(edge===180?1:-1)<0)lo=mid;else hi=mid;}
      const lat=at((lo+hi)/2)[1];
      current.push(project(edge,lat)); pieces.push(current);
      current=[project(-edge,lat)];
    }
    current.push(project(...p));prev=p;t0=t1;
  }
  pieces.push(current);
  return pieces.filter(points=>points.length>1).map(path);
}
