import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

const PLAYER_MAP = {
  1102330:{name:'M. Iorga',     full:'Mihai Iorga',       jersey:1 },
  1102331:{name:'T. Cojocaru',  full:'Tudor Cojocaru',    jersey:2 },
  1102332:{name:'D. Blaga',     full:'Dan Blaga',         jersey:4 },
  1102333:{name:'A. Sabou',     full:'Alexandru Sabou',   jersey:5 },
  1102334:{name:'V. Tămaș',     full:'Vasile Tămaș',     jersey:3 },
  1102335:{name:'C. Mureșan',   full:'Cosmin Mureșan',    jersey:6 },
  1102336:{name:'P. Andrei',    full:'Paul Andrei',       jersey:8 },
  1102337:{name:'B. Rusu',      full:'Bogdan Rusu',       jersey:14},
  1102338:{name:'A. Popescu',   full:'Alexandru Popescu', jersey:11},
  1102339:{name:'M. Florea',    full:'Marius Florea',     jersey:7 },
  1102340:{name:'R. Iancu',     full:'Robert Iancu',      jersey:9 },
  1102341:{name:'O. Dinu',      full:'Octavian Dinu',     jersey:10},
  1102342:{name:'I. Luca',      full:'Ionuț Luca',        jersey:19},
  1102343:{name:'S. Negrean',   full:'Sebastian Negrean', jersey:22},
  1102344:{name:'M. Chira',     full:'Mircea Chira',      jersey:30},
  1102345:{name:'P. Sava',      full:'Paul Sava',         jersey:16},
};

export function getInfo(id) { return PLAYER_MAP[id] || {name:`#${id}`,full:`Player ${id}`,jersey:0}; }
export function getPosCode(p) { try{return(p.positions?.[0]?.position?.code||'cmf').toLowerCase();}catch{return'cmf';} }
export function getPosName(p) { try{return p.positions?.[0]?.position?.name||'Midfielder';}catch{return'Midfielder';} }

export function computeRating(total, posCode, min) {
  if(!min||min<1) return null;
  const t=total;
  const p90=v=>(((v||0)/min)*90);
  const passAcc=t.passes>5?t.successfulPasses/t.passes:0.80;
  const duelRate=t.duels>3?t.duelsWon/t.duels:0.50;

  let score;
  switch(posCode) {
    case'gk':
      score=62+passAcc*15+Math.min(p90(t.recoveries)*1.5,10)-(t.dangerousOwnHalfLosses||0)*3;break;
    case'lcb':case'rcb':
      score=52+Math.min(p90(t.defensiveDuelsWon)*2.2,18)+Math.min(p90(t.interceptions)*3,15)
          +Math.min(p90(t.aerialDuelsWon)*2,10)+passAcc*14+Math.min(p90(t.recoveries)*0.8,8)
          -(t.dangerousOwnHalfLosses||0)*4;break;
    case'lb':case'rb':
      score=50+Math.min(p90(t.defensiveDuelsWon)*1.8,14)+Math.min(p90(t.interceptions)*2.5,12)
          +Math.min(p90(t.successfulCrosses)*3,10)+Math.min(p90(t.progressiveRun)*2,8)
          +passAcc*14-(t.dangerousOwnHalfLosses||0)*3;break;
    case'dmf':
      score=48+Math.min(p90(t.interceptions)*3.2,18)+Math.min(p90(t.recoveries)*1.3,14)
          +Math.min(p90(t.defensiveDuelsWon)*1.5,12)+Math.min(p90(t.successfulProgPasses)*1.5,10)
          +passAcc*18-(t.dangerousOwnHalfLosses||0)*3;break;
    case'lcmf':case'rcmf':
      score=44+Math.min(p90(t.keyPasses)*5,18)+(t.assists||0)*10
          +Math.min(p90(t.successfulProgPasses)*1.5,12)+Math.min(p90(t.recoveries)*0.8,8)
          +passAcc*20;break;
    case'lw':case'rw':
      score=38+(t.goals||0)*15+(t.assists||0)*10+(t.xgShot||0)*18
          +Math.min(p90(t.successfulDribbles)*2.5,15)+Math.min(p90(t.progressiveRun)*2,10)
          +Math.min(p90(t.touchInBox)*1.5,8);break;
    case'cf':
      score=36+(t.goals||0)*18+(t.assists||0)*8+(t.shotsOnTarget||0)*3
          +(t.xgShot||0)*15+Math.min(p90(t.aerialDuelsWon)*2,10)
          +Math.min(p90(t.touchInBox)*1.5,6);break;
    case'amf':
      score=40+Math.min(p90(t.keyPasses)*6,20)+(t.assists||0)*12
          +(t.xgAssist||0)*20+Math.min(p90(t.successfulDribbles)*2,12)
          +Math.min(p90(t.progressiveRun)*2,8);break;
    default:
      score=44+duelRate*15+passAcc*15+Math.min(p90(t.recoveries)*0.8,8);
  }
  return Math.min(100,Math.max(0,Math.round(score)));
}

