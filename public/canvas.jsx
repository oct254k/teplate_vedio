// canvas.jsx — Canvas, NodeCard, Edges, ZoomControl, MiniMap
// Loads after icons.jsx and panels.jsx.

const { useState: useStateC, useEffect: useEffectC, useRef: useRefC, useMemo, Fragment: FragmentC } = React;

const NODE_W = 240;
const RENDER_TYPES = ['IntroRenderer', 'MockupRenderer', 'HeroRenderer', 'OutroRenderer'];

/* port type → color + icon */
const PORT_TYPES = {
  text:  { color: "#5b9dff", icon: "Text",  label: "텍스트" },
  image: { color: "#5ddc9e", icon: "Image", label: "이미지" },
  video: { color: "#b274ff", icon: "Film",  label: "영상" },
  audio: { color: "#ffb340", icon: "Sparkles", label: "오디오" },
};

const NODE_META = {
  TextPrompt: { group: "src", icon: "Text",
    in: [], out: [{ key: "prompt", type: "text" }] },
  ImageUpload: { group: "src", icon: "Image",
    in: [], out: [{ key: "image", type: "image" }] },
  VideoUpload: { group: "src", icon: "Video",
    in: [], out: [{ key: "video", type: "video" }] },
  StyleRef: { group: "src", icon: "Palette",
    in: [], out: [{ key: "styleRef", type: "image" }] },
  ImageGen: { group: "gen", icon: "Sparkles",
    in: [
      { key: "prompt", type: "text" },
      { key: "image", type: "image" },
      { key: "styleRef", type: "image" },
    ],
    out: [{ key: "images", type: "image" }] },
  Img2Video: { group: "gen", icon: "Film",
    in: [
      { key: "image", type: "image" },
      { key: "prompt", type: "text" },
    ],
    out: [{ key: "video", type: "video" }] },
  VideoConcat: { group: "gen", icon: "Layers",
    in: [
      { key: "videos", type: "video" },
      { key: "bgm", type: "audio" },
    ],
    out: [{ key: "video", type: "video" }] },
  IntroRenderer: {
    label: '인트로 렌더러',
    group: 'gen',
    icon: 'Film',
    in: [
      { key: 'videos', type: 'video', label: '원형 클립' },
      { key: 'logo', type: 'image', label: '로고' },
    ],
    out: [
      { key: 'video', type: 'video', label: '인트로 MP4' },
    ],
  },
  MockupRenderer: {
    label: '목업 렌더러',
    group: 'gen',
    icon: 'Film',
    in: [
      { key: 'video', type: 'video', label: '녹화 영상' },
    ],
    out: [
      { key: 'video', type: 'video', label: '씬 MP4' },
    ],
  },
  HeroRenderer: {
    label: '히어로 렌더러',
    group: 'gen',
    icon: 'Layout',
    in: [
      { key: 'video', type: 'video', label: '원형 영상' },
    ],
    out: [
      { key: 'video', type: 'video', label: '히어로 MP4' },
    ],
  },
  OutroRenderer: {
    label: '아웃트로 렌더러',
    group: 'gen',
    icon: 'Star',
    in: [
      { key: 'prevVideo',   type: 'video', label: '이전 씬' },
      { key: 'clientLogo',  type: 'image', label: '고객사 로고' },
      { key: 'partnerLogo', type: 'image', label: '파트너 로고' },
    ],
    out: [
      { key: 'video', type: 'video', label: '아웃트로 MP4' },
    ],
  },
  Preview: { group: "out", icon: "Eye",
    in: [
      { key: "image", type: "image" },
      { key: "video", type: "video" },
    ],
    out: [] },
  Export: { group: "out", icon: "Download",
    in: [
      { key: "image", type: "image" },
      { key: "video", type: "video" },
      { key: "audio", type: "audio" },
    ],
    out: [] },
};

const GROUP_VAR = { src: "src", gen: "gen", out: "out" };

