import React, { useState, useMemo, useEffect } from 'react';
// Importăm componentele și utilitarele necesare din hi-shared.jsx
import {
  KpiCard,
  AIPanel,
  rC,
  Tip,
  StatRow,
  Tag,
  DataTable,
  PitchLines
} from "../components/hi-shared.jsx";

/* ── Match Overview ── */
export function MatchOverviewScreen({data}){
  const[aiSummary,setAiSummary]=useState(null);
  const[aiLoading,setAiLoading]=useState(false);
  const[selPlayer,setSelPlayer]=useState(null);
  const[tip,setTip]=useState(null);
  const{teamStats,players,starters}=data;

  const top5=useMemo(()=>players.filter(p=>p.rating&&p.minutesPlayed>0).sort((a,b)=>b.rating-a.rating).slice(0,5),[players]);

  // Goals vs xG chart data — current match + 19 simulated history
  const matchGoals=parseInt(teamStats.totalGoals)||1;
  const matchXG=parseFloat(teamStats.totalXG)||1.2;
  const chartData=useMemo(()=>{
    const history=Array.from({length:19},(_,i)=>{
      const g=Math.floor(Math.random()*4);
      const xg=parseFloat((0.6+Math.random()*2.4).toFixed(2));
      return{g,xg};
    });
    return[...history,{g:matchGoals,xg:matchXG,current:true}];
  },[matchGoals,matchXG]);

  const opponents=['Argeș','Argeș','Botoșani','CFR Cluj','Csikszereda','Dinamo','Dinamo','Farul','FCS','Hermannstadt','Metaloglobus','Oțelul','Petrolul','Rapid','Rapid','CFR(H)','Olt','Bot(A)','Herm(A)','CFR Cluj'];

  useEffect(()=>{
    if(!window.claude)return;
    setAiLoading(true);
    const ts=teamStats;
    window.claude.complete(`You are an elite football analyst for FC Universitatea Cluj. Analyze this match data and give a sharp 3-sentence summary.
Team stats: xG: ${ts.totalXG}, Goals: ${ts.totalGoals}, Pass accuracy: ${ts.passAcc}%, Recoveries: ${ts.totalRecoveries}, Dangerous losses: ${ts.dangerousLosses}, Duels won: ${ts.duelRate}%, Progressive passes: ${ts.totalProgPasses}, Shots on target: ${ts.totalShotsOnTarget}/${ts.totalShots}.
Top performer: ${top5[0]?.full} (${top5[0]?.posCode?.toUpperCase()}) rated ${top5[0]?.rating}/100.
Be specific, direct, use football terms. Mention what worked and one clear weakness.`)
        .then(r=>{setAiSummary(r);setAiLoading(false);})
        .catch(()=>{setAiSummary('AI analysis unavailable — check Claude API connection.');setAiLoading(false);});
  }, [teamStats, top5]);

  const W=660,H=100,maxV=5,BW=14,GAP=2,GRP=BW*2+GAP+10;
  return(
      <div style={{padding:20,display:'flex',flexDirection:'column',gap:16}}>
        {/* Score hero */}
        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'16px 22px',display:'flex',alignItems:'center',gap:20}}>
          <div>
            <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:6}}>Full Time · MD28</div>
            <div style={{display:'flex',alignItems:'baseline',gap:14}}>
              <span style={{fontSize:48,fontWeight:700,color:'var(--text)',lineHeight:1}}>{teamStats.totalGoals}</span>
              <span style={{color:'var(--border2)',fontSize:28,fontWeight:300}}>—</span>
              <span style={{color:'var(--muted)',fontSize:36,fontWeight:600}}>1</span>
            </div>
            <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',marginTop:4}}>FC Universitatea Cluj vs CFR Cluj</div>
          </div>
          <div style={{height:60,width:1,background:'var(--border)',margin:'0 8px'}}/>
          <div>
            <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:8}}>Recent Form</div>
            <div style={{display:'flex',gap:5}}>
              {['W','W','D','D','W','D','W','D','L','W'].map((r,i)=>{
                const col=r==='W'?'var(--green)':r==='L'?'var(--red)':'#666';
                return<div key={i} style={{width:24,height:24,borderRadius:4,background:col,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'var(--mono)',fontSize:10,fontWeight:700,color:'#fff'}}>{r}</div>;
              })}
            </div>
          </div>
          <div style={{marginLeft:'auto',display:'flex',flexDirection:'column',alignItems:'flex-end',gap:8}}>
            <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)'}}>Season Record</div>
            <div style={{display:'flex',gap:12}}>
              {[['W','20','var(--green)'],['D','6','var(--muted)'],['L','9','var(--red)']].map(([l,v,c])=>(
                  <div key={l} style={{textAlign:'center'}}>
                    <div style={{fontSize:22,fontWeight:700,color:c}}>{v}</div>
                    <div style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>{l}</div>
                  </div>
              ))}
            </div>
          </div>
        </div>

        {/* KPIs */}
        <div style={{display:'flex',gap:10}}>
          <KpiCard label="Total xG" value={teamStats.totalXG} color="cyan" sub="Expected goals"/>
          <KpiCard label="Pass Accuracy" value={`${teamStats.passAcc}%`} color="blue" sub={`${teamStats.totalSuccPasses}/${teamStats.totalPasses}`}/>
          <KpiCard label="Recoveries" value={teamStats.totalRecoveries} color="green" sub={`${teamStats.totalInterceptions} interceptions`}/>
          <KpiCard label="Danger. Losses" value={teamStats.dangerousLosses} color="red" sub={`${teamStats.totalLosses} total losses`}/>
          <KpiCard label="Duels Won" value={`${teamStats.duelRate}%`} color="blue" sub={`${teamStats.totalDuelsWon}/${teamStats.totalDuels}`}/>
          <KpiCard label="Avg Rating" value={teamStats.avgRating} color="green" sub="Team performance"/>
        </div>

        {/* Main content */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 280px',gap:16}}>
          <div style={{display:'flex',flexDirection:'column',gap:16}}>
            {/* Goals vs xG chart */}
            <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'14px 16px',position:'relative'}} onMouseLeave={()=>setTip(null)}>
              <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                <div style={{fontFamily:'var(--mono)',fontSize:10,fontWeight:600,color:'var(--text)',textTransform:'uppercase',letterSpacing:'.1em'}}>Goals vs xG — Last 20 Matches</div>
                <div style={{flex:1}}/>
                {[['Goals','var(--green)'],['xG','var(--cyan)'],['Current','#5dce8a']].map(([l,c])=>(
                    <div key={l} style={{display:'flex',alignItems:'center',gap:5}}>
                      <div style={{width:10,height:10,borderRadius:2,background:c}}/><span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>{l}</span>
                    </div>
                ))}
              </div>
              <svg width="100%" height={H} viewBox={`0 0 ${GRP*20} ${H}`} preserveAspectRatio="none" style={{cursor:'crosshair'}}>
                {[0,1,2,3,4,5].map(v=><line key={v} x1="0" y1={H-((v/maxV)*(H-14))-4} x2={GRP*20} y2={H-((v/maxV)*(H-14))-4} stroke="var(--border)" strokeWidth=".8"/>)}
                {chartData.map(({g,xg,current},i)=>{
                  const x=i*GRP,gH=(g/maxV)*(H-14),xH=(xg/maxV)*(H-14);
                  const col=current?'#5dce8a':'var(--green)';
                  return(
                      <g key={i} style={{cursor:'pointer'}}
                         onMouseEnter={e=>{
                           const pr=e.currentTarget.closest('[style*="position:relative"]');
                           const svgEl=e.currentTarget.closest('svg').getBoundingClientRect();
                           const prEl=pr.getBoundingClientRect();
                           const rx=x*(svgEl.width/(GRP*20))+(svgEl.left-prEl.left);
                           setTip({x:rx,y:20,content:(
                                 <div>
                                   <div style={{color:'var(--cyan)',fontWeight:700,marginBottom:3}}>MD{i+1} — {opponents[i]}</div>
                                   <div>Goals: <span style={{color:'var(--green)',fontWeight:700}}>{g}</span></div>
                                   <div>xG: <span style={{color:'var(--cyan)',fontWeight:700}}>{xg}</span></div>
                                   <div style={{fontSize:8,color:g>=xg?'var(--green)':'var(--amber)',marginTop:2}}>
                                     {g>=xg?`↑ Overperformed by ${(g-xg).toFixed(2)}`:`↓ Underperformed by ${(xg-g).toFixed(2)}`}
                                   </div>
                                   {current&&<div style={{fontSize:8,color:'#5dce8a',marginTop:1}}>★ Current match</div>}
                                 </div>
                             )});
                         }}
                         onMouseLeave={()=>setTip(null)}>
                        <rect x={x} y={H-14-gH} width={BW} height={gH} fill={col} opacity={current?.9:.78} rx="1.5"/>
                        <rect x={x+BW+GAP} y={H-14-xH} width={BW} height={xH} fill="var(--cyan)" opacity={current?.85:.62} rx="1.5"/>
                        {current&&<rect x={x-2} y={0} width={GRP+4} height={H} fill="rgba(93,200,245,.03)" rx="2"/>}
                      </g>
                  );
                })}
              </svg>
              <div style={{display:'flex',justifyContent:'space-between',marginTop:4}}>
                {Array.from({length:10},(_,i)=><span key={i} style={{fontFamily:'var(--mono)',fontSize:7,color:'#333'}}>MD{i*2+1}</span>)}
              </div>
              <Tip tip={tip}/>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div style={{background:'#0c180f',border:'1px solid #1b4025',borderLeft:'3px solid var(--green)',borderRadius:6,padding:'12px 14px'}}>
                <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--green)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:8}}>✓ What Worked</div>
                {[`${teamStats.totalRecoveries} recoveries — strong pressing game`,`${teamStats.passAcc}% pass accuracy — controlled possession`,`${teamStats.totalShotsOnTarget} shots on target from ${teamStats.totalShots} attempts`].map((s,i)=>(
                    <div key={i} style={{fontFamily:'var(--sans)',fontSize:11,color:'#6bbb84',marginBottom:4,lineHeight:1.5}}>· {s}</div>
                ))}
              </div>
              <div style={{background:'#180c0c',border:'1px solid #401b1b',borderLeft:'3px solid var(--red)',borderRadius:6,padding:'12px 14px'}}>
                <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--red)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:8}}>✗ Areas to Fix</div>
                {[`${teamStats.dangerousLosses} dangerous ball losses in own half`,`Only ${teamStats.totalCrosses} successful crosses — limited width`,`${teamStats.totalLosses} total ball losses — reduce turnover rate`].map((s,i)=>(
                    <div key={i} style={{fontFamily:'var(--sans)',fontSize:11,color:'#c07070',marginBottom:4,lineHeight:1.5}}>· {s}</div>
                ))}
              </div>
            </div>

            <AIPanel title="AI Match Summary" loading={aiLoading}>
              {aiSummary&&<div style={{fontFamily:'var(--sans)',fontSize:11,color:'#8ab4d8',lineHeight:1.7}}>{aiSummary}</div>}
            </AIPanel>
          </div>

          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em'}}>
              Top Performers <span style={{color:'var(--blue)',fontSize:8}}>(click to inspect)</span>
            </div>
            {top5.map((p,i)=>(
                <div key={p.playerId} onClick={()=>setSelPlayer(selPlayer?.playerId===p.playerId?null:p)}
                     style={{background:selPlayer?.playerId===p.playerId?'rgba(58,111,216,.1)':'var(--raised)',border:`1px solid ${selPlayer?.playerId===p.playerId?'var(--blue)':'var(--border)'}`,borderRadius:6,padding:'10px 12px',cursor:'pointer',transition:'all .15s'}}
                     onMouseEnter={e=>{if(selPlayer?.playerId!==p.playerId){e.currentTarget.style.background='rgba(255,255,255,.03)';e.currentTarget.style.borderColor='#333';}}}
                     onMouseLeave={e=>{if(selPlayer?.playerId!==p.playerId){e.currentTarget.style.background='var(--raised)';e.currentTarget.style.borderColor='var(--border)';}}}
                >
                  <div style={{display:'flex',alignItems:'center',gap:10}}>
                    <div style={{fontFamily:'var(--mono)',fontSize:11,color:'#333',fontWeight:700,width:16}}>{i+1}</div>
                    <div style={{flex:1}}>
                      <div style={{fontSize:12,fontWeight:600,color:'var(--text)'}}>{p.full}</div>
                      <div style={{display:'flex',gap:6,marginTop:3}}>
                        <Tag c={p.rating>=85?'green':p.rating>=70?'blue':'amber'}>{p.posCode?.toUpperCase()}</Tag>
                        <span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>{p.minutesPlayed}'</span>
                      </div>
                    </div>
                    <div style={{fontSize:28,fontWeight:700,color:rC(p.rating),lineHeight:1,fontVariantNumeric:'tabular-nums'}}>{p.rating}</div>
                  </div>
                  {selPlayer?.playerId===p.playerId&&(
                      <div style={{marginTop:10,paddingTop:10,borderTop:'1px solid var(--border)',display:'grid',gridTemplateColumns:'1fr 1fr',gap:4}}>
                        {[['Goals',p.total?.goals||0],['Assists',p.total?.assists||0],['Pass%',`${p.total?.passes>0?Math.round(p.total.successfulPasses/p.total.passes*100):0}%`],['xG',(p.total?.xgShot||0).toFixed(2)],['Recoveries',p.total?.recoveries||0],['Losses',p.total?.losses||0]].map(([k,v])=>(
                            <div key={k} style={{display:'flex',justifyContent:'space-between',fontFamily:'var(--mono)',fontSize:9}}>
                              <span style={{color:'var(--muted)'}}>{k}</span><span style={{color:'var(--text)',fontWeight:600}}>{v}</span>
                            </div>
                        ))}
                      </div>
                  )}
                </div>
            ))}
            <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:6,padding:'12px'}}>
              <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:8}}>Team Summary</div>
              {[['Prog. Passes',teamStats.totalProgPasses,40],['Dribbles',teamStats.totalDribbles,20],['Key Passes',teamStats.totalKeyPasses,15],['Prog. Runs',teamStats.totalProgRuns,25]].map(([k,v,max])=>(
                  <StatRow key={k} label={k} value={v} color="var(--blue)" bar max={max}/>
              ))}
            </div>
          </div>
        </div>
      </div>
  );
}