export const POS_ZONES={
  gk:   [[5,2],[5,3],[5,4],[5,5]],
  lcb:  [[4,2],[5,2],[4,3],[5,3]],
  rcb:  [[4,4],[5,4],[4,5],[5,5]],
  lb:   [[3,0],[4,0],[4,1],[3,1]],
  rb:   [[3,6],[4,6],[4,7],[3,7]],
  dmf:  [[3,2],[3,3],[3,4],[3,5]],
  lcmf: [[2,1],[2,2],[3,2],[3,3]],
  rcmf: [[2,5],[2,6],[3,4],[3,5]],
  lw:   [[1,0],[1,1],[0,0],[0,1]],
  rw:   [[1,6],[1,7],[0,7],[0,6]],
  cf:   [[0,3],[0,4],[1,3],[1,4]],
  amf:  [[1,2],[1,3],[1,4],[1,5]],
};
export function computeHeatmap(players) {
  const grid=Array.from({length:6},()=>Array(8).fill(0));
  players.forEach(p=>{
    const zones=POS_ZONES[p.posCode]||POS_ZONES.lcmf;
    const losses=(p.total?.losses||0);
    if(losses>0){
      const perZone=losses/zones.length;
      zones.forEach(([r,c])=>{ if(r>=0&&r<6&&c>=0&&c<8) grid[r][c]+=Math.round(perZone); });
    }
  });
  return grid;
}

export function processRaw(raw){
  const players=(raw.players||[]).map(p=>{
    const actualId = p.playerId || p.id;

    const posCode=getPosCode(p);
    const posName=getPosName(p);
    const min=p.total?.minutesOnField||0;

    const info=getInfo(actualId);
    const rating=computeRating(p.total,posCode,min);

    return{
      ...info,
      playerId: actualId,
      posCode,
      posName,
      total:p.total||{},
      rating,
      score:rating!=null?(rating/10).toFixed(1):null,
      minutesPlayed:min,
      isStarter:min>=60,
    };
  });
  players.sort((a,b)=>b.minutesPlayed-a.minutesPlayed);
  const starters=players.filter(p=>p.isStarter);
  const teamStats={
    totalXG:players.reduce((s,p)=>s+(p.total?.xgShot||0),0).toFixed(2),
    totalXA:players.reduce((s,p)=>s+(p.total?.xgAssist||0),0).toFixed(2),
    totalGoals:players.reduce((s,p)=>s+(p.total?.goals||0),0),
    totalAssists:players.reduce((s,p)=>s+(p.total?.assists||0),0),
    totalPasses:players.reduce((s,p)=>s+(p.total?.passes||0),0),
    totalSuccPasses:players.reduce((s,p)=>s+(p.total?.successfulPasses||0),0),
    totalRecoveries:players.reduce((s,p)=>s+(p.total?.recoveries||0),0),
    totalLosses:players.reduce((s,p)=>s+(p.total?.losses||0),0),
    dangerousLosses:players.reduce((s,p)=>s+(p.total?.dangerousOwnHalfLosses||0),0),
    totalDuels:players.reduce((s,p)=>s+(p.total?.duels||0),0),
    totalDuelsWon:players.reduce((s,p)=>s+(p.total?.duelsWon||0),0),
    totalInterceptions:players.reduce((s,p)=>s+(p.total?.interceptions||0),0),
    totalShots:players.reduce((s,p)=>s+(p.total?.shots||0),0),
    totalShotsOnTarget:players.reduce((s,p)=>s+(p.total?.shotsOnTarget||0),0),
    totalProgPasses:players.reduce((s,p)=>s+(p.total?.successfulProgPasses||0),0),
    totalDribbles:players.reduce((s,p)=>s+(p.total?.successfulDribbles||0),0),
    totalProgRuns:players.reduce((s,p)=>s+(p.total?.progressiveRun||0),0),
    totalKeyPasses:players.reduce((s,p)=>s+(p.total?.keyPasses||0),0),
    totalCrosses:players.reduce((s,p)=>s+(p.total?.successfulCrosses||0),0),
    totalClearances:players.reduce((s,p)=>s+(p.total?.clearances||0),0),
  };
  teamStats.passAcc=teamStats.totalPasses>0?(teamStats.totalSuccPasses/teamStats.totalPasses*100).toFixed(0):'—';
  teamStats.duelRate=teamStats.totalDuels>0?(teamStats.totalDuelsWon/teamStats.totalDuels*100).toFixed(0):'—';
  teamStats.shotAcc=teamStats.totalShots>0?(teamStats.totalShotsOnTarget/teamStats.totalShots*100).toFixed(0):'—';
  teamStats.avgRating=(starters.filter(p=>p.rating).reduce((s,p)=>s+p.rating,0)/Math.max(starters.filter(p=>p.rating).length,1)).toFixed(0);
  const heatmap=computeHeatmap(players);
  return{team:raw.team,players,starters,teamStats,heatmap};
}

