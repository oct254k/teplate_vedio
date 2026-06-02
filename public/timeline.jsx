// timeline.jsx — Timeline editing mode (scene list / preview / track / popover)

const { useState: useStateT, useEffect: useEffectT, useRef: useRefT } = React;

const TIMELINE_SCENES = [
  { id: "sc1", label: "신 01", sourceType: "internal", duration: 5.0, originalDuration: 5.0, trimStart: 0, trimEnd: 5.0, speed: 1.0, transition: "fade", transitionLength: 0.5 },
  { id: "sc2", label: "신 02", sourceType: "internal", duration: 5.0, originalDuration: 10.0, trimStart: 2.0, trimEnd: 7.0, speed: 1.0, transition: "dissolve", transitionLength: 0.5 },
  { id: "sc3", label: "신 03", sourceType: "external", duration: 8.0, originalDuration: 12.0, trimStart: 1.0, trimEnd: 9.0, speed: 1.0, transition: "fade", transitionLength: 0.5 },
  { id: "sc4", label: "신 04", sourceType: "internal", duration: 4.0, originalDuration: 4.0, trimStart: 0, trimEnd: 4.0, speed: 1.25, transition: "cut", transitionLength: 0.5 },
];

// segments 배열 → 타임라인 씬 배열로 변환
function segmentsToScenes(segments) {
  return segments.map((seg, i) => {
    const filename = seg.split('/').pop();          // "20260521_171242_아웃트로_001.mp4"
    const parts    = filename.replace('.mp4', '').split('_');
    const label    = parts[2] || `신 ${String(i + 1).padStart(2, '0')}`;
    return {
      id: `seg-${i}`,
      label: `${String(i + 1).padStart(2, '0')} — ${label}`,
      videoSrc: `/${seg}`,
      sourceType: 'internal',
      duration: 0,          // onLoadedMetadata로 채워짐
      originalDuration: 0,
      trimStart: 0,
      trimEnd: 0,
      speed: 1.0,
      transition: i === segments.length - 1 ? 'cut' : 'fade',
      transitionLength: 0.5,
    };
  });
}

