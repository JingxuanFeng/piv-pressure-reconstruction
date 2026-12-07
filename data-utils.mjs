export const METRICS = ['relative_l2','own_profile_fluct_l2','fluct_correlation','rms_ratio'];
export const ARM_ORDER = ['A_point_dns','B_window_dns','C_openpiv'];
export const COMPONENTS = ['pressure_over_density','u','v','w'];
export const componentName = c => ({pressure_over_density:'Pressure',u:'u',v:'v',w:'w'}[c] || c);
export function metricSet(row) {
  return row.metrics || Object.fromEntries(METRICS.map(k=>[k,{mean:row[k],std:null,min:row[k],max:row[k]}]));
}
function epochLabel(rows) {
  const epochs=[...new Set(rows.map(r=>Number(r.checkpoint_epoch)))].sort((a,b)=>a-b);
  return epochs.length===1?String(epochs[0]):`${epochs[0]}–${epochs.at(-1)}`;
}
export function selectLabel(data,{checkpoint='best',component='pressure_over_density',window='mean',region='all'}={}) {
  return ARM_ORDER.map(arm=>{
    const raw=data.labels.rows.filter(r=>r.arm===arm&&r.checkpoint===checkpoint&&r.component===component&&r.scope==='all_frames'&&r.region===region&&(window==='mean'||r.first_observed_frame===Number(window.split('-')[0])));
    const record=window==='mean'?data.labels.summary.find(r=>r.arm===arm&&r.checkpoint===checkpoint&&r.component===component&&r.scope==='all_frames'&&r.region===region):raw[0];
    if(!record||raw.length!==(window==='mean'?5:1))throw new Error(`Missing label data: ${arm}/${checkpoint}/${component}/${window}/${region}`);
    return {arm,metrics:metricSet(record),epoch:epochLabel(raw),count:raw.length,points:raw[0].points};
  });
}
export function selectArchitecture(data,{component='pressure_over_density',window='mean'}={}) {
  return ['single_head','multihead'].map(architecture=>{
    const raw=data.architecture.rows.filter(r=>r.architecture===architecture&&r.component===component&&r.scope==='all_frames'&&r.region==='all'&&(window==='mean'||r.first_frame===Number(window.split('-')[0])));
    const record=window==='mean'?data.architecture.summary.find(r=>r.architecture===architecture&&r.component===component&&r.scope==='all_frames'&&r.region==='all'):raw[0];
    if(!record||raw.length!==(window==='mean'?5:1))throw new Error(`Missing architecture data: ${architecture}/${component}/${window}`);
    return {architecture,metrics:metricSet(record),epoch:epochLabel(raw),count:raw.length};
  });
}
export function selectMatchedArchitecture(data,{component='pressure_over_density',window='mean',arm='A_point_dns',checkpoint='best'}={}) {
  const study=data.matchedArchitecture;
  return ['single_head','multihead'].map(architecture=>{
    const raw=study.rows.filter(r=>r.architecture===architecture&&r.arm===arm&&r.checkpoint===checkpoint&&r.component===component&&r.scope==='all_frames'&&r.region==='all'&&(window==='mean'||r.first_frame===Number(window.split('-')[0])));
    const record=window==='mean'?study.summary.find(r=>r.architecture===architecture&&r.arm===arm&&r.checkpoint===checkpoint&&r.component===component&&r.scope==='all_frames'&&r.region==='all'):raw[0];
    if(!record||raw.length!==(window==='mean'?study.windows.length:1))throw new Error(`Missing matched data: ${architecture}/${arm}/${checkpoint}/${component}/${window}`);
    return {architecture,metrics:metricSet(record),epoch:epochLabel(raw),count:raw.length};
  });
}
export function number(value,digits=3){return Number(value).toFixed(digits);}
export function percent(value,digits=2){return `${number(value*100,digits)}%`;}
export function mean(values){return values.reduce((a,b)=>a+b,0)/values.length;}
export function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