export function useMatchData(){
  const[state,setState]=useState({data:null,loading:true,error:null});
  const load=useCallback(()=>{
    setState(s=>({...s,loading:true,error:null}));
    // --- FIX AICI: Șters /v1/ ---
    fetch('http://localhost:8080/api/match-stats')
        .then(r=>{if(!r.ok)throw new Error(`Server returned ${r.status}`);return r.json();})
        .then(raw=>setState({data:processRaw(raw),loading:false,error:null}))
        .catch(e=>setState({data:null,loading:false,error:e.message}));
  },[]);
  useEffect(()=>{load();},[load]);
  return{...state,refetch:load};
}

export function rC(n){n=parseFloat(n);if(isNaN(n))return'#555';if(n>=85)return'#2d9e5a';if(n>=70)return'#5dc8f5';if(n>=55)return'#d97c14';return'#d84040';}
export function sC(n){n=parseFloat(n);if(isNaN(n))return'#555';if(n>=7.5)return'#2d9e5a';if(n>=6.5)return'#3a6fd8';if(n>=5.5)return'#d97c14';return'#d84040';}
export function hC(val,max){const t=Math.min(1,val/max);if(t<0.25)return`rgba(20,80,20,0.72)`;if(t<0.5)return`rgba(80,130,20,0.76)`;if(t<0.75)return`rgba(200,140,20,0.78)`;return`rgba(216,64,64,${0.6+t*0.35})`;}
export function spPath(w,h,data){const max=Math.max(...data),min=Math.min(...data),range=max-min||1;return`M ${data.map((v,i)=>`${(i/(data.length-1))*w},${h-((v-min)/range)*(h-10)-5}`).join(' L ')}`;}
export function spPts(w,h,data){const max=Math.max(...data),min=Math.min(...data),range=max-min||1;return data.map((v,i)=>({x:(i/(data.length-1))*w,y:h-((v-min)/range)*(h-10)-5,v}));}

