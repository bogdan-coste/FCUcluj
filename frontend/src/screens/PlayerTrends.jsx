import React, { useState, useEffect, useMemo } from 'react';
import { Tag, rC, AIPanel, Tip, spPath, spPts } from "../components/hi-shared.jsx";

/* ── Player Screen ── */
export function PlayerScreen({data, selectedPlayer, onSelectPlayer}){
  const[aiEval,setAiEval]=useState(null);
  const[aiLoading,setAiLoading]=useState(false);
  const[tip,setTip]=useState(null);

  // Stări noi pentru datele reale din Backend
  const[realStats, setRealStats]=useState(null);
  const[isStatsLoading, setIsStatsLoading]=useState(false);

  const{players}=data;
  const p=selectedPlayer||players.filter(pl=>pl.minutesPlayed>0).sort((a,b)=>b.rating-a.rating)[0];

  // 1. Fetch date reale de la Spring Boot
  useEffect(() => {
    if(!p?.playerId) return;
    setIsStatsLoading(true);

    fetch(`http://localhost:8080/api/player-stats/${p.playerId}`)
        .then(res => {
          if(!res.ok) throw new Error("Backend stat error");
          return res.json();
        })
        .then(apiData => {
          setRealStats(apiData);
          setIsStatsLoading(false);
        })
        .catch(err => {
          console.warn("Folosim date locale/fallback, backend indisponibil:", err);
          setRealStats(null);
          setIsStatsLoading(false);
        });
  }, [p?.playerId]);

  if(!p)return<div style={{padding:40,textAlign:'center',color:'var(--muted)',fontFamily:'var(--mono)'}}>Select a player from Squad or Pitch view</div>;

  // Setăm 't' să fie DTO-ul real venit din Java (sau fallback la p.total)
  const t = realStats || p.total || {};
  // Dacă passAcc e String din backend (ex: "85%"), îl parsăm. Altfel fallback
  const passAcc = t.passAcc ? parseFloat(t.passAcc) : (t.passes>0?(t.successfulPasses/t.passes*100):75);
  const duelWin=t.duels>0?(t.duelsWon/t.duels*100):50;
  const defDuelWin=t.defensiveDuels>0?(t.defensiveDuelsWon/t.defensiveDuels*100):50;

  const currentRating = realStats?.rating || p.rating || 50;

  // Radar axes with computed values
  const axes=['Attacking','Passing','Dribbling','Work Rate','Defensive','Physical'];
  const posWeights={
    lw:{Attacking:.9,Passing:.65,Dribbling:.95,WorkRate:.7,Defensive:.4,Physical:.6},
    rw:{Attacking:.9,Passing:.65,Dribbling:.9,WorkRate:.7,Defensive:.4,Physical:.6},
    cf:{Attacking:.95,Passing:.55,Dribbling:.7,WorkRate:.65,Defensive:.35,Physical:.75},
    amf:{Attacking:.8,Passing:.85,Dribbling:.8,WorkRate:.75,Defensive:.45,Physical:.55},
    lcmf:{Attacking:.55,Passing:.9,Dribbling:.6,WorkRate:.85,Defensive:.65,Physical:.7},
    rcmf:{Attacking:.55,Passing:.9,Dribbling:.6,WorkRate:.85,Defensive:.65,Physical:.7},
    dmf:{Attacking:.35,Passing:.8,Dribbling:.45,WorkRate:.9,Defensive:.9,Physical:.8},
    lcb:{Attacking:.25,Passing:.7,Dribbling:.3,WorkRate:.75,Defensive:.95,Physical:.9},
    rcb:{Attacking:.25,Passing:.7,Dribbling:.3,WorkRate:.75,Defensive:.95,Physical:.9},
    lb:{Attacking:.5,Passing:.72,Dribbling:.55,WorkRate:.85,Defensive:.8,Physical:.78},
    rb:{Attacking:.5,Passing:.72,Dribbling:.55,WorkRate:.85,Defensive:.8,Physical:.78},
    gk:{Attacking:.1,Passing:.75,Dribbling:.1,WorkRate:.5,Defensive:.7,Physical:.8},
  };
  const weights=posWeights[p.posCode]||posWeights.lcmf;
  const rating01=currentRating/100;
  const radarVals={
    Attacking:Math.min(1,rating01*weights.Attacking+((t.goals||0)*.06+(t.xgShot||0)*.04)),
    Passing:Math.min(1,passAcc/100*.7+rating01*weights.Passing*.3),
    Dribbling:Math.min(1,rating01*weights.Dribbling+((t.successfulDribbles||0)*.02)),
    WorkRate:Math.min(1,(p.minutesPlayed/95)*.4+((t.recoveries||0)*.015)+rating01*weights.WorkRate*.45),
    Defensive:Math.min(1,defDuelWin/100*.5+((t.interceptions||0)*.03)+rating01*weights.Defensive*.4),
    Physical:Math.min(1,(p.minutesPlayed/95)*.5+((t.aerialDuelsWon||0)*.02)+rating01*weights.Physical*.4),
  };
  const radarArr=axes.map(ax=>radarVals[ax]||0.5);
  const n=axes.length,cx=90,cy=90,maxR=70;
  function ptR(i,r){const a=(i*(360/n)-90)*Math.PI/180;return[cx+r*Math.cos(a),cy+r*Math.sin(a)];}
  const poly=radarArr.map((_,i)=>ptR(i,radarArr[i]*maxR).join(',')).join(' ');

  const fatigueScore=Math.min(100,Math.round((p.minutesPlayed/95)*60+((t.duels||0)*.8)));
  const readiness=100-Math.round(fatigueScore*.3);

  const statGroups=[
    {label:'Attacking',color:'var(--green)',stats:[['Goals',t.goals||0],['Assists',t.assists||0],['Shots',t.shots||0],['On Target',t.shotsOnTarget||0],['xG',parseFloat(t.xgShot||0).toFixed(2)],['xA',parseFloat(t.xgAssist||0).toFixed(2)],['Touch in Box',t.touchInBox||0],['Dribbles',t.successfulDribbles||0]]},
    {label:'Passing',color:'var(--blue)',stats:[['Passes',t.passes||0],['Successful',t.successfulPasses||0],['Accuracy',`${Math.round(passAcc)}%`],['Key Passes',t.keyPasses||0],['Prog. Passes',t.successfulProgPasses||0],['Smart Passes',t.successfulSmartPasses||0],['Crosses',t.successfulCrosses||0],['Prog. Runs',t.progressiveRun||0]]},
    {label:'Defensive',color:'var(--amber)',stats:[['Duels Won',`${Math.round(duelWin)}%`],['Def. Duels',t.defensiveDuelsWon||0],['Recoveries',t.recoveries||0],['Interceptions',t.interceptions||0],['Clearances',t.clearances||0],['Aerial Won',t.aerialDuelsWon||0],['Own Half Loss',t.ownHalfLosses||0],['Danger. Loss',t.dangerousOwnHalfLosses||0]]},
  ];

  return(
      <div style={{padding:20,display:'flex',flexDirection:'column',gap:16}}>
        {/* Player selector */}
        <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
          <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)'}}>Select Player:</span>
          {players.filter(pl=>pl.minutesPlayed>0).sort((a,b)=>b.rating-a.rating).map(pl=>(
              <button key={pl.playerId} onClick={()=>onSelectPlayer(pl)}
                      style={{background:pl.playerId===p.playerId?'rgba(58,111,216,.15)':'transparent',border:`1px solid ${pl.playerId===p.playerId?'var(--blue)':'var(--border)'}`,borderRadius:4,padding:'3px 10px',fontFamily:'var(--mono)',fontSize:9,color:pl.playerId===p.playerId?'var(--text)':'var(--muted)',cursor:'pointer',transition:'all .15s',whiteSpace:'nowrap'}}>
                {pl.name} <span style={{color:rC(pl.rating)}}>{pl.rating}</span>
              </button>
          ))}
        </div>

        {/* Player header */}
        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'16px 20px',display:'flex',alignItems:'center',gap:20}}>
          <div style={{flex:1}}>
            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:6}}>
              <div style={{fontSize:22,fontWeight:700,color:'var(--text)',letterSpacing:'-.01em'}}>{p.full}</div>
              <Tag c={currentRating>=85?'green':currentRating>=70?'blue':'amber'}>{p.posCode?.toUpperCase()}</Tag>
              <Tag c="blue">#{p.jersey}</Tag>
              {isStatsLoading && <span style={{fontSize:10, color:'var(--amber)'}}>Loading Live Stats...</span>}
            </div>
            <div style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
              <span style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)'}}>{p.minutesPlayed}' played</span>
              {t.goals>0&&<span style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--green)'}}>⚽ {t.goals} goal{t.goals>1?'s':''}</span>}
              {t.assists>0&&<span style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--blue)'}}>{t.assists} assist{t.assists>1?'s':''}</span>}
              <span style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--cyan)'}}>xG: {(t.xgShot||0).toFixed(2)}</span>
            </div>
          </div>
          <div style={{textAlign:'center'}}>
            <div style={{fontSize:56,fontWeight:700,color:rC(currentRating),lineHeight:1,fontVariantNumeric:'tabular-nums'}}>{currentRating}</div>
            <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',marginTop:4}}>MATCH RATING</div>
            {currentRating>=85&&<Tag c="green">Best XI</Tag>}
          </div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'200px 1fr 200px',gap:16}}>
          {/* Left: Radar + key stats */}
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'12px',position:'relative'}} onMouseLeave={()=>setTip(null)}>
              <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:6}}>Performance Radar</div>
              <svg width="180" height="180" style={{display:'block',margin:'0 auto',overflow:'visible'}}>
                {[.25,.5,.75,1].map(gl=><polygon key={gl} points={axes.map((_,i)=>ptR(i,gl*maxR).join(',')).join(' ')} fill="none" stroke="var(--border2)" strokeWidth=".8"/>)}
                {axes.map((_,i)=>{const[x,y]=ptR(i,maxR);return<line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--border2)" strokeWidth=".8"/>;} )}
                <polygon points={poly} fill={`${rC(currentRating)}22`} stroke={rC(currentRating)} strokeWidth="1.8"/>
                {axes.map((ax,i)=>{
                  const[lx,ly]=ptR(i,maxR+16);
                  return<text key={ax} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" style={{fontFamily:'var(--mono)',fontSize:'7.5px',fill:'var(--muted)'}}>{ax}</text>;
                })}
                {radarArr.map((v,i)=>{
                  const[dx,dy]=ptR(i,v*maxR);
                  return(
                      <circle key={i} cx={dx} cy={dy} r="5.5" fill={rC(currentRating)} stroke="var(--surface)" strokeWidth="1.5" style={{cursor:'pointer'}}
                              onMouseEnter={e=>{
                                // --- FIX: Verificare sigură pentru a preveni crash-ul ---
                                const svgEl = e.currentTarget.closest('svg');
                                const prEl = e.currentTarget.closest('[style*="position:relative"]');

                                if (!svgEl || !prEl) return; // Oprim execuția dacă elementul a dispărut

                                const svgRect = svgEl.getBoundingClientRect();
                                const prRect = prEl.getBoundingClientRect();
                                setTip({
                                  x: dx*(svgRect.width/180)+(svgRect.left-prRect.left)+8,
                                  y: dy*(svgRect.height/180)+(svgRect.top-prRect.top)-60,
                                  content:(
                                      <div>
                                        <div style={{color:rC(currentRating),fontWeight:700,marginBottom:3}}>{axes[i]}</div>
                                        <div>Score: <span style={{fontWeight:700}}>{Math.round(v*100)}%</span></div>
                                      </div>
                                  )});
                              }}
                              onMouseLeave={()=>setTip(null)}/>
                  );
                })}
              </svg>
              <Tip tip={tip}/>
            </div>

            <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'12px'}}>
              <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:8}}>Fatigue & Readiness</div>
              <div style={{marginBottom:8}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                  <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)'}}>Fatigue</span>
                  <span style={{fontFamily:'var(--mono)',fontSize:9,color:fatigueScore>70?'var(--red)':fatigueScore>50?'var(--amber)':'var(--green)',fontWeight:700}}>{fatigueScore}%</span>
                </div>
                <div style={{height:5,background:'var(--border)',borderRadius:2,overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${fatigueScore}%`,background:fatigueScore>70?'var(--red)':fatigueScore>50?'var(--amber)':'var(--green)',borderRadius:2}}/>
                </div>
              </div>
              <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:4}}>Next Match</div>
              <div style={{fontSize:24,fontWeight:700,color:readiness>=80?'var(--green)':readiness>=65?'var(--amber)':'var(--red)',lineHeight:1}}>{readiness}%</div>
              <div style={{fontFamily:'var(--sans)',fontSize:10,color:'var(--muted)',marginTop:4}}>{readiness>=80?'Ready to start':readiness>=65?'Consider rotation':'Rest recommended'}</div>
            </div>
          </div>

          {/* Center: AI eval + stat tabs */}
          <div style={{display:'flex',flexDirection:'column',gap:12}}>

            {/* --- FIX: Activăm CHAT-UL LIVE trimițând playerId --- */}
            <AIPanel title="Live AI Tactical Chat" playerId={p?.playerId} />

            {/* Stat groups */}
            {statGroups.map(({label,color,stats})=>(
                <div key={label} style={{background:'var(--raised)',border:'1px solid var(--border)',borderLeft:`3px solid ${color}`,borderRadius:8,overflow:'hidden'}}>
                  <div style={{padding:'8px 12px',borderBottom:'1px solid var(--border)',fontFamily:'var(--mono)',fontSize:9,color,textTransform:'uppercase',letterSpacing:'.12em'}}>{label}</div>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',padding:'4px 8px'}}>
                    {stats.map(([k,v])=>(
                        <div key={k} style={{display:'flex',justifyContent:'space-between',padding:'4px 4px',borderBottom:'1px solid rgba(255,255,255,.03)'}}>
                          <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)'}}>{k}</span>
                          <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--text)',fontWeight:600}}>{v}</span>
                        </div>
                    ))}
                  </div>
                </div>
            ))}
          </div>

          {/* Right: Season stats */}
          <div style={{display:'flex',flexDirection:'column',gap:12}}>
            <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'12px'}}>
              <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:8}}>Match Stats</div>
              {[['Minutes',`${p.minutesPlayed}'`],['Goals',t.goals||0],['Assists',t.assists||0],['xG',(t.xgShot||0).toFixed(2)],['xA',(t.xgAssist||0).toFixed(2)],['Recoveries',t.recoveries||0],['Interceptions',t.interceptions||0],['Total Losses',t.losses||0],['Danger. Losses',t.dangerousOwnHalfLosses||0],['Key Passes',t.keyPasses||0],['Prog. Runs',t.progressiveRun||0],['Dribbles',t.successfulDribbles||0]].map(([k,v])=>(
                  <div key={k} style={{display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid var(--border)'}}>
                    <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)'}}>{k}</span>
                    <span style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--text)',fontWeight:600}}>{v}</span>
                  </div>
              ))}
            </div>
            <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'12px'}}>
              <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:8}}>Strengths</div>
              {[passAcc>82&&`Pass accuracy ${Math.round(passAcc)}% — above position avg`,
                (t.recoveries||0)>10&&`High recovery count — pressing engine`,
                (t.successfulDribbles||0)>3&&`Strong dribbling — ${t.successfulDribbles} successful`,
                (t.progressiveRun||0)>5&&`${t.progressiveRun} progressive runs — line-breaker`,
                (t.goals||0)>0&&`Scored ${t.goals} goal(s) — clinical`].filter(Boolean).slice(0,3).map((s,i)=>(
                  <div key={i} style={{fontFamily:'var(--sans)',fontSize:10,color:'var(--green)',marginBottom:4,lineHeight:1.5}}>✓ {s}</div>
              ))}
              {(t.dangerousOwnHalfLosses||0)>2&&<div style={{fontFamily:'var(--sans)',fontSize:10,color:'var(--red)',marginTop:4}}>↗ Reduce dangerous losses ({t.dangerousOwnHalfLosses})</div>}
            </div>
          </div>
        </div>
      </div>
  );
}

