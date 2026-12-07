const f=(v,d=5)=>Number(v).toFixed(d);
export function geometrySVG(g){
 const p=(u,v,k)=>[58+u*350+v*95,65+v*155+k*32];
 const points=(coords,k)=>coords.map(([u,v])=>p(u,v,k).join(',')).join(' ');
 let planes='';
 for(let k=0;k<5;k++){
  const central=k===2;const edge=central?'#087f80':'#8ea9b5';
  planes+=`<polygon points="${points([[0,0],[1,0],[1,1],[0,1]],k)}" fill="${central?'#d8eeeb':'#f2f7f9'}" fill-opacity="${central?.8:.48}" stroke="${edge}" stroke-width="${central?2.5:1}"/>`;
  if(central){planes+=`<polygon points="${points([[.01,.03],[.985,.03],[.985,.97],[.01,.97]],k)}" fill="none" stroke="#cf6b35" stroke-width="2" stroke-dasharray="6 4"/>`;for(let r=0;r<5;r++)for(let c=0;c<13;c++){const [x,y]=p(.04+c*.075,.08+r*.20,k);planes+=`<circle cx="${x}" cy="${y}" r="1.7" fill="#087f80"/>`;}}
  const [x,y]=p(1,1,k);planes+=`<text x="${x+13}" y="${y+6}" font-size="16" fill="${edge}">${g.plane_indices[k]}${central?' · evaluation':''}</text>`;
 }
 return `<svg viewBox="0 0 1060 440" role="img" aria-labelledby="geometry-title geometry-desc"><title id="geometry-title">Five synchronized planar velocity measurements and their spatial footprint</title><desc id="geometry-desc">Five x-y measurement planes at fixed spanwise z. Plane 50 is the central quantitative evaluation plane. Dashed orange boundary is the PIV vector-centre rectangle. Plane spacing ${f(g.delta_z,6)} in native coordinates, approximately ${f(g.delta_z_plus,2)} wall units. The interrogation windows have 32 pixels per side and a 16-pixel vector spacing. Perspective and plane separation are schematic.</desc><defs><marker id="geo-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse"><path d="M0 0 L7 3.5 L0 7Z" fill="#526974"/></marker></defs><text x="48" y="30" font-size="19" font-weight="700" fill="#142f3d">Five x–y planes at fixed z</text>${planes}<path d="M58 355 H205" stroke="#526974" stroke-width="1.5" marker-end="url(#geo-arrow)"/><text x="105" y="379" font-size="16" fill="#526974">x · streamwise</text><path d="M45 216 L14 158" stroke="#526974" stroke-width="1.5" marker-end="url(#geo-arrow)"/><text x="12" y="145" font-size="16" fill="#526974">y</text><path d="M408 97 H574 M408 129 H574" fill="none" stroke="#8ea9b5" stroke-dasharray="4 3"/><path d="M574 97 V129" stroke="#526974" marker-start="url(#geo-arrow)" marker-end="url(#geo-arrow)"/><text x="594" y="94" font-size="16" fill="#142f3d">Δz ≈ ${f(g.delta_z,6)}</text><text x="594" y="118" font-size="16" fill="#526974">≈ ${f(g.delta_z_plus,2)} wall units</text><text x="594" y="145" font-size="16" fill="#526974">Stack span ≈ ${f(g.stack_span,5)}</text><text x="660" y="190" font-size="18" font-weight="700" fill="#142f3d">PIV interrogation footprint</text><rect x="663" y="211" width="126" height="126" fill="#e8f5f3" stroke="#087f80" stroke-width="2"/><rect x="726" y="211" width="126" height="126" fill="#315d88" fill-opacity=".12" stroke="#315d88" stroke-width="2"/><circle cx="726" cy="274" r="4" fill="#087f80"/><circle cx="789" cy="274" r="4" fill="#315d88"/><path d="M726 350 H789" stroke="#526974" marker-start="url(#geo-arrow)" marker-end="url(#geo-arrow)"/><text x="660" y="385" font-size="16" fill="#142f3d">32 × 32 pixels · 50% overlap</text><text x="660" y="410" font-size="16" fill="#526974">16-pixel spacing between vectors</text><text x="48" y="416" font-size="16" fill="#526974">31 × 99 vectors per plane; dots and plane separation are schematic.</text></svg>`;
}