// ── Pitch SVG lines (reusable) ──
export function PitchLines({W,H,op=0.1}){
  const s=`rgba(255,255,255,${op})`;
  const cx=W/2,cy=H/2,r=Math.min(W,H)*0.13;
  return(<>
    <rect x={W*.02} y={H*.02} width={W*.96} height={H*.96} fill="none" stroke={s} strokeWidth="1.5"/>
    <line x1={cx} y1={H*.02} x2={cx} y2={H*.98} stroke={s} strokeWidth="1"/>
    <circle cx={cx} cy={cy} r={r} fill="none" stroke={s} strokeWidth="1"/>
    <circle cx={cx} cy={cy} r="3" fill={s}/>
    <rect x={W*.02} y={cy-H*.22} width={W*.18} height={H*.44} fill="none" stroke={s} strokeWidth="1"/>
    <rect x={W*.80} y={cy-H*.22} width={W*.18} height={H*.44} fill="none" stroke={s} strokeWidth="1"/>
    <rect x={W*.02} y={cy-H*.11} width={W*.09} height={H*.22} fill="none" stroke={`rgba(255,255,255,${op*.7})`} strokeWidth=".8"/>
    <rect x={W*.89} y={cy-H*.11} width={W*.09} height={H*.22} fill="none" stroke={`rgba(255,255,255,${op*.7})`} strokeWidth=".8"/>
  </>);
}

