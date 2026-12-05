modules["mock-operations-shared.js"]=(()=>{
const {arrow:drawArrow, label:drawLabel, line:drawLine, mark:drawMark}=modules["insight-draw.js"];

const arrow = drawArrow;
const label = drawLabel;
const line = drawLine;
const mark = drawMark;
const ink = '#263e37';
const teal = '#216c61';
const copper = '#9b5937';
const violet = '#57537d';
const grid = '#bbc9bd';

const fmt = (value, digits=2) => Number(value.toFixed(digits)).toString();

function exercise({steps, draw, ...spec}) {
  return {spec, operation:{steps, draw}};
}

function head(svg, text, x=22) {
  label(svg, x, 22, text, {'font-size':15, 'font-weight':650});
}

function caption(svg, text, x=22, y=185, fill=ink) {
  label(svg, x, y, text, {fill, 'font-size':14});
}

function point(svg, x, y, fill=teal, r=4.5) {
  mark(svg, 'circle', {cx:x, cy:y, r, fill, stroke:'#f8f7ef', 'stroke-width':1.3});
}

function box(svg, x, y, width, height, fill='#e4ece4', stroke=grid) {
  mark(svg, 'rect', {x,y,width,height,rx:3,fill,stroke,'stroke-width':1.4});
}

function curve(svg, x, y, {xs, ys, lines, xLabel, yLabel, guides=[], color=copper}) {
  const x0=53, x1=450, y0=40, y1=147;
  const px=t=>x0+(x1-x0)*(t-xs[0])/(xs[1]-xs[0]);
  const py=v=>y1-(y1-y0)*(v-ys[0])/(ys[1]-ys[0]);
  head(svg,yLabel,16);
  for(const v of [ys[0],(ys[0]+ys[1])/2,ys[1]]){
    line(svg,x0,py(v),x1,py(v),{stroke:grid,'stroke-width':1});
    label(svg,x0-7,py(v)+4,fmt(v),{'text-anchor':'end','font-size':12});
  }
  line(svg,x0,y0,x0,y1);
  for(const t of [xs[0],xs[1]])label(svg,px(t),y1+18,fmt(t),{'text-anchor':'middle','font-size':12});
  caption(svg,xLabel,270);
  for(const {fn,stroke=teal,domain=xs} of lines){
    const path=Array.from({length:81},(_,i)=>{
      const t=domain[0]+(domain[1]-domain[0])*i/80;
      return px(t).toFixed(2)+','+py(Math.max(ys[0],Math.min(ys[1],fn(t)))).toFixed(2);
    }).join(' ');
    mark(svg,'polyline',{points:path,fill:'none',stroke,'stroke-width':2.2});
  }
  for(const [t,v,fill] of guides)point(svg,px(t),py(v),fill,3.5);
  line(svg,px(x),y0,px(x),y1,{stroke:color,'stroke-width':1,'stroke-dasharray':'4 3'});
  point(svg,px(x),py(y),color);
}

function bars(svg, items, {unit='', scale=0}={}) {
  const max=scale||Math.max(1e-9,...items.map(item=>Math.abs(item[1])));
  const top=38, spacing=130/items.length;
  for(const [i,[name,value,color=teal]] of items.entries()){
    const y=top+i*spacing;
    caption(svg,name,20,y+14);
    box(svg,174,y,210,19,'#edf0e8','none');
    box(svg,174,y,210*Math.min(1,Math.abs(value)/max),19,color,'none');
    const digits=Number.isInteger(value)?0:3;
    label(svg,459,y+15,fmt(value,digits)+(unit?' '+unit:''),{'text-anchor':'end','font-size':14});
  }
}

function ring(svg,x,y,r,stroke=teal,fill='none'){
  mark(svg,'circle',{cx:x,cy:y,r,stroke,fill,'stroke-width':1.7});
}

return {arrow, label, line, mark, ink, teal, copper, violet, fmt, exercise, head, caption, point, box, curve, bars, ring};
})();
