import React, { useState, useEffect } from 'react';
import './App.css';
import {
  computeMST,
  detectAnomalies,
  addEdge,
  removeEdge,
  updateWeight,
  searchNode,
  getSuspicionLevel,
} from './graphUtils.js';


const MEMBER_NAMES = {
  1: 'Chrollo', 2: 'Uvogin',   3: 'Machi',    4: 'Feitan',
  5: 'Franklin',6: 'Nobunaga', 7: 'Pakunoda',  8: 'Phinks',
  9: 'Shizuku', 10:'Bonolenov',11: 'Kortopi',  12:'Shalnark', 13:'Kalluto',
};

const INITIAL_EDGES = [
  { id: 'e1',  from: 1,  to: 2,  weight: 4  },
  { id: 'e2',  from: 2,  to: 3,  weight: 7  },
  { id: 'e3',  from: 1,  to: 3,  weight: 10 },
  { id: 'e4',  from: 3,  to: 4,  weight: 5  },
  { id: 'e5',  from: 4,  to: 5,  weight: 3  },
  { id: 'e6',  from: 5,  to: 6,  weight: 8  },
  { id: 'e7',  from: 6,  to: 7,  weight: 2  },
  { id: 'e8',  from: 7,  to: 8,  weight: 6  },
  { id: 'e9',  from: 8,  to: 9,  weight: 0  }, // hadha el mal3oon 
  { id: 'e10', from: 9,  to: 10, weight: 11 },
  { id: 'e11', from: 10, to: 11, weight: 1  },
  { id: 'e12', from: 11, to: 12, weight: 9  },
  { id: 'e13', from: 12, to: 13, weight: 14 },
  { id: 'e14', from: 13, to: 1,  weight: 6  },
  { id: 'e15', from: 2,  to: 5,  weight: 12 },
  { id: 'e16', from: 4,  to: 7,  weight: 15 },
  { id: 'e17', from: 6,  to: 9,  weight: 3  },
  { id: 'e18', from: 10, to: 13, weight: 7  },
  { id: 'e19', from: 3,  to: 8,  weight: 19 },
  { id: 'e20', from: 5,  to: 11, weight: 5  },
];

const INITIAL_GRAPH = { nodes: 13, edges: INITIAL_EDGES };

function getNodePositions(n, cx, cy, rx, ry) {
  const positions = {};
  for (let i = 1; i <= n; i++) {
    const angle = ((i - 1) / n) * 2 * Math.PI - Math.PI / 2;
    positions[i] = {
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    };
  }
  return positions;
}