function fmtTime(s) {
  const min = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s % 1) * 10);
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${ms}`;
}

function fmtTimeShort(s) {
  const min = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

const SOURCE_LABEL = { internal: "내부생성", external: "외부영상" };
const TRANS_LABEL = { cut: "Cut", fade: "Fade", dissolve: "Diss.", wipe: "Wipe" };

/* ─────────────────────────────────────────────
   TIMELINE TOPBAR
   ───────────────────────────────────────────── */
function TimelineTopbar({ onBack, onExport, editLabel }) {
  return (
    <div className="topbar tl-topbar">
      <div className="tb">
        <button className="tl-back" onClick={onBack}>
          <I.Chevron size={14} style={{ transform: "rotate(180deg)" }} />
          <span>파이프라인</span>
        </button>
        <div className="tb-divider"></div>
        <div className="tl-edit-label">
          <span className="accent">●</span>
          <span><strong>{editLabel}</strong> 편집 중</span>
        </div>
        <div className="tb-save-status">
          <span className="dot" style={{ background: "var(--out)" }}></span>
          <span>자동 저장됨</span>
        </div>
        <div className="tb-spacer"></div>
        <div className="tb-actions">
          <button className="btn btn-ghost">
            <I.Settings size={13} />
            <span>설정</span>
          </button>
          <button className="btn btn-primary" onClick={onExport}>
            <I.Download size={12} />
            <span>내보내기</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SCENE LIST
   ───────────────────────────────────────────── */
function ScenesList({ scenes, selectedId, onSelect, onAddInternal, onAddExternal, onEditScene }) {
  const [addOpen, setAddOpen] = useStateT(false);
  return (
    <div className="tl-scenes">
      <div className="tls-head">
        <h3>신 목록</h3>
        <span className="muted" style={{ fontSize: 11 }}>{scenes.length}개</span>
      </div>
      <div className="tls-list">
        {scenes.map((sc, idx) => (
          <div
            key={sc.id}
            className={`tls-card ${selectedId === sc.id ? "selected" : ""}`}
            onClick={() => onSelect(sc.id)}
          >
            <div className="tls-thumb">
              <span className="num">#{String(idx + 1).padStart(2, "0")}</span>
              <SceneThumb sceneId={sc.id} sourceType={sc.sourceType} videoSrc={sc.videoSrc} />
              <span className="dur">{sc.duration.toFixed(1)}s</span>
            </div>
            <div className="tls-meta">
              <span className={`dot ${sc.sourceType}`}></span>
              <span>{SOURCE_LABEL[sc.sourceType]}</span>
              <button
                className="tls-edit-btn"
                title="씬 설정 열기"
                onClick={(e) => { e.stopPropagation(); onEditScene(sc, e); }}
              >
                <I.Settings size={10} />
              </button>
            </div>
          </div>
        ))}
        <div style={{ position: "relative", margin: "4px 10px 10px" }}>
          <button
            className="tls-add"
            style={{ margin: 0, width: "100%" }}
            onClick={() => setAddOpen(!addOpen)}
          >
            <I.Plus size={13} />
            <span>신 추가</span>
          </button>
          {addOpen && (
            <div style={{
              position: "absolute",
              bottom: "calc(100% + 6px)", left: 0, right: 0,
              background: "var(--bg-elev)",
              border: "1px solid var(--bd)",
              borderRadius: "var(--r-sm)",
              boxShadow: "var(--shadow-pop)",
              overflow: "hidden",
              zIndex: 10,
            }}>
              <div
                onClick={() => { setAddOpen(false); onAddInternal(); }}
                style={{ padding: "8px 12px", fontSize: 12, cursor: "default", display: "flex", alignItems: "center", gap: 8 }}
              >
                <I.Sparkles size={12} />
                <span>내부에서 가져오기</span>
              </div>
              <div
                onClick={() => { setAddOpen(false); onAddExternal(); }}
                style={{ padding: "8px 12px", fontSize: 12, cursor: "default", display: "flex", alignItems: "center", gap: 8, borderTop: "1px solid var(--bd-soft)" }}
              >
                <I.Video size={12} />
                <span>외부 영상 업로드</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* visual scene thumbnail — 실제 videoSrc 있으면 첫 프레임 캡처, 없으면 그라디언트 */
function SceneThumb({ sceneId, sourceType, videoSrc }) {
  const canvasRef = useRefT(null);

  useEffectT(() => {
    if (!videoSrc || !canvasRef.current) return;
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.src = videoSrc;
    vid.currentTime = 0.1;
    vid.onloadeddata = () => {
      const c = canvasRef.current;
      if (!c) return;
      c.width  = vid.videoWidth  || 320;
      c.height = vid.videoHeight || 180;
      c.getContext('2d').drawImage(vid, 0, 0, c.width, c.height);
    };
  }, [videoSrc]);

  if (videoSrc) {
    return (
      <canvas ref={canvasRef} style={{
        position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
        background: '#111',
      }} />
    );
  }

  const hashGradients = {
    sc1: "linear-gradient(135deg, #2d1b3a, #5b9dff22)",
    sc2: "linear-gradient(135deg, #1b2a3a, #b274ff33)",
    sc3: "linear-gradient(135deg, #3a2a1b, #5b9dff22)",
    sc4: "linear-gradient(135deg, #1b3a2a, #b274ff22)",
    sc5: "linear-gradient(135deg, #3a1b2a, #5ddc9e22)",
  };
  return (
    <div style={{
      position: "absolute", inset: 0,
      background: hashGradients[sceneId] || "linear-gradient(135deg, #2a2a35, #1a1a22)",
    }}>
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(circle at 30% 40%, rgba(255,255,255,0.08), transparent 60%)",
      }}></div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   PREVIEW PANEL
   ───────────────────────────────────────────── */
const SPEED_PRESETS = [0.25, 0.5, 1.0, 1.5, 2.0];
const ZONE_COLOR = (s) => s < 1 ? 'rgba(91,157,255,0.45)' : s > 1 ? 'rgba(255,107,107,0.45)' : null;

function PreviewPanel({ scene, playing, setPlaying, playhead, setPlayhead }) {
  const videoRef = useRefT(null);
  const scrubRef = useRefT(null);
  const playingRef = useRefT(playing);
  const rateRef = useRefT(1.0);
  const durRef = useRefT(1);

  const [rate, setRateState] = useStateT(1.0);
  const [speedZones, setSpeedZones] = useStateT([]); // [{start,end,speed}]
  const [sel, setSel] = useStateT(null);              // {start,end} 선택 구간
  const zonesRef = useRefT([]);

  useEffectT(() => { playingRef.current = playing; }, [playing]);
  useEffectT(() => { zonesRef.current = speedZones; }, [speedZones]);

  const setRate = (r) => {
    setRateState(r);
    rateRef.current = r;
    if (videoRef.current) videoRef.current.playbackRate = r;
  };

  // 선택 구간에 속도 적용 (speed=1이면 구간 제거)
  const applyZoneSpeed = (s) => {
    if (!sel) return;
    const lo = Math.min(sel.start, sel.end);
    const hi = Math.max(sel.start, sel.end);
    if (hi - lo < 0.05) return;
    setSpeedZones(prev => {
      const filtered = prev.filter(z => z.end <= lo || z.start >= hi);
      if (s === 1.0) return filtered;
      return [...filtered, { start: lo, end: hi, speed: s }].sort((a, b) => a.start - b.start);
    });
    setSel(null);
  };

  // playing → pause 동기화
  useEffectT(() => {
    const vid = videoRef.current;
    if (!vid || !scene?.videoSrc) return;
    if (!playing) vid.pause();
  }, [playing]);

  const handleCanPlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = rateRef.current;
    if (playingRef.current) vid.play().catch(() => {});
  };

  // onTimeUpdate: 구간별 동적 속도 적용
  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setPlayhead(vid.currentTime);
    const zone = zonesRef.current.find(z => vid.currentTime >= z.start && vid.currentTime < z.end);
    const target = zone ? zone.speed : rateRef.current;
    if (Math.abs(vid.playbackRate - target) > 0.01) vid.playbackRate = target;
  };

  const togglePlay = () => {
    const vid = videoRef.current;
    if (vid && scene?.videoSrc) {
      vid.playbackRate = rateRef.current;
      if (playing) { vid.pause(); }
      else { vid.currentTime = playhead; vid.play().catch(() => {}); }
    }
    setPlaying(!playing);
  };

  // 스크러버 드래그: 짧으면 seek, 길면 구간 선택
  const handleScrubDown = (e) => {
    e.preventDefault();
    const getT = (clientX) => {
      const el = scrubRef.current;
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      return Math.max(0, Math.min(durRef.current, ((clientX - r.left) / r.width) * durRef.current));
    };
    const startT = getT(e.clientX);
    setSel({ start: startT, end: startT });

    const onMove = (ev) => setSel({ start: startT, end: getT(ev.clientX) });
    const onUp = (ev) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const endT = getT(ev.clientX);
      const lo = Math.min(startT, endT), hi = Math.max(startT, endT);
      if (hi - lo < 0.08) {
        // 클릭: seek
        setSel(null);
        setPlayhead(startT);
        if (videoRef.current && scene?.videoSrc) videoRef.current.currentTime = startT;
      } else {
        setSel({ start: lo, end: hi });
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  if (!scene) {
    return (
      <div className="tl-preview">
        <div className="tlp-stage">
          <div className="tlp-empty">
            <div style={{ marginBottom: 8, opacity: 0.5 }}><I.Film size={32} /></div>
            <div>신을 선택하면 미리보기가 표시됩니다</div>
          </div>
        </div>
      </div>
    );
  }

  const dur = scene.duration || 1;
  durRef.current = dur;
  const trimW = scene.originalDuration > 0
    ? ((scene.trimEnd - scene.trimStart) / scene.originalDuration) * 100 : 100;
  const trimL = scene.originalDuration > 0
    ? (scene.trimStart / scene.originalDuration) * 100 : 0;
  const headL = trimL + (playhead / dur) * trimW;

  const selLo = sel ? Math.min(sel.start, sel.end) : 0;
  const selHi = sel ? Math.max(sel.start, sel.end) : 0;
  const selHasRange = sel && (selHi - selLo) >= 0.08;

  return (
    <div className="tl-preview">
      <div className="tlp-stage" style={{ position: 'relative', overflow: 'hidden' }}>
        {scene.videoSrc ? (
          <video
            ref={videoRef}
            src={scene.videoSrc}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
            onCanPlay={handleCanPlay}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => { setPlaying(false); setPlayhead(0); }}
            onClick={togglePlay}
          />
        ) : (
          <SceneThumb sceneId={scene.id} sourceType={scene.sourceType} />
        )}
        {!scene.videoSrc && (
          <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', color: 'rgba(255,255,255,0.85)' }}>
            <div style={{ fontSize: 22, fontWeight: 600, marginBottom: 6 }}>{scene.label}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.55)' }}>
              {SOURCE_LABEL[scene.sourceType]} · {dur.toFixed(1)}s
            </div>
          </div>
        )}
      </div>

      {/* 컨트롤 바 */}
      <div className="tlp-controls">
        <button className="tlp-play" onClick={togglePlay}>
          {playing ? <I.Stop size={12} /> : <I.Play size={11} />}
        </button>
        <span className="tlp-time">{fmtTime(playhead)} / {fmtTime(dur)}</span>
        <div ref={scrubRef} className="tlp-scrub" onMouseDown={handleScrubDown}>
          <div className="tlp-scrub-trim" style={{ left: `${trimL}%`, width: `${trimW}%` }} />
          {/* 속도 구간 표시 */}
          {speedZones.map((z, i) => (
            <div key={i} className="tlp-zone-band" style={{
              left: `${(z.start / dur) * 100}%`,
              width: `${((z.end - z.start) / dur) * 100}%`,
              background: ZONE_COLOR(z.speed),
            }} title={`${z.speed}x`} />
          ))}
          {/* 선택 구간 */}
          {selHasRange && (
            <div className="tlp-sel-band" style={{
              left: `${(selLo / dur) * 100}%`,
              width: `${((selHi - selLo) / dur) * 100}%`,
            }} />
          )}
          <div className="tlp-scrub-head" style={{ left: `calc(${headL}% - 2px)` }} />
        </div>
      </div>

      {/* 구간 속도 적용 패널 */}
      {selHasRange && (
        <div className="tlp-zone-ctrl">
          <span className="tlp-zone-label">
            {fmtTime(selLo)} ~ {fmtTime(selHi)} 구간 속도
          </span>
          {SPEED_PRESETS.map(s => (
            <button key={s} className="tlp-speed-btn" onClick={() => applyZoneSpeed(s)}>
              {s}x
            </button>
          ))}
          <button className="tlp-speed-btn" style={{ marginLeft: 4 }} onClick={() => setSel(null)}>✕</button>
        </div>
      )}

      {/* 등록된 속도 구간 목록 */}
      {speedZones.length > 0 && (
        <div className="tlp-zone-list">
          {speedZones.map((z, i) => (
            <div key={i} className="tlp-zone-chip" style={{ borderLeftColor: ZONE_COLOR(z.speed) || 'var(--bd)' }}>
              <span className="mono" style={{ fontSize: 10 }}>{fmtTime(z.start)}–{fmtTime(z.end)}</span>
              <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 11 }}>{z.speed}x</span>
              <button onClick={() => setSpeedZones(prev => prev.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <button className="tlp-speed-btn" onClick={() => setSpeedZones([])}>전체 삭제</button>
        </div>
      )}

      {/* 전체 재생속도 */}
      <div className="tlp-speed-row">
        <span className="tlp-speed-label">기본속도</span>
        {SPEED_PRESETS.map(s => (
          <button
            key={s}
            className={`tlp-speed-btn ${rate === s ? 'active' : ''}`}
            onClick={() => setRate(s)}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   TIMELINE TRACK
   ───────────────────────────────────────────── */
function TimelineTrack({ scenes, selectedId, onSelect, onClipContextMenu, zoom, setZoom, onSceneUpdate }) {
  // 1s = 48px * zoom
  const pxPerSec = 48 * zoom;
  const pxPerSecRef = useRefT(pxPerSec);
  useEffectT(() => { pxPerSecRef.current = pxPerSec; }, [pxPerSec]);
  const scenesRef = useRefT(scenes);
  useEffectT(() => { scenesRef.current = scenes; }, [scenes]);
  const draggingTrim = useRefT(null);
  useEffectT(() => {
    const onMove = (e) => {
      if (!draggingTrim.current) return;
      const { sceneId, side, startX, startVal } = draggingTrim.current;
      const sc = scenesRef.current.find(s => s.id === sceneId);
      if (!sc) return;
      const delta = (e.clientX - startX) / pxPerSecRef.current;
      if (side === "start") {
        const val = Math.max(0, Math.min(startVal + delta, sc.trimEnd - 0.1));
        onSceneUpdate(sceneId, { trimStart: val, duration: (sc.trimEnd - val) / sc.speed });
      } else {
        const val = Math.max(sc.trimStart + 0.1, Math.min(startVal + delta, sc.originalDuration));
        onSceneUpdate(sceneId, { trimEnd: val, duration: (val - sc.trimStart) / sc.speed });
      }
    };
    const onUp = () => { draggingTrim.current = null; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);
  const total = scenes.reduce((a, s) => a + s.duration, 0);
  const maxTick = Math.ceil(total / 5) * 5 + 10;
  const ticks = [];
  for (let i = 0; i <= maxTick; i += 5) ticks.push(i);

  return (
    <div className="tl-track">
      <div className="tlt-ruler">
        {ticks.map((t) => (
          <div key={t} className="tlt-tick" style={{ left: 14 + t * pxPerSec }}>
            {fmtTimeShort(t)}
          </div>
        ))}
      </div>
      <div className="tlt-clips">
        {scenes.map((sc) => (
          <div
            key={sc.id}
            className={`tlt-clip ${selectedId === sc.id ? "selected" : ""}`}
            style={{ width: sc.duration * pxPerSec }}
            onClick={() => onSelect(sc.id)}
            onContextMenu={(e) => { e.preventDefault(); onClipContextMenu(sc, e); }}
          >
            <div
              className="tlt-clip-trim"
              title="시작 트림 (드래그)"
              style={{ cursor: "ew-resize" }}
              onMouseDown={(e) => {
                e.stopPropagation();
                draggingTrim.current = { sceneId: sc.id, side: "start", startX: e.clientX, startVal: sc.trimStart };
              }}
            >
              <I.Chevron size={10} style={{ transform: "rotate(180deg)" }} />
            </div>
            <div className="tlt-clip-thumb">
              <SceneThumb sceneId={sc.id} sourceType={sc.sourceType} videoSrc={sc.videoSrc} />
              <div className="tlt-clip-name">{sc.label}</div>
              <div className="tlt-clip-source">
                <span className="dot" style={{ background: sc.sourceType === "internal" ? "var(--gen)" : "var(--src)" }}></span>
                {SOURCE_LABEL[sc.sourceType]}
              </div>
              <div className="tlt-clip-dur">{sc.duration.toFixed(1)}s</div>
              {sc.speed !== 1.0 && (
                <div className="tlt-clip-speed">{sc.speed.toFixed(2)}x</div>
              )}
              <button
                className="tlt-clip-edit-btn"
                title="씬 설정 (트림·속도·전환)"
                onClick={(e) => { e.stopPropagation(); onClipContextMenu(sc, e); }}
              >
                <I.Settings size={9} />
              </button>
            </div>
            <div
              className="tlt-clip-trim"
              title="종료 트림 (드래그)"
              style={{ cursor: "ew-resize" }}
              onMouseDown={(e) => {
                e.stopPropagation();
                draggingTrim.current = { sceneId: sc.id, side: "end", startX: e.clientX, startVal: sc.trimEnd };
              }}
            >
              <I.Chevron size={10} />
            </div>
            <div className="tlt-clip-transition" title={`전환: ${TRANS_LABEL[sc.transition]}`}>
              {sc.transition === "cut" ? "—" : sc.transition[0].toUpperCase()}
            </div>
          </div>
        ))}
        <div className="tlt-add">
          <I.Plus size={14} />
        </div>
      </div>

      {/* zoom control */}
      <div style={{
        position: "absolute", right: 12, top: 28,
        display: "flex", alignItems: "center", gap: 4,
        background: "var(--bg-panel)",
        border: "1px solid var(--bd-soft)",
        borderRadius: "var(--r-sm)",
        padding: 2,
      }}>
        <button className="btn btn-ghost btn-icon" style={{ width: 22, height: 22 }} onClick={() => setZoom(Math.max(0.3, zoom - 0.15))}>
          <I.Minus size={11} />
        </button>
        <span style={{ fontSize: 10.5, color: "var(--fg-mid)", minWidth: 36, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>
          {Math.round(zoom * 100)}%
        </span>
        <button className="btn btn-ghost btn-icon" style={{ width: 22, height: 22 }} onClick={() => setZoom(Math.min(2.5, zoom + 0.15))}>
          <I.Plus size={11} />
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SCENE SETTINGS POPOVER
   ───────────────────────────────────────────── */
function ScenePopover({ scene, position, onClose, onUpdate }) {
  if (!scene) return null;
  const keepL = (scene.trimStart / scene.originalDuration) * 100;
  const keepW = ((scene.trimEnd - scene.trimStart) / scene.originalDuration) * 100;

  return (
    <div
      className="scene-pop"
      style={{ left: position.x, top: position.y }}
      onClick={(e) => e.stopPropagation()}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
        <h4>{scene.label} — 설정</h4>
        <button className="btn btn-ghost btn-icon" onClick={onClose}><I.X size={12} /></button>
      </div>

      <div className="row">
        <span className="lbl">소스</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span className="dot" style={{ width: 6, height: 6, borderRadius: "50%", background: scene.sourceType === "internal" ? "var(--gen)" : "var(--src)" }}></span>
          <span style={{ color: "var(--fg)" }}>{SOURCE_LABEL[scene.sourceType]}</span>
        </span>
      </div>
      <div className="row">
        <span className="lbl">원본 길이</span>
        <span className="val">{scene.originalDuration.toFixed(1)}s</span>
      </div>

      <div className="sect">구간</div>
      <div className="row" style={{ borderBottom: "none", padding: "4px 0" }}>
        <span className="lbl">시작</span>
        <input
          className="input mono"
          type="number"
          min={0}
          max={scene.trimEnd - 0.1}
          step={0.1}
          style={{ width: 80, padding: "3px 6px", fontSize: 11 }}
          value={scene.trimStart.toFixed(1)}
          onChange={(e) => {
            const val = Math.max(0, Math.min(parseFloat(e.target.value) || 0, scene.trimEnd - 0.1));
            onUpdate({ trimStart: val, duration: (scene.trimEnd - val) / scene.speed });
          }}
        />
      </div>
      <div className="row" style={{ borderBottom: "none", padding: "4px 0" }}>
        <span className="lbl">종료</span>
        <input
          className="input mono"
          type="number"
          min={scene.trimStart + 0.1}
          max={scene.originalDuration}
          step={0.1}
          style={{ width: 80, padding: "3px 6px", fontSize: 11 }}
          value={scene.trimEnd.toFixed(1)}
          onChange={(e) => {
            const val = Math.max(scene.trimStart + 0.1, Math.min(parseFloat(e.target.value) || 0, scene.originalDuration));
            onUpdate({ trimEnd: val, duration: (val - scene.trimStart) / scene.speed });
          }}
        />
      </div>
      <div className="trim-bar">
        <div className="keep" style={{ left: `${keepL}%`, width: `${keepW}%` }}></div>
      </div>
      <div className="row" style={{ borderBottom: "none", padding: "4px 0" }}>
        <span className="lbl">사용 길이</span>
        <span className="val">{scene.duration.toFixed(1)}s</span>
      </div>

      <div className="sect">재생 속도</div>
      <div className="speed-row">
        {[0.5, 1.0, 2.0].map((s) => (
          <div
            key={s}
            className={`speed-btn ${scene.speed === s ? "active" : ""}`}
            onClick={() => onUpdate({ speed: s })}
          >
            {s}x
          </div>
        ))}
      </div>
      <div className="slider-row" style={{ margin: "4px 0" }}>
        <input
          type="range" min="10" max="400" value={scene.speed * 100}
          onChange={(e) => onUpdate({ speed: parseInt(e.target.value) / 100 })}
          className="slider"
        />
        <span className="slider-val mono">{scene.speed.toFixed(2)}x</span>
      </div>

      <div className="sect">전환 효과 (다음 신으로)</div>
      <div className="trans-grid">
        {["cut", "fade", "dissolve", "wipe"].map((t) => (
          <div
            key={t}
            className={`trans-card ${scene.transition === t ? "active" : ""}`}
            onClick={() => onUpdate({ transition: t })}
          >
            {TRANS_LABEL[t]}
          </div>
        ))}
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <span className="lbl">전환 길이</span>
        <input
          className="input mono"
          type="number"
          min={0.1}
          max={2.0}
          step={0.1}
          style={{ width: 80, padding: "3px 6px", fontSize: 11 }}
          value={(scene.transitionLength ?? 0.5).toFixed(1)}
          onChange={(e) => onUpdate({ transitionLength: Math.max(0.1, Math.min(2.0, parseFloat(e.target.value) || 0.5)) })}
        />
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   TIMELINE MODE ROOT
   ───────────────────────────────────────────── */
function TimelineMode({ onBack, onExport, renderResult }) {
  const [scenes, setScenes] = useStateT(TIMELINE_SCENES);
  const [selectedId, setSelectedId] = useStateT("sc2");
  const [playing, setPlaying] = useStateT(false);
  const [playhead, setPlayhead] = useStateT(0);
  const [zoom, setZoom] = useStateT(1.0);
  const [popover, setPopover] = useStateT(null);
  const [lastSaved, setLastSaved] = useStateT(null);
  const [, setTick] = useStateT(0);
  const [sidebarW, setSidebarW] = useStateT(220);
  const [trackH, setTrackH] = useStateT(220);
  const dragRef = useRefT(null);

  // 패널 리사이즈 드래그
  useEffectT(() => {
    const onMove = (e) => {
      const d = dragRef.current;
      if (!d) return;
      if (d.type === 'v') {
        setSidebarW(Math.max(120, Math.min(420, e.clientX)));
      } else {
        setTrackH(Math.max(100, Math.min(520, window.innerHeight - e.clientY - 32)));
      }
    };
    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  // 렌더 결과가 들어오면 씬 목록 교체
  useEffectT(() => {
    if (!renderResult?.segments?.length) return;
    const newScenes = segmentsToScenes(renderResult.segments);
    setScenes(newScenes);
    setSelectedId(newScenes[0]?.id ?? null);
    setPlayhead(0);
    setPlaying(false);
  }, [renderResult]);

  // 씬의 실제 길이를 video 메타데이터로 채우기
  useEffectT(() => {
    scenes.forEach(sc => {
      if (!sc.videoSrc || sc.duration > 0) return;
      const vid = document.createElement('video');
      vid.src = sc.videoSrc;
      vid.onloadedmetadata = () => {
        const d = isFinite(vid.duration) ? vid.duration : 5;
        setScenes(prev => prev.map(s =>
          s.id === sc.id ? { ...s, duration: d, originalDuration: d, trimEnd: d } : s
        ));
      };
    });
  }, [scenes.map(s => s.id).join(',')]);

  // videoSrc 없는 씬(데모)의 재생 시뮬레이션
  useEffectT(() => {
    const sel = scenes.find((s) => s.id === selectedId);
    if (!playing || !sel || sel.videoSrc) return; // 실제 비디오는 <video> 태그가 처리
    const t = setInterval(() => {
      setPlayhead((p) => {
        const next = p + 0.1;
        if (next >= sel.duration) { setPlaying(false); return 0; }
        return next;
      });
    }, 100);
    return () => clearInterval(t);
  }, [playing, selectedId, scenes]);

  // close popover on outside click
  useEffectT(() => {
    if (!popover) return;
    const close = () => setPopover(null);
    setTimeout(() => window.addEventListener("click", close), 0);
    return () => window.removeEventListener("click", close);
  }, [popover]);

  // 1초마다 재렌더해서 오토세이브 상대 시간 갱신
  useEffectT(() => {
    if (!lastSaved) return;
    const iv = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(iv);
  }, [lastSaved]);

  const totalDur = scenes.reduce((a, s) => a + s.duration, 0);
  const selScene = scenes.find((s) => s.id === selectedId);

  const handleClipContextMenu = (sc, e) => {
    setSelectedId(sc.id);
    setPlayhead(0);
    setPopover({ id: sc.id, x: Math.min(window.innerWidth - 340, e.clientX), y: Math.min(window.innerHeight - 540, e.clientY) });
  };

  const updateScene = (id, changes) => {
    setScenes((prev) => prev.map((s) => s.id === id ? { ...s, ...changes } : s));
    setLastSaved(Date.now());
  };

  const gridStyle = {
    gridTemplateColumns: `${sidebarW}px 6px 1fr`,
    gridTemplateRows: `52px 1fr 6px ${trackH}px 32px`,
    gridTemplateAreas: `
      "topbar topbar  topbar"
      "scenes resv    preview"
      "scenes resv    resh"
      "scenes resv    track"
      "status status  status"
    `,
  };

  return (
    <div className="app timeline" style={gridStyle}>
      <TimelineTopbar
        onBack={onBack}
        onExport={onExport}
        editLabel={renderResult ? `${scenes.length}개 씬 편집` : "씬 이어붙이기 (데모)"}
      />
      <ScenesList
        scenes={scenes}
        selectedId={selectedId}
        onSelect={(id) => { setSelectedId(id); setPlayhead(0); }}
        onAddInternal={() => {}}
        onAddExternal={() => {}}
        onEditScene={(sc, e) => handleClipContextMenu(sc, e)}
      />
      <PreviewPanel
        scene={selScene}
        playing={playing}
        setPlaying={setPlaying}
        playhead={playhead}
        setPlayhead={setPlayhead}
      />
      <TimelineTrack
        scenes={scenes}
        selectedId={selectedId}
        onSelect={(id) => { setSelectedId(id); setPlayhead(0); }}
        onClipContextMenu={handleClipContextMenu}
        zoom={zoom}
        setZoom={setZoom}
        onSceneUpdate={updateScene}
      />
      {/* 좌우 리사이즈 핸들 (씬 목록 ↔ 미리보기) */}
      <div
        className="tl-resize tl-resize-v"
        onMouseDown={(e) => {
          e.preventDefault();
          dragRef.current = { type: 'v' };
          document.body.style.userSelect = 'none';
          document.body.style.cursor = 'col-resize';
        }}
      />
      {/* 상하 리사이즈 핸들 (미리보기 ↔ 트랙) */}
      <div
        className="tl-resize tl-resize-h"
        onMouseDown={(e) => {
          e.preventDefault();
          dragRef.current = { type: 'h' };
          document.body.style.userSelect = 'none';
          document.body.style.cursor = 'row-resize';
        }}
      />
      <div className="statusbar">
        <div className="sb">
          <div className="sb-left">
            <span>{scenes.length}개 신 · 총 {fmtTimeShort(totalDur)}</span>
          </div>
          <div className="sb-center">
            {lastSaved && <span className="dot done"></span>}
            <span>{lastSaved
              ? (Date.now() - lastSaved < 5000
                ? "자동저장됨 · 방금 전"
                : `자동저장됨 · ${Math.floor((Date.now() - lastSaved) / 1000)}초 전`)
              : "변경 없음"
            }</span>
          </div>
          <div className="sb-right">
            <span style={{ fontVariantNumeric: "tabular-nums" }}>현재: {selScene?.label || "—"}</span>
          </div>
        </div>
      </div>

      {popover && (
        <ScenePopover
          scene={scenes.find((s) => s.id === popover.id)}
          position={popover}
          onClose={() => setPopover(null)}
          onUpdate={(changes) => updateScene(popover.id, changes)}
        />
      )}
    </div>
  );
}

Object.assign(window, { TimelineMode, TIMELINE_SCENES });
