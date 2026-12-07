export function pressureFluctuationL2(r,R){
 if(!Number.isFinite(r)||!Number.isFinite(R)||r < -1||r > 1||R<0)throw new RangeError('Use correlation in [-1,1] and a nonnegative RMS ratio.');
 return Math.sqrt(Math.max(0,1+R*R-2*r*R));
}
export function pressurePresets(data){
 const architectures={single_head:0,multihead:1};
 const arms={A_point_dns:0,B_window_dns:1,C_openpiv:2};
 const checkpoints={best:0,last:1};
 return data.matchedArchitecture.rows
  .filter(r=>r.component==='pressure_over_density'&&r.scope==='all_frames'&&r.region==='all')
  .sort((a,b)=>architectures[a.architecture]-architectures[b.architecture]||arms[a.arm]-arms[b.arm]||a.first_frame-b.first_frame||a.last_frame-b.last_frame||checkpoints[a.checkpoint]-checkpoints[b.checkpoint]);
}
export function initializeMetricExplorer(data){
 const $=id=>document.getElementById(id);const presets=pressurePresets(data);let r=.45,R=1,selected=null;
 const labels={A_point_dns:'Point-sampled DNS',B_window_dns:'Window-averaged DNS',C_openpiv:'OpenPIV'};
 $('pressure-preset').innerHTML='<option value="illustrative">Illustrative settings</option>'+presets.map((p,i)=>`<option value="${i}">${p.architecture==='multihead'?'Multi-head':'Single-head'} · ${labels[p.arm]} · frames ${p.first_frame}–${p.last_frame} · ${p.checkpoint==='best'?'best':'last'}</option>`).join('');
 function sync(){
  const E=pressureFluctuationL2(r,R),zero=R===0;
  $('pressure-r').value=String(r);$('pressure-r-number').value=String(r);$('pressure-R').value=String(R);$('pressure-R-number').value=String(R);
  $('pressure-r-output').textContent=zero?'Undefined':r.toFixed(3);$('pressure-R-output').textContent=R.toFixed(3);$('pressure-E-output').textContent=(E*100).toFixed(2)+'%';
  $('pressure-explorer-note').textContent=selected?`${selected.architecture==='multihead'?'Multi-head':'Single-head'} · ${labels[selected.arm]} · frames ${selected.first_frame}–${selected.last_frame} · ${selected.checkpoint==='best'?'best validation':'last'} checkpoint · seed 42 · central plane, full ROI. Stored fluctuation L2: ${(selected.own_profile_fluct_l2*100).toFixed(2)}%.`:'Illustrative parameter settings. Moving these controls does not retrain a network or produce a new experimental result.';
  $('pressure-explorer-interpretation').textContent=zero?'A zero-fluctuation prediction has L2 = 100%; its correlation is undefined.':r<0?'Negative correlation indicates opposed fluctuation patterns; this increases the error for any nonzero predicted amplitude.':Math.abs(E-1)<1e-12?'This combination equals the zero-fluctuation baseline: L2 = 100%, despite nonzero predicted fluctuations.':E>1?'Even positive pattern agreement can coexist with L2 above 100%. Pattern and amplitude must be considered together.':'This combination has lower fluctuation L2 than predicting zero fluctuations. A small L2 requires both pattern and amplitude agreement.';
  const ox=410,oy=290,scale=94,px=ox+R*r*scale,py=oy-R*Math.sqrt(Math.max(0,1-r*r))*scale,dx=ox+scale;
  const line=(x1,y1,x2,y2,c)=>`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="4" marker-end="url(#metric-arrow)"/>`;
  $('pressure-vector-chart').innerHTML=`<svg viewBox="0 0 820 345" role="img" aria-label="Norm geometry of centered fields: DNS reference length one, prediction length RMS ratio, and error connecting their endpoints"><defs><marker id="metric-arrow" markerWidth="5" markerHeight="5" refX="4.5" refY="2.5" orient="auto-start-reverse"><path d="M0 0 L5 2.5 L0 5Z" fill="context-stroke"/></marker></defs><path d="M125 ${oy} H700 M${ox} 45 V310" stroke="#cbdce2"/>${line(ox,oy,dx,oy,'#315d88')}${zero?'':line(ox,oy,px,py,'#087f80')}${line(dx,oy,px,py,'#cf6b35')}<circle cx="${ox}" cy="${oy}" r="4" fill="#142f3d"/><text x="20" y="25" fill="#526974" font-size="16">Abstract norm geometry, not a spatial pressure map</text><text x="${dx+8}" y="${oy+26}" fill="#315d88" font-size="16">DNS = 1</text><text x="${px+12}" y="${Math.max(40,py-14)}" fill="#087f80" font-size="16">${zero?'Zero prediction':'Prediction R = '+R.toFixed(2)}</text><text x="20" y="325" fill="#cf6b35" font-size="16">Orange: error length E = ${(E*100).toFixed(2)}%</text></svg>`;
 }
 function usePreset(index){selected=presets[index];r=selected.fluct_correlation;R=selected.rms_ratio;$('pressure-preset').value=String(index);sync();}
 $('pressure-preset').addEventListener('change',e=>{if(e.target.value==='illustrative'){selected=null;sync();}else usePreset(Number(e.target.value));});
 for(const [id,key] of [['pressure-r','r'],['pressure-r-number','r'],['pressure-R','R'],['pressure-R-number','R']])$(id).addEventListener('input',e=>{if(e.target.value==='')return;const v=Number(e.target.value);if(!Number.isFinite(v))return;if(key==='r')r=Math.max(-1,Math.min(1,v));else R=Math.max(0,Math.min(2.5,v));selected=null;$('pressure-preset').value='illustrative';sync();});
 for(const [id,pair] of [['metric-perfect',[1,1]],['metric-zero',[0,0]],['metric-opposite',[-1,1]]])$(id).addEventListener('click',()=>{[r,R]=pair;selected=null;$('pressure-preset').value='illustrative';sync();});
 const initial=presets.findIndex(p=>p.architecture==='multihead'&&p.arm==='C_openpiv'&&p.first_frame===0&&p.checkpoint==='best');if(initial<0)throw new Error('Missing pressure explorer reference');usePreset(initial);
 return {setIllustration:(a,b)=>{r=a;R=b;selected=null;$('pressure-preset').value='illustrative';sync();},usePreset};
}