/* ─────────────────────────────────────────────
   EDGE PATH
   ───────────────────────────────────────────── */
function edgePath(x1, y1, x2, y2, mode = "bezier") {
  if (mode === "straight") {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }
  if (mode === "orthogonal") {
    const midX = (x1 + x2) / 2;
    return `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
  }
  // bezier (default)
  const dx = Math.abs(x2 - x1);
  const c = Math.min(160, Math.max(60, dx * 0.5));
  return `M ${x1} ${y1} C ${x1 + c} ${y1}, ${x2 - c} ${y2}, ${x2} ${y2}`;
}

/* ─────────────────────────────────────────────
   NODE BODY VARIANTS
   ───────────────────────────────────────────── */
function NodeBody({ node, density }) {
  const minimal = density === "minimal";
  const compact = density === "compact";
  if (minimal) return null;

  const padCls = compact ? "compact" : "";

  if (node.type === "TextPrompt") {
    return (
      <div className={`node-body ${padCls}`}>
        <div className="np-text">
          {node.config?.text || "황금빛 해질녘, 빛나는 소금사막을 가로지르는 외로운 우주인. 시네마틱 와이드 샷, 아나모픽 렌즈, 부드러운 볼류메트릭 라이팅..."}
        </div>
      </div>
    );
  }

  if (node.type === "ImageGen") {
    const ar = node.config?.aspectRatio || "16:9";
    const arClass = ar === "1:1" ? "square" : ar === "9:16" ? "vertical" : "";
    return (
      <div className={`node-body ${padCls}`}>
        <div className={`np-img ${arClass}`}>
          {node.state === "done" ? (
            <image-slot id={`slot-${node.id}`} placeholder="이미지 생성 결과" style={{ width: "100%", height: "100%", display: "block" }}></image-slot>
          ) : node.state === "running" ? (
            <div className="np-empty">
              <div style={{ display: "flex", gap: 6, alignItems: "center", color: "var(--accent)" }}>
                <span className="mono">생성 중...</span>
              </div>
              <div className="np-progress" style={{ width: 120, marginTop: 8 }}>
                <div style={{ width: `${node._progress || 50}%` }}></div>
              </div>
            </div>
          ) : (
            <div className="np-empty">실행 후 결과 표시</div>
          )}
        </div>
        {!compact && (
          <dl className="np-kv" style={{ marginTop: 8 }}>
            <dt>모델</dt><dd>GPT Image 2</dd>
            <dt>비율</dt><dd>{ar} · 2K</dd>
          </dl>
        )}
      </div>
    );
  }

  if (node.type === "Img2Video") {
    return (
      <div className={`node-body ${padCls}`}>
        <div className="np-img">
          {node.state === "running" ? (
            <div className="np-empty">
              <div className="mono" style={{ color: "var(--accent)" }}>5초 클립 생성 중...</div>
              <div className="np-progress" style={{ width: 120, marginTop: 8 }}>
                <div style={{ width: `${node._progress || 30}%` }}></div>
              </div>
            </div>
          ) : node.state === "done" ? (
            <image-slot id={`slot-${node.id}`} placeholder="영상 클립" style={{ width: "100%", height: "100%", display: "block" }}></image-slot>
          ) : (
            <div className="np-empty">정지 이미지 → 영상</div>
          )}
        </div>
        {!compact && (
          <dl className="np-kv" style={{ marginTop: 8 }}>
            <dt>길이</dt><dd>5s · 24fps</dd>
            <dt>모션</dt><dd>0.55</dd>
          </dl>
        )}
      </div>
    );
  }

  if (node.type === "VideoConcat") {
    return (
      <div className={`node-body ${padCls}`}>
        <div style={{ display: "flex", gap: 4, alignItems: "center", justifyContent: "space-between" }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{
              flex: 1,
              aspectRatio: "16/10",
              background: "var(--bg-input)",
              border: "1px solid var(--bd-soft)",
              borderRadius: 4,
              fontSize: 9,
              color: "var(--fg-faint)",
              display: "grid", placeItems: "center",
              fontFamily: "JetBrains Mono, monospace",
            }}>0{i}</div>
          ))}
        </div>
        {!compact && (
          <dl className="np-kv" style={{ marginTop: 8 }}>
            <dt>클립</dt><dd>3 (15s)</dd>
            <dt>전환</dt><dd>Dissolve 0.5s</dd>
          </dl>
        )}
      </div>
    );
  }

  if (node.type === "IntroRenderer") {
    return (
      <div className="node-body-content">
        <div className="node-meta-row">
          <span className="fg-dim">브랜드</span>
          <span className="fg-mid">{node.config?.brandName || '미입력'}</span>
        </div>
        <div className="node-meta-row">
          <span className="fg-dim">제품명</span>
          <span className="fg-mid">{node.config?.productName || '미입력'}</span>
        </div>
      </div>
    );
  }

  if (node.type === "MockupRenderer") {
    return (
      <div className="node-body-content">
        <div className="node-meta-row">
          <span className="fg-dim">목업</span>
          <span className="fg-mid">{node.config?.mockupType || 'macbook'}</span>
        </div>
        <div className="node-meta-row">
          <span className="fg-dim">씬 수</span>
          <span className="fg-mid">{node.config?.textSequence?.length || 0}개</span>
        </div>
      </div>
    );
  }

  if (node.type === "HeroRenderer") {
    const headline = node.config?.headline || '';
    const preview = headline ? headline.replace(/\n/g, ' ').slice(0, 20) + (headline.length > 20 ? '…' : '') : '미입력';
    return (
      <div className="node-body-content">
        <div className="node-meta-row">
          <span className="fg-dim">헤드라인</span>
          <span className="fg-mid">{preview}</span>
        </div>
        <div className="node-meta-row">
          <span className="fg-dim">영상</span>
          <span className="fg-mid">{node.config?.video ? '업로드됨' : '미입력'}</span>
        </div>
      </div>
    );
  }

  if (node.type === "OutroRenderer") {
    return (
      <div className="node-body-content">
        <div className="node-meta-row">
          <span className="fg-dim">고객사</span>
          <span className="fg-mid">{node.config?.clientName || '미입력'}</span>
        </div>
        <div className="node-meta-row">
          <span className="fg-dim">파트너</span>
          <span className="fg-mid">{node.config?.partnerName || 'GS ITM'}</span>
        </div>
      </div>
    );
  }

  if (node.type === "Preview") {
    return (
      <div className={`node-body ${padCls}`}>
        <div className="np-img">
          {node.state === "done" ? (
            <image-slot id={`slot-${node.id}`} placeholder="미리보기" style={{ width: "100%", height: "100%", display: "block" }}></image-slot>
          ) : (
            <div className="np-empty">실행 후 미리보기 표시</div>
          )}
        </div>
      </div>
    );
  }

  if (node.type === "Export") {
    return (
      <div className={`node-body ${padCls}`}>
        <div style={{
          padding: "10px 12px",
          background: "var(--bg-input)",
          border: "1px solid var(--bd-soft)",
          borderRadius: 6,
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <div style={{
            width: 32, height: 32,
            borderRadius: 5,
            background: "var(--out-soft)",
            color: "var(--out)",
            display: "grid", placeItems: "center",
          }}>
            <I.Download size={15} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 11.5, fontWeight: 500 }}>hitchfield-export-01.mp4</div>
            <div style={{ fontSize: 10.5, color: "var(--fg-dim)" }}>MP4 · 1080p · High</div>
          </div>
        </div>
        {node.state === "error" && (
          <div className="np-err-msg" style={{ marginTop: 8 }}>
            <I.Alert size={11} />
            <span>입력 포트가 연결되지 않았습니다 (E002)</span>
          </div>
        )}
      </div>
    );
  }

  if (node.type === "StyleRef") {
    return (
      <div className={`node-body ${padCls}`}>
        <div className="np-img square" style={{ maxHeight: 120, margin: "0 auto" }}>
          <image-slot id={`slot-${node.id}`} placeholder="스타일 참조" style={{ width: "100%", height: "100%", display: "block" }}></image-slot>
        </div>
        {!compact && (
          <dl className="np-kv" style={{ marginTop: 8 }}>
            <dt>강도</dt><dd>0.70</dd>
          </dl>
        )}
      </div>
    );
  }

  return null;
}

/* ─────────────────────────────────────────────
   NODE CARD
   ───────────────────────────────────────────── */
function NodeCard({ node, allNodes, selected, density, onSelect, onDoubleClick, collapsed, onToggleCollapse, onDragStart, onContextMenu, onPortMouseDown, onPortMouseUp, draftEdge, renderOrder = {} }) {
  const meta = NODE_META[node.type];
  const grpVar = GROUP_VAR[meta.group];
  const IconC = I[meta.icon];

  const stateClass = node.state || "idle";
  const effDensity = collapsed ? "minimal" : density;

  // status indicator on right of header
  let statusEl = null;
  if (node.state === "done") {
    statusEl = <span className="node-status"><I.Check size={12} className="check" /></span>;
  } else if (node.state === "running") {
    statusEl = <span className="node-status"><span className="np-timer">{node._timer || "0.0s"}</span></span>;
  } else if (node.state === "error") {
    statusEl = <span className="node-status"><I.Alert size={12} className="err" /></span>;
  } else {
    statusEl = <span className="node-status">{node.type}</span>;
  }

  // sources for footer tags
  const sourceTags = (node.sources || [])
    .map((s) => allNodes.find((n) => n.id === s))
    .filter(Boolean);

  return (
    <div
      className={`node ${stateClass} ${selected ? "selected" : ""}`}
      style={{
        left: node.position.x,
        top: node.position.y,
        ["--node-w"]: NODE_W + "px",
      }}
      onMouseDown={(e) => {
        if (e.button !== 0) return;
        e.stopPropagation(); // 노드 위 모든 클릭이 캔버스 패닝으로 빠지는 것을 막음
        if (e.target.closest(".port-typed, .node-collapse, button, input, textarea, select, image-slot")) return;
        onSelect(node.id);
        onDragStart && onDragStart(node.id, e);
      }}
      onDoubleClick={(e) => { e.stopPropagation(); onDoubleClick && onDoubleClick(node.id); }}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onContextMenu && onContextMenu(node.id, e); }}
    >
      {/* TYPED INPUT PORTS */}
      {(meta.in || []).map((p, i) => {
        const pt = PORT_TYPES[p.type];
        const Ic = I[pt.icon];
        const connected = (node.sources || []).some((s) => s.endsWith?.(":" + p.key) || true);
        const isTarget = draftEdge && draftEdge.fromType === p.type && draftEdge.toNodeId !== node.id;
        return (
          <div
            key={`in-${p.key}`}
            className={`port-typed in t-${p.type} ${connected ? "connected" : ""} ${isTarget ? "hot" : ""}`}
            style={{ top: 36 + i * 28 + 14 }}
            title={`${pt.label} 입력 — ${p.key}`}
            onMouseUp={(e) => { e.stopPropagation(); onPortMouseUp && onPortMouseUp(node.id, "in", p, i, e); }}
            onMouseEnter={(e) => { if (draftEdge) e.currentTarget.classList.add("hot"); }}
            onMouseLeave={(e) => e.currentTarget.classList.remove("hot")}
          >
            <Ic size={9} />
          </div>
        );
      })}
      {/* TYPED OUTPUT PORTS */}
      {(meta.out || []).map((p, i) => {
        const pt = PORT_TYPES[p.type];
        const Ic = I[pt.icon];
        return (
          <div
            key={`out-${p.key}`}
            className={`port-typed out t-${p.type} connected`}
            style={{ top: 36 + i * 28 + 14 }}
            title={`${pt.label} 출력 — ${p.key} — 드래그해 연결`}
            onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); onPortMouseDown && onPortMouseDown(node.id, p, i, e); }}
          >
            <Ic size={9} />
          </div>
        );
      })}

      {/* HEADER */}
      <div className="node-head">
        <div className={`node-icon ${grpVar}`}><IconC size={13} /></div>
        {RENDER_TYPES.includes(node.type) && renderOrder[node.id] != null && (
          <span className="node-order-badge">{renderOrder[node.id]}</span>
        )}
        <div className="node-name">{node.label || node.type}</div>
        {statusEl}
        <button
          className="node-collapse"
          title={collapsed ? "펼치기" : "접기"}
          onClick={(e) => { e.stopPropagation(); onToggleCollapse && onToggleCollapse(node.id); }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <I.Chevron size={11} style={{ transform: collapsed ? "rotate(90deg)" : "rotate(270deg)", transition: "transform 150ms" }} />
        </button>
      </div>

      {/* BODY */}
      <NodeBody node={node} density={effDensity} />

      {/* FOOTER (source tags) */}
      {sourceTags.length > 0 && effDensity !== "minimal" && (
        <div className="node-foot">
          {sourceTags.map((s) => {
            const grp = GROUP_VAR[NODE_META[s.type].group];
            return (
              <div key={s.id} className="src-tag">
                <span className="dot" style={{ background: `var(--${grp})` }}></span>
                {s.label || s.type}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   PORT POSITION HELPER
   ───────────────────────────────────────────── */
function getTypedPortPos(node, side, portIdx) {
  // top of port = header + idx*28 + 14 (center)
  const y = node.position.y + 36 + portIdx * 28 + 14;
  const x = side === "in" ? node.position.x - 1 : node.position.x + NODE_W + 1;
  return { x, y };
}

/* find best (port-to-port) connection for a legacy edge {from,to} */
function resolveEdgePorts(src, tgt) {
  const srcMeta = NODE_META[src.type];
  const tgtMeta = NODE_META[tgt.type];
  if (!srcMeta?.out?.length || !tgtMeta?.in?.length) return null;
  // type-matching: for each source out, find first target in of same type
  for (let oi = 0; oi < srcMeta.out.length; oi++) {
    const o = srcMeta.out[oi];
    for (let ii = 0; ii < tgtMeta.in.length; ii++) {
      const inp = tgtMeta.in[ii];
      if (inp.type === o.type) return { srcIdx: oi, tgtIdx: ii, type: o.type };
    }
  }
  // fallback: connect first to first
  return { srcIdx: 0, tgtIdx: 0, type: srcMeta.out[0].type };
}

// legacy helper still used by some callers (keeps API)
function getPortPos(node, side, density, collapsed) {
  return getTypedPortPos(node, side, 0);
}

/* ─────────────────────────────────────────────
   EDGES LAYER
   ───────────────────────────────────────────── */
function EdgesLayer({ edges, nodes, edgeMode, density, runState, runCursor, isCollapsed, selectedEdgeKey, onEdgeClick }) {
  return (
    <svg className="edges" width="10000" height="10000" style={{ overflow: "visible" }}>
      {edges.map((e, i) => {
        const src = nodes.find((n) => n.id === e.from);
        const tgt = nodes.find((n) => n.id === e.to);
        if (!src || !tgt) return null;
        const resolved = resolveEdgePorts(src, tgt);
        if (!resolved) return null;
        const a = getTypedPortPos(src, "out", resolved.srcIdx);
        const b = getTypedPortPos(tgt, "in", resolved.tgtIdx);
        const d = edgePath(a.x, a.y, b.x, b.y, edgeMode);

        const srcDone = src.state === "done";
        const tgtRunning = tgt.state === "running";
        const tgtError = tgt.state === "error";
        const eKey = `${e.from}__${e.to}`;
        const isSelected = eKey === selectedEdgeKey;

        let cls = "edge-path";
        let stroke = PORT_TYPES[resolved.type]?.color;
        if (tgtError) { cls += " error"; stroke = undefined; }
        else if (srcDone && tgtRunning) cls += " flowing";
        else if (srcDone) cls += " active";
        if (isSelected) cls += " selected";

        return (
          <g key={i}>
            {/* 가시 선 */}
            <path d={d} className={cls} style={stroke && !isSelected ? { stroke } : undefined} />
            {/* 투명 히트 영역 (클릭 감지용) */}
            <path
              d={d}
              fill="none"
              stroke="transparent"
              strokeWidth={12}
              style={{ cursor: "pointer" }}
              onClick={(ev) => { ev.stopPropagation(); onEdgeClick && onEdgeClick(eKey); }}
            />
          </g>
        );
      })}
    </svg>
  );
}

/* ─────────────────────────────────────────────
   ZOOM CONTROL + MINIMAP
   ───────────────────────────────────────────── */
function ZoomControl({ zoom, setZoom, fit }) {
  return (
    <div className="cv-zoom">
      <button title="축소" onClick={() => setZoom(Math.max(0.25, zoom - 0.1))}><I.Minus size={13} /></button>
      <span className="pct">{Math.round(zoom * 100)}%</span>
      <button title="확대" onClick={() => setZoom(Math.min(2, zoom + 0.1))}><I.Plus size={13} /></button>
      <div style={{ width: 1, height: 16, background: "var(--bd)", margin: "0 2px" }}></div>
      <button title="화면 맞춤" onClick={fit}><I.Grid size={13} /></button>
    </div>
  );
}

function MiniMap({ nodes, viewport }) {
  // scale to minimap area
  const xs = nodes.map((n) => n.position.x);
  const ys = nodes.map((n) => n.position.y);
  const minX = Math.min(...xs) - 40;
  const minY = Math.min(...ys) - 40;
  const maxX = Math.max(...xs.map((x, i) => x + NODE_W)) + 40;
  const maxY = Math.max(...ys.map((y, i) => y + 200)) + 40;
  const w = maxX - minX, h = maxY - minY;
  const scale = Math.min(148 / w, 84 / h);

  return (
    <div className="cv-minimap">
      <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet">
        {nodes.map((n) => {
          const grp = GROUP_VAR[NODE_META[n.type].group];
          return (
            <rect
              key={n.id}
              x={n.position.x - minX}
              y={n.position.y - minY}
              width={NODE_W}
              height={120}
              rx={8}
              fill={`var(--${grp}-soft)`}
              stroke={`var(--${grp})`}
              strokeWidth="2"
              opacity={0.7}
            />
          );
        })}
      </svg>
    </div>
  );
}

/* ─────────────────────────────────────────────
   CANVAS ROOT
   ───────────────────────────────────────────── */
function Canvas({ nodes, edges, selectedId, onSelect, onClearSelection, onNodeDoubleClick,
                  zoom, setZoom, pan, setPan,
                  edgeMode, density, gridMode, runState, runCursor, isEmpty,
                  onAddTemplate, isCollapsed, onToggleCollapse, onNodeMove,
                  onConnect, onContextMenu, onCreateNode, onCanvasContextMenu,
                  renderOrder = {}, selectedEdgeKey, onEdgeClick }) {
  const stageRef = useRefC(null);
  const gridCls = gridMode === "dot" ? "cv-grid-dot" : gridMode === "line" ? "cv-grid-line" : "";

  const handleDragStart = (id, e) => {
    if (!onNodeMove) return;
    const startX = e.clientX, startY = e.clientY;
    const node = nodes.find((n) => n.id === id);
    if (!node) return;
    const origX = node.position.x, origY = node.position.y;
    const move = (ev) => {
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      onNodeMove(id, { x: origX + dx, y: origY + dy });
    };
    const up = () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  // ─── port-to-port connection drafting ───
  const [draftEdge, setDraftEdge] = useStateC(null); // {fromNodeId, fromIdx, fromType, sx, sy, mx, my}
  const stageInnerRef = useRefC(null);

  // 드래그 중 연결 없이 클릭 완료(click)하면 취소
  // mouseup capture 대신 click 사용: handlePortMouseUp이 먼저 연결 처리 후 click이 발생
  useEffectC(() => {
    if (!draftEdge) return;
    const cancel = () => setDraftEdge(null);
    document.addEventListener('click', cancel, true);
    return () => document.removeEventListener('click', cancel, true);
  }, [!!draftEdge]);

  const handlePortMouseDown = (nodeId, port, idx, e) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;
    const start = getTypedPortPos(node, "out", idx);
    setDraftEdge({
      fromNodeId: nodeId,
      fromIdx: idx,
      fromType: port.type,
      sx: start.x,
      sy: start.y,
      mx: start.x,
      my: start.y,
    });
    // track in stage-local coords
    const stage = stageInnerRef.current;
    const cleanup = () => {
      setDraftEdge(null);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", cleanup);
    };
    const move = (ev) => {
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const mx = (ev.clientX - rect.left) / zoom;
      const my = (ev.clientY - rect.top) / zoom;
      setDraftEdge((d) => d ? { ...d, mx, my } : d);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", cleanup);
  };

  const handlePortMouseUp = (nodeId, side, port, idx, e) => {
    if (!draftEdge) return;
    if (side !== "in") { setDraftEdge(null); return; }
    if (draftEdge.fromNodeId === nodeId) { setDraftEdge(null); return; }
    if (draftEdge.fromType !== port.type) { setDraftEdge(null); return; }
    onConnect && onConnect({
      from: draftEdge.fromNodeId, fromIdx: draftEdge.fromIdx,
      to: nodeId, toIdx: idx, toKey: port.key, type: port.type,
    });
    setDraftEdge(null);
  };

  const [spaceDown, setSpaceDown] = useStateC(false);
  const [isPanning, setIsPanning] = useStateC(false);
  useEffectC(() => {
    const dn = (e) => { if (e.code === "Space" && e.target === document.body) { e.preventDefault(); setSpaceDown(true); } };
    const up = (e) => { if (e.code === "Space") setSpaceDown(false); };
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); };
  }, []);

  const handleCanvasMouseDown = (e) => {
    const onEmpty = e.target.classList.contains("canvas")
      || e.target.classList.contains("cv-stage")
      || e.target.tagName === "svg"
      || e.target.classList?.contains?.("edges");
    const wantPan = e.button === 1 || spaceDown || (e.button === 0 && onEmpty);
    if (!wantPan) return;
    e.preventDefault();
    if (e.button === 0 && onEmpty && !spaceDown) onClearSelection();
    setIsPanning(true);
    const sx = e.clientX, sy = e.clientY;
    const px = pan.x, py = pan.y;
    const move = (ev) => setPan({ x: px + (ev.clientX - sx), y: py + (ev.clientY - sy) });
    const up = () => {
      setIsPanning(false);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  // wheel-zoom + trackpad two-finger pan
  const handleWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const next = Math.max(0.25, Math.min(2.5, zoom - e.deltaY * 0.002));
      setZoom(next);
    } else {
      // trackpad pan
      setPan({ x: pan.x - e.deltaX, y: pan.y - e.deltaY });
    }
  };

  const fit = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      className={`canvas ${gridCls}`}
      style={{ cursor: isPanning ? "grabbing" : spaceDown ? "grab" : "default" }}
      onMouseDown={handleCanvasMouseDown}
      onWheel={handleWheel}
      onContextMenu={(e) => {
        const onEmpty = e.target.classList.contains("canvas")
          || e.target.classList.contains("cv-stage")
          || e.target.tagName === "svg"
          || e.target.classList?.contains?.("edges");
        if (!onEmpty) return;
        e.preventDefault();
        const stage = stageInnerRef.current;
        const rect = stage.getBoundingClientRect();
        const x = (e.clientX - rect.left) / zoom - NODE_W / 2;
        const y = (e.clientY - rect.top) / zoom - 20;
        onCanvasContextMenu && onCanvasContextMenu({ screenX: e.clientX, screenY: e.clientY, stageX: x, stageY: y });
      }}
      onMouseUp={() => { setDraftEdge(null); }}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }}
      onDrop={(e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData("text/plain");
        if (!type || !onCreateNode) return;
        // 빈 캔버스일 때 stageInnerRef가 null → 캔버스 div 자체로 fallback
        const stage = stageInnerRef.current || e.currentTarget;
        const rect = stage.getBoundingClientRect();
        const x = (e.clientX - rect.left) / zoom - NODE_W / 2;
        const y = (e.clientY - rect.top) / zoom - 40;
        onCreateNode(type, { x, y });
      }}
    >
      {isEmpty ? (
        <div className="empty-state">
          <div className="empty-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <line x1="17.5" y1="14" x2="17.5" y2="20" strokeLinecap="round" />
              <line x1="14.5" y1="17" x2="20.5" y2="17" strokeLinecap="round" />
            </svg>
          </div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>파이프라인을 시작하세요</div>
          <div style={{ color: "var(--fg-mid)", fontSize: 12.5, marginBottom: 18 }}>
            왼쪽 팔레트에서 노드를 드래그하거나 아래 템플릿으로 빠르게 시작하세요.
          </div>
          <div className="flex gap-2" style={{ justifyContent: "center", flexWrap: "wrap" }}>
            <button className="btn btn-secondary" onClick={() => onAddTemplate("image")}>
              <I.Zap size={12} /><span>이미지 생성</span>
            </button>
            <button className="btn btn-secondary" onClick={() => onAddTemplate("video")}>
              <I.Film size={12} /><span>이미지→영상</span>
            </button>
            <button className="btn btn-secondary" onClick={() => onAddTemplate("full")}>
              <I.Link size={12} /><span>전체 파이프라인</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={stageInnerRef}
          className="cv-stage"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          <EdgesLayer edges={edges} nodes={nodes} edgeMode={edgeMode} density={density} runState={runState} runCursor={runCursor} isCollapsed={isCollapsed} selectedEdgeKey={selectedEdgeKey} onEdgeClick={onEdgeClick} />
          {draftEdge && (
            <svg className="edges" width="10000" height="10000" style={{ overflow: "visible", pointerEvents: "none" }}>
              <path
                d={edgePath(draftEdge.sx, draftEdge.sy, draftEdge.mx, draftEdge.my, edgeMode)}
                className="edge-path draft"
                style={{ stroke: PORT_TYPES[draftEdge.fromType]?.color }}
              />
            </svg>
          )}
          {nodes.map((n) => (
            <NodeCard
              key={n.id}
              node={n}
              allNodes={nodes}
              selected={selectedId === n.id}
              density={density}
              onSelect={onSelect}
              onDoubleClick={onNodeDoubleClick}
              collapsed={isCollapsed(n.id)}
              onToggleCollapse={onToggleCollapse}
              onDragStart={handleDragStart}
              onContextMenu={onContextMenu}
              onPortMouseDown={handlePortMouseDown}
              onPortMouseUp={handlePortMouseUp}
              draftEdge={draftEdge}
              renderOrder={renderOrder}
            />
          ))}
        </div>
      )}

      {!isEmpty && <MiniMap nodes={nodes} viewport={{ zoom, pan }} />}
      {!isEmpty && <ZoomControl zoom={zoom} setZoom={setZoom} fit={fit} />}
    </div>
  );
}

Object.assign(window, {
  Canvas, NodeCard, EdgesLayer, NODE_META, NODE_W, PORT_TYPES, edgePath, getPortPos, getTypedPortPos,
});