function GraphCanvas({ graph, mstEdgeIds, anomalies, selectedEdge, onEdgeClick, searchResult }) {
  const W = 680, H = 500;
  const positions = getNodePositions(13, W / 2, H / 2, 260, 200);

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="graph-svg">
      <defs>
        <radialGradient id="webGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#1a0a00" />
          <stop offset="100%" stopColor="#0d0505" />
        </radialGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <filter id="cursedGlow">
          <feGaussianBlur stdDeviation="6" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#webGrad)" rx="8" />

      {graph.edges.map(edge => {
        const p1 = positions[edge.from];
        const p2 = positions[edge.to];
        if (!p1 || !p2) return null;

        const inMST     = mstEdgeIds.has(edge.id);
        const level     = getSuspicionLevel(edge, anomalies);
        const isSelected= selectedEdge?.id === edge.id;
        const inSearch  = searchResult && searchResult.some(e => e.id === edge.id);

        
        let stroke = '#3a2a1a', strokeW = 1, opacity = 0.5, filter = '';
        if (level === 'cursed')      { stroke='#ff1a1a'; strokeW=2.5; opacity=1; filter='url(#cursedGlow)'; }
        else if (level==='suspicious'){ stroke='#ff9900'; strokeW=2;   opacity=0.9; }
        else if (inMST)              { stroke='#c8a840'; strokeW=2.5; opacity=1;  filter='url(#glow)'; }
        else if (inSearch)           { stroke='#4fc3f7'; strokeW=2;   opacity=1;  }
        if (isSelected)              { stroke='#ffffff'; strokeW=3;   opacity=1;  filter=''; }

        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;

        return (
          <g key={edge.id} onClick={() => onEdgeClick(edge)} style={{ cursor: 'pointer' }}>

            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
              stroke="transparent" strokeWidth={12} />


            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
              stroke={stroke} strokeWidth={strokeW} opacity={opacity}
              filter={filter}
              strokeDasharray={level === 'cursed' ? '6 3' : 'none'}
              className={inMST ? 'mst-edge' : ''}
            />
            

            <text x={mx} y={my}
              fill={inMST ? '#f0d060' : '#888'} fontSize="11"
              textAnchor="middle" dominantBaseline="middle"
              style={{ fontFamily: 'Share Tech Mono', pointerEvents: 'none' }}>
              {edge.weight}
            </text>
          </g>
        );
      })}


      {Object.entries(positions).map(([id, pos]) => {
        const nid     = parseInt(id);
        const inSearch= searchResult && searchResult.some(e => e.from === nid || e.to === nid);
        return (
          <g key={id}>
            <circle cx={pos.x} cy={pos.y} r={22}
              fill="#1a0a00"
              stroke={inSearch ? '#4fc3f7' : '#8b6914'}
              strokeWidth={inSearch ? 2.5 : 1.5}
              filter={inSearch ? 'url(#glow)' : ''}
            />
            <text x={pos.x} y={pos.y - 4}
              fill="#d4a830" fontSize="13"
              textAnchor="middle" dominantBaseline="middle"
              style={{ fontFamily: 'Share Tech Mono', fontWeight: 'bold' }}>
              {nid}
            </text>
            <text x={pos.x} y={pos.y + 9}
              fill="#8a7050" fontSize="8"
              textAnchor="middle" dominantBaseline="middle"
              style={{ fontFamily: 'Share Tech Mono' }}>
              {MEMBER_NAMES[nid]?.slice(0, 6)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}


export default function App() {
  const [graph,        setGraph]        = useState(INITIAL_GRAPH);
  const [mst,          setMst]          = useState({ mstEdges: [], totalWeight: 0, mstEdgeIds: new Set() });
  const [anomalies,    setAnomalies]    = useState([]);
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [searchResult, setSearchResult] = useState(null);
  const [activeTab,    setActiveTab]    = useState('controls');
  const [notification, setNotification] = useState(null);

  const [addFrom,      setAddFrom]      = useState('');
  const [addTo,        setAddTo]        = useState('');
  const [addWeight,    setAddWeight]    = useState('');
  const [removeId,     setRemoveId]     = useState('');
  const [searchNodeId, setSearchNodeId] = useState('');
  const [updateId,     setUpdateId]     = useState('');
  const [updateW,      setUpdateW]      = useState('');

 
  const notify = (msg, type = 'info') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

 
  useEffect(() => {
    const newAnomalies = detectAnomalies(graph.edges);
    setAnomalies(newAnomalies);
    const newMst = computeMST(graph.nodes, graph.edges);
    setMst(newMst);
  }, [graph]);


  const handleAddEdge = () => {
    const f = parseInt(addFrom), t = parseInt(addTo), w = parseFloat(addWeight);
    if (!f || !t || isNaN(w))             return notify('Invalid input', 'error');
    if (f < 1 || f > 13 || t < 1 || t > 13) return notify('Node IDs must be 1–13', 'error');
    if (f === t)                           return notify('Self-loops not allowed', 'error');
    setGraph(g => addEdge(g, f, t, w));
    notify(`Connection added: ${MEMBER_NAMES[f]} ↔ ${MEMBER_NAMES[t]} (${w})`, 'success');
    setAddFrom(''); setAddTo(''); setAddWeight('');
  };

  const handleRemoveEdge = () => {
    if (!removeId)                              return notify('Enter edge ID', 'error');
    const exists = graph.edges.find(e => e.id === removeId);
    if (!exists)                                return notify(`Edge "${removeId}" not found`, 'error');
    setGraph(g => removeEdge(g, removeId));
    if (selectedEdge?.id === removeId) setSelectedEdge(null);
    notify(`Edge ${removeId} removed`, 'success');
    setRemoveId('');
  };

  const handleUpdateWeight = () => {
    const w = parseFloat(updateW);
    if (!updateId || isNaN(w))                  return notify('Invalid input', 'error');
    const exists = graph.edges.find(e => e.id === updateId);
    if (!exists)                                return notify(`Edge "${updateId}" not found`, 'error');
    setGraph(g => updateWeight(g, updateId, w));
    notify(`Weight updated for ${updateId}`, 'success');
    setUpdateId(''); setUpdateW('');
  };

  const handleSearch = () => {
    const nid = parseInt(searchNodeId);
    if (!nid || nid < 1 || nid > 13)            return notify('Node ID 1–13 required', 'error');
    const result = searchNode(graph.edges, nid);
    setSearchResult(result);
    notify(`${result.length} connections found for ${MEMBER_NAMES[nid]}`, 'info');
  };

  const handleEdgeClick = (edge) => {
    setSelectedEdge(edge);
    setActiveTab('controls');
  };

  const clearSearch = () => { setSearchResult(null); setSearchNodeId(''); };


  return (
    <div className="app">

      <header className="app-header">
        <div className="header-ornament">✦</div>
        <div>
          <h1 className="app-title">SPIDER'S WEB</h1>
          <p className="app-subtitle">Phantom Troupe — Nen Network Analysis</p>
        </div>
        <div className="header-ornament">✦</div>
      </header>

      {notification && (
        <div className={`notification notification-${notification.type}`}>
          {notification.msg}
        </div>
      )}

      <div className="main-layout">

        {/* ══════════════════════════════════
            LEFT — Graph Visualization
        ══════════════════════════════════ */}
        <div className="graph-panel">
          <div className="panel-label">NETWORK MAP — click any edge to inspect</div>

          <GraphCanvas
            graph={graph}
            mstEdgeIds={mst.mstEdgeIds}
            anomalies={anomalies}
            selectedEdge={selectedEdge}
            onEdgeClick={handleEdgeClick}
            searchResult={searchResult}
          />

          {/* Legend */}
          <div className="legend">
            <span className="legend-item"><span className="dot mst-dot"/>&nbsp;MST Edge</span>
            <span className="legend-item"><span className="dot cursed-dot"/>&nbsp;Cursed</span>
            <span className="legend-item"><span className="dot sus-dot"/>&nbsp;Suspicious</span>
            <span className="legend-item"><span className="dot search-dot"/>&nbsp;Search</span>
          </div>

          {/* ── Selected-edge detail card ── */}
          {selectedEdge && (
            <div className="edge-info-card">
              <div className="edge-info-title">EDGE SELECTED: {selectedEdge.id}</div>
              <div className="edge-info-row">
                <span>{MEMBER_NAMES[selectedEdge.from]} ↔ {MEMBER_NAMES[selectedEdge.to]}</span>
                <span className="edge-weight">W: {selectedEdge.weight}</span>
              </div>
              <div className={`suspicion-badge sus-${getSuspicionLevel(selectedEdge, anomalies)}`}>
                {getSuspicionLevel(selectedEdge, anomalies).toUpperCase()}
              </div>
              {anomalies.find(a => a.edgeId === selectedEdge.id) && (
                <div className="edge-anomaly-reason">
                  ⚠ {anomalies.find(a => a.edgeId === selectedEdge.id).reason}
                </div>
              )}
              <button className="btn btn-sm btn-ghost" onClick={() => setSelectedEdge(null)}>
                Dismiss
              </button>
            </div>
          )}
        </div>

      
        <div className="side-panel">

          {/* Tab bar */}
          <div className="tabs">
            {['controls', 'mst', 'anomaly'].map(t => (
              <button key={t}
                className={`tab ${activeTab === t ? 'tab-active' : ''} ${t === 'anomaly' && anomalies.length > 0 ? 'tab-alert' : ''}`}
                onClick={() => setActiveTab(t)}>
                {t === 'controls' ? 'CONTROLS'
                  : t === 'mst' ? 'MST STATE'
                  : `ANOMALY (${anomalies.length})`}
              </button>
            ))}
          </div>

          {activeTab === 'controls' && (
            <div className="tab-content">

              {/* Add Edge */}
              <section className="control-section">
                <h3 className="section-title">➕ ADD CONNECTION</h3>
                <div className="input-row">
                  <input className="inp" placeholder="From (1-13)" type="number" min="1" max="13"
                    value={addFrom} onChange={e => setAddFrom(e.target.value)} />
                  <input className="inp" placeholder="To (1-13)"   type="number" min="1" max="13"
                    value={addTo}   onChange={e => setAddTo(e.target.value)} />
                  <input className="inp" placeholder="Weight"      type="number"
                    value={addWeight} onChange={e => setAddWeight(e.target.value)} />
                </div>
                <button className="btn btn-gold" onClick={handleAddEdge}>Add Edge</button>
              </section>

              {/* Remove Edge */}
              <section className="control-section">
                <h3 className="section-title">✂ REMOVE CONNECTION</h3>
                <div className="input-row">
                  <input className="inp inp-wide" placeholder="Edge ID (e.g. e1)"
                    value={removeId} onChange={e => setRemoveId(e.target.value)} />
                </div>
                <button className="btn btn-red" onClick={handleRemoveEdge}>Remove Edge</button>
              </section>

              {/* Update Weight */}
              <section className="control-section">
                <h3 className="section-title">⚖ UPDATE WEIGHT</h3>
                <div className="input-row">
                  <input className="inp" placeholder="Edge ID"    value={updateId}
                    onChange={e => setUpdateId(e.target.value)} />
                  <input className="inp" placeholder="New Weight" type="number" value={updateW}
                    onChange={e => setUpdateW(e.target.value)} />
                </div>
                <button className="btn btn-gold" onClick={handleUpdateWeight}>Update</button>
              </section>

              {/* Search Node */}
              <section className="control-section">
                <h3 className="section-title">🔍 SEARCH NODE</h3>
                <div className="input-row">
                  <input className="inp" placeholder="Node ID (1-13)" type="number" min="1" max="13"
                    value={searchNodeId} onChange={e => setSearchNodeId(e.target.value)} />
                </div>
                <div className="btn-row">
                  <button className="btn btn-blue" onClick={handleSearch}>Search</button>
                  {searchResult && (
                    <button className="btn btn-ghost" onClick={clearSearch}>Clear</button>
                  )}
                </div>
                {searchResult && (
                  <div className="search-results">
                    <div className="search-count">{searchResult.length} connections found</div>
                    {searchResult.map(e => (
                      <div key={e.id} className="search-result-row" onClick={() => handleEdgeClick(e)}>
                        <span className="search-edge-id">{e.id}</span>
                        <span>{MEMBER_NAMES[e.from]} ↔ {MEMBER_NAMES[e.to]}</span>
                        <span className="search-weight">W:{e.weight}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Edge list */}
              <section className="control-section">
                <h3 className="section-title">ALL EDGES ({graph.edges.length})</h3>
                <div className="edge-list">
                  {graph.edges.map(e => {
                    const level = getSuspicionLevel(e, anomalies);
                    return (
                      <div key={e.id}
                        className={`edge-list-row edge-${level} ${selectedEdge?.id === e.id ? 'edge-selected' : ''}`}
                        onClick={() => handleEdgeClick(e)}>
                        <span className="edge-id">{e.id}</span>
                        <span className="edge-nodes">{e.from}↔{e.to}</span>
                        <span className="edge-w">W:{e.weight}</span>
                        {mst.mstEdgeIds.has(e.id) && <span className="mst-tag">MST</span>}
                        {level !== 'clean' && (
                          <span className={`sus-tag sus-tag-${level}`}>{level}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ── Tab: MST STATE ── */}
          {activeTab === 'mst' && (
            <div className="tab-content">
              <div className="mst-header">
                <div className="mst-algo-badge">KRUSKAL'S ALGORITHM</div>
                <div className="mst-total">
                  <span className="mst-total-label">TOTAL WEIGHT</span>
                  <span className="mst-total-value">{mst.totalWeight}</span>
                </div>
              </div>
              <div className="mst-info-box">
                <p>MST spans the Phantom Troupe network using minimum total Nen strength.
                   Cursed edges are excluded.</p>
                <p className="mst-stats">
                  Edges: {mst.mstEdges.length} / {graph.nodes - 1} required
                  {mst.mstEdges.length < graph.nodes - 1 && (
                    <span className="warn-disconnected"> ⚠ graph may be disconnected</span>
                  )}
                </p>
              </div>

              <div className="mst-edge-list">
                {mst.mstEdges.length === 0
                  ? <div className="empty-state">No MST — graph is disconnected or empty.</div>
                  : mst.mstEdges.map((e, idx) => (
                    <div key={e.id} className="mst-edge-row" onClick={() => handleEdgeClick(e)}>
                      <span className="mst-edge-rank">#{idx + 1}</span>
                      <span className="mst-edge-id">{e.id}</span>
                      <span className="mst-edge-nodes">{MEMBER_NAMES[e.from]} ↔ {MEMBER_NAMES[e.to]}</span>
                      <span className="mst-edge-weight">{e.weight}</span>
                    </div>
                  ))
                }
              </div>

              <div className="mst-excluded">
                <h4>EXCLUDED (Cursed)</h4>
                {graph.edges
                  .filter(e => anomalies.find(a => a.edgeId === e.id && a.severity === 'CURSED'))
                  .map(e => (
                    <div key={e.id} className="excluded-row">
                      <span>{e.id}</span>
                      <span>{MEMBER_NAMES[e.from]} ↔ {MEMBER_NAMES[e.to]}</span>
                      <span className="cursed-weight">W:{e.weight} ☠</span>
                    </div>
                  ))
                }
                {anomalies.filter(a => a.severity === 'CURSED').length === 0 && (
                  <div className="empty-state-sm">No cursed edges detected.</div>
                )}
              </div>
            </div>
          )}

          {/* ── Tab: ANOMALY ── */}
          {activeTab === 'anomaly' && (
            <div className="tab-content">
              <div className="anomaly-header">
                <span className="anomaly-title">⚠ ANOMALY REPORT</span>
                <span className="anomaly-count">
                  {anomalies.length} issue{anomalies.length !== 1 ? 's' : ''}
                </span>
              </div>

              {anomalies.length === 0 && (
                <div className="all-clear">
                  <div className="all-clear-icon">✓</div>
                  <div>All connections are stable.<br/>No cursed edges detected.</div>
                </div>
              )}

              {anomalies.map((a, i) => (
                <div key={i}
                  className={`anomaly-card anomaly-${a.severity.toLowerCase()}`}
                  onClick={() => {
                    const e = graph.edges.find(e => e.id === a.edgeId);
                    if (e) handleEdgeClick(e);
                    setActiveTab('controls');
                  }}>
                  <div className="anomaly-card-header">
                    <span className={`severity-badge severity-${a.severity.toLowerCase()}`}>
                      {a.severity}
                    </span>
                    <span className="anomaly-edge-id">{a.edgeId}</span>
                  </div>
                  <div className="anomaly-members">{MEMBER_NAMES[a.from]} ↔ {MEMBER_NAMES[a.to]}</div>
                  <div className="anomaly-weight">Weight: {a.weight}</div>
                  <div className="anomaly-reason">{a.reason}</div>
                </div>
              ))}
            </div>
          )}

        </div>{/* end side-panel */}
      </div>{/* end main-layout */}
    </div>
  );
}