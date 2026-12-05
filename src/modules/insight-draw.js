modules["insight-draw.js"]=(()=>{
const namespace='http://www.w3.org/2000/svg';
function mark(svg,tag,attrs={},value){
  const node=svg.ownerDocument.createElementNS(namespace,tag);
  for(const [key,val] of Object.entries(attrs))node.setAttribute(key,String(val));
  if(value!=null)node.textContent=String(value);
  svg.append(node);
  return node;
}
function line(svg,x1,y1,x2,y2,options={}){
  return mark(svg,'line',{x1,y1,x2,y2,stroke:'#334f47','stroke-width':1.8,...options});
}
function arrow(svg,x1,y1,x2,y2,options={}){
  const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy);
  if(length<.03)return;
  const scale=Math.min(7,length*.33),a=dx*scale/length,b=dy*scale/length;
  const d='M '+x1+' '+y1+' L '+x2+' '+y2+' M '+(x2-a+.5*b)+' '+(y2-b-.5*a)+' L '+x2+' '+y2+' L '+(x2-a-.5*b)+' '+(y2-b+.5*a);
  return mark(svg,'path',{d,fill:'none',stroke:'#226957','stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round',...options});
}
function label(svg,x,y,value,options={}){
  return mark(svg,'text',{x,y,fill:'#263e37','font-size':15,'text-anchor':'start',...options},value);
}

return {mark, line, arrow, label};
})();
