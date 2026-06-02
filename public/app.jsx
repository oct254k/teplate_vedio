// app.jsx — Root state, run animation, tweaks, mode switching

const { useState: useStateA, useEffect: useEffectA, useRef: useRefA, useCallback } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accentTheme": "yellow-green",
  "cardDensity": "detail",
  "edgeMode": "bezier",
  "gridMode": "dot",
  "panelDensity": "comfy",
  "inspectorMode": "default",
  "showImageBody": true,
  "showVideoBody": true
}/*EDITMODE-END*/;

const IMAGE_NODE_TYPES = ["ImageGen", "ImageUpload", "StyleRef", "Preview"];
const VIDEO_NODE_TYPES = ["VideoUpload", "Img2Video", "VideoConcat"];

function makeInitialNodes() {
  return [
    {
      id: "n-intro", type: "IntroRenderer", label: "인트로 렌더러",
      position: { x: 60, y: 180 }, state: "idle", sources: [],
      config: {
        brandName: "대한제분그룹",
        productName: "스마트 HR",
        colorTheme: "#0099ff",
        duration: 6000,
      },
    },
    {
      id: "n-hero", type: "HeroRenderer", label: "히어로 렌더러",
      position: { x: 380, y: 180 }, state: "idle", sources: [],
      config: {
        headline: "사업의 시작부터 끝까지,\n공백없는 통합 데이터\n파이프라인 구축",
        subText: "에너지 사용자, 시공사, ESCO, 사업담당자를 잇는 유기적 협업 생태계",
        flowText: "사업 발주 → 입찰 → 계약 → 진행 → 상환 → 결산",
        colorTheme: "#0055cc",
        duration: 8000,
      },
    },
    {
      id: "n-mockup", type: "MockupRenderer", label: "목업 렌더러",
      position: { x: 700, y: 180 }, state: "idle", sources: [],
      config: {
        mockupType: "macbook",
        badge: "HR PC화면",
        headline: "모바일에서 PC까지\n언제 어디서든",
        textSequence: [
          { text: "PC 환경에 최적화된 기능으로", show: 0, hide: 3 },
          { text: "더 세밀하고 완성도 높은 업무", show: 4, hide: 7 },
        ],
      },
    },
    {
      id: "n-outro", type: "OutroRenderer", label: "아웃트로 렌더러",
      position: { x: 1020, y: 180 }, state: "idle", sources: [],
      config: {
        clientName: "대한제분그룹",
        partnerName: "GS ITM",
        duration: 5000,
      },
    },
  ];
}

function makeInitialEdges() {
  return [];
}

// ─────────────────────────────────────────
// PIPELINE HELPERS
// ─────────────────────────────────────────
const RENDER_TYPES = ['IntroRenderer', 'MockupRenderer', 'HeroRenderer', 'OutroRenderer'];

function topoSort(nodes, edges) {
  const ids = nodes.map(n => n.id);
  const inDeg = Object.fromEntries(ids.map(id => [id, 0]));
  const adj   = Object.fromEntries(ids.map(id => [id, []]));
  for (const e of edges) {
    if (adj[e.from] !== undefined && inDeg[e.to] !== undefined) {
      adj[e.from].push(e.to);
      inDeg[e.to]++;
    }
  }
  const queue  = ids.filter(id => inDeg[id] === 0);
  const sorted = [];
  while (queue.length) {
    const id = queue.shift();
    sorted.push(id);
    for (const to of adj[id]) {
      if (--inDeg[to] === 0) queue.push(to);
    }
  }
  // 사이클로 처리 안 된 노드는 원래 순서로 뒤에 추가
  const sortedSet = new Set(sorted);
  const result = [...sorted, ...ids.filter(id => !sortedSet.has(id))];
  return result.map(id => nodes.find(n => n.id === id)).filter(Boolean);
}

function buildPipelineFromNodes(nodes, edges) {
  return topoSort(nodes, edges)
    .filter(n => RENDER_TYPES.includes(n.type))
    .map(n => ({
      type: n.type,
      slots: n.config || {},
    }));
}

async function uploadFile(file) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body: fd });
  const data = await res.json();
  return data.path;
}
window.__uploadFile = uploadFile; // panels.jsx에서 접근용

