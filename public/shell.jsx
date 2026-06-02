// shell.jsx — App shell: side rail + global header + dropdowns
// Wraps the existing pipeline/timeline/templates app inside a SaaS-style chrome.

const { useState: useStateSh, useEffect: useEffectSh, useRef: useRefSh } = React;

/* ─────────────────────────────────────────────
   SIDE RAIL
   ───────────────────────────────────────────── */
function SideRail({ activeKey, onNavigate, onNewProject }) {
  const items = [
    { id: "dashboard", icon: "Grid", label: "대시보드" },
    { id: "projects",  icon: "Folder", label: "프로젝트" },
    { id: "templates", icon: "Layers", label: "템플릿" },
    { id: "library",   icon: "Palette", label: "디자인 시스템" },
    { id: "assets",    icon: "Image", label: "에셋", badge: 3 },
    { id: "team",      icon: "Chat", label: "팀" },
    { id: "trash",     icon: "X", label: "휴지통" },
  ];

  return (
    <div className="shell-rail">
      <div className="rail-logo" title="힉스필드">H</div>

      <button
        className="rail-item"
        title="새 프로젝트"
        onClick={onNewProject}
        style={{ color: "var(--accent)", background: "var(--accent-soft)", marginBottom: 4 }}
      >
        <I.Plus size={18} />
        <span className="rail-tip">새 프로젝트</span>
      </button>

      <div className="rail-divider"></div>

      <nav className="rail-nav">
        {items.map((it) => {
          const IconC = I[it.icon];
          return (
            <button
              key={it.id}
              className={`rail-item ${activeKey === it.id ? "active" : ""}`}
              onClick={() => onNavigate(it.id)}
            >
              <IconC size={16} />
              {it.badge && <span className="badge">{it.badge}</span>}
              <span className="rail-tip">{it.label}</span>
            </button>
          );
        })}
      </nav>

      <div style={{ display: "flex", flexDirection: "column", gap: 4, paddingBottom: 4 }}>
        <button className="rail-item" title="설정">
          <I.Settings size={16} />
          <span className="rail-tip">설정</span>
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   GLOBAL HEADER
   ───────────────────────────────────────────── */
function GlobalHeader({ projectName, mode }) {
  const [notifOpen, setNotifOpen] = useStateSh(false);
  const [userOpen, setUserOpen] = useStateSh(false);
  const [wsOpen, setWsOpen] = useStateSh(false);

  // close on outside click
  useEffectSh(() => {
    if (!notifOpen && !userOpen && !wsOpen) return;
    const close = () => { setNotifOpen(false); setUserOpen(false); setWsOpen(false); };
    setTimeout(() => window.addEventListener("click", close), 0);
    return () => window.removeEventListener("click", close);
  }, [notifOpen, userOpen, wsOpen]);

  const modeLabel = mode === "timeline" ? "타임라인 편집"
                  : mode === "templates" ? "템플릿"
                  : "파이프라인";

  return (
    <div className="shell-header" onClick={(e) => e.stopPropagation()}>
      {/* workspace switcher */}
      <div className="gh-ws" onClick={(e) => { e.stopPropagation(); setWsOpen(!wsOpen); }}>
        <div className="gh-ws-avatar">대</div>
        <span className="gh-ws-name">대한제분그룹</span>
        <I.ChevronDown size={11} style={{ color: "var(--fg-dim)" }} />
        {wsOpen && (
          <div className="dd-panel" style={{ left: 0, right: "auto" }}>
            <div className="dd-head"><h4>워크스페이스</h4></div>
            <div className="dd-list">
              {[
                { name: "대한제분그룹", role: "기업 워크스페이스", color: "linear-gradient(135deg,#5b9dff,#b274ff)", initial: "대", active: true },
                { name: "스튜디오 솔트", role: "팀 워크스페이스", color: "linear-gradient(135deg,#ff5ad9,#ffb340)", initial: "솔" },
                { name: "개인 작업실", role: "개인", color: "linear-gradient(135deg,#5ddc9e,#4ddcff)", initial: "P" },
              ].map((w) => (
                <div key={w.name} className="dd-menu-item" style={{ padding: "10px 14px" }}>
                  <div className="dd-user-head .av" style={{
                    width: 26, height: 26, borderRadius: 5,
                    background: w.color, color: "white",
                    fontSize: 11, fontWeight: 700,
                    display: "grid", placeItems: "center",
                  }}>{w.initial}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12, fontWeight: 500 }}>{w.name}</div>
                    <div style={{ fontSize: 10.5, color: "var(--fg-dim)" }}>{w.role}</div>
                  </div>
                  {w.active && <I.Check size={13} className="check" style={{ color: "var(--out)" }} />}
                </div>
              ))}
            </div>
            <div className="dd-foot">+ 새 워크스페이스 만들기</div>
          </div>
        )}
      </div>

      <div className="gh-bc">
        <span>프로젝트</span>
        <span className="sep">/</span>
        <span className="curr">{projectName}</span>
        <span className="sep">/</span>
        <span style={{ color: "var(--fg-mid)" }}>{modeLabel}</span>
      </div>

      <div className="gh-spacer"></div>

      {/* search */}
      <div className="gh-search">
        <span className="gh-search-icon"><I.Search size={12} /></span>
        <input placeholder="검색 — 프로젝트·노드·템플릿" />
        <kbd>⌘K</kbd>
      </div>

      {/* notifications */}
      <div style={{ position: "relative" }}>
        <button className="gh-btn" onClick={(e) => { e.stopPropagation(); setNotifOpen(!notifOpen); setUserOpen(false); }}>
          <BellIcon />
          <span className="badge">3</span>
        </button>
        {notifOpen && <NotifPanel onClose={() => setNotifOpen(false)} />}
      </div>

      {/* help */}
      <button className="gh-btn" title="도움말">
        <I.Alert size={15} />
      </button>

      {/* avatar */}
      <div style={{ position: "relative" }}>
        <button className="gh-avatar-btn" onClick={(e) => { e.stopPropagation(); setUserOpen(!userOpen); setNotifOpen(false); }}>
          <div className="gh-avatar">현<span className="online"></span></div>
          <span className="gh-avatar-name">김현우</span>
          <I.ChevronDown size={11} style={{ color: "var(--fg-dim)" }} />
        </button>
        {userOpen && <UserMenu onClose={() => setUserOpen(false)} />}
      </div>
    </div>
  );
}

function BellIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

/* ─────────────────────────────────────────────
   NOTIFICATIONS PANEL
   ───────────────────────────────────────────── */
function NotifPanel({ onClose }) {
  const items = [
    {
      id: 1, unread: true, color: "linear-gradient(135deg,#5b9dff,#b274ff)", initial: "지",
      title: <span><strong>지민 박</strong>이 "우주인 시네마틱" 프로젝트에 댓글을 남겼습니다</span>,
      meta: "방금",
    },
    {
      id: 2, unread: true, color: "linear-gradient(135deg,#c8ff3a,#5ddc9e)", initial: "▶",
      title: <span>파이프라인 <strong>우주인 시네마틱 — 시퀀스 03</strong> 실행이 완료되었습니다</span>,
      meta: "5분 전",
    },
    {
      id: 3, unread: true, color: "linear-gradient(135deg,#ff5ad9,#5b9dff)", initial: "S",
      title: <span><strong>Soyeon Lee</strong>가 워크스페이스에 합류했습니다</span>,
      meta: "1시간 전",
    },
    {
      id: 4, unread: false, color: "linear-gradient(135deg,#ffb340,#ff5d6c)", initial: "⚠",
      title: <span>크레딧 잔량이 <strong>20%</strong> 미만입니다. 충전을 권장합니다.</span>,
      meta: "어제",
    },
    {
      id: 5, unread: false, color: "linear-gradient(135deg,#5ddc9e,#4ddcff)", initial: "✓",
      title: <span>새 템플릿 <strong>"브랜드 스토리"</strong>가 추가되었습니다</span>,
      meta: "2일 전",
    },
  ];

  return (
    <div className="dd-panel" onClick={(e) => e.stopPropagation()}>
      <div className="dd-head">
        <h4>알림</h4>
        <button className="dd-mark-all">모두 읽음 처리</button>
      </div>
      <div className="dd-list">
        {items.map((n) => (
          <div key={n.id} className={`dd-item ${n.unread ? "unread" : ""}`}>
            <div className="av" style={{ background: n.color }}>{n.initial}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="ttl">{n.title}</div>
              <div className="meta">{n.meta}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="dd-foot">모든 알림 보기</div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   USER MENU
   ───────────────────────────────────────────── */
function UserMenu({ onClose }) {
  return (
    <div className="dd-panel user" onClick={(e) => e.stopPropagation()}>
      <div className="dd-user-head">
        <div className="av">현</div>
        <div style={{ flex: 1 }}>
          <div className="name">김현우</div>
          <div className="email">hyunwoo@studio.co</div>
        </div>
      </div>
      <div style={{ padding: "4px 0" }}>
        <div className="dd-menu-item">
          <span className="icn"><I.Settings size={13} /></span>
          <span>계정 설정</span>
          <span className="shortcut">⌘,</span>
        </div>
        <div className="dd-menu-item">
          <span className="icn"><I.Folder size={13} /></span>
          <span>내 프로젝트</span>
        </div>
        <div className="dd-menu-item">
          <span className="icn"><I.Download size={13} /></span>
          <span>사용량 / 크레딧</span>
        </div>
        <div className="dd-menu-item">
          <span className="icn"><I.Chat size={13} /></span>
          <span>피드백 보내기</span>
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--bd-soft)", padding: "4px 0" }}>
        <div className="dd-menu-item" style={{ color: "var(--err)" }}>
          <span className="icn" style={{ color: "var(--err)" }}><I.X size={13} /></span>
          <span>로그아웃</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   APP SHELL ROOT
   ───────────────────────────────────────────── */
function AppShell({ children, projectName, mode, setMode, onNewProject }) {
  // map mode to active rail key
  const activeKey = mode === "templates" ? "templates"
                  : mode === "library" ? "library"
                  : "projects";

  const handleNavigate = (key) => {
    if (key === "templates") setMode("templates");
    else if (key === "library") setMode("library");
    else if (key === "projects") setMode("pipeline");
    // other items are visual stubs
  };

  // ensure body has shelled class
  useEffectSh(() => {
    document.body.classList.add("shelled");
    return () => document.body.classList.remove("shelled");
  }, []);

  return (
    <div className="shell-grid">
      <SideRail
        activeKey={activeKey}
        onNavigate={handleNavigate}
        onNewProject={onNewProject}
      />
      <GlobalHeader projectName={projectName} mode={mode} />
      <div className="shell-body">{children}</div>
    </div>
  );
}

Object.assign(window, { AppShell, SideRail, GlobalHeader, NotifPanel, UserMenu });