// ── Shared UI atoms ──
export function Tag({c='blue',children}){
  const col={blue:'#3a6fd8',green:'#2d9e5a',amber:'#d97c14',red:'#d84040',cyan:'#5dc8f5',gray:'#555'}[c]||'#3a6fd8';
  return <span style={{fontFamily:'JetBrains Mono,monospace',fontSize:9,padding:'2px 7px',borderRadius:3,fontWeight:700,letterSpacing:'.07em',textTransform:'uppercase',display:'inline-block',background:`${col}22`,color:col,border:`1px solid ${col}44`}}>{children}</span>;
}
export function KpiCard({label,value,sub,color,trend}){
  const col={blue:'#3a6fd8',green:'#2d9e5a',amber:'#d97c14',red:'#d84040',cyan:'#5dc8f5'}[color]||'var(--text)';
  return(
      <div style={{flex:1,background:'var(--raised)',border:'1px solid var(--border)',borderRadius:6,padding:'12px 14px',minWidth:0}}>
        <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:6}}>{label}</div>
        <div style={{fontSize:28,fontWeight:700,color:col,lineHeight:1,fontVariantNumeric:'tabular-nums'}}>{value}</div>
        {sub&&<div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',marginTop:4}}>{sub}</div>}
        {trend!=null&&<div style={{fontFamily:'var(--mono)',fontSize:9,color:trend>=0?'var(--green)':'var(--red)',marginTop:2}}>{trend>=0?`↑ +${trend}`:`↓ ${Math.abs(trend)}`} vs avg</div>}
      </div>
  );
}
export function StatRow({label,value,color,bar,max}){
  const col=color||'var(--text)';
  return(
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'5px 0',borderBottom:'1px solid var(--border)'}}>
        <span style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',flex:1}}>{label}</span>
        {bar&&<div style={{width:80,height:4,background:'var(--border)',borderRadius:2,overflow:'hidden'}}>
          <div style={{height:'100%',width:`${Math.min(100,(parseFloat(value)/max)*100)}%`,background:col,borderRadius:2}}/>
        </div>}
        <span style={{fontFamily:'var(--mono)',fontSize:10,fontWeight:700,color:col,minWidth:40,textAlign:'right'}}>{value}</span>
      </div>
  );
}
export function DataTable({headers,rows,onRowClick,compact}){
  const p=compact?4:7;
  return(
      <table style={{width:'100%',borderCollapse:'collapse',fontFamily:'var(--mono)'}}>
        <thead><tr>{headers.map((h,i)=>(
            <th key={i} style={{fontSize:9,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.1em',padding:`${p}px 10px`,textAlign:i<=1?'left':'center',borderBottom:'1px solid var(--border)',fontWeight:600,whiteSpace:'nowrap'}}>{h}</th>
        ))}</tr></thead>
        <tbody>{rows.map((row,ri)=>(
            <tr key={ri} onClick={()=>onRowClick&&onRowClick(ri)} style={{cursor:onRowClick?'pointer':'default',transition:'background .12s'}}
                onMouseEnter={e=>{if(onRowClick)e.currentTarget.style.background='rgba(58,111,216,.07)';}}
                onMouseLeave={e=>{e.currentTarget.style.background='transparent';}}>
              {row.map((cell,ci)=>{
                const obj=cell&&typeof cell==='object'&&!React.isValidElement(cell);
                return(
                    <td key={ci} style={{fontSize:ci===0?11:10,padding:`${p}px 10px`,textAlign:ci<=1?'left':'center',color:obj?(cell.color||'var(--text)'):'var(--text)',fontWeight:obj&&cell.bold?700:400,borderBottom:'1px solid rgba(255,255,255,0.03)'}}>
                      {obj?(cell.node||cell.val):cell}
                    </td>
                );
              })}
            </tr>
        ))}</tbody>
      </table>
  );
}
export function Tip({tip}){
  if(!tip)return null;
  return(
      <div style={{position:'absolute',left:tip.x+12,top:tip.y-8,background:'#0e1c30',border:'1px solid var(--blue)',borderRadius:5,padding:'8px 12px',zIndex:999,pointerEvents:'none',fontFamily:'var(--mono)',fontSize:9,color:'var(--text)',whiteSpace:'nowrap',boxShadow:'0 6px 24px rgba(0,0,0,0.7)',lineHeight:1.7}}>
        {tip.content}
      </div>
  );
}
export function AIPanel({ title, playerId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);

  // Auto‑scroll
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, loading]);

  // Keyframe animations (unchanged)
  useEffect(() => {
    if (!document.getElementById("ai-chat-anims")) {
      const style = document.createElement("style");
      style.id = "ai-chat-anims";
      style.innerHTML = `
        @keyframes aiFadeInUp {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes aiPulse {
          0%, 60%, 100% { opacity: 0.5; transform: scale(0.9); }
          30%           { opacity: 1;   transform: scale(1);   }
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  const handleSendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || !playerId) return;
    setMessages(prev => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:8080/api/ai/chat/${playerId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      if (!response.ok) throw new Error("AI offline");
      const data = await response.json();
      setMessages(prev => [...prev, { role: "ai", content: data.reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: "ai", content: "⚠️ Connection error." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Monochrome dot helper
  const dot = (delay = 0) => ({
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "var(--text)",        // white in dark theme
    opacity: 0.5,
    animation: "aiPulse 1.4s infinite both",
    animationDelay: `${delay}s`,
  });

  return (
      <div
          style={{
            background: "var(--raised)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            display: "flex",
            flexDirection: "column",
            height: 340,
            overflow: "hidden",
          }}
      >
        {/* Header – monochrome */}
        <div
            style={{
              padding: "10px 14px",
              borderBottom: "1px solid var(--border)",
              background: "rgba(255,255,255,0.03)",   // subtle lift
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
        >
          {/* Live dot – now white */}
          <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#fff",
                boxShadow: "0 0 6px rgba(255,255,255,0.6)",
              }}
          />
          <span
              style={{
                fontFamily: "var(--mono)",
                fontSize: 9,
                color: "var(--text)",
                textTransform: "uppercase",
                letterSpacing: ".12em",
                opacity: 0.8,
              }}
          >
          {title}
        </span>
          <div style={{ flex: 1 }} />
          <span
              style={{
                fontFamily: "var(--mono)",
                fontSize: 9,
                color: "var(--text)",
                opacity: 0.6,
                letterSpacing: ".06em",
              }}
          >
          ● LIVE
        </span>
          {loading && (
              <div style={{ display: "flex", gap: 3, alignItems: "center" }}>
                <div style={dot(0)} />
                <div style={dot(0.2)} />
                <div style={dot(0.4)} />
              </div>
          )}
        </div>

        {/* Chat area */}
        <div
            ref={chatRef}
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "12px 10px",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              background: "var(--surface)",
              boxShadow: "inset 0 2px 6px rgba(0,0,0,0.4)",
              scrollbarWidth: "thin",
              scrollbarColor: "var(--border) transparent",
            }}
        >
          {messages.length === 0 && !loading && (
              <div
                  style={{
                    color: "var(--muted)",
                    fontSize: 11,
                    textAlign: "center",
                    marginTop: 40,
                    fontFamily: "var(--sans)",
                    opacity: 0.6,
                  }}
              >
                Ask me anything about this player’s performance…
              </div>
          )}

          {messages.map((msg, i) => (
              <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
                    animation: "aiFadeInUp 0.3s ease",
                  }}
              >
                <div
                    style={{
                      maxWidth: "85%",
                      padding: "8px 12px",
                      borderRadius:
                          msg.role === "user"
                              ? "12px 12px 4px 12px"
                              : "12px 12px 12px 4px",
                      // User bubbles: solid white, dark text
                      background: msg.role === "user" ? "#fff" : "rgba(255,255,255,0.06)",
                      color: msg.role === "user" ? "#000" : "#fff",
                      border:
                          msg.role === "user"
                              ? "1px solid rgba(255,255,255,0.2)"
                              : "1px solid var(--border)",
                      fontFamily: "var(--sans)",
                      fontSize: 11,
                      lineHeight: 1.55,
                      wordBreak: "break-word",
                      boxShadow: msg.role === "user"
                          ? "0 2px 8px rgba(255,255,255,0.15)"
                          : "0 1px 4px rgba(0,0,0,0.2)",
                    }}
                >
                  <div
                      style={{
                        fontFamily: "var(--mono)",
                        fontSize: 8,
                        color: msg.role === "user" ? "rgba(0,0,0,0.6)" : "var(--muted)",
                        marginBottom: 2,
                        textTransform: "uppercase",
                        letterSpacing: ".04em",
                      }}
                  >
                    {msg.role === "user" ? "Coach" : "AI Analyst"}
                  </div>
                  {msg.content}
                </div>
              </div>
          ))}

          {loading && (
              <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-start",
                    animation: "aiFadeInUp 0.2s ease",
                  }}
              >
                <div
                    style={{
                      maxWidth: "85%",
                      padding: "10px 14px",
                      borderRadius: "12px 12px 12px 4px",
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid var(--border)",
                      display: "flex",
                      gap: 5,
                    }}
                >
                  <div style={dot(0)} />
                  <div style={dot(0.2)} />
                  <div style={dot(0.4)} />
                </div>
              </div>
          )}
        </div>

        {/* Input area – monochrome */}
        <div
            style={{
              borderTop: "1px solid var(--border)",
              padding: "8px 10px",
              display: "flex",
              gap: 6,
              background: "var(--raised)",
            }}
        >
          <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={playerId ? `Ask about player #${playerId}…` : "Ask…"}
              disabled={loading}
              style={{
                flex: 1,
                background: "rgba(255,255,255,0.04)",
                border: "1px solid var(--border)",
                borderRadius: 6,
                padding: "8px 12px",
                fontFamily: "var(--sans)",
                fontSize: 11,
                color: "#fff",
                outline: "none",
                transition: "border-color 0.15s",
              }}
          />
          <button
              onClick={handleSendMessage}
              disabled={loading || !input.trim()}
              style={{
                background: "#fff",
                border: "none",
                borderRadius: 6,
                width: 34,
                height: 34,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: loading || !input.trim() ? "default" : "pointer",
                color: "#000",
                fontSize: 14,
                fontWeight: 600,
                opacity: loading || !input.trim() ? 0.4 : 1,
                transition: "opacity 0.15s, transform 0.15s",
              }}
              title="Send (Enter)"
          >
            ↗
          </button>
        </div>
      </div>
  );
}

/* Helper for animated dots */
function dotStyle(delay) {
  return {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "var(--muted)",
    animation: `aiPulse 1.4s infinite both`,
    animationDelay: `${delay}s`,
  };
}

export function LoadingScreen(){
  return(
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'60vh',gap:16}}>
        <img src="assets/badge.png" alt="" style={{width:60,height:60,objectFit:'contain',filter:'invert(1) brightness(.7)',animation:'pulse 2s ease-in-out infinite'}}/>
        <div style={{fontFamily:'var(--mono)',fontSize:11,color:'var(--muted)',textTransform:'uppercase',letterSpacing:'.2em'}}>Connecting to backend…</div>
        {/* FIX TEXT */}
        <div style={{fontFamily:'var(--mono)',fontSize:9,color:'#333'}}>localhost:8080/api/match-stats</div>
      </div>
  );
}