function App() {
  const [t, setTweak] = React.useState(TWEAK_DEFAULTS);

  // mode switching
  const [mode, setMode] = useStateA("pipeline"); // pipeline | timeline | templates

  // modals
  const [showShare, setShowShare] = useStateA(false);
  const [showNewProject, setShowNewProject] = useStateA(false);
  const [showSaveTemplate, setShowSaveTemplate] = useStateA(false);
  const [toast, setToast] = useStateA(null); // { msg, action, actionLabel }
  const [showRenderComplete, setShowRenderComplete] = useStateA(false);
  const [topMenuOpen, setTopMenuOpen] = useStateA(false);

  // pipeline state
  const [fileName, setFileName] = useStateA("스마트 HR — 시나리오 01");
  const [nodes, setNodes] = useStateA(makeInitialNodes);
  const [edges, setEdges] = useStateA(makeInitialEdges);
  const [selectedId, setSelectedId] = useStateA("n-imggen");
  const [selectedEdgeKey, setSelectedEdgeKey] = useStateA(null);
  const [isEmpty, setIsEmpty] = useStateA(false);
  const [hoverConcat, setHoverConcat] = useStateA(false);
  const [collapsedNodes, setCollapsedNodes] = useStateA(() => new Set());

  const isCollapsed = (id) => {
    if (collapsedNodes.has(id)) return true;
    const node = nodes.find((n) => n.id === id);
    if (!node) return false;
    if (!t.showImageBody && IMAGE_NODE_TYPES.includes(node.type)) return true;
    if (!t.showVideoBody && VIDEO_NODE_TYPES.includes(node.type)) return true;
    return false;
  };

  const toggleCollapse = (id) => {
    setCollapsedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleNodeMove = (id, pos) => {
    setNodes((prev) => prev.map((n) => n.id === id ? { ...n, position: pos } : n));
  };

  // create new edge when user drags from output port to input port
  const handleConnect = ({ from, to, toKey }) => {
    setEdges((prev) => {
      if (prev.some((e) => e.from === from && e.to === to)) return prev;
      return [...prev, { from, to }];
    });
    setNodes((prev) => prev.map((n) =>
      n.id === to && !(n.sources || []).includes(from)
        ? { ...n, sources: [...(n.sources || []), from] }
        : n
    ));
  };

  // node context menu
  const [ctxMenu, setCtxMenu] = useStateA(null);
  const [canvasMenu, setCanvasMenu] = useStateA(null);
  const handleNodeContextMenu = (id, e) => {
    setSelectedId(id);
    setCtxMenu({ x: e.clientX, y: e.clientY, nodeId: id });
  };
  const handleCanvasContextMenu = ({ screenX, screenY, stageX, stageY }) => {
    setCanvasMenu({ x: screenX, y: screenY, stageX, stageY });
  };
  useEffectA(() => {
    if (!ctxMenu && !canvasMenu) return;
    const close = () => { setCtxMenu(null); setCanvasMenu(null); };
    setTimeout(() => window.addEventListener("click", close), 0);
    return () => window.removeEventListener("click", close);
  }, [ctxMenu, canvasMenu]);

  const duplicateNode = (id) => {
    const n = nodes.find((x) => x.id === id);
    if (!n) return;
    const newId = `${n.id}-copy-${Date.now()}`;
    setNodes((prev) => [...prev, {
      ...n, id: newId,
      position: { x: n.position.x + 40, y: n.position.y + 40 },
      sources: [],
      label: (n.label || n.type) + " 사본",
    }]);
    setSelectedId(newId);
  };
  const deleteNode = (id) => {
    setNodes((prev) => prev.filter((n) => n.id !== id).map((n) => ({
      ...n,
      sources: (n.sources || []).filter((s) => s !== id),
    })));
    setEdges((prev) => prev.filter((e) => e.from !== id && e.to !== id));
    if (selectedId === id) setSelectedId(null);
  };
  const disconnectNode = (id) => {
    setEdges((prev) => prev.filter((e) => e.from !== id && e.to !== id));
    setNodes((prev) => prev.map((n) =>
      n.id === id ? { ...n, sources: [] }
      : { ...n, sources: (n.sources || []).filter((s) => s !== id) }
    ));
  };

  // create a new node by drop
  const handleCreateNode = (type, pos) => {
    const id = `n-${type.toLowerCase()}-${Date.now().toString(36).slice(-4)}`;
    setNodes((prev) => [...prev, {
      id, type, label: type, position: pos, state: "idle", sources: [], config: {},
    }]);
    setSelectedId(id);
    setIsEmpty(false);
    window.__addNode = handleCreateNode; // 데모용 전역 노출
  };
  window.__addNode = handleCreateNode;

  // run state
  const [runState, setRunState] = useStateA("idle");
  const [runCursor, setRunCursor] = useStateA(-1);
  const runTimerRef = useRefA(null);

  // zoom / pan
  const [zoom, setZoom] = useStateA(0.62);
  const [pan, setPan] = useStateA({ x: 16, y: 16 });

  // accent theme
  useEffectA(() => {
    document.body.classList.remove("theme-yellow-green", "theme-cyan", "theme-magenta");
    document.body.classList.add(`theme-${t.accentTheme}`);
  }, [t.accentTheme]);

  const selected = nodes.find((n) => n.id === selectedId);
  const selectedEdge = edges.find(e => `${e.from}__${e.to}` === selectedEdgeKey) || null;

  // 엣지 연결/해제 시 자동 재계산 — 렌더러 노드 실행 순서 뱃지용
  const renderOrder = React.useMemo(() => {
    const sorted = topoSort(nodes, edges);
    const order = {};
    let seq = 1;
    sorted.filter(n => RENDER_TYPES.includes(n.type)).forEach(n => { order[n.id] = seq++; });
    return order;
  }, [nodes, edges]);

  const RUN_ORDER = ["n-intro", "n-hero", "n-mockup", "n-outro"];

  // 파이프라인 실행 후 /api/render 호출
  const [renderResult, setRenderResult] = useStateA(null); // { segments, outputPath, pipeline }

  async function callRenderAPI(nodes, edges) {
    const pipeline = buildPipelineFromNodes(nodes, edges);
    if (!pipeline.length) return;

    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pipeline }),
      });
      const data = await res.json();
      if (data.outputPath) {
        setRenderResult({ segments: data.segments, outputPath: data.outputPath, pipeline });
        setShowRenderComplete(true);
        setTimeout(() => {
          setShowRenderComplete(false);
          setMode("timeline");
        }, 1500);
      } else {
        setToast({ msg: data.error || '렌더링 실패', type: 'error' });
      }
    } catch (e) {
      setToast({ msg: '서버 연결 실패', type: 'error' });
    }
  }

  const startRun = useCallback(() => {
    setNodes((prev) => prev.map((n) => ({ ...n, state: "idle", _progress: 0, _timer: "0.0s" })));
    setRunCursor(0);
    setRunState("running");
  }, []);

  const stopRun = useCallback(() => {
    setRunState("idle");
    if (runTimerRef.current) clearInterval(runTimerRef.current);
  }, []);

  // run animation
  useEffectA(() => {
    if (runState !== "running") return;
    let idx = 0;
    let progress = 0;
    let lastNodeStart = Date.now();
    const tick = setInterval(() => {
      progress += 3 + Math.random() * 4;
      const elapsed = ((Date.now() - lastNodeStart) / 1000).toFixed(1);
      const nodeId = RUN_ORDER[idx];
      if (progress >= 100) {
        progress = 0;
        setNodes((prev) => prev.map((n) =>
          n.id === nodeId ? { ...n, state: "done", _progress: 100, _timer: `${elapsed}s` } : n
        ));
        idx += 1;
        lastNodeStart = Date.now();
        if (idx >= RUN_ORDER.length) {
          clearInterval(tick);
          setRunState("done");
          // 실행 완료 후 render API 호출 — 완료 시 오버레이 표시 후 자동 전환
          setNodes((currentNodes) => {
            setEdges((currentEdges) => {
              callRenderAPI(currentNodes, currentEdges);
              return currentEdges;
            });
            return currentNodes;
          });
          return;
        }
        setRunCursor(idx);
      } else {
        setNodes((prev) => prev.map((n) =>
          n.id === nodeId ? { ...n, state: "running", _progress: progress, _timer: `${elapsed}s` } : n
        ));
      }
    }, 80);
    runTimerRef.current = tick;
    return () => clearInterval(tick);
  }, [runState]);

  // —————— interactions ——————
  const handleSelect = (id) => { setSelectedId(id); setSelectedEdgeKey(null); };
  const handleClearSelection = () => { setSelectedId(null); setSelectedEdgeKey(null); };
  const handleFocusNode = (id) => { setSelectedId(id); setSelectedEdgeKey(null); };
  const handleConfigChange = (id, key, val) =>
    setNodes(prev => prev.map(n => n.id === id ? { ...n, config: { ...n.config, [key]: val } } : n));

  const handleEdgeClick = (key) => { setSelectedEdgeKey(key); setSelectedId(null); };
  const handleEdgeTransitionChange = (key, field, val) =>
    setEdges(prev => prev.map(e =>
      `${e.from}__${e.to}` === key ? { ...e, transition: { ...(e.transition || {}), [field]: val } } : e
    ));
  window.__configChange = handleConfigChange;
  window.__getNodes = () => nodes;

  const handleAddTemplate = () => {
    setNodes(makeInitialNodes());
    setEdges(makeInitialEdges());
    setIsEmpty(false);
  };

  const handleClearCanvas = () => {
    setNodes([]); setEdges([]); setIsEmpty(true); setSelectedId(null);
  };

  // VideoConcat double-click → timeline
  const handleNodeDoubleClick = (id) => {
    const n = nodes.find((x) => x.id === id);
    if (n?.type === "VideoConcat") {
      setMode("timeline");
    }
  };

  // template gallery → apply template
  const handleApplyTemplate = (tpl) => {
    setMode("pipeline");
    setFileName(tpl.name);
    setToast({
      msg: `"${tpl.name}" 템플릿이 적용되었습니다`,
      onClose: () => setToast(null),
    });
  };

  const handleSaveTemplate = (data) => {
    setShowSaveTemplate(false);
    setToast({
      msg: `"${data.name}" 템플릿이 저장됐습니다`,
      action: () => { setMode("templates"); setToast(null); },
      actionLabel: "갤러리에서 보기",
    });
  };

  // auto-dismiss toast
  useEffectA(() => {
    if (!toast) return;
    const tm = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(tm);
  }, [toast]);

  const currentRunningNode = nodes.find((n) => n.state === "running");
  const progressCount = nodes.filter((n) => n.state === "done").length;
  const hasError = nodes.some((n) => n.state === "error");
  const isRunning = runState === "running";
  const statusState = (hasError && !isRunning) ? "error" : runState;

  const densityVar = t.panelDensity === "compact"
    ? { "--pad-row": "7px", "--pad-sect": "10px", "--row-gap": "6px" }
    : { "--pad-row": "10px", "--pad-sect": "14px", "--row-gap": "8px" };

  // ─────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────
  const modalsAndChrome = (
    <>
      {showShare && <ShareModal onClose={() => setShowShare(false)} />}
      {showNewProject && (
        <NewProjectModal
          onClose={() => setShowNewProject(false)}
          onStartBlank={() => { setShowNewProject(false); handleClearCanvas(); setMode("pipeline"); }}
          onStartTemplate={() => { setShowNewProject(false); setMode("templates"); }}
        />
      )}
      {showSaveTemplate && (
        <SaveTemplateModal
          onClose={() => setShowSaveTemplate(false)}
          onSave={handleSaveTemplate}
        />
      )}
      {toast && (
        <Toast
          msg={toast.msg}
          onAction={toast.action}
          actionLabel={toast.actionLabel}
          onClose={() => setToast(null)}
        />
      )}
      {showRenderComplete && (
        <div style={{
          position: "fixed", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(0,0,0,0.55)", zIndex: 600,
          animation: "popIn 200ms ease",
        }}>
          <div style={{
            background: "var(--bg-elev)", border: "1px solid var(--bd)",
            borderRadius: "var(--r-lg)", padding: "32px 56px",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 12,
            boxShadow: "var(--shadow-pop)",
          }}>
            <span style={{ fontSize: 36, color: "var(--out)" }}>✓</span>
            <span style={{ fontSize: 15, fontWeight: 600 }}>렌더 완료</span>
            <span style={{ fontSize: 12, color: "var(--fg-muted)" }}>타임라인으로 이동 중…</span>
          </div>
        </div>
      )}
      {ctxMenu && (
        <NodeContextMenu
          x={ctxMenu.x} y={ctxMenu.y}
          onDuplicate={() => duplicateNode(ctxMenu.nodeId)}
          onDelete={() => deleteNode(ctxMenu.nodeId)}
          onDisconnect={() => disconnectNode(ctxMenu.nodeId)}
          onCollapse={() => toggleCollapse(ctxMenu.nodeId)}
          onClose={() => setCtxMenu(null)}
        />
      )}
      {canvasMenu && (
        <CanvasContextMenu
          x={canvasMenu.x} y={canvasMenu.y}
          onCreate={(type) => {
            handleCreateNode(type, { x: canvasMenu.stageX, y: canvasMenu.stageY });
            setCanvasMenu(null);
          }}
          onClose={() => setCanvasMenu(null)}
        />
      )}
      {/* ModeTweaks removed — tweaks-panel is dev-only */}
    </>
  );

  let content;
  if (mode === "template-studio") {
    content = <TemplateStudio onClose={() => setMode("pipeline")} />;
  } else if (mode === "templates") {
    content = (
      <TemplatesGallery
        onClose={() => setMode("pipeline")}
        onApply={handleApplyTemplate}
      />
    );
  } else if (mode === "timeline") {
    content = (
      <TimelineMode
        onBack={() => setMode("pipeline")}
        onExport={() => setShowShare(true)}
        renderResult={renderResult}
      />
    );
  } else if (mode === "library") {
    content = (
      <ComponentLibrary onClose={() => setMode("pipeline")} />
    );
  } else {
    content = (
      <div className="app" style={densityVar}>
        <TopBar
          fileName={fileName}
          setFileName={setFileName}
          isRunning={isRunning}
          hasError={hasError && !isRunning}
          onRun={startRun}
          onStop={stopRun}
          onShare={() => setShowShare(true)}
          onChat={() => alert("팀채팅 — 데모용 알림")}
          extraActions={
            <>
              <button className="btn btn-ghost" onClick={() => setMode("timeline")}>
                <I.Film size={13} />
                <span>타임라인</span>
              </button>
              <div style={{ position: "relative" }}>
                <button className="btn btn-ghost btn-icon" onClick={() => setTopMenuOpen(!topMenuOpen)}>
                  <I.Drag size={14} />
                </button>
                {topMenuOpen && (
                  <div
                    style={{
                      position: "absolute",
                      top: "calc(100% + 4px)", right: 0,
                      background: "var(--bg-elev)",
                      border: "1px solid var(--bd)",
                      borderRadius: "var(--r-md)",
                      boxShadow: "var(--shadow-pop)",
                      minWidth: 200,
                      overflow: "hidden",
                      zIndex: 50,
                    }}
                    onMouseLeave={() => setTopMenuOpen(false)}
                  >
                    <MenuItem onClick={() => { setTopMenuOpen(false); setShowNewProject(true); }}>
                      <I.Plus size={12} /> 새 프로젝트
                    </MenuItem>
                    <MenuItem onClick={() => { setTopMenuOpen(false); setMode("templates"); }}>
                      <I.Grid size={12} /> 템플릿 갤러리
                    </MenuItem>
                    <MenuItem onClick={() => { setTopMenuOpen(false); setShowSaveTemplate(true); }}>
                      <I.Download size={12} /> 템플릿으로 저장
                    </MenuItem>
                    <MenuItem onClick={() => { setTopMenuOpen(false); setMode("template-studio"); }}>
                      <I.Layers size={12} /> 템플릿 스튜디오
                    </MenuItem>
                  </div>
                )}
              </div>
            </>
          }
        />
        <Palette recent={["TextPrompt", "ImageGen", "Img2Video"]} onPaletteDragStart={() => {}} />
        <Canvas
          nodes={nodes}
          edges={edges}
          selectedId={selectedId}
          onSelect={handleSelect}
          onClearSelection={handleClearSelection}
          onNodeDoubleClick={handleNodeDoubleClick}
          zoom={zoom} setZoom={setZoom}
          pan={pan} setPan={setPan}
          edgeMode={t.edgeMode}
          density={t.cardDensity}
          gridMode={t.gridMode}
          runState={runState}
          runCursor={runCursor}
          isEmpty={isEmpty}
          onAddTemplate={handleAddTemplate}
          isCollapsed={isCollapsed}
          onToggleCollapse={toggleCollapse}
          onNodeMove={handleNodeMove}
          onConnect={handleConnect}
          onContextMenu={handleNodeContextMenu}
          onCreateNode={handleCreateNode}
          onCanvasContextMenu={handleCanvasContextMenu}
          renderOrder={renderOrder}
          selectedEdgeKey={selectedEdgeKey}
          onEdgeClick={handleEdgeClick}
        />
        {t.inspectorMode === "slot-fill" ? (
          <SlotInspector onPrev={() => {}} onNext={() => {}} />
        ) : (
          <Inspector
            key={selected?.id}
            node={selected}
            allNodes={nodes}
            onFocus={handleFocusNode}
            onConfigChange={handleConfigChange}
            selectedEdge={selectedEdge}
            onEdgeTransitionChange={handleEdgeTransitionChange}
          />
        )}
        <StatusBar
          selectedCount={selectedId ? 1 : 0}
          state={statusState}
          currentNodeName={currentRunningNode?.label || null}
          progress={progressCount}
          total={nodes.length || 5}
        />
      </div>
    );
  }

  return (
    <>
      <AppShell
        projectName={fileName}
        mode={mode}
        setMode={setMode}
        onNewProject={() => setShowNewProject(true)}
      >
        {content}
      </AppShell>
      {modalsAndChrome}
    </>
  );
}