/* ── Squad Grid ── */
export function SquadScreen({data, onSelectPlayer}){
  const[filter,setFilter]=useState('All');
  const[sort,setSort]=useState('rating');
  const{players}=data;
  const shown=useMemo(()=>{
    let list=[...players];
    if(filter==='Starters')list=list.filter(p=>p.minutesPlayed>=60);
    else if(filter==='Bench')list=list.filter(p=>p.minutesPlayed>0&&p.minutesPlayed<60);
    else if(filter==='DNP')list=list.filter(p=>p.minutesPlayed===0);
    list.sort((a,b)=>sort==='rating'?(b.rating||0)-(a.rating||0):b.minutesPlayed-a.minutesPlayed);
    return list;
  },[players,filter,sort]);

  return(
      <div style={{padding:20,display:'flex',flexDirection:'column',gap:14}}>
        <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
          <div style={{display:'flex',gap:6}}>
            {['All','Starters','Bench','DNP'].map(f=>(
                <button key={f} onClick={()=>setFilter(f)} style={{background:f===filter?'var(--raised)':'transparent',border:`1px solid ${f===filter?'#444':'var(--border)'}`,borderRadius:4,padding:'4px 12px',fontFamily:'var(--mono)',fontSize:9,color:f===filter?'var(--text)':'var(--muted)',cursor:'pointer',textTransform:'uppercase',letterSpacing:'.08em',transition:'all .15s'}}>{f}</button>
            ))}
          </div>
          <div style={{marginLeft:'auto',display:'flex',gap:8,alignItems:'center'}}>
            <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)'}}>Sort:</span>
            <select value={sort} onChange={e=>setSort(e.target.value)} style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:3,color:'var(--text)',fontFamily:'var(--mono)',fontSize:9,padding:'3px 8px',outline:'none',cursor:'pointer'}}>
              <option value="rating">Rating ↓</option>
              <option value="minutes">Minutes ↓</option>
            </select>
          </div>
          <div style={{display:'flex',gap:10,alignItems:'center'}}>
            {[['≥85','var(--green)'],['≥70','var(--cyan)'],['≥55','var(--amber)'],['<55','var(--red)']].map(([l,c])=>(
                <div key={l} style={{display:'flex',alignItems:'center',gap:4}}>
                  <div style={{width:8,height:8,borderRadius:'50%',background:c}}/><span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>{l}</span>
                </div>
            ))}
          </div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))',gap:8}}>
          {shown.map(p=>(
              <div key={p.playerId} onClick={()=>onSelectPlayer(p)}
                   style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:6,padding:'10px 12px',cursor:'pointer',transition:'all .15s'}}
                   onMouseEnter={e=>{e.currentTarget.style.borderColor='var(--blue)';e.currentTarget.style.transform='translateY(-2px)';}}
                   onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--border)';e.currentTarget.style.transform='none';}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:4}}>
                  <div style={{fontSize:26,fontWeight:700,color:rC(p.rating),lineHeight:1,fontVariantNumeric:'tabular-nums'}}>{p.rating??'—'}</div>
                  <Tag c={p.rating>=85?'green':p.rating>=70?'blue':p.rating>=55?'amber':'red'}>{p.posCode?.toUpperCase()}</Tag>
                </div>
                <div style={{fontSize:11,fontWeight:600,color:'var(--text)',marginBottom:2,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{p.name}</div>
                <div style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',marginBottom:6}}>#{p.jersey} · {p.minutesPlayed}'</div>
                <div style={{height:1,background:'var(--border)',marginBottom:6}}/>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
                  <span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>PASS</span>
                  <span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--text)',fontWeight:600}}>
                {p.total?.passes>0?`${Math.round(p.total.successfulPasses/p.total.passes*100)}%`:'—'}
              </span>
                </div>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}>
                  <span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>xG</span>
                  <span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--cyan)',fontWeight:600}}>{(p.total?.xgShot||0).toFixed(2)}</span>
                </div>
                <div style={{display:'flex',gap:2}}>
                  {(p.total?.goals>0?['g']:['y',...Array(Math.min(p.minutesPlayed>0?1:0,1)).fill('g')]).concat(
                      Array.from({length:4},()=>Math.random()>.3?'g':Math.random()>.5?'y':'r')
                  ).slice(0,5).map((f,i)=><div key={i} style={{width:7,height:7,borderRadius:'50%',background:f==='g'?'var(--green)':f==='y'?'var(--amber)':'var(--red)'}}/>)}
                </div>
              </div>
          ))}
        </div>
      </div>
  );
}

