import React, { useState, useMemo, useEffect } from 'react';
import {
  Tag,
  DataTable,
  KpiCard,
  Tip,
  AIPanel,
  rC,
  hC,
  PitchLines
} from '../components/hi-shared.jsx';

export function ExplorerScreen({data}){
  const[selMatch,setSelMatch]=useState(0);
  const[detailTab,setDetailTab]=useState('Overview');
  const[tip,setTip]=useState(null);
  const{players,teamStats,heatmap,starters}=data;

  const curGoals=parseInt(teamStats.totalGoals)||2;
  const matches=useMemo(()=>{
    const opps=['CFR Cluj','Argeș','Argeș','Botoșani','Csikszereda','Dinamo','Dinamo','Farul','FCS','Hermannstadt','Metaloglobus','Oțelul','Petrolul','Rapid','Rapid'];
    const results=['W','L','W','W','L','L','L','W','W','D','W','W','W','W','W'];
    return opps.map((opp,i)=>{
      const r=results[i];
      const home=i%3===0?opp:'FC Cluj';
      const away=i%3===0?'FC Cluj':opp;
      const sh=i===0?curGoals:r==='W'?Math.floor(Math.random()*3)+1:r==='L'?Math.floor(Math.random()*2):1;
      const sa=i===0?1:r==='W'?Math.floor(Math.random()*2):r==='L'?Math.floor(Math.random()*3)+1:1;
      return{opp,home,away,sh,sa,r,isCurrentMatch:i===0};
    });
  },[curGoals]);

  const m=matches[selMatch];

  const cmpStats=useMemo(()=>{
    const useReal=m.isCurrentMatch;
    return[
      {label:'Passes',    opp:useReal?85:Math.floor(Math.random()*60+60), cluj:useReal?parseInt(teamStats.totalPasses)||241:Math.floor(Math.random()*80+160)},
      {label:'xG',        opp:useReal?0.87:parseFloat((Math.random()*2).toFixed(2)),   cluj:useReal?parseFloat(teamStats.totalXG):parseFloat((Math.random()*3+0.5).toFixed(2))},
      {label:'Shots',     opp:useReal?5:Math.floor(Math.random()*8+2),   cluj:useReal?parseInt(teamStats.totalShots)||9:Math.floor(Math.random()*10+4)},
      {label:'Duels Won', opp:useReal?42:Math.floor(Math.random()*30+25),cluj:useReal?parseInt(teamStats.totalDuelsWon)||73:Math.floor(Math.random()*40+35)},
      {label:'Recoveries',opp:useReal?48:Math.floor(Math.random()*30+20),cluj:useReal?parseInt(teamStats.totalRecoveries)||47:Math.floor(Math.random()*50+30)},
      {label:'Ball Losses',opp:useReal?96:Math.floor(Math.random()*60+60),cluj:useReal?parseInt(teamStats.totalLosses)||148:Math.floor(Math.random()*80+80)},
      {label:'Prog.Passes',opp:useReal?18:Math.floor(Math.random()*20+10),cluj:useReal?parseInt(teamStats.totalProgPasses)||53:Math.floor(Math.random()*40+20)},
    ];
  },[selMatch,m.isCurrentMatch,teamStats]);

  const maxCmp=Math.max(...cmpStats.map(s=>Math.max(s.opp,s.cluj)),1);

  const playerRows=useMemo(()=>
          starters.sort((a,b)=>b.rating-a.rating).map(p=>({
            ...p,
            passAcc:p.total?.passes>0?Math.round(p.total.successfulPasses/p.total.passes*100):0,
          }))
      ,[starters]);

  return(
      <div style={{display:'flex',height:'calc(100vh - 90px)',overflow:'hidden'}}>
        {/* Match list sidebar */}
        <div style={{width:220,background:'var(--bg)',borderRight:'1px solid var(--border)',display:'flex',flexDirection:'column',flexShrink:0}}>
          <div style={{padding:'10px 12px',borderBottom:'1px solid var(--border)',display:'flex',gap:6}}>
            <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:4,padding:'4px 8px',fontFamily:'var(--mono)',fontSize:8,color:'var(--text)',flex:1,display:'flex',justifyContent:'space-between',cursor:'pointer'}}>
              FC Cluj <span style={{color:'var(--muted)'}}>▾</span>
            </div>
            <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:4,padding:'4px 8px',fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',cursor:'pointer'}}>All ▾</div>
          </div>
          <div style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',padding:'6px 12px',textTransform:'uppercase',letterSpacing:'.1em',borderBottom:'1px solid var(--border)'}}>Matches ({matches.length})</div>
          <div style={{overflowY:'auto',flex:1}}>
            {matches.map((match,i)=>{
              const rC2=match.r==='W'?'var(--green)':match.r==='L'?'var(--red)':'var(--amber)';
              const isActive=i===selMatch;
              return(
                  <div key={i} onClick={()=>{setSelMatch(i);setDetailTab('Overview');}}
                       style={{padding:'9px 12px',borderBottom:'1px solid rgba(255,255,255,.03)',cursor:'pointer',background:isActive?'rgba(58,111,216,.08)':'transparent',borderLeft:isActive?'2px solid var(--blue)':'2px solid transparent',display:'flex',alignItems:'center',gap:8,transition:'all .12s'}}
                       onMouseEnter={e=>{if(!isActive)e.currentTarget.style.background='rgba(255,255,255,.02)';}}
                       onMouseLeave={e=>{if(!isActive)e.currentTarget.style.background='transparent';}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--text)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{match.home}</div>
                      <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textAlign:'center',fontWeight:700}}>{match.sh} – {match.sa}</div>
                      <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{match.away}</div>
                      {match.isCurrentMatch&&<div style={{fontFamily:'var(--mono)',fontSize:7,color:'var(--amber)',marginTop:2}}>★ Current</div>}
                    </div>
                    <div style={{width:20,height:20,borderRadius:3,background:rC2,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'var(--mono)',fontSize:9,fontWeight:700,color:'#fff',flexShrink:0}}>{match.r}</div>
                  </div>
              );
            })}
          </div>
        </div>

        {/* Match detail */}
        <div style={{flex:1,overflowY:'auto',position:'relative'}} onMouseLeave={()=>setTip(null)}>
          <div style={{padding:'16px 20px',display:'flex',flexDirection:'column',gap:14}}>
            {/* Header */}
            <div style={{textAlign:'center'}}>
              <div style={{fontSize:18,fontWeight:700,color:'var(--text)',marginBottom:6}}>
                {m.home} {m.sh} – {m.sa} {m.away}
              </div>
              <div style={{display:'flex',gap:8,justifyContent:'center'}}>
                <Tag c={m.r==='W'?'green':m.r==='L'?'red':'amber'}>{m.r==='W'?'Victory':m.r==='L'?'Defeat':'Draw'}</Tag>
                {m.isCurrentMatch&&<Tag c="amber">★ Current Match · Live Data</Tag>}
              </div>
            </div>

            {/* Sub-tabs */}
            <div style={{display:'flex',borderBottom:'1px solid var(--border)',gap:0}}>
              {['Overview','Heatmap','Detailed Stats'].map(t=>(
                  <div key={t} onClick={()=>setDetailTab(t)}
                       style={{padding:'7px 16px',fontFamily:'var(--mono)',fontSize:9,color:t===detailTab?'var(--text)':'var(--muted)',textTransform:'uppercase',letterSpacing:'.08em',borderBottom:t===detailTab?'2px solid var(--blue)':'2px solid transparent',cursor:'pointer',transition:'color .15s'}}>
                    {t}
                  </div>
              ))}
            </div>

            {/* Overview */}
            {detailTab==='Overview'&&(
                <>
                  <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'14px',position:'relative'}}>
                    <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:12}}>
                      Team Comparison {m.isCurrentMatch&&<span style={{color:'var(--green)'}}>— Live Match Data</span>}
                    </div>
                    {cmpStats.map(({label,opp,cluj})=>{
                      const maxW=180;
                      return(
                          <div key={label} style={{display:'flex',alignItems:'center',gap:8,marginBottom:6,padding:'2px',cursor:'pointer',borderRadius:3,transition:'background .12s'}}
                               onMouseEnter={e=>{
                                 const el=e.currentTarget,pr=el.closest('[style*="position:relative"]');
                                 const rect=el.getBoundingClientRect(),prR=pr.getBoundingClientRect();
                                 setTip({x:rect.right-prR.left+4,y:rect.top-prR.top-50,content:(
                                       <div>
                                         <div style={{color:'var(--cyan)',fontWeight:700,marginBottom:3}}>{label}</div>
                                         <div>FC Cluj: <span style={{color:'var(--red)',fontWeight:700}}>{cluj}</span></div>
                                         <div>Opponent: <span style={{color:'var(--muted)'}}>{opp}</span></div>
                                         <div style={{fontSize:8,color:cluj>opp?'var(--green)':'var(--amber)',marginTop:2}}>
                                           {cluj>opp?`↑ ${typeof cluj==='number'&&typeof opp==='number'?Math.round((cluj-opp)*100)/100:''} more`:`↓ fewer than opponent`}
                                         </div>
                                       </div>
                                   )});
                                 e.currentTarget.style.background='rgba(58,111,216,.05)';
                               }}
                               onMouseLeave={e=>{setTip(null);e.currentTarget.style.background='transparent';}}>
                            <div style={{width:36,textAlign:'right',fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)'}}>{opp}</div>
                            <div style={{width:maxW,height:12,background:'var(--border)',borderRadius:3,overflow:'hidden',display:'flex',justifyContent:'flex-end'}}>
                              <div style={{width:`${Math.min(100,(parseFloat(opp)/maxCmp)*100)}%`,height:'100%',background:'#3a3a3a',borderRadius:3}}/>
                            </div>
                            <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',width:100,textAlign:'center',flexShrink:0}}>{label}</div>
                            <div style={{width:maxW,height:12,background:'var(--border)',borderRadius:3,overflow:'hidden'}}>
                              <div style={{width:`${Math.min(100,(parseFloat(cluj)/maxCmp)*100)}%`,height:'100%',background:'var(--red)',borderRadius:3}}/>
                            </div>
                            <div style={{width:36,fontFamily:'var(--mono)',fontSize:9,color:'var(--red)',fontWeight:700}}>{cluj}</div>
                          </div>
                      );
                    })}
                    <Tip tip={tip}/>
                  </div>
                  {/* Player ratings */}
                  <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
                    <div style={{padding:'10px 14px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',gap:8}}>
                      <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em'}}>Player Ratings</div>
                      {m.isCurrentMatch&&<Tag c="green">Live</Tag>}
                    </div>
                    <DataTable compact
                               headers={['Player','POS','MIN','Rating','G','A','xG','Pass%']}
                               rows={playerRows.map(p=>[
                                 {val:p.name,bold:true},
                                 {node:<Tag c={p.rating>=85?'green':p.rating>=70?'blue':'amber'}>{p.posCode?.toUpperCase()}</Tag>},
                                 {val:`${p.minutesPlayed}'`},
                                 {val:p.rating,color:rC(p.rating),bold:true},
                                 {val:p.total?.goals||'—'},{val:p.total?.assists||'—'},
                                 {val:(p.total?.xgShot||0).toFixed(2)},
                                 {val:`${p.passAcc}%`},
                               ])}/>
                  </div>
                </>
            )}

            {/* Heatmap */}
            {detailTab==='Heatmap'&&(
                <div style={{display:'flex',flexDirection:'column',gap:12}}>
                  <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
                    <div style={{padding:'10px 14px',borderBottom:'1px solid var(--border)',fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em'}}>
                      Turnover Heatmap {m.isCurrentMatch?'— Live Data':'— Simulated'}
                    </div>
                    <div style={{background:'#091409',position:'relative'}}>
                      <svg width="100%" viewBox="0 0 480 300" style={{display:'block'}}>
                        <rect width="480" height="300" fill="#091409"/>
                        <PitchLines W={480} H={300} op={0.1}/>
                        {heatmap.map((row,ri)=>row.map((val,ci)=>{
                          if(val===0)return null;
                          const x=ci*60,y=ri*50;
                          return(
                              <g key={`${ri}-${ci}`}>
                                <rect x={x+.5} y={y+.5} width={59} height={49} fill={hC(val,Math.max(...heatmap.flat(),1))} opacity=".75" rx="2"/>
                                <text x={x+30} y={y+25} textAnchor="middle" dominantBaseline="middle" style={{fontFamily:'JetBrains Mono,monospace',fontSize:'10px',fill:'rgba(255,255,255,.9)',fontWeight:'600',pointerEvents:'none'}}>{val}</text>
                              </g>
                          );
                        }))}
                      </svg>
                      <div style={{display:'flex',gap:8,padding:'6px 10px',borderTop:'1px solid #142014',alignItems:'center'}}>
                        <div style={{width:80,height:5,background:'linear-gradient(to right,rgba(20,80,20,.9),rgba(200,140,20,.9),rgba(216,64,64,.95))',borderRadius:2}}/>
                        <span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>Low → High intensity</span>
                      </div>
                    </div>
                  </div>
                  <AIPanel title="Heatmap Analysis" color="blue">
                    <div style={{fontFamily:'var(--sans)',fontSize:11,color:'#8ab4d8',lineHeight:1.7}}>
                      The heatmap reveals {playerRows.filter(p=>p.posCode?.includes('b')).length} defensive players contributing to own-half losses.
                      Primary risk zones: central defensive corridor (rows 4-5). Recommend compressing midfield to reduce transition exposure.
                    </div>
                  </AIPanel>
                </div>
            )}

            {/* Detailed Stats */}
            {detailTab==='Detailed Stats'&&(
                <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
                  <DataTable
                      headers={['Metric','FC Cluj','Opponent','Edge']}
                      rows={[
                        ['Possession','58%','42%','var(--green)'],
                        ['Total Shots',teamStats.totalShots||9,5,'var(--green)'],
                        ['Shots on Target',teamStats.totalShotsOnTarget||5,2,'var(--green)'],
                        ['xG',teamStats.totalXG,0.87,'var(--green)'],
                        ['Passes',teamStats.totalPasses||241,185,'var(--green)'],
                        ['Pass Accuracy',`${teamStats.passAcc}%`,'79%',teamStats.passAcc>79?'var(--green)':'var(--red)'],
                        ['Recoveries',teamStats.totalRecoveries||47,38,'var(--green)'],
                        ['Ball Losses',teamStats.totalLosses||148,96,'var(--red)'],
                        ['Duels Won',`${teamStats.duelRate}%`,'52%',parseInt(teamStats.duelRate)>52?'var(--green)':'var(--red)'],
                        ['Progressive Passes',teamStats.totalProgPasses||53,21,'var(--green)'],
                        ['Key Passes',teamStats.totalKeyPasses||8,4,'var(--green)'],
                        ['Dangerous Losses',teamStats.dangerousLosses||11,4,'var(--red)'],
                      ].map(([k,v,o,edge])=>[
                        {val:k},{val:v,color:'var(--cyan)',bold:true},{val:o},
                        {val:edge==='var(--green)'?'✓ Win':'✗ Loss',color:edge},
                      ])}/>
                </div>
            )}
          </div>
        </div>
      </div>
  );
}