export function ErrorScreen({error,refetch}){
  return(
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'60vh',gap:16,textAlign:'center',padding:40}}>
        <div style={{fontSize:32}}>⚠</div>
        <div style={{fontFamily:'var(--sans)',fontSize:16,fontWeight:600,color:'var(--red)'}}>Cannot connect to backend</div>
        <div style={{fontFamily:'var(--mono)',fontSize:10,color:'var(--muted)',maxWidth:400,lineHeight:1.8}}>
          Make sure the Spring Boot app is running:<br/>
          <span style={{color:'var(--cyan)'}}>docker compose up -d</span><br/>
          {/* FIX TEXT */}
          Then verify: <span style={{color:'var(--cyan)'}}>http://localhost:8080/api/match-stats</span>
        </div>
        <div style={{fontFamily:'var(--mono)',fontSize:9,color:'#d84040',padding:'6px 12px',background:'rgba(216,64,64,.1)',borderRadius:3,border:'1px solid rgba(216,64,64,.3)'}}>{error}</div>
        <button onClick={refetch} style={{background:'var(--blue)',color:'#fff',border:'none',borderRadius:4,padding:'8px 20px',fontFamily:'var(--mono)',fontSize:10,cursor:'pointer',textTransform:'uppercase',letterSpacing:'.1em'}}>Retry Connection</button>
      </div>
  );
}