function MenuItem({ onClick, children }) {
  return (
    <div
      onClick={onClick}
      style={{
        padding: "8px 12px",
        fontSize: 12,
        display: "flex", alignItems: "center", gap: 8,
        cursor: "default",
        borderBottom: "1px solid var(--bd-soft)",
      }}
      onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-card-hover)"}
      onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
    >
      {children}
    </div>
  );
}

function CanvasContextMenu({ x, y, onCreate, onClose }) {
  const [submenu, setSubmenu] = useStateA(false);
  const left = Math.min(x, window.innerWidth - 240);
  const top  = Math.min(y, window.innerHeight - 380);
  return (
    <div className="node-ctx" style={{ left, top, minWidth: 220 }} onClick={(e) => e.stopPropagation()}>
      <div
        className="node-ctx-item"
        style={{ position: "relative" }}
        onMouseEnter={() => setSubmenu(true)}
        onMouseLeave={() => setSubmenu(false)}
      >
        <span className="icn"><I.Plus size={12} /></span>
        <span>노드 추가</span>
        <span className="shortcut" style={{ display: "inline-flex", alignItems: "center" }}><I.Chevron size={10} /></span>
        {submenu && (
          <div className="node-ctx" style={{ position: "absolute", left: "calc(100% + 4px)", top: -4, minWidth: 200, maxHeight: 400, overflowY: "auto" }}>
            {PALETTE_GROUPS.map((g) => (
              <React.Fragment key={g.id}>
                <div style={{ padding: "6px 10px", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--fg-dim)" }}>{g.title}</div>
                {g.nodes.map((n) => {
                  const Ic = I[n.icon];
                  return (
                    <div key={n.type} className="node-ctx-item" onClick={() => onCreate(n.type)}>
                      <span className="icn" style={{ color: g.color }}><Ic size={12} /></span>
                      <span>{n.type}</span>
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
      <div className="node-ctx-sep"></div>
      <div className="node-ctx-item">
        <span className="icn"><I.Copy size={12} /></span>
        <span>붙여넣기</span>
        <span className="shortcut">⌘V</span>
      </div>
      <div className="node-ctx-item">
        <span className="icn"><I.Grid size={12} /></span>
        <span>전체 선택</span>
        <span className="shortcut">⌘A</span>
      </div>
      <div className="node-ctx-sep"></div>
      <div className="node-ctx-item">
        <span className="icn"><I.Grid size={12} /></span>
        <span>화면에 맞춤</span>
        <span className="shortcut">⇧⎘0</span>
      </div>
      <div className="node-ctx-item">
        <span className="icn"><I.Plus size={12} /></span>
        <span>실행 취소</span>
        <span className="shortcut">⌘Z</span>
      </div>
    </div>
  );
}

function NodeContextMenu({ x, y, onDuplicate, onDelete, onDisconnect, onCollapse, onClose }) {
  const left = Math.min(x, window.innerWidth - 200);
  const top  = Math.min(y, window.innerHeight - 240);
  return (
    <div className="node-ctx" style={{ left, top }} onClick={(e) => e.stopPropagation()}>
      <div className="node-ctx-item" onClick={() => { onDuplicate(); onClose(); }}>
        <span className="icn"><I.Copy size={12} /></span>
        <span>노드 복제</span>
        <span className="shortcut">⌘D</span>
      </div>
      <div className="node-ctx-item" onClick={() => { onCollapse(); onClose(); }}>
        <span className="icn"><I.Chevron size={11} /></span>
        <span>접기 / 펼치기</span>
      </div>
      <div className="node-ctx-item" onClick={() => { onDisconnect(); onClose(); }}>
        <span className="icn"><I.Link size={12} /></span>
        <span>연결 해제</span>
      </div>
      <div className="node-ctx-sep"></div>
      <div className="node-ctx-item">
        <span className="icn"><I.Folder size={12} /></span>
        <span>그룹으로 묶기</span>
      </div>
      <div className="node-ctx-item">
        <span className="icn"><I.Download size={12} /></span>
        <span>설정 내보내기</span>
      </div>
      <div className="node-ctx-sep"></div>
      <div className="node-ctx-item danger" onClick={() => { onDelete(); onClose(); }}>
        <span className="icn"><I.X size={12} /></span>
        <span>삭제</span>
        <span className="shortcut">Del</span>
      </div>
    </div>
  );
}

function ModeTweaks({ t, setTweak, mode, setMode, onNewProject, onSaveTemplate, startRun, handleClearCanvas, handleAddTemplate }) {
  return (
    <TweaksPanel>
      <TweakSection label="화면 모드" />
      <TweakRadio
        value={mode}
        options={[
          { value: "pipeline", label: "파이프라인" },
          { value: "timeline", label: "타임라인" },
          { value: "templates", label: "갤러리" },
          { value: "library", label: "시스템" },
        ]}
        onChange={(v) => setMode(v)}
      />

      <TweakSection label="모달 / 패널 미리보기" />
      <TweakButton label="새 프로젝트 모달" onClick={onNewProject} />
      <TweakButton label="템플릿으로 저장 모달" onClick={onSaveTemplate} />
      {mode === "pipeline" && (
        <TweakRadio
          label="인스펙터"
          value={t.inspectorMode}
          options={[
            { value: "default", label: "기본" },
            { value: "slot-fill", label: "슬롯 채우기" },
          ]}
          onChange={(v) => setTweak("inspectorMode", v)}
        />
      )}

      <TweakSection label="강조색 테마" />
      <TweakRadio
        value={t.accentTheme}
        options={[
          { value: "yellow-green", label: "옐로-그린" },
          { value: "cyan", label: "시안" },
          { value: "magenta", label: "마젠타" },
        ]}
        onChange={(v) => setTweak("accentTheme", v)}
      />

      {mode === "pipeline" && (
        <>
          <TweakSection label="노드 본문 표시" />
          <TweakToggle
            label="이미지 노드 보기"
            value={t.showImageBody}
            onChange={(v) => setTweak("showImageBody", v)}
          />
          <TweakToggle
            label="영상 노드 보기"
            value={t.showVideoBody}
            onChange={(v) => setTweak("showVideoBody", v)}
          />

          <TweakSection label="노드 카드" />
          <TweakRadio
            label="밀도"
            value={t.cardDensity}
            options={[
              { value: "compact", label: "컴팩트" },
              { value: "detail", label: "디테일" },
              { value: "minimal", label: "미니멀" },
            ]}
            onChange={(v) => setTweak("cardDensity", v)}
          />
          <TweakSection label="엣지" />
          <TweakRadio
            label="라우팅"
            value={t.edgeMode}
            options={[
              { value: "bezier", label: "베지어" },
              { value: "orthogonal", label: "직각" },
              { value: "straight", label: "직선" },
            ]}
            onChange={(v) => setTweak("edgeMode", v)}
          />
          <TweakSection label="캔버스 그리드" />
          <TweakRadio
            value={t.gridMode}
            options={[
              { value: "dot", label: "도트" },
              { value: "line", label: "선" },
              { value: "none", label: "없음" },
            ]}
            onChange={(v) => setTweak("gridMode", v)}
          />
          <TweakSection label="패널 밀도" />
          <TweakRadio
            value={t.panelDensity}
            options={[
              { value: "compact", label: "조밀" },
              { value: "comfy", label: "여유" },
            ]}
            onChange={(v) => setTweak("panelDensity", v)}
          />
          {startRun && (
            <>
              <TweakSection label="데모" />
              <TweakButton label="실행 애니메이션 재생" onClick={startRun} />
              <TweakButton label="빈 캔버스로 초기화" onClick={handleClearCanvas} />
              <TweakButton label="파이프라인 복원" onClick={handleAddTemplate} />
            </>
          )}
        </>
      )}
    </TweaksPanel>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
