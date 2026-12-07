import {geometrySVG,workflowHTML} from './research-diagrams.mjs?v=24';
import {initializeMetricExplorer} from './metric-explorer.mjs?v=16';
import {formulaLabels} from './formula-labels.mjs';
import {selectLabel,selectMatchedArchitecture,escapeHTML} from './data-utils.mjs?v=8';

const $ = id => document.getElementById(id);
const esc = escapeHTML;
const names = {u:'u',v:'v',w:'w',pressure_over_density:'Pressure Π'};
const arms = {A_point_dns:'Point-sampled DNS',B_window_dns:'Window-averaged DNS',C_openpiv:'OpenPIV'};
const components = ['pressure_over_density','u','v','w'];
const metrics = ['relative_l2','own_profile_fluct_l2','fluct_correlation','rms_ratio'];
const pct=(x,d=2)=>Number.isFinite(Number(x))?(Number(x)*100).toFixed(d)+'%':'—';
const num=(x,d=3)=>Number.isFinite(Number(x))?Number(x).toFixed(d):'—';
let data,evidence,figures,reportAdditions,architectureGallery;
const state={labelComponent:'pressure_over_density',architectureComponent:'pressure_over_density'};

function metricCell(m,key){
  if(!m || !Number.isFinite(m.mean))throw new Error(`Missing numeric table metric: ${key}`);
  const isPercent=key.includes('l2');
  const value=isPercent?pct(m.mean):num(m.mean);
  if(m.std==null)return value;
  const sd=isPercent?(m.std*100).toFixed(2)+' pp':num(m.std);
  return `${value}<span class="metric-sub">± ${sd}</span>`;
}
function cells(record){return metrics.map(k=>`<td>${metricCell(record.metrics[k],k)}</td>`).join('');}
function tabs(id,selected,onChange){
  const el=$(id);el.setAttribute('role','group');el.setAttribute('aria-label',id==='label-components'?'Label-study field':'Architecture-study field');
  el.innerHTML=components.map(c=>`<button type="button" data-value="${c}" aria-pressed="${c===selected}">${c==='pressure_over_density'?'Pressure':c}</button>`).join('');
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;el.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));onChange(b.dataset.value);});
}
function windows(id){$(id).innerHTML='<option value="mean">Five-window mean ± SD</option>'+data.labels.windows.map(w=>`<option value="${w.id}">${w.label}</option>`).join('');}
function renderCurrent(){
  const window=$('current-window').value,checkpoint=$('current-checkpoint').value;
  $('current-table').innerHTML=['u','v','w','pressure_over_density'].map(component=>{
    const r=selectLabel(data,{component,window,checkpoint}).find(r=>r.arm==='C_openpiv');
    return `<tr><td>${names[component]}</td>${cells(r)}</tr>`;
  }).join('');
  $('current-note').textContent=(checkpoint==='best'?'Best checkpoint selected by held-out OpenPIV u/v. ':'Last checkpoint. ')+(window==='mean'?'Mean of five separately computed 100-frame scores, rather than a single score computed over all 500 frames. Shown with sample SD across windows; L2 SD is in percentage points (pp). Each frame contains 12,375 DNS points.':`Window ${window.replace('-','–')}: 100 frames pooled; all spatial regions included. This is not a future-time test.`);
}
function renderHeadline(){
  const specs=[['u','u′ pattern agreement'],['v','v′ pattern agreement'],['w','w′ pattern agreement'],['pressure_over_density','p′ pattern agreement']];
  $('headline-metrics').innerHTML=specs.map(([component,label])=>{
    const r=selectLabel(data,{component,checkpoint:'best',window:'mean'}).find(x=>x.arm==='C_openpiv');
    return `<article class="headline"><div class="value">${num(r.metrics.fluct_correlation.mean)}</div><div class="label">${label}</div><div class="detail">Fluctuation L2 ${pct(r.metrics.own_profile_fluct_l2.mean)}<br>RMS ratio ${num(r.metrics.rms_ratio.mean)}</div></article>`;
  }).join('');
}
function renderLabels(){
  const checkpoint=$('label-checkpoint').value,window=$('label-window').value;
  const rows=selectLabel(data,{component:state.labelComponent,checkpoint,window});
  $('label-table').innerHTML=rows.map(r=>`<tr><td>${arms[r.arm]}</td>${cells(r)}</tr>`).join('');
  $('label-note').textContent=`${names[state.labelComponent]} · ${window==='mean'?'mean ± sample SD across five windows':window.replace('-','–')+' · 100 frames pooled'} · ${checkpoint==='best'?'best selected by held-out u/v labels for each source':'last checkpoint in every experiment'} · pointwise DNS reference. No w/p labels or pressure-based checkpoint selection.`;
}
function renderArchitecture(){
  const arm=$('architecture-arm').value,window=$('architecture-window').value,checkpoint=$('architecture-checkpoint').value;
  const rows=selectMatchedArchitecture(data,{arm,component:state.architectureComponent,window,checkpoint});
  $('architecture-table').innerHTML=rows.map(r=>`<tr><td>${r.architecture==='single_head'?'Single-head PINN':'Multi-head PINN'}</td>${cells(r)}</tr>`).join('');
  const study=data.matchedArchitecture;
  const pairs=study.windows.map(w=>{
    const get=architecture=>study.rows.find(r=>r.architecture===architecture&&r.arm===arm&&r.checkpoint===checkpoint&&r.component===state.architectureComponent&&r.scope==='all_frames'&&r.region==='all'&&r.first_frame===w.first);
    const single=get('single_head'),multi=get('multihead');
    if(!single||!multi)throw new Error('Missing paired window metrics');
    return {window:w,single,multi};
  });
  const wins=criterion=>pairs.filter(({single,multi})=>criterion(single,multi)).length;
  $('architecture-wins').textContent=`Selected table comparison: ${arms[arm]} · ${names[state.architectureComponent]} · ${checkpoint==='best'?'best held-out-u/v checkpoints':'last checkpoints'} · multi-head has lower fluctuation L2 in ${wins((s,m)=>m.own_profile_fluct_l2<s.own_profile_fluct_l2)}/5 windows, higher correlation in ${wins((s,m)=>m.fluct_correlation>s.fluct_correlation)}/5, and RMS ratio closer to 1 in ${wins((s,m)=>Math.abs(m.rms_ratio-1)<Math.abs(s.rms_ratio-1))}/5.`;
  const image=`assets/architecture-five-windows-${checkpoint}-reader.png`;
  $('architecture-five-image').src=image;
  $('architecture-five-open').dataset.image=image;
  $('architecture-five-caption').textContent=`${checkpoint==='best'?'Best checkpoints selected by each arm’s held-out u/v labels':'Last checkpoint for every model'} · seed 42 · central plane · all spatial regions · point-DNS pressure reference. Lines connect five separately fitted windows, not a continuous forecast. This plot always shows pressure for all three label sources.`;
}