/* ── Pitch View ── */
export function PitchScreen({data, onSelectPlayer}){
  const[tip,setTip]=useState(null);
  const[overlay,setOverlay]=useState('Formation');
  const{starters,heatmap}=data;

  const PITCH_POS={
    gk:[50,88],lb:[18,74],lcb:[36,78],rcb:[64,78],rb:[82,74],
    dmf:[50,62],lcmf:[28,50],rcmf:[72,50],amf:[50,50],
    lw:[18,30],rw:[82,30],cf:[50,18],
  };
  const pitchPlayers=starters.map(p=>({
    ...p,
    xy:PITCH_POS[p.posCode]||[50,50],
  }));

  const lossZones=useMemo(()=>{
    const zones=[];
    heatmap.forEach((row,ri)=>row.forEach((val,ci)=>{
      if(val>30) zones.push({
        x:(ci/8)*100+(100/8)/2,
        y:(ri/6)*100+(100/6)/2,
        val,intensity:val/300,
      });
    }));
    return zones;
  },[heatmap]);

  return(
      <div style={{padding:20,display:'flex',flexDirection:'column',gap:14}}>
        <div style={{display:'flex',gap:8}}>
          {['Formation','Ball Loss Zones','Line-Breaking Runs'].map(o=>(
              <button key={o} onClick={()=>setOverlay(o)} style={{background:o===overlay?'var(--raised)':'transparent',border:`1px solid ${o===overlay?'#444':'var(--border)'}`,borderRadius:4,padding:'5px 14px',fontFamily:'var(--mono)',fontSize:9,color:o===overlay?'var(--text)':'var(--muted)',cursor:'pointer',textTransform:'uppercase',letterSpacing:'.08em',transition:'all .15s'}}>{o}</button>
          ))}
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1fr 320px',gap:16}}>
          <div style={{background:'#091509',border:'1px solid #142014',borderRadius:8,position:'relative',minHeight:380}} onMouseLeave={()=>setTip(null)}>
            <svg width="100%" height="100%" style={{position:'absolute',inset:0,minHeight:380}} viewBox="0 0 400 380" preserveAspectRatio="none">
              <PitchLines W={400} H={380} op={0.10}/>
              {overlay==='Ball Loss Zones'&&lossZones.map((z,i)=>(
                  <ellipse key={i} cx={z.x*4} cy={z.y*3.8} rx={z.intensity*30+8} ry={z.intensity*22+6}
                           fill={`rgba(216,64,64,${Math.min(0.6,z.intensity*.8)})`}
                           stroke={`rgba(216,64,64,${Math.min(0.9,z.intensity)})`} strokeWidth="1"/>
              ))}
              {overlay==='Line-Breaking Runs'&&(
                  <>
                    <defs><marker id="arr2" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><polygon points="0,0 6,3 0,6" fill="rgba(58,111,216,.9)"/></marker></defs>
                    {starters.filter(p=>['lw','rw','cf','amf','lcmf','rcmf'].includes(p.posCode)).map((p,i)=>{
                      const[x,y]=PITCH_POS[p.posCode]||[50,50];
                      return<line key={i} x1={x*4} y1={y*3.8} x2={x*4+(p.posCode.includes('l')?-20:20)} y2={(y-15)*3.8} stroke="rgba(58,111,216,.7)" strokeWidth="2" strokeDasharray="6,4" markerEnd="url(#arr2)"/>;
                    })}
                  </>
              )}
            </svg>
            {pitchPlayers.map((p,i)=>{
              const[px,py]=p.xy;
              const col=rC(p.rating);
              const size=p.rating>=85?26:22;
              return(
                  <div key={i} style={{position:'absolute',left:`${px}%`,top:`${py}%`,transform:'translate(-50%,-50%)',zIndex:2,display:'flex',flexDirection:'column',alignItems:'center',gap:2,cursor:'pointer'}}
                       onMouseEnter={e=>{
                         const pr=e.currentTarget.closest('[style*="position:relative"]');
                         const el=e.currentTarget.getBoundingClientRect();
                         const prEl=pr.getBoundingClientRect();
                         setTip({x:el.left-prEl.left+size,y:el.top-prEl.top-70,content:(
                               <div>
                                 <div style={{color:'var(--cyan)',fontWeight:700,marginBottom:3}}>{p.full} ({p.posCode.toUpperCase()})</div>
                                 <div>Rating: <span style={{color:col,fontWeight:700}}>{p.rating}</span>/100</div>
                                 <div>Goals: {p.total?.goals||0} · Assists: {p.total?.assists||0}</div>
                                 <div>Pass%: {p.total?.passes>0?Math.round(p.total.successfulPasses/p.total.passes*100):0}%</div>
                                 <div>xG: {(p.total?.xgShot||0).toFixed(2)} · Min: {p.minutesPlayed}'</div>
                                 <div style={{fontSize:8,color:'var(--muted)',marginTop:2}}>Click to analyse →</div>
                               </div>
                           )});
                       }}
                       onMouseLeave={()=>setTip(null)}
                       onClick={()=>onSelectPlayer(p)}>
                    <div style={{width:size,height:size,borderRadius:'50%',background:col,border:'2px solid rgba(0,0,0,.5)',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:p.rating>=85?`0 0 12px ${col}66`:'none',transition:'transform .15s'}}
                         onMouseEnter={e=>e.currentTarget.style.transform='scale(1.2)'}
                         onMouseLeave={e=>e.currentTarget.style.transform='none'}>
                      <span style={{fontSize:7,fontFamily:'var(--mono)',color:'#000',fontWeight:700}}>{p.rating}</span>
                    </div>
                    <span style={{fontSize:7,fontFamily:'var(--mono)',color:'rgba(255,255,255,.55)',whiteSpace:'nowrap',textShadow:'0 1px 3px #000'}}>{p.name}</span>
                  </div>
              );
            })}
            <Tip tip={tip}/>
          </div>

          <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
            <div style={{padding:'12px 14px',borderBottom:'1px solid var(--border)'}}>
              <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em'}}>Starting XI Ratings</div>
            </div>
            <div style={{padding:'0 4px'}}>
              <DataTable compact
                         headers={['Player','POS','Rating','G','A','Pass%','Min']}
                         rows={starters.map(p=>[
                           {val:p.name},
                           {node:<Tag c={p.rating>=85?'green':p.rating>=70?'blue':'amber'}>{p.posCode.toUpperCase()}</Tag>},
                           {val:p.rating,color:rC(p.rating),bold:true},
                           {val:p.total?.goals||'—'},{val:p.total?.assists||'—'},
                           {val:p.total?.passes>0?`${Math.round(p.total.successfulPasses/p.total.passes*100)}%`:'—'},
                           {val:`${p.minutesPlayed}'`},
                         ])}
                         onRowClick={i=>onSelectPlayer(starters[i])}
              />
            </div>
          </div>
        </div>
      </div>
  );
}