/* ── Trends Screen ── */
export function TrendsScreen({data}){
  const[selPlayer,setSelPlayer]=useState(null);
  const[selStat,setSelStat]=useState('Rating');
  const[tip,setTip]=useState(null);
  const{players}=data;

  // Stare pentru graficul de evoluție tras din Spring Boot
  const[evolutionData, setEvolutionData]=useState([]);

  const activePlayers=players.filter(p=>p.minutesPlayed>0).sort((a,b)=>b.rating-a.rating);
  const p=selPlayer||activePlayers[0];

  // 2. Fetch date istorice de la Spring Boot (Player Evolution Endpoint)
  useEffect(() => {
    if(!p?.playerId) return;

    // Aduce ultimele 20 de meciuri
    fetch(`http://localhost:8080/api/player-evolution/${p.playerId}?n=20`)
        .then(res => {
          if(!res.ok) throw new Error("Evolutie indisponibila");
          return res.json();
        })
        .then(apiEvo => setEvolutionData(apiEvo))
        .catch(err => {
          console.warn("Folosim simulator pentru trenduri:", err);
          setEvolutionData([]); // Va activa generarea random de mai jos ca fallback
        });
  }, [p?.playerId]);

  const statOpts=['Rating','xG','Pass%','Duels Won%','Recoveries','Prog.Runs'];

  const statData=useMemo(()=>{
    if(!p)return[];
    const t=p.total||{};
    const cur={
      'Rating':p.rating||60,
      'xG':parseFloat(((t.xgShot||0)*10).toFixed(1)),
      'Pass%':t.passes>0?Math.round(t.successfulPasses/t.passes*100):75,
      'Duels Won%':t.duels>0?Math.round(t.duelsWon/t.duels*100):50,
      'Recoveries':t.recoveries||0,
      'Prog.Runs':t.progressiveRun||0,
    };

    if(evolutionData && evolutionData.length > 0) {
      return evolutionData.map(dto => {
        switch(selStat) {
          case 'Rating': return dto.rating || 60;
          case 'xG': return parseFloat(((dto.xgShot||0)*10).toFixed(1));
          case 'Pass%': return dto.passes>0 ? Math.round(dto.successfulPasses/dto.passes*100) : 75;
          case 'Duels Won%': return dto.duels>0 ? Math.round(dto.duelsWon/dto.duels*100) : 50;
          case 'Recoveries': return dto.recoveries || 0;
          case 'Prog.Runs': return dto.progressiveRun || 0;
          default: return 0;
        }
      });
    }

    const maxVals={'Rating':100,'xG':30,'Pass%':100,'Duels Won%':100,'Recoveries':40,'Prog.Runs':20};
    const mv=maxVals[selStat]||100;
    const cv=cur[selStat]||0;
    const hist19=Array.from({length:19},(_,i)=>{
      const noise=Math.sin(i*1.1+p.playerId)*mv*.12+Math.cos(i*.9)*mv*.08;
      return Math.max(0,Math.min(mv,Math.round(cv+noise+Math.random()*mv*.08-mv*.04)));
    });
    return[...hist19,cv];
  },[p?.playerId, selStat, evolutionData]);

  const W=700,H=110;
  const pts=spPts(W,H,statData);
  const avgVal=statData.length>0?Math.round(statData.slice(0,-1).reduce((s,v)=>s+v,0)/Math.max(statData.length-1,1)):0;
  const opponents=['Argeș','Argeș','Botoșani','CFR Cluj','Csikszereda','Dinamo','Dinamo','Farul','FCS','Hermannstadt','Metaloglobus','Oțelul','Petrolul','Rapid','Rapid','CFR(H)','Olt','Bot(A)','Herm(A)','Current'];

  return(
      <div style={{padding:20,display:'flex',flexDirection:'column',gap:16}}>
        {/* Player + stat selector */}
        <div style={{display:'flex',gap:12,alignItems:'flex-start',flexWrap:'wrap'}}>
          <div>
            <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',marginBottom:6}}>Player</div>
            <select value={p?.playerId||''} onChange={e=>setSelPlayer(activePlayers.find(pl=>pl.playerId===parseInt(e.target.value))||null)}
                    style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:4,color:'var(--text)',fontFamily:'var(--sans)',fontSize:11,padding:'6px 12px',outline:'none',cursor:'pointer',minWidth:200}}>
              {activePlayers.map(pl=><option key={pl.playerId} value={pl.playerId}>{pl.full} ({pl.posCode?.toUpperCase()}) — {pl.rating}</option>)}
            </select>
          </div>
          <div>
            <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',marginBottom:6}}>Metric</div>
            <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
              {statOpts.map(s=>(
                  <button key={s} onClick={()=>setSelStat(s)}
                          style={{background:s===selStat?'rgba(45,158,90,.15)':'transparent',border:`1px solid ${s===selStat?'var(--green)':'var(--border)'}`,borderRadius:4,padding:'5px 12px',fontFamily:'var(--mono)',fontSize:9,color:s===selStat?'var(--green)':'var(--muted)',cursor:'pointer',textTransform:'uppercase',letterSpacing:'.08em',transition:'all .15s'}}>
                    {s}
                  </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:8,padding:'16px',position:'relative'}} onMouseLeave={()=>setTip(null)}>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12}}>
            <div style={{fontSize:13,fontWeight:600,color:'var(--text)'}}>{p?.full} — {selStat}</div>
            <div style={{flex:1}}/>
            <div style={{display:'flex',gap:12}}>
              <div style={{display:'flex',alignItems:'center',gap:5}}><div style={{width:16,height:2,background:'var(--green)'}}/><span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>Player</span></div>
              <div style={{display:'flex',alignItems:'center',gap:5}}><div style={{width:16,height:1,background:'rgba(255,255,255,.15)',borderTop:'1px dashed'}}/><span style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)'}}>Avg {avgVal}</span></div>
            </div>
            <div style={{textAlign:'right'}}>
              <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)'}}>Current Match</div>
              <div style={{fontSize:22,fontWeight:700,color:'var(--green)',lineHeight:1}}>{statData[statData.length-1]||0}</div>
            </div>
          </div>
          <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{display:'block',cursor:'crosshair'}}>
            {[0,25,50,75,100].map(pct=><line key={pct} x1="0" y1={`${pct}%`} x2="100%" y2={`${pct}%`} stroke="var(--border)" strokeWidth=".8"/>)}
            <path d={spPath(W,H,statData.map(()=>avgVal))} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="1" strokeDasharray="5,4"/>
            <path d={spPath(W,H,statData)} fill="none" stroke="var(--green)" strokeWidth="2.5"/>
            <path d={`${spPath(W,H,statData)} L ${W},${H} L 0,${H} Z`} fill="rgba(45,158,90,.06)"/>
            {/* Current match highlight */}
            {pts.length>0&&<rect x={pts[pts.length-1].x-2} y={0} width={4} height={H} fill="rgba(45,158,90,.15)" rx="2"/>}
            {/* Interactive dots */}
            {pts.map((pt,i)=>(
                <g key={i}
                   onMouseEnter={e=>{
                     // --- FIX: Verificare sigură pentru a preveni crash-ul ---
                     const svgEl = e.currentTarget.closest('svg');
                     const prEl = e.currentTarget.closest('[style*="position:relative"]');

                     if (!svgEl || !prEl) return; // Oprim execuția dacă elementul a dispărut

                     const svgRect = svgEl.getBoundingClientRect();
                     const prRect = prEl.getBoundingClientRect();
                     setTip({
                       x: pt.x*(svgRect.width/W)+(svgRect.left-prRect.left)+8,
                       y: pt.y*(svgRect.height/H)+(svgRect.top-prRect.top)-55,
                       content:(
                           <div>
                             <div style={{color:i===pts.length-1?'#5dce8a':'var(--cyan)',fontWeight:700,marginBottom:2}}>
                               {i===pts.length-1?'★ Current':'MD'+(i+1)} — {opponents[i] || 'Match'}
                             </div>
                             <div>{selStat}: <span style={{color:'var(--green)',fontWeight:700}}>{statData[i]}</span></div>
                             <div style={{fontSize:8,color:'var(--muted)'}}>Avg: {avgVal}</div>
                             <div style={{fontSize:8,color:statData[i]>=avgVal?'var(--green)':'var(--amber)'}}>{statData[i]>=avgVal?`↑ +${statData[i]-avgVal} above avg`:`↓ ${avgVal-statData[i]} below avg`}</div>
                           </div>
                       )});
                   }}
                   onMouseLeave={()=>setTip(null)}>
                  <circle cx={pt.x} cy={pt.y} r="10" fill="transparent"/>
                  <circle cx={pt.x} cy={pt.y} r={i===pts.length-1?5:3} fill={i===pts.length-1?'#5dce8a':'var(--green)'} stroke="var(--surface)" strokeWidth="1.5"/>
                </g>
            ))}
          </svg>
          <div style={{display:'flex',justifyContent:'space-between',marginTop:6}}>
            {opponents.filter((_,i)=>i%4===0).map((o,i)=><span key={i} style={{fontFamily:'var(--mono)',fontSize:7,color:'#333'}}>{o}</span>)}
          </div>
          <Tip tip={tip}/>
        </div>

        {/* Mini comparison cards */}
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',gap:10}}>
          {statOpts.filter(s=>s!==selStat).map(s=>{
            const vals=Array.from({length:8},(_,i)=>Math.max(0,Math.round(statData[i*2]||50)));
            return(
                <div key={s} onClick={()=>setSelStat(s)} style={{background:'var(--raised)',border:'1px solid var(--border)',borderRadius:6,padding:'10px 12px',cursor:'pointer',transition:'border-color .15s'}}
                     onMouseEnter={e=>e.currentTarget.style.borderColor='var(--blue)'}
                     onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}>
                  <div style={{fontFamily:'var(--mono)',fontSize:8,color:'var(--muted)',textTransform:'uppercase',marginBottom:6}}>{s}</div>
                  <svg width="100%" height="28" style={{display:'block'}}>
                    <path d={spPath(120,28,vals)} fill="none" stroke="var(--blue)" strokeWidth="1.5"/>
                    {spPts(120,28,vals).map((pt,i)=><circle key={i} cx={pt.x} cy={pt.y} r="2" fill="var(--blue)"/>)}
                  </svg>
                  <div style={{fontFamily:'var(--mono)',fontSize:14,fontWeight:700,color:'var(--blue)',marginTop:4}}>{statData[statData.length-1]||0}</div>
                </div>
            );
          })}
        </div>
      </div>
  );
}