const trunkColor='#315d88';
export const networkGraph={
 nodes:[
  {id:'coordinates',x:340,y:56,w:440,h:64,title:'x, y, z, t',detail:'4 coordinate inputs',input:4,output:4},
  {id:'standardize',x:340,y:150,w:440,h:64,title:'Coordinate standardization',detail:'Training coordinate means / standard deviations',input:4,output:4},
  {id:'fourier',x:340,y:244,w:440,h:64,title:'Fourier features: 4 → 128',detail:'64 fixed frequencies · sine + cosine',input:4,output:128},
  {id:'shared1',x:410,y:386,w:300,h:56,title:'Linear 128 → 128',detail:'tanh',input:128,output:128},
  {id:'shared2',x:410,y:474,w:300,h:56,title:'Linear 128 → 128',detail:'tanh',input:128,output:128},
  {id:'split',x:560,y:592,point:true,input:128,output:128},
  ...[{key:'uv',center:210,color:'#315d88',count:2},{key:'w',center:560,color:'#087f80',count:1},{key:'p',center:910,color:'#b56b33',count:1}].flatMap(h=>[
   {id:h.key+'1',x:h.center-122,y:668,w:244,h:56,title:'Linear 128 → 64',detail:'tanh',input:128,output:64,color:h.color},
   {id:h.key+'2',x:h.center-122,y:756,w:244,h:56,title:'Linear 64 → 64',detail:'tanh',input:64,output:64,color:h.color},
   {id:h.key+'out',x:h.center-122,y:844,w:244,h:56,title:'Linear 64 → '+h.count,detail:h.count+' raw '+(h.count===1?'value':'values'),input:64,output:h.count,color:h.color}
  ]),
  {id:'join',x:560,y:964,point:true,input:[2,1,1],output:4},
  {id:'concatenate',x:340,y:1006,w:440,h:64,title:'Concatenate: 2 + 1 + 1 = 4',detail:'o_u, o_v, o_w, o_p',input:4,output:4},
  {id:'native',x:310,y:1106,w:500,h:74,title:'Affine conversion to native fields',detail:'u, v, w, Π = p / ρ',input:4,output:4}
 ],
 edges:[
  {from:'coordinates',to:'standardize',d:'M560 120 V148'},
  {from:'standardize',to:'fourier',d:'M560 214 V242'},
  {from:'fourier',to:'shared1',d:'M560 308 V384'},
  {from:'shared1',to:'shared2',d:'M560 442 V472'},
  {from:'shared2',to:'split',d:'M560 530 V592',arrow:false},
  ...[{key:'uv',x:210,color:'#315d88'},{key:'w',x:560,color:'#087f80'},{key:'p',x:910,color:'#b56b33'}].flatMap(h=>[
   {from:'split',to:h.key+'1',d:'M560 592 H'+h.x+' V666',color:h.color},
   {from:h.key+'1',to:h.key+'2',d:'M'+h.x+' 724 V754',color:h.color},
   {from:h.key+'2',to:h.key+'out',d:'M'+h.x+' 812 V842',color:h.color},
   {from:h.key+'out',to:'join',d:'M'+h.x+' 900 V964 H560',color:h.color,arrow:false}
  ]),
  {from:'join',to:'concatenate',d:'M560 964 V1004'},
  {from:'concatenate',to:'native',d:'M560 1070 V1104'}
 ]
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
const svgText=(x,y,s,size=22,bold=false,color='#142f3d',anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+(bold?'700':'400')+'" fill="'+color+'">'+esc(s)+'</text>';
const headDefs=[{x:60,key:'uv',label:'u / v head',color:'#315d88'},{x:410,key:'w',label:'w head',color:'#087f80'},{x:760,key:'p',label:'Pressure head',color:'#b56b33'}];
function networkBody(prefix){
 const marker=c=>prefix+'-'+(c==='#087f80'?'teal':c==='#b56b33'?'amber':'blue');
 const defs='<defs>'+['#315d88','#087f80','#b56b33'].map(c=>'<marker id="'+marker(c)+'" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7Z" fill="'+c+'"/></marker>').join('')+'</defs>';
 const group=(x,y,w,h,color,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="13" fill="'+fill+'" stroke="'+color+'" stroke-width="1.5"/>';
 const backgrounds=group(340,340,440,208,'#87b3c8','#eef5fa')+headDefs.map(h=>group(h.x,620,300,304,h.color,'#f8fbfc')).join('');
 const edges=networkGraph.edges.map(e=>{const color=e.color||trunkColor;return '<path data-from="'+e.from+'" data-to="'+e.to+'" d="'+e.d+'" stroke="'+color+'" stroke-width="2.5" fill="none"'+(e.arrow===false?'':' marker-end="url(#'+marker(color)+')"')+'/>';}).join('');
 const flowMarks=headDefs.map(h=>'<path d="M'+(h.x+150)+' 930 V950" stroke="'+h.color+'" stroke-width="2.5" fill="none" marker-end="url(#'+marker(h.color)+')"/>').join('');
 const nodes=networkGraph.nodes.map(n=>{
  if(n.point)return '<circle data-node="'+n.id+'" cx="'+n.x+'" cy="'+n.y+'" r="5" fill="'+trunkColor+'"/>';
  const color=n.color||trunkColor;const fill=n.id==='native'?'#e6f4ef':n.id==='concatenate'?'#f1f5f8':'white';
  return '<g data-node="'+n.id+'"><rect x="'+n.x+'" y="'+n.y+'" width="'+n.w+'" height="'+n.h+'" rx="8" fill="'+fill+'" stroke="'+color+'" stroke-width="1.7"/>'+svgText(n.x+n.w/2,n.y+25,n.title,22,true)+svgText(n.x+n.w/2,n.y+48,n.detail,n.id==='standardize'?19:20,false,'#405c6b')+'</g>';
 }).join('');
 return defs+backgrounds+edges+flowMarks+nodes+
 svgText(358,369,'SHARED TRUNK',19,true,'#315d88','start')+
 svgText(52,580,'Three parallel heads · the same 128 shared features',20,true,'#405c6b','start')+
 headDefs.map(h=>svgText(h.x+12,648,h.label,19,true,h.color,'start')).join('');
}
function svgWrapper(body,height,prefix,title,desc){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 '+height+'" role="img" aria-labelledby="'+prefix+'-title '+prefix+'-desc" font-family="Arial, sans-serif"><title id="'+prefix+'-title">'+esc(title)+'</title><desc id="'+prefix+'-desc">'+esc(desc)+'</desc><rect width="1120" height="'+height+'" fill="white"/>'+body+'</svg>';}
const description='Serial path: four coordinates, standardization, 128 Fourier features, two shared 128-unit tanh layers. One split sends the same shared features to three parallel heads. Each head has two 64-unit tanh layers and a final linear layer. The u/v head returns two raw values, w and pressure one each. Concatenate the four values, then convert to native u,v,w and p/rho.';
export function networkSVG(){return svgWrapper(networkBody('net'),1210,'net','Multi-head PINN: serial trunk and three parallel heads',description);}
export function workflowHTML(){return '<div class="connected-model"><section aria-label="Network forward pass"><div class="connected-heading"><span>NETWORK FORWARD PASS</span><h3>Follow the arrows from the coordinates to the outputs.</h3></div><p class="connected-key">The trunk is shared. The three heads run in parallel; their outputs are concatenated into four values.</p><div class="connected-scroll"><button class="image-button zoomable connected-diagram" id="network-structure-open" data-image="assets/network-architecture.svg" data-title="Serial trunk, three parallel heads and reconstruction workflow" aria-label="Enlarge network structure and workflow">'+networkSVG()+'</button></div><p class="connected-hint">Each box is one operation; tanh is included in its hidden-layer box. On smaller screens, scroll horizontally to keep the three parallel branches visible.</p><p class="connected-note">Only x, y, z, t enter the network. Measured u/v labels supervise training. Querying a continuous 3D field does not establish full-volume reconstruction accuracy.</p></section><section class="connected-workflow" aria-label="Reconstruction workflow"><div class="connected-heading"><span>RECONSTRUCTION WORKFLOW</span><h3>Prepare → train and validate → save → evaluate.</h3></div><ol class="connected-steps"><li><b>Prepare observations</b><p>Five synchronized u/v planes; one 100-frame window per model. Split same-time spatial blocks with a buffer.</p></li><li><b>Train and validate each epoch</b><p>AdamW + cosine decay, 10<sup>−3</sup> → 10<sup>−5</sup>; 800 epochs, seed 42. Training updates the shared trunk and all heads; held-out u/v supply validation scores.</p></li><li><b>Keep best and last checkpoints</b><p>Choose best by held-out u/v; also retain the last epoch. DNS w/p do not select the checkpoint.</p></li><li><b>Query fields and evaluate against DNS</b><p>Reconstruct continuous u, v, w and Π in the fitted window. Main quantitative evaluation: central plane z50, observed times.</p></li></ol><p class="connected-note">The <a href="#training-objective">full training objective and loss definitions</a> are specified separately below.</p></section></div>';}
export function workflowSVG(){
 const y=1290;const box=(x,title,lines)=>'<rect x="'+x+'" y="'+y+'" width="230" height="160" rx="10" fill="#f1f7f9" stroke="#9ab9c8"/>'+svgText(x+115,y+34,title,21,true)+lines.map((s,i)=>svgText(x+115,y+71+i*26,s,19,false,'#405c6b')).join('');
 const flow=svgText(40,1251,'RECONSTRUCTION WORKFLOW',21,true,'#315d88','start')+
 box(40,'Observations',['5 planes · 100 frames','Blocks + buffer'])+box(310,'Train + validate',['AdamW · cosine','800 epochs · seed 42','10⁻³ → 10⁻⁵'])+box(580,'Checkpoints',['Best: held-out u/v','Also save last'])+box(850,'Query + evaluate',['Continuous fields','DNS at z50','Observed times'])+
 [270,540,810].map(x=>'<path d="M'+(x+4)+' '+(y+80)+' H'+(x+35)+'" stroke="#315d88" stroke-width="2.5" marker-end="url(#download-blue)"/>').join('')+
 svgText(40,1492,'Detailed losses are defined separately in the report. DNS w/p do not select checkpoints.',20,false,'#405c6b','start');
 return svgWrapper(networkBody('download')+flow,1520,'download','Multi-head PINN architecture and reconstruction workflow',description+' Training and validation repeat each epoch; then best and last checkpoints are used for reconstruction and central-plane DNS evaluation.');
}