function renderGallery(){
  const source=$('gallery-source').value,component=$('gallery-field').value;
  const f=figures.figures.find(x=>x.category==='reconstruction'&&x.source===source&&x.component===component);
  if(!f)throw new Error('Missing gallery figure');
  const im=$('gallery-image');im.src=f.image;im.alt=f.alt;im.width=f.width;im.height=f.height;
  $('gallery-caption').textContent=f.caption;
  $('gallery-pdf').href=f.pdf;
  $('gallery-open').onclick=()=>openImage(f.image,f.title);
}
function renderArchitectureGallery(){
  const arm=$('arch-gallery-label').value,component=$('arch-gallery-field').value,first=Number($('arch-gallery-window').value);
  const f=architectureGallery.figures.find(x=>x.arm===arm&&x.component===component&&x.first_frame===first);
  if(!f)throw new Error('Missing architecture field snapshot');
  const image=$('arch-gallery-image');image.src=f.image;image.alt=f.alt;image.width=f.width;image.height=f.height;
  $('arch-gallery-caption').textContent=f.caption;
  $('arch-gallery-download').href=f.image;
  $('arch-gallery-open').onclick=()=>openImage(f.image,f.title);
}

function renderSeedGallery(){
  const component=$('seed-gallery-field').value;
  const f=figures.figures.find(x=>x.category==='seed_ensemble'&&x.component===component&&x.checkpoint==='best'&&x.frame===50);
  if(!f)throw new Error('Missing five-seed fluctuation figure');
  const image=$('seed-gallery-image');image.src=f.image;image.alt=f.alt;image.width=f.width;image.height=f.height;
  $('seed-gallery-caption').textContent=f.caption;
  $('seed-gallery-pdf').href=f.pdf;
  $('seed-gallery-open').onclick=()=>openImage(f.image,f.title);
}