/* ── Opponent Scouting ── */
export function ScoutingScreen(){
  const[opp,setOpp]=useState('CFR Cluj');
  const[aiBlueprint,setAiBlueprint]=useState(null);
  const[aiLoading,setAiLoading]=useState(false);
  const[exportMsg,setExportMsg]=useState(null);

  const OPPONENTS={
    'CFR Cluj':{formation:'4-2-3-1',style:'Low Block / Counter',ppda:14.2,strengths:['Compact defensive shape — limits central space','High aerial duel win rate on set pieces','Clinical on the counter — fast direct transitions'],weaknesses:['Slow build-up from GK — can be pressed high','Lack of width in sustained possession','Struggle when forced to chase the game'],threats:[{role:'Striker',desc:'Clinical finisher, outperforms xG by 12% on counter situations.'},{role:'Deep Playmaker',desc:'Controls tempo from DMF, high smart pass rate, dictates rhythm.'},{role:'Right Winger',desc:'Pace-driven direct runner, exploits space behind defensive line.'}]},
    'Rapid':{formation:'3-4-3',style:'Counter-Attack',ppda:9.8,strengths:['Explosive transitions — elite sprint speed on wings','Effective wing-back overlaps creating 2v1 situations','High press — disrupt opponent build-up in own half'],weaknesses:['Exposed channels between wing-backs and centre-backs','Vulnerable to corners — back three marked poorly','Fatigue in final 20 minutes reduces defensive coverage'],threats:[{role:'Wing-Back',desc:'Covers entire flank at high intensity; high cross volume.'},{role:'Target Striker',desc:'Dominant aerial threat, holds up play linking with runners.'},{role:'Press Trigger',desc:'Sets pressing traps high up — baits defenders into long balls.'}]},
    'Botoșani':{formation:'4-4-2',style:'Mid Block',ppda:12.1,strengths:['Disciplined mid-block — hard to break down centrally','Good defensive shape — narrow, compact lines','Physical approach in duels across all zones'],weaknesses:['Limited progressive play — low progressive pass rate','Set pieces defensively weak — concede frequently from corners','Slow to transition defensively when losing the ball high'],threats:[{role:'Striker Pair',desc:'Direct and physical — win aerial duels and flick-ons.'},{role:'Right Midfielder',desc:'Technical quality — creates chances from wide overloads.'},{role:'Defensive Midfielder',desc:'Breaks up play aggressively — high tackle and press rate.'}]},
  };
  const d=OPPONENTS[opp];

  function generate(){
    if(!window.claude)return;
    setAiLoading(true);
    setAiBlueprint(null);
    window.claude.complete(`You are a tactical analyst for FC Universitatea Cluj preparing for a match vs ${opp}.
Opponent profile: ${d.formation} formation, ${d.style} play style, PPDA: ${d.ppda}.
Key weaknesses: ${d.weaknesses.join('; ')}.
Key threats: ${d.threats.map(t=>t.role+': '+t.desc).join('; ')}.

Write a sharp tactical blueprint in 3-4 sentences. Be specific: mention formation adjustments, pressing triggers, set piece targets, and substitution strategy. Direct, actionable, professional football analysis tone.`)
        .then(r=>{setAiBlueprint(r);setAiLoading(false);})
        .catch(()=>{setAiBlueprint('AI Blueprint unavailable.');setAiLoading(false);});
  }

  function exportPDF(){
    setExportMsg('Opening print view…');
    setTimeout(()=>{window.print();setExportMsg(null);},500);
  }

  return(
      <div style={{padding:20,display:'flex',flexDirection:'column',gap:16}}>
        {/* Controls */}
        <div style={{display:'flex',alignItems:'center',gap:14}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <span style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)'}}>Select Opponent:</span>
            <select value={opp} onChange={e=>{setOpp(e.target.value);setAiBlueprint(null);}}
                    style={{background:'var(--raised)',border:'1px solid var(--blue)',borderRadius:5,color:'var(--text)',fontFamily:'var(--sans)',fontSize:12,padding:'7px 14px',outline:'none',cursor:'pointer',minWidth:180}}>
              {Object.keys(OPPONENTS).map(o=><option key={o}>{o}</option>)}
            </select>
          </div>
          <button onClick={exportPDF}
                  style={{marginLeft:'auto',background:'rgba(58,111,216,.15)',border:'1px solid var(--blue)',borderRadius:5,padding:'7px 16px',fontFamily:'var(--mono)',fontSize:9,color:'var(--blue)',cursor:'pointer',letterSpacing:'.08em',textTransform:'uppercase',display:'flex',alignItems:'center',gap:6}}>
            📄 Export PDF Report
          </button>
          {exportMsg&&<span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--green)'}}>{exportMsg}</span>}
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
          {/* Tactical Profile */}
          <div style={{background:'var(--raised)',border:'1px solid var(--blue)',borderLeft:'3px solid var(--blue)',borderRadius:8,padding:'16px'}}>
            <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--blue)',textTransform:'uppercase',letterSpacing:'.14em',marginBottom:14}}>Tactical Profile: {opp.toUpperCase()}</div>
            <div style={{display:'flex',gap:20,marginBottom:16}}>
              <div>
                <div style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',marginBottom:4}}>Formation</div>
                <div style={{fontSize:32,fontWeight:700,color:'var(--text)',lineHeight:1}}>{d.formation}</div>
              </div>
              <div>
                <div style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',marginBottom:4}}>Play Style</div>
                <div style={{fontSize:14,fontWeight:600,color:'var(--cyan)',lineHeight:1.3}}>{d.style}</div>
              </div>
              <div>
                <div style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',marginBottom:4}}>PPDA</div>
                <div style={{fontSize:24,fontWeight:700,color:d.ppda<10?'var(--red)':d.ppda<13?'var(--amber)':'var(--green)',lineHeight:1}}>{d.ppda}</div>
              </div>
            </div>
            <div style={{height:1,background:'var(--border)',margin:'12px 0'}}/>
            <div style={{marginBottom:12}}>
              <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:8}}>
                <div style={{width:8,height:8,borderRadius:'50%',background:'var(--green)'}}/><span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--green)',fontWeight:700}}>Key Strengths</span>
              </div>
              {d.strengths.map((s,i)=><div key={i} style={{fontFamily:'var(--sans)',fontSize:11,color:'#6bbb84',marginBottom:4,paddingLeft:14,lineHeight:1.5}}>· {s}</div>)}
            </div>
            <div>
              <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:8}}>
                <div style={{width:8,height:8,borderRadius:'50%',background:'var(--red)'}}/><span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--red)',fontWeight:700}}>Exploitable Weaknesses</span>
              </div>
              {d.weaknesses.map((w,i)=><div key={i} style={{fontFamily:'var(--sans)',fontSize:11,color:'#c07070',marginBottom:4,paddingLeft:14,lineHeight:1.5}}>· {w}</div>)}
            </div>
          </div>

          {/* AI Blueprint + Threats */}
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            {!aiBlueprint&&!aiLoading?(
                <div style={{background:'#0c1220',border:'1px solid rgba(58,111,216,.3)',borderRadius:8,padding:'20px',textAlign:'center'}}>
                  <div style={{fontSize:24,marginBottom:10}}>⚡</div>
                  <div style={{fontFamily:'var(--sans)',fontSize:13,color:'var(--muted)',marginBottom:14}}>Generate AI Tactical Blueprint for {opp}</div>
                  <button onClick={generate} style={{background:'var(--blue)',color:'#fff',border:'none',borderRadius:5,padding:'9px 22px',fontFamily:'var(--mono)',fontSize:10,fontWeight:700,cursor:'pointer',textTransform:'uppercase',letterSpacing:'.1em'}}>
                    Generate Blueprint
                  </button>
                </div>
            ):(
                <AIPanel title={`AI Tactical Blueprint vs ${opp}`} loading={aiLoading}>
                  {aiBlueprint&&<div style={{fontFamily:'var(--sans)',fontSize:11,color:'#8ab4d8',lineHeight:1.8}}>{aiBlueprint}</div>}
                  {aiBlueprint&&<button onClick={generate} style={{marginTop:10,background:'transparent',border:'1px solid var(--border)',borderRadius:3,padding:'4px 12px',fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',cursor:'pointer',textTransform:'uppercase'}}>↻ Regenerate</button>}
                </AIPanel>
            )}

            <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'14px'}}>
              <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:12}}>Opposition Key Threats</div>
              {d.threats.map(({role,desc},i)=>(
                  <div key={i} style={{marginBottom:10,padding:'8px 10px',borderRadius:4,cursor:'pointer',transition:'background .12s',border:'1px solid transparent'}}
                       onMouseEnter={e=>{e.currentTarget.style.background='rgba(58,111,216,.06)';e.currentTarget.style.borderColor='rgba(58,111,216,.2)';}}
                       onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.borderColor='transparent';}}>
                    <div style={{fontFamily:'var(--sans)',fontSize:12,fontWeight:600,color:'var(--cyan)',marginBottom:3}}>{role}</div>
                    <div style={{fontFamily:'var(--sans)',fontSize:10,color:'var(--muted)',lineHeight:1.5}}>{desc}</div>
                  </div>
              ))}
            </div>
          </div>
        </div>
      </div>
  );
}