// ── App navigation ──
export const NAV_ITEMS=[
  {id:'overview', label:'Match',    icon:'⚽'},
  {id:'squad',    label:'Squad',    icon:'👥'},
  {id:'pitch',    label:'Pitch',    icon:'🟩'},
  {id:'trends',   label:'Trends',   icon:'📈'},
  {id:'player',   label:'Player',   icon:'👤'},
  {id:'tactical', label:'Tactical', icon:'🧠'},
  {id:'explorer', label:'Explorer', icon:'🔍'},
  {id:'scouting', label:'Match',    icon:'⚽'},
];
export function AppNav({active,setActive}){
  return(
      <div style={{background:'#0d0d0d',borderBottom:'1px solid var(--border)',display:'flex',overflowX:'auto',flexShrink:0}}>
        {NAV_ITEMS.map(({id,label,icon})=>{
          const on=id===active;
          return(
              <div key={id} onClick={()=>setActive(id)} style={{padding:'8px 16px',fontFamily:'var(--mono)',fontSize:10,color:on?'var(--text)':'var(--muted)',letterSpacing:'.07em',textTransform:'uppercase',borderBottom:on?'2px solid var(--text)':'2px solid transparent',cursor:'pointer',display:'flex',alignItems:'center',gap:6,whiteSpace:'nowrap',flexShrink:0,transition:'color .15s',userSelect:'none'}}
                   onMouseEnter={e=>{if(!on)e.currentTarget.style.color='#888';}}
                   onMouseLeave={e=>{if(!on)e.currentTarget.style.color='var(--muted)';}}>
                <span style={{fontSize:11}}>{icon}</span>{label}
              </div>
          );
        })}
      </div>
  );
}
export function AppHeader(){
  return(
      <div style={{background:'var(--bg)',borderBottom:'1px solid var(--border)',padding:'10px 20px',display:'flex',alignItems:'center',gap:14,flexShrink:0}}>
        <div style={{width:34,height:34,borderRadius:'50%',border:'1px solid #333',overflow:'hidden',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
          <img src="assets/badge.png" alt="FC Cluj" style={{width:'100%',height:'100%',objectFit:'contain',filter:'invert(1) brightness(.88)'}}/>
        </div>
        <div>
          <div style={{color:'var(--text)',fontSize:14,fontWeight:700,letterSpacing:'-.01em'}}>FC Universitatea Cluj</div>
          <div style={{fontFamily:'var(--mono)',fontSize:9,color:'var(--muted)',marginTop:1}}>Smart Match Insights · Apr 26, 2026</div>
        </div>
        <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:8}}>
          <div style={{background:'#1a2535',border:'1px solid var(--blue)',borderRadius:4,padding:'4px 10px',fontFamily:'var(--mono)',fontSize:9,color:'var(--blue)'}}>Backend: localhost:8080</div>
          <div style={{background:'var(--amber)',color:'#000',fontFamily:'var(--mono)',fontSize:9,fontWeight:700,padding:'4px 10px',borderRadius:3,letterSpacing:'.1em'}}>● AI LIVE</div>
        </div>
      </div>
  );
}