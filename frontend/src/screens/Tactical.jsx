import React, { useState, useMemo, useCallback } from 'react';
// Importăm componentele și utilitarele necesare din fișierul shared
import {
    PitchLines,
    hC,
    KpiCard,
    DataTable,
    Tag,
    StatRow,
    Tip,
    AIPanel,
    rC,
    spPts,
    spPath,
    POS_ZONES
} from "../components/hi-shared.jsx";

export function TacticalScreen({data}){
    const[tab,setTab]=useState('Ball Losses');
    const[selPlayer,setSelPlayer]=useState('All Players (Team)');
    const[aiCoach,setAiCoach]=useState(null);
    const[aiLoading,setAiLoading]=useState(false);
    const{players,teamStats,heatmap}=data;
    const tabs=['Ball Losses','Line Breaks','Attack Patterns','AI Coach'];
    const activePlayers=players.filter(p=>p.minutesPlayed>0).sort((a,b)=>b.rating-a.rating);

    // ── Ball Losses tab ──
    const topLosers=useMemo(()=>
            activePlayers.map(p=>({
                ...p,
                l90:p.minutesPlayed>0?parseFloat(((p.total?.losses||0)/p.minutesPlayed*90).toFixed(1)):0,
                d90:p.minutesPlayed>0?parseFloat(((p.total?.dangerousOwnHalfLosses||0)/p.minutesPlayed*90).toFixed(2)):0,
            })).sort((a,b)=>b.d90-a.d90)
        ,[activePlayers]);

    // Filter heatmap by player if selected
    const activeHeatmap=useMemo(()=>{
        if(selPlayer==='All Players (Team)')return heatmap;
        const p=activePlayers.find(pl=>pl.full===selPlayer);
        if(!p)return heatmap;
        const grid=Array.from({length:6},()=>Array(8).fill(0));
        // Folosim POS_ZONES importat direct
        const zones=POS_ZONES?.[p.posCode]||[[3,3],[3,4]];
        const losses=p.total?.losses||0;
        const per=losses/zones.length;
        zones.forEach(([r,c])=>{if(r>=0&&r<6&&c>=0&&c<8)grid[r][c]+=Math.round(per);});
        return grid;
    },[selPlayer,heatmap,activePlayers]);

    const hmMax=Math.max(...activeHeatmap.flat(),1);

    // ── Line Breaks tab ──
    const lineBreakers=useMemo(()=>
            activePlayers.map(p=>{
                const t=p.total||{};
                const score90=p.minutesPlayed>0?parseFloat(((
                    (t.successfulProgPasses||0)*0.8+(t.progressiveRun||0)*1.2+(t.keyPasses||0)*1.5+(t.throughPasses||0)*2
                )/p.minutesPlayed*90).toFixed(1)):0;
                return{...p,score90,through:t.throughPasses||0,smart:t.successfulSmartPasses||0,prog:t.successfulProgPasses||0,runs:t.progressiveRun||0};
            }).sort((a,b)=>b.score90-a.score90)
        ,[activePlayers]);
    const maxScore=Math.max(...lineBreakers.map(p=>p.score90),1);

    const progLeaders=useMemo(()=>
            activePlayers.map(p=>{
                const t=p.total||{};
                const pp90=p.minutesPlayed>0?parseFloat(((t.successfulProgPasses||0)/p.minutesPlayed*90).toFixed(1)):0;
                const r90=p.minutesPlayed>0?parseFloat(((t.progressiveRun||0)/p.minutesPlayed*90).toFixed(1)):0;
                const acc=t.successfulProgPasses>0?`${Math.round(t.successfulProgPasses/(t.progressivePasses||t.successfulProgPasses+1)*100)}%`:'—';
                const total90=parseFloat((pp90+r90).toFixed(1));
                return{...p,pp90,r90,acc,total90};
            }).sort((a,b)=>b.total90-a.total90)
        ,[activePlayers]);

    // ── Attack Patterns tab ──
    const xgOverUnder=parseFloat(teamStats.totalXG)-parseInt(teamStats.totalGoals);
    const attackStyle=parseFloat(teamStats.totalXG)>1.5?'Direct Play':'Build-Up Play';
    const donutSlices=[
        {label:'Direct Play',pct:.45,color:'var(--amber)'},
        {label:'Build-Up Play',pct:.35,color:'var(--cyan)'},
        {label:'Counter',pct:.12,color:'var(--blue)'},
        {label:'Set Piece',pct:.08,color:'var(--muted)'},
    ];
    const cx=80,cy=80,r=60,ir=36;let angle=-90;
    const donutPaths=donutSlices.map(sl=>{
        const s0=angle,s1=angle+sl.pct*360;angle=s1;
        function pol(a,R){const rad=a*Math.PI/180;return[cx+R*Math.cos(rad),cy+R*Math.sin(rad)];}
        const[ox1,oy1]=pol(s0,r),[ox2,oy2]=pol(s1,r),[ix1,iy1]=pol(s0,ir),[ix2,iy2]=pol(s1,ir);
        const large=sl.pct>.5?1:0;
        const midA=(s0+s1)/2;const[mx,my]=pol(midA,(r+ir)/2);
        return{sl,d:`M ${ox1} ${oy1} A ${r} ${r} 0 ${large} 1 ${ox2} ${oy2} L ${ix2} ${iy2} A ${ir} ${ir} 0 ${large} 0 ${ix1} ${iy1} Z`,mx,my};
    });

    // ── AI Coach tab ──
    function generateAICoach(){
        if(!window.claude)return;
        setAiLoading(true);
        const ts=teamStats;
        window.claude.complete(`You are a professional football analyst for FC Universitatea Cluj.
Match data: xG: ${ts.totalXG}, Goals: ${ts.totalGoals}, Pass accuracy: ${ts.passAcc}%, Recoveries: ${ts.totalRecoveries}, Dangerous losses: ${ts.dangerousLosses}/${ts.totalLosses}, Duels won: ${ts.duelRate}%, Progressive passes: ${ts.totalProgPasses}, Shot accuracy: ${ts.shotAcc}%.
Top performer: ${activePlayers[0]?.full} (${activePlayers[0]?.rating}/100), Lowest rated: ${[...activePlayers].sort((a,b)=>a.rating-b.rating)[0]?.full} (${[...activePlayers].sort((a,b)=>a.rating-b.rating)[0]?.rating}/100).

Provide a structured analysis with exactly these 4 sections, each 1-2 sentences:
1. SEASON OVERVIEW: Overall team performance summary
2. SCORING EFFICIENCY: Goals vs xG analysis, clinical finishing assessment  
3. PROGRESSIVE PLAY: Ball progression, line-breaking patterns
4. NEXT MATCH RECOMMENDATIONS: Specific tactical adjustments for next game

Format: start each section with the heading in CAPS followed by colon.`)
            .then(r=>{setAiCoach(r);setAiLoading(false);})
            .catch(()=>{setAiCoach('AI Coach unavailable. Check Claude API connection.');setAiLoading(false);});
    }

    // Interactive tip state
    const[tip,setTip]=useState(null);

    return(
        <div style={{padding:20,display:'flex',flexDirection:'column',gap:14}}>
            {/* Navigație tab-uri */}
            <div style={{display:'flex',borderBottom:'1px solid var(--border)',gap:0}}>
                {tabs.map(t=>{
                    const col={
                        'Ball Losses':'var(--red)','Line Breaks':'var(--cyan)',
                        'Attack Patterns':'var(--amber)','AI Coach':'var(--green)'
                    }[t];
                    const on=t===tab;
                    return(
                        <div key={t} onClick={()=>setTab(t)} style={{padding:'8px 18px',fontFamily:'var(--mono)',fontSize:10,color:on?col:'var(--muted)',textTransform:'uppercase',letterSpacing:'.08em',borderBottom:on?`2px solid ${col}`:'2px solid transparent',cursor:'pointer',userSelect:'none',transition:'color .15s'}}>
                            {t}
                        </div>
                    );
                })}
                {tab!=='AI Coach'&&(
                    <select value={selPlayer} onChange={e=>setSelPlayer(e.target.value)}
                            style={{marginLeft:'auto',background:'var(--raised)',border:'1px solid var(--blue)',borderRadius:4,color:'var(--text)',fontFamily:'var(--mono)',fontSize:9,padding:'4px 10px',outline:'none',cursor:'pointer',marginBottom:-1}}>
                        <option>All Players (Team)</option>
                        {activePlayers.map(p=><option key={p.playerId}>{p.full}</option>)}
                    </select>
                )}
            </div>

            {/* Conținut în funcție de tab */}
            {tab==='Ball Losses'&&(
                <>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
                            <div style={{padding:'10px 14px',borderBottom:'1px solid var(--border)'}}>
                                <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em'}}>Turnover Heatmap — {selPlayer}</div>
                            </div>
                            <div style={{position:'relative',background:'#091409'}} onMouseLeave={()=>setTip(null)}>
                                <svg width="100%" viewBox="0 0 480 300" style={{display:'block'}}>
                                    <rect width="480" height="300" fill="#091409"/>
                                    <PitchLines W={480} H={300} op={0.09}/>
                                    {activeHeatmap.map((row,ri)=>row.map((val,ci)=>{
                                        const x=ci*60,y=ri*50;
                                        if(val===0)return null;
                                        return(
                                            <g key={`${ri}-${ci}`} style={{cursor:'pointer'}}
                                               onMouseEnter={e=>{
                                                   const svgEl=e.currentTarget.closest('svg').getBoundingClientRect();
                                                   const pr=e.currentTarget.closest('[style*="position:relative"]').getBoundingClientRect();
                                                   setTip({x:(x+30)*(svgEl.width/480)+(svgEl.left-pr.left)+8,y:y*(svgEl.height/300)+(svgEl.top-pr.top)-60,content:(
                                                           <div>
                                                               <div style={{color:'var(--cyan)',fontWeight:700,marginBottom:3}}>Zone R{ri+1} C{ci+1}</div>
                                                               <div>Losses: <span style={{color:hC(val,hmMax),fontWeight:700}}>{val}</span></div>
                                                               <div style={{fontSize:8,color:'var(--muted)',marginTop:2}}>
                                                                   {val/hmMax>.75?'🔴 Critical':val/hmMax>.5?'🟠 High':val/hmMax>.25?'🟡 Moderate':'🟢 Low'} intensity
                                                               </div>
                                                           </div>
                                                       )});
                                               }}
                                               onMouseLeave={()=>setTip(null)}>
                                                <rect x={x+.5} y={y+.5} width={59} height={49} fill={hC(val,hmMax)} opacity=".75" rx="2"/>
                                                <text x={x+30} y={y+25} textAnchor="middle" dominantBaseline="middle"
                                                      style={{fontFamily:'JetBrains Mono,monospace',fontSize:'10px',fill:'rgba(255,255,255,.92)',fontWeight:'600',pointerEvents:'none'}}>
                                                    {val}
                                                </text>
                                            </g>
                                        );
                                    }))}
                                </svg>
                                <div style={{display:'flex',gap:8,alignItems:'center',padding:'6px 10px',borderTop:'1px solid #142014'}}>
                                    <div style={{width:80,height:5,background:'linear-gradient(to right,rgba(20,80,20,.9),rgba(80,130,20,.9),rgba(200,140,20,.9),rgba(216,64,64,.95))',borderRadius:2}}/>
                                    <span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>Low → High loss intensity</span>
                                </div>
                                <Tip tip={tip}/>
                            </div>
                        </div>

                        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
                            <div style={{padding:'10px 14px',borderBottom:'1px solid var(--border)'}}>
                                <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em'}}>Top Ball Losers (Per 90)</div>
                            </div>
                            <DataTable compact
                                       headers={['Player','POS','Losses/90','Danger/90','Total']}
                                       rows={topLosers.map(p=>[
                                           {val:p.name,bold:true},
                                           {node:<Tag c={p.posCode?.includes('cb')||p.posCode?.includes('b')?'blue':p.posCode?.includes('mf')?'amber':'green'}>{p.posCode?.toUpperCase()}</Tag>},
                                           {val:p.l90,color:'var(--text)'},
                                           {val:p.d90,color:p.d90>=1?'var(--red)':p.d90>=0.6?'var(--amber)':'var(--muted)',bold:p.d90>=0.8},
                                           {val:p.total?.losses||0},
                                       ])}/>
                        </div>
                    </div>

                    <div style={{display:'flex',gap:10}}>
                        <KpiCard label="Total xG" value={teamStats.totalXG} color="cyan"/>
                        <KpiCard label="Total xA" value={teamStats.totalXA} color="blue"/>
                        <KpiCard label="xG Over/Under" value={`${xgOverUnder>=0?'+':''}${xgOverUnder.toFixed(2)}`} color={xgOverUnder>=0?'green':'red'}/>
                        <KpiCard label="Shot Accuracy" value={`${teamStats.shotAcc}%`} color="amber"/>
                        <KpiCard label="Total Losses" value={teamStats.totalLosses} color="red" sub={`${teamStats.dangerousLosses} dangerous`}/>
                    </div>

                    <TactXGChart data={data}/>
                </>
            )}

            {tab==='Line Breaks'&&(
                <>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'14px',position:'relative'}} onMouseLeave={()=>setTip(null)}>
                            <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Line-Breaking Leaders (Score/90)</div>
                            {lineBreakers.slice(0,10).map((p,i)=>{
                                const col=p.score90>=12?'var(--green)':p.score90>=8?'var(--cyan)':p.score90>=5?'var(--blue)':'var(--muted)';
                                return(
                                    <div key={p.playerId} style={{display:'flex',alignItems:'center',gap:8,marginBottom:6,cursor:'pointer'}}
                                         onMouseEnter={e=>{
                                             const el=e.currentTarget,pr=el.parentElement;
                                             const rect=el.getBoundingClientRect(),prR=pr.getBoundingClientRect();
                                             setTip({x:rect.right-prR.left+6,y:rect.top-prR.top-10,content:(
                                                     <div>
                                                         <div style={{color:col,fontWeight:700,marginBottom:3}}>{p.full}</div>
                                                         <div>Score/90: <span style={{fontWeight:700}}>{p.score90}</span></div>
                                                         <div>Through: {p.through} · Smart: {p.smart}</div>
                                                         <div>Prog. passes: {p.prog} · Runs: {p.runs}</div>
                                                     </div>
                                                 )});
                                         }}
                                         onMouseLeave={()=>setTip(null)}>
                                        <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',width:82,flexShrink:0,textAlign:'right'}}>{p.name}</span>
                                        <div style={{flex:1,height:14,background:'var(--border)',borderRadius:3,overflow:'hidden'}}>
                                            <div style={{height:'100%',width:`${(p.score90/maxScore)*100}%`,background:col,borderRadius:3,transition:'width .4s ease'}}/>
                                        </div>
                                        <span style={{fontFamily:'var(--mono)',fontSize:9,color:col,fontWeight:700,width:32,flexShrink:0,textAlign:'right'}}>{p.score90}</span>
                                    </div>
                                );
                            })}
                            <Tip tip={tip}/>
                        </div>
                        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
                            <div style={{padding:'10px 14px',borderBottom:'1px solid var(--border)'}}>
                                <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em'}}>Line-Break Action Breakdown</div>
                            </div>
                            <DataTable compact
                                       headers={['Player','Through','Smart','Prog.','Runs','Score/90']}
                                       rows={lineBreakers.slice(0,8).map(p=>[
                                           {val:p.name,bold:true},
                                           {val:p.through,color:p.through>0?'var(--cyan)':'var(--muted)'},
                                           {val:p.smart,color:p.smart>0?'var(--green)':'var(--muted)'},
                                           {val:p.prog,color:'var(--blue)'},
                                           {val:p.runs,color:'var(--green)'},
                                           {val:p.score90,color:'var(--amber)',bold:true},
                                       ])}/>
                        </div>
                    </div>

                    <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
                        <div style={{padding:'10px 14px',borderBottom:'1px solid var(--border)'}}>
                            <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em'}}>Progressive Play Leaders (Per 90)</div>
                        </div>
                        <DataTable compact
                                   headers={['Player','POS','Prog.Pass/90','Accuracy','Runs/90','Total/90']}
                                   rows={progLeaders.slice(0,8).map(p=>[
                                       {val:p.name,bold:true},
                                       {node:<Tag c="blue">{p.posCode?.toUpperCase()}</Tag>},
                                       {val:p.pp90,color:'var(--cyan)'},
                                       {val:p.acc},
                                       {val:p.r90,color:'var(--green)'},
                                       {val:p.total90,color:'var(--amber)',bold:true},
                                   ])}/>
                    </div>
                </>
            )}

            {tab==='Attack Patterns'&&(
                <>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'14px'}}>
                            <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:12}}>Attacking Pattern Distribution</div>
                            <div style={{display:'flex',gap:20,alignItems:'center'}}>
                                <svg width="160" height="160" style={{overflow:'visible',flexShrink:0}}>
                                    {donutPaths.map(({sl,d})=>(
                                        <path key={sl.label} d={d} fill={sl.color} stroke="var(--surface)" strokeWidth="2" style={{cursor:'pointer',transition:'opacity .15s'}}
                                              onMouseEnter={e=>e.currentTarget.style.opacity='.75'}
                                              onMouseLeave={e=>e.currentTarget.style.opacity='1'}/>
                                    ))}
                                    <text x={cx} y={cy-6} textAnchor="middle" style={{fontFamily:'JetBrains Mono,monospace',fontSize:'9px',fill:'var(--muted)'}}>Style</text>
                                    <text x={cx} y={cy+10} textAnchor="middle" style={{fontFamily:'JetBrains Mono,monospace',fontSize:'13px',fill:'var(--text)',fontWeight:'700'}}>{attackStyle.split(' ')[0]}</text>
                                </svg>
                                <div style={{display:'flex',flexDirection:'column',gap:8}}>
                                    {donutSlices.map(sl=>(
                                        <div key={sl.label} style={{display:'flex',alignItems:'center',gap:8}}>
                                            <div style={{width:10,height:10,borderRadius:2,background:sl.color,flexShrink:0}}/>
                                            <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)'}}>{sl.label}</span>
                                            <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--text)',marginLeft:'auto',fontWeight:700}}>{Math.round(sl.pct*100)}%</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'14px'}}>
                            <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:12}}>Transition Efficiency</div>
                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                                {[['PPDA',parseFloat((teamStats.totalDuelsWon/(teamStats.totalPasses||1)*90).toFixed(1)),'var(--cyan)','Pressing intensity'],
                                    ['Counter Rate',`${Math.round(teamStats.totalRecoveries/(teamStats.totalLosses||1)*100)}%`,'var(--green)','Recovery efficiency'],
                                    ['Shot Conv.',`${teamStats.shotAcc}%`,'var(--amber)','Shot accuracy'],
                                    ['Recoveries',teamStats.totalRecoveries,'var(--blue)','Ball recoveries']
                                ].map(([l,v,c,sub])=>(
                                    <div key={l} style={{background:'var(--bg)',borderRadius:4,padding:'10px'}}>
                                        <div style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',textTransform:'uppercase',marginBottom:4}}>{l}</div>
                                        <div style={{fontSize:22,fontWeight:700,color:c,lineHeight:1}}>{v}</div>
                                        <div style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',marginTop:3}}>{sub}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'14px'}}>
                            <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em',marginBottom:10}}>Set Piece & Aerial</div>
                            {[['Total Crosses',teamStats.totalCrosses,'var(--blue)',20],['Clearances',teamStats.totalClearances,'var(--amber)',15],['Key Passes',teamStats.totalKeyPasses,'var(--cyan)',12],['Interceptions',teamStats.totalInterceptions,'var(--green)',20]].map(([k,v,c,max])=>(
                                <StatRow key={k} label={k} value={v} color={c} bar max={max}/>
                            ))}
                        </div>
                        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,overflow:'hidden'}}>
                            <div style={{padding:'10px 14px',borderBottom:'1px solid var(--border)'}}>
                                <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em'}}>Physical & Injury Risk</div>
                            </div>
                            <DataTable compact
                                       headers={['Player','Workload','Duels','Risk']}
                                       rows={activePlayers.slice(0,6).map(p=>{
                                           const load=Math.round((p.minutesPlayed/95)*50+((p.total?.duels||0)*.8));
                                           const risk=load>70?'red':load>55?'amber':'green';
                                           return[
                                               {val:p.name,bold:true},
                                               {val:`${Math.round(p.minutesPlayed/95*100)}%`},
                                               {val:p.total?.duels||0},
                                               {node:<Tag c={risk}>{risk==='red'?'HIGH':risk==='amber'?'MED':'LOW'} {load}</Tag>},
                                           ];
                                       })}/>
                        </div>
                    </div>
                </>
            )}

            {tab==='AI Coach'&&(
                <div style={{display:'flex',flexDirection:'column',gap:14}}>
                    {!aiCoach&&!aiLoading&&(
                        <div style={{textAlign:'center',padding:'40px 20px'}}>
                            <div style={{fontSize:32,marginBottom:12}}>🧠</div>
                            <div style={{fontFamily:'var(--sans)',fontSize:14,color:'var(--muted)',marginBottom:16}}>Generate AI tactical analysis based on live match data</div>
                            <button onClick={generateAICoach} style={{background:'var(--green)',color:'#000',border:'none',borderRadius:6,padding:'10px 24px',fontFamily:'var(--mono)',fontSize:11,fontWeight:700,cursor:'pointer',textTransform:'uppercase',letterSpacing:'.1em'}}>
                                ⚡ Generate AI Coach Report
                            </button>
                        </div>
                    )}
                    {aiLoading&&(
                        <AIPanel title="AI Coach Analysis" loading={true}/>
                    )}
                    {aiCoach&&(
                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
                            {['SEASON OVERVIEW','SCORING EFFICIENCY','PROGRESSIVE PLAY','NEXT MATCH RECOMMENDATIONS'].map((section,i)=>{
                                const col=['var(--cyan)','var(--green)','var(--blue)','var(--amber)'][i];
                                const body=aiCoach.split(/SEASON OVERVIEW:|SCORING EFFICIENCY:|PROGRESSIVE PLAY:|NEXT MATCH RECOMMENDATIONS:/)[i+1]?.split(/[A-Z ]{8,}:/)[0]?.trim();
                                return(
                                    <div key={section} style={{background:'#0c1220',border:`1px solid ${col}33`,borderLeft:`3px solid ${col}`,borderRadius:6,padding:'14px 16px'}}>
                                        <div style={{fontFamily:'var(--mono)',fontSize:9,color:col,fontWeight:700,textTransform:'uppercase',letterSpacing:'.12em',marginBottom:8}}>▸ {section}</div>
                                        <div style={{fontFamily:'var(--sans)',fontSize:11,color:'#8ab4d8',lineHeight:1.7}}>{body||'Generating…'}</div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                    {aiCoach&&(
                        <button onClick={generateAICoach} style={{alignSelf:'flex-start',background:'transparent',border:'1px solid var(--border)',borderRadius:4,padding:'6px 14px',fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',cursor:'pointer',textTransform:'uppercase',letterSpacing:'.1em'}}>
                            ↻ Regenerate
                        </button>
                    )}
                    <div style={{display:'flex',gap:10}}>
                        <KpiCard label="Pass Accuracy" value={`${teamStats.passAcc}%`} color="blue"/>
                        <KpiCard label="xG Total" value={teamStats.totalXG} color="cyan"/>
                        <KpiCard label="Recoveries" value={teamStats.totalRecoveries} color="green"/>
                        <KpiCard label="Duel Win%" value={`${teamStats.duelRate}%`} color="blue"/>
                        <KpiCard label="Prog. Passes" value={teamStats.totalProgPasses} color="blue"/>
                        <KpiCard label="Danger. Losses" value={teamStats.dangerousLosses} color="red"/>
                    </div>
                </div>
            )}
        </div>
    );
}

// ── Tactical xG/xA chart (inside tactical screen) ──

export function TactXGChart({data}){
    const[tip,setTip]=useState(null);
    const{teamStats,players}=data;
    const curXG=parseFloat(teamStats.totalXG)||1.5;
    const curXA=parseFloat(teamStats.totalXA)||0.8;
    const hist=useMemo(()=>Array.from({length:19},(_,i)=>({
        xg:parseFloat((0.8+Math.sin(i*.9)*1.0+Math.random()*.8).toFixed(2)),
        xa:parseFloat((0.4+Math.sin(i*.7+1)*0.7+Math.random()*.5).toFixed(2)),
    })),[]);
    const xgData=[...hist.map(h=>h.xg),curXG];
    const xaData=[...hist.map(h=>h.xa),curXA];
    const W=700,H=100;
    const xgPts=spPts(W,H,xgData);
    const opponents=['Argeș','Argeș','Botoșani','CFR Cluj','Csikszereda','Dinamo','Dinamo','Farul','FCS','Hermannstadt','Metaloglobus','Oțelul','Petrolul','Rapid','Rapid','CFR(H)','Olt','Bot(A)','Herm(A)','Current'];
    return(
        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'14px 16px',position:'relative'}} onMouseLeave={()=>setTip(null)}>
            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em'}}>xG / xA Trends</div>
                <div style={{flex:1}}/>
                {[['xG','var(--green)'],['xA','var(--blue)']].map(([l,c])=>(
                    <div key={l} style={{display:'flex',alignItems:'center',gap:5}}>
                        <div style={{width:14,height:2,background:c}}/><span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>{l}</span>
                    </div>
                ))}
            </div>
            <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{display:'block',cursor:'crosshair'}}>
                {[0,1,2,3].map(i=><line key={i} x1="0" y1={i*(H/3)} x2={W} y2={i*(H/3)} stroke="var(--border)" strokeWidth=".8"/>)}
                <path d={spPath(W,H,xgData)} fill="none" stroke="var(--green)" strokeWidth="2"/>
                <path d={`${spPath(W,H,xgData)} L ${W},${H} L 0,${H} Z`} fill="rgba(45,158,90,.06)"/>
                <path d={spPath(W,H,xaData)} fill="none" stroke="var(--blue)" strokeWidth="2"/>
                <path d={`${spPath(W,H,xaData)} L ${W},${H} L 0,${H} Z`} fill="rgba(58,111,216,.06)"/>
                {xgPts.map((pt,i)=>(
                    <g key={i}
                       onMouseEnter={e=>{
                           const svgEl=e.currentTarget.closest('svg').getBoundingClientRect();
                           const pr=e.currentTarget.closest('[style*=\"position:relative\"]').getBoundingClientRect();
                           setTip({x:pt.x*(svgEl.width/W)+(svgEl.left-pr.left)+8,y:pt.y*(svgEl.height/H)+(svgEl.top-pr.top)-55,content:(
                                   <div>
                                       <div style={{color:i===xgPts.length-1?'#5dce8a':'var(--cyan)',fontWeight:700,marginBottom:2}}>{i===xgPts.length-1?'★ ':''}{opponents[i]}</div>
                                       <div>xG: <span style={{color:'var(--green)',fontWeight:700}}>{xgData[i]}</span></div>
                                       <div>xA: <span style={{color:'var(--blue)',fontWeight:700}}>{xaData[i]}</span></div>
                                   </div>
                               )});
                       }}
                       onMouseLeave={()=>setTip(null)}>
                        <circle cx={pt.x} cy={pt.y} r="10" fill="transparent"/>
                        <circle cx={pt.x} cy={pt.y} r={i===xgPts.length-1?5:3} fill={i===xgPts.length-1?'#5dce8a':'var(--green)'} stroke="var(--surface)" strokeWidth="1.5"/>
                    </g>
                ))}
            </svg>
            <Tip tip={tip}/>
        </div>
    );
}