function renderSeeds(){
  const range=key=>{const values=data.seeds.rows.map(r=>r[key]);return `${pct(Math.min(...values)).replace('%','')}–${pct(Math.max(...values))}`;};
  $('seed-validation-summary').textContent=`Across five seeds, PIV validation errors remain similar: ${range('piv_val_relative_l2_u')} for u and ${range('piv_val_relative_l2_v')} for v, while pressure reconstruction remains inaccurate.`;
}
function renderSeedDNS(){
  const checkpoint=$('seed-dns-checkpoint').value,component=$('seed-dns-field').value;
  const rows=data.seeds.checkpointRows.filter(r=>r.checkpoint===checkpoint&&r.component===component);
  if(rows.length!==5)throw new Error('Missing best/last seed metrics');
  $('seed-dns-table').innerHTML=rows.map(r=>`<tr><td>${r.seed}</td>${cells({metrics:Object.fromEntries(metrics.map(k=>[k,{mean:r[k]}]))})}</tr>`).join('');
}
function renderFiltering(){
  const rows=evidence.filterScales.filter(r=>r.region===$('filter-region').value);
  $('filter-table').innerHTML=rows.map(r=>`<tr><td>${r.filter_window_multiple===0?'Unfiltered':r.filter_window_multiple+' × window'}</td><td>${pct(r.own_profile_fluct_l2)}</td><td>${num(r.fluct_correlation)}</td><td>${num(r.rms_ratio)}</td><td>${num(r.fluctuation_rmse_over_unfiltered_dns_rms)}</td></tr>`).join('');
  const width=800,height=230,left=62,right=30,top=22,bottom=50;
  const xs=i=>left+i*(width-left-right)/(rows.length-1),ys=v=>height-bottom-(v-.25)/.4*(height-top-bottom);
  const ticks=[.3,.4,.5,.6];
  $('filter-chart').innerHTML=`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Pressure fluctuation correlation versus matched filter width"><text x="${left}" y="14" font-size="14" fill="#526974">p′ correlation · same filter on DNS and prediction</text>${ticks.map(t=>`<line x1="${left}" x2="${width-right}" y1="${ys(t)}" y2="${ys(t)}" stroke="#dce5e9"/><text x="${left-12}" y="${ys(t)+5}" text-anchor="end" font-size="14" fill="#526974">${t.toFixed(1)}</text>`).join('')}<polyline points="${rows.map((r,i)=>`${xs(i)},${ys(r.fluct_correlation)}`).join(' ')}" fill="none" stroke="#087f80" stroke-width="3"/>${rows.map((r,i)=>`<circle cx="${xs(i)}" cy="${ys(r.fluct_correlation)}" r="5" fill="#087f80"><title>${r.filter_window_multiple} windows: r=${num(r.fluct_correlation)}</title></circle><text x="${xs(i)}" y="${height-26}" text-anchor="middle" font-size="14" fill="#526974">${r.filter_window_multiple===0?'None':r.filter_window_multiple+'×'}</text>`).join('')}<text x="${width/2}" y="${height-4}" text-anchor="middle" font-size="14" fill="#526974">Equivalent spatial window width</text></svg>`;
}
const lsqRunNames={job_1443678_10_C_openpiv_uv_f0_99:'Reference OpenPIV reconstruction - seed 42',job_1451081_openpiv_multihead_uv64_pscale0p0025_f0_99:'Smaller pressure output scale - seed 42',job_1443784_3_openpiv_multihead_uv64_seed45_f0_99:'Alternative initialization - seed 45'};
const variantNames={nn_own:'Network pressure head',nn_lsq:'LSQ from fixed network velocity',dns_gradp:'Integrate DNS pressure gradient',dns_lsq:'LSQ from DNS velocity',dns_lsq_no_wz:'DNS velocity, remove w∂q/∂z',nn_lsq_dns_wz:'Network velocity, replace full w∂q/∂z with DNS',nn_lsq_dns_w:'Network velocity, replace only w with DNS',nn_lsq_dns_dz:'Network velocity, replace only ∂q/∂z with DNS'};
function renderLSQ(){
  const run=$('lsq-run').value,filter=$('lsq-filter').value;
  const records=evidence.lsq.filter(r=>r.report_run===run&&r.filter===filter);
  if(!records.length){$('lsq-table').innerHTML='<tr><td colspan="3">This filter was not evaluated for this model. Choose point DNS or the 24-row filter.</td></tr>';return;}
  $('lsq-table').innerHTML=Object.entries(variantNames).map(([variant,label])=>{
    const tr=records.find(r=>r.variant===variant&&r.region==='train'),val=records.find(r=>r.variant===variant&&r.region==='val');
    return `<tr><td>${label.replace(/w∂q\/∂z|∂q\/∂z/g, x=>formulaLabels[x])}</td><td>${tr?num(tr.fluct_correlation):'—'}</td><td>${val?num(val.fluct_correlation):'—'}</td></tr>`;
  }).join('');
}
function renderFactors(){
  const run='job_1443678_10_C_openpiv_uv_f0_99';
  const p=evidence.lsqFactors.find(r=>r.run===run&&r.filter==='point').metrics;
  const f=evidence.lsqFactors.find(r=>r.run===run&&r.filter==='box24').metrics;
  const quantities=[['w','w_corr_nn_vs_dns','w_rms_ratio'],['∂u/∂z','dz_x_corr_nn_vs_dns','dz_x_rms_ratio'],['∂v/∂z','dz_y_corr_nn_vs_dns','dz_y_rms_ratio'],['w ∂u/∂z','wz_x_corr_nn_vs_dns','product_x'],['w ∂v/∂z','wz_y_corr_nn_vs_dns','product_y']];
  const ratio=(r,key)=>key.startsWith('product_')?r[`wz_${key.at(-1)}_rms_nn`]/r[`wz_${key.at(-1)}_rms_dns`]:r[key];
  $('factor-table').innerHTML=quantities.map(([name,corr,key])=>`<tr><td>${formulaLabels[name] || esc(name)}</td><td>${num(p[corr])}</td><td>${num(ratio(p,key))}</td><td>${num(f[corr])}</td><td>${num(ratio(f,key))}</td></tr>`).join('');
}
function renderProvenance(){
  const rr=data.matchedArchitecture.rows.filter(r=>r.scope==='all_frames'&&r.region==='all'&&r.component==='pressure_over_density');
  const best=rr.filter(r=>r.checkpoint==='best');
  $('checkpoint-provenance').innerHTML=best.map(r=>{const last=rr.find(x=>x.run===r.run&&x.checkpoint==='last');if(!last)throw new Error('Missing final provenance');return `<tr><td>${r.architecture==='single_head'?'Single-head':'Multi-head'}</td><td>${arms[r.arm]}</td><td>${r.first_frame}–${r.last_frame}</td><td>${r.checkpoint_epoch}</td><td>${last.checkpoint_epoch}</td><td><code>${esc(r.run)}</code></td></tr>`;}).join('');
  $('seed-provenance').innerHTML=data.seeds.rows.map((r,i)=>`<tr><td>${r.seed}</td><td>${r.selected_epoch}</td><td>1443784_${i}</td></tr>`).join('');
}
function renderResearchAdditions(){
  const g=reportAdditions.geometry;
  $('geometry-diagram').innerHTML=geometrySVG(g);
  $('geometry-facts').innerHTML=`<div><b>PIV centre coverage</b><span>x: ${g.x_centres[0].toFixed(4)}–${g.x_centres[1].toFixed(4)}<br>y: ${g.y_centres[0].toFixed(4)}–${g.y_centres[1].toFixed(4)}</span></div><div><b>One interrogation window</b><span>${g.window_width_x.toFixed(5)} × ${g.window_width_y.toFixed(5)}<br>native spatial units</span></div><div><b>Central evaluation plane</b><span>z50: z = ${g.z_coordinates[2].toFixed(6)}<br>main tables and field snapshots</span></div>`;
  const duration=n=>{n=Math.round(n);return `${String(Math.floor(n/3600)).padStart(2,'0')}:${String(Math.floor(n/60)%60).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;};
  $('cost-table').innerHTML=reportAdditions.cost.groups.map(g=>`<tr><td>${esc(g.name)}</td><td>${g.tasks}</td><td>${duration(g.mean_training_seconds)}</td><td>${duration(g.min_training_seconds)}–${duration(g.max_training_seconds)}</td><td>${g.summed_training_command_hours.toFixed(2)}</td></tr>`).join('');
  $('cost-scope').textContent=`35 executed tasks: ${reportAdditions.cost.summed_training_command_hours.toFixed(2)} summed training-command hours, or ${reportAdditions.cost.summed_whole_task_hours.toFixed(2)} whole-task hours. These are sums across tasks, not calendar completion time. A seed-42 ensemble run repeats a configuration in the label comparison.`;
}
function renderInteraction(){
  const checkpoint=$('interaction-checkpoint').value;
  $('interaction-table').innerHTML=['A_point_dns','B_window_dns','C_openpiv'].map(arm=>{
    const [a,b]=selectMatchedArchitecture(data,{component:'pressure_over_density',window:'mean',arm,checkpoint});
    const rows=data.matchedArchitecture.rows.filter(r=>r.arm===arm&&r.checkpoint===checkpoint&&r.component==='pressure_over_density'&&r.scope==='all_frames'&&r.region==='all');
    const pairs=data.matchedArchitecture.windows.map(w=>({a:rows.find(r=>r.architecture==='single_head'&&r.first_frame===w.first),b:rows.find(r=>r.architecture==='multihead'&&r.first_frame===w.first)}));
    return `<tr><td>${arms[arm]}</td><td>${num(a.metrics.fluct_correlation.mean)} / ${pct(a.metrics.own_profile_fluct_l2.mean)}</td><td>${num(b.metrics.fluct_correlation.mean)} / ${pct(b.metrics.own_profile_fluct_l2.mean)}</td><td>${pairs.filter(p=>p.b.fluct_correlation>p.a.fluct_correlation).length}/5</td><td>${pairs.filter(p=>p.b.own_profile_fluct_l2<p.a.own_profile_fluct_l2).length}/5</td></tr>`;
  }).join('');
}
function renderPlanes(){
  const polygons=[];
  for(let k=0;k<5;k++){
    const y=35+k*34;
    polygons.push(`<polygon points="40,${y} 226,${y} 302,${y+56} 116,${y+56}" fill="${k===2?'#d7edea':'#f8fbfd'}" stroke="${k===2?'#087f80':'#96b6c3'}" stroke-width="${k===2?2:1.2}"/>`);
    for(let r=0;r<3;r++)for(let c=0;c<9;c++)polygons.push(`<circle cx="${62+c*18+r*19}" cy="${y+10+r*14}" r="1.65" fill="${k===2?'#087f80':'#80a8b5'}"/>`);
    polygons.push(`<text x="307" y="${y+34}" font-size="13" fill="#526974">z${48+k}</text>`);
  }
  $('plane-stack').innerHTML=`<svg viewBox="0 0 360 270" role="img" aria-label="Schematic of five parallel PIV measurement planes">${polygons.join('')}<text x="45" y="260" font-size="12" fill="#627d89">Five synchronized 2C planes · schematic</text></svg>`;
}
function renderArchitectureDiagram(){$('architecture-diagram').innerHTML=workflowHTML();$('network-structure-open').onclick=()=>openImage('assets/network-architecture.svg','Serial trunk and three parallel heads');}

function renderTimeline(){
  const left=30,width=820;
  $('window-timeline').innerHTML=`<svg viewBox="0 0 880 110" role="img" aria-label="Observation windows0–99,225–324,450–549,675–774,900–999"><line x1="30" x2="850" y1="65" y2="65" stroke="#cbdce2" stroke-width="3"/>${data.labels.windows.map(w=>{const x=left+w.first/1000*width;return `<rect x="${x}" y="35" width="82" height="30" rx="4" fill="#087f80"/><text x="${x+41}" y="23" text-anchor="middle" font-size="14" fill="#142f3d">${w.label}</text>`;}).join('')}<text x="30" y="94" font-size="13" fill="#526974">Frame0</text><text x="850" y="94" text-anchor="end" font-size="13" fill="#526974">Frame999</text></svg>`;
}
function renderSplit(){
  const s=evidence.mainConfig.spatial_split,rows=31,cols=99,labels=new Uint8Array(rows*cols);
  for(const [r0,r1,c0,c1] of s.validation_blocks)for(let r=Math.max(0,r0-1);r<Math.min(rows,r1+1);r++)for(let c=Math.max(0,c0-1);c<Math.min(cols,c1+1);c++)labels[r*cols+c]=2;
  for(const [r0,r1,c0,c1] of s.validation_blocks)for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++)labels[r*cols+c]=1;
  const counts=[0,0,0];for(const l of labels)counts[l]++;
  if(String(counts)!=='2619,162,288')throw new Error('Spatial layout count mismatch');
  let shapes='<rect x="20" y="15" width="495" height="155" fill="#c6e3e1"/>';
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const l=labels[r*cols+c];if(l)shapes+=`<rect x="${20+c*5}" y="${15+(30-r)*5}" width="5" height="5" fill="${l===1?'#214f70':'#e5b57c'}"/>`;}
  for(let c=0;c<=cols;c++)shapes+=`<path d="M${20+c*5} 15 V170" stroke="#fff" stroke-width=".35"/>`;
  for(let r=0;r<=rows;r++)shapes+=`<path d="M20 ${15+r*5} H515" stroke="#fff" stroke-width=".35"/>`;
  $('split-map').innerHTML=`<svg viewBox="0 0 535 210" role="img" aria-label="Actual spatial validation mask,with18 blocks andbuffer rings">${shapes}<text x="267" y="197" text-anchor="middle" font-size="14" fill="#526974">99 streamwise columns · 31 wall-normal rows</text></svg>`;
}
function openImage(src,title){$('dialog-image').src=src;$('dialog-image').alt=title;$('dialog-title').textContent=title;$('image-dialog').showModal();}
document.querySelectorAll('.zoomable').forEach(b=>b.addEventListener('click',()=>openImage(b.dataset.image,b.dataset.title)));
$('dialog-close').addEventListener('click',()=>$('image-dialog').close());
$('image-dialog').addEventListener('click',e=>{if(e.target===$('image-dialog'))$('image-dialog').close();});
$('print-report').addEventListener('click',()=>window.print());
$('menu-toggle').addEventListener('click',()=>{const open=$('report-nav').classList.toggle('open');$('menu-toggle').setAttribute('aria-expanded',String(open));});
document.querySelectorAll('.sidebar a').forEach(a=>a.addEventListener('click',()=>{$('report-nav').classList.remove('open');$('menu-toggle').setAttribute('aria-expanded','false');}));
const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){document.querySelectorAll('.sidebar a').forEach(a=>a.classList.toggle('active',a.hash==='#'+e.target.id));}},{rootMargin:'-10% 0px -65% 0px',threshold:0});
document.querySelectorAll('section[id]').forEach(s=>observer.observe(s));

async function init(){
  const results=await Promise.all(['data/review.json','data/evidence.json','data/figures.json','data/report-additions.json','data/architecture-gallery.json'].map(async p=>{const r=await fetch(p,{cache:'no-cache'});if(!r.ok)throw new Error(`${p}: HTTP${r.status}`);return r.json();}));
  [data,evidence,figures,reportAdditions,architectureGallery]=results;
  windows('current-window');windows('label-window');
  tabs('label-components',state.labelComponent,c=>{state.labelComponent=c;renderLabels();});
  tabs('architecture-components',state.architectureComponent,c=>{state.architectureComponent=c;renderArchitecture();});
  $('lsq-run').innerHTML=Object.entries(lsqRunNames).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
  for(const [ids,fn] of [[['current-window','current-checkpoint'],renderCurrent],[['label-window','label-checkpoint'],renderLabels],[['architecture-arm','architecture-window','architecture-checkpoint'],renderArchitecture],[['gallery-source','gallery-field'],renderGallery],[['arch-gallery-label','arch-gallery-field','arch-gallery-window'],renderArchitectureGallery],[['seed-dns-checkpoint','seed-dns-field'],renderSeedDNS],[['seed-gallery-field'],renderSeedGallery],[['filter-region'],renderFiltering],[['lsq-run','lsq-filter'],renderLSQ]])for(const id of ids)$(id).addEventListener('change',fn);
  [renderCurrent,renderHeadline,renderLabels,renderArchitecture,renderGallery,renderArchitectureGallery,renderSeedGallery,renderSeeds,renderSeedDNS,renderFiltering,renderLSQ,renderFactors,renderResearchAdditions,renderInteraction,renderProvenance,renderPlanes,renderArchitectureDiagram,renderTimeline,renderSplit].forEach(f=>f());
  $('interaction-checkpoint').addEventListener('change',renderInteraction);
  initializeMetricExplorer(data);
  $('load-status').classList.add('hidden');
  document.documentElement.dataset.reportReady='true';
}
init().catch(error=>{console.error(error);$('load-status').textContent='Report data could not load. Refresh this page or download the source tables below.';$('load-status').classList.add('error');});
