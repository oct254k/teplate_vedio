// templates.jsx — New project modal, templates gallery, save-as-template modal, slot inspector

const { useState: useStateTp, Fragment: FragmentTp } = React;

/* ─────────────────────────────────────────────
   TEMPLATE DATA
   ───────────────────────────────────────────── */
const TEMPLATES = [
  {
    id: "hr-promo",
    name: "HR 홍보영상",
    category: "기업홍보",
    duration: 22,
    description: "기업 HR 시스템 소개 영상 템플릿. 앱 소개부터 기능 하이라이트까지 완성된 구조 제공.",
    scenes: [
      { type: "TITLE", label: "타이틀", duration: 3.0 },
      { type: "HERO", label: "히어로", duration: 5.0 },
      { type: "PC_MOCKUP", label: "PC 목업", duration: 5.0 },
      { type: "MOBILE_MOCKUP", label: "모바일", duration: 5.0 },
      { type: "ENDING", label: "엔딩", duration: 4.0 },
    ],
    assets: { images: 6, textSlots: 12, color: 1 },
    accent: "#00aaee",
  },
  {
    id: "product-launch",
    name: "제품 런칭 영상",
    category: "기업홍보",
    duration: 30,
    description: "신제품 런칭용 6신 구성 — 티저, 키 비주얼, 핵심 기능 3컷, 콜투액션.",
    scenes: [
      { type: "TITLE", label: "티저", duration: 3.0 },
      { type: "HERO", label: "키비주얼", duration: 6.0 },
      { type: "PC_MOCKUP", label: "기능 1", duration: 5.0 },
      { type: "MOBILE_MOCKUP", label: "기능 2", duration: 5.0 },
      { type: "HERO", label: "기능 3", duration: 6.0 },
      { type: "ENDING", label: "CTA", duration: 5.0 },
    ],
    assets: { images: 8, textSlots: 14, color: 2 },
    accent: "#ff5ad9",
  },
  {
    id: "brand-story",
    name: "브랜드 스토리",
    category: "기업홍보",
    duration: 18,
    description: "브랜드 비전과 가치를 4컷으로 압축한 짧은 스토리텔링 영상.",
    scenes: [
      { type: "TITLE", label: "오프닝", duration: 3.0 },
      { type: "HERO", label: "비전", duration: 6.0 },
      { type: "HERO", label: "가치", duration: 5.0 },
      { type: "ENDING", label: "클로징", duration: 4.0 },
    ],
    assets: { images: 4, textSlots: 8, color: 1 },
    accent: "#5ddc9e",
  },
  {
    id: "training",
    name: "사내 교육 영상",
    category: "교육",
    duration: 28,
    description: "사내 교육 콘텐츠용 챕터 구조. 인트로, 학습 내용 3개, 요약.",
    scenes: [
      { type: "TITLE", label: "인트로", duration: 4.0 },
      { type: "PC_MOCKUP", label: "챕터 1", duration: 8.0 },
      { type: "PC_MOCKUP", label: "챕터 2", duration: 8.0 },
      { type: "HERO", label: "요약", duration: 8.0 },
    ],
    assets: { images: 5, textSlots: 16, color: 1 },
    accent: "#b274ff",
  },
  {
    id: "event-invite",
    name: "이벤트 초대",
    category: "이벤트",
    duration: 15,
    description: "행사·세미나 초대용 3컷 짧은 영상.",
    scenes: [
      { type: "TITLE", label: "초대장", duration: 4.0 },
      { type: "HERO", label: "행사 정보", duration: 6.0 },
      { type: "ENDING", label: "RSVP", duration: 5.0 },
    ],
    assets: { images: 3, textSlots: 9, color: 1 },
    accent: "#ffb340",
  },
  {
    id: "product-feature",
    name: "제품 기능 소개",
    category: "제품소개",
    duration: 24,
    description: "단일 제품의 핵심 기능 3가지를 깊이 있게 보여주는 영상.",
    scenes: [
      { type: "TITLE", label: "타이틀", duration: 3.0 },
      { type: "MOBILE_MOCKUP", label: "기능 1", duration: 7.0 },
      { type: "MOBILE_MOCKUP", label: "기능 2", duration: 7.0 },
      { type: "MOBILE_MOCKUP", label: "기능 3", duration: 7.0 },
    ],
    assets: { images: 6, textSlots: 12, color: 1 },
    accent: "#5b9dff",
  },
  {
    id: "notice",
    name: "사내 공지 영상",
    category: "사내공지",
    duration: 12,
    description: "짧고 명확한 사내 공지·안내용 2컷 템플릿.",
    scenes: [
      { type: "TITLE", label: "공지", duration: 4.0 },
      { type: "HERO", label: "본문", duration: 8.0 },
    ],
    assets: { images: 2, textSlots: 6, color: 1 },
    accent: "#c8ff3a",
  },
];

const CATEGORIES = ["전체", "기업홍보", "제품소개", "교육", "이벤트", "사내공지"];

const SCENE_LABEL_KR = {
  TITLE: "타이틀",
  HERO: "히어로",
  PC_MOCKUP: "PC 목업",
  MOBILE_MOCKUP: "모바일",
  ENDING: "엔딩",
};

/* ─────────────────────────────────────────────
   NEW PROJECT MODAL
   ───────────────────────────────────────────── */
function NewProjectModal({ onClose, onStartBlank, onStartTemplate }) {
  const [choice, setChoice] = useStateTp("template");

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ width: 580 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">새 프로젝트</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><I.X size={14} /></button>
        </div>
        <div className="modal-body">
          <div className="np-grid">
            <div
              className={`np-card ${choice === "blank" ? "selected" : ""}`}
              onClick={() => setChoice("blank")}
            >
              <div className="np-card-icon"><I.Plus size={18} /></div>
              <div className="np-card-title">직접 구성하기</div>
              <div className="np-card-desc">노드를 직접 배치하고 연결해 나만의 파이프라인을 만드세요.</div>
            </div>
            <div
              className={`np-card ${choice === "template" ? "selected" : ""}`}
              onClick={() => setChoice("template")}
            >
              <div className="np-recommend">추천</div>
              <div className="np-card-icon"><I.Zap size={18} /></div>
              <div className="np-card-title">템플릿으로 시작</div>
              <div className="np-card-desc">완성된 영상 구조에 콘텐츠만 채워 빠르게 완성하세요.</div>
              <div className="np-card-meta">{TEMPLATES.length}개 템플릿 준비됨</div>
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn btn-ghost" onClick={onClose}>취소</button>
          <button
            className="btn btn-primary"
            onClick={() => choice === "blank" ? onStartBlank() : onStartTemplate()}
          >
            <span>시작하기</span>
            <I.Chevron size={11} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   TEMPLATES GALLERY
   ───────────────────────────────────────────── */
function TemplatesGallery({ onClose, onApply }) {
  const [cat, setCat] = useStateTp("기업홍보");
  const [selectedId, setSelectedId] = useStateTp("hr-promo");

  const filtered = cat === "전체" ? TEMPLATES : TEMPLATES.filter((t) => t.category === cat);
  const selected = TEMPLATES.find((t) => t.id === selectedId);

  return (
    <div className="gallery">
      <div className="topbar gtopbar">
        <button className="tl-back" onClick={onClose}>
          <I.Chevron size={14} style={{ transform: "rotate(180deg)" }} />
          <span>돌아가기</span>
        </button>
        <div className="tb-divider"></div>
        <div className="gtitle">템플릿 선택</div>
        <div className="tb-spacer"></div>
        <div className="muted" style={{ fontSize: 11.5 }}>{filtered.length}개 템플릿</div>
      </div>

      <div className="gtabs">
        {CATEGORIES.map((c) => (
          <div
            key={c}
            className={`gtab ${cat === c ? "active" : ""}`}
            onClick={() => setCat(c)}
          >
            {c}
          </div>
        ))}
      </div>

      <div className="ggrid">
        {filtered.map((t) => (
          <TemplateCard
            key={t.id}
            tpl={t}
            selected={selectedId === t.id}
            onClick={() => setSelectedId(t.id)}
          />
        ))}
        <div className="tpl-card tpl-card-add">
          <div className="tpl-thumb">
            <div style={{ textAlign: "center" }}>
              <I.Plus size={24} />
              <div style={{ fontSize: 11, marginTop: 6 }}>나만의 템플릿<br/>저장하기</div>
            </div>
          </div>
        </div>
      </div>

      <TemplatePreview tpl={selected} onApply={() => onApply(selected)} />
    </div>
  );
}

function TemplateCard({ tpl, selected, onClick }) {
  return (
    <div
      className={`tpl-card ${selected ? "selected" : ""}`}
      onClick={onClick}
    >
      <div className="tpl-thumb" style={{
        background: `linear-gradient(135deg, ${tpl.accent}22, var(--bg-input))`,
      }}>
        <div className="tpl-thumb-grid" style={{
          gridTemplateColumns: `repeat(${Math.min(tpl.scenes.length, 3)}, 1fr)`,
          gridTemplateRows: tpl.scenes.length > 3 ? "1fr 1fr" : "1fr",
        }}>
          {tpl.scenes.slice(0, 6).map((sc, i) => (
            <div key={i} className="tpl-thumb-cell">{SCENE_LABEL_KR[sc.type]}</div>
          ))}
        </div>
      </div>
      <div className="tpl-meta">
        <div className="tpl-name">{tpl.name}</div>
        <div className="tpl-info">
          <span>{tpl.scenes.length}신</span>
          <span className="sep"></span>
          <span>{tpl.duration}초</span>
        </div>
        <div className="tpl-badge">{tpl.category}</div>
      </div>
    </div>
  );
}

function TemplatePreview({ tpl, onApply }) {
  if (!tpl) return <div className="gpreview"></div>;
  return (
    <div className="gpreview">
      <div className="gpv-head">
        <div className="gpv-name">{tpl.name}</div>
        <div className="gpv-meta">
          <span>{tpl.category}</span>
          <span className="sep" style={{ width: 3, height: 3, background: "var(--bd)", borderRadius: "50%" }}></span>
          <span>{tpl.scenes.length}신</span>
          <span className="sep" style={{ width: 3, height: 3, background: "var(--bd)", borderRadius: "50%" }}></span>
          <span>{tpl.duration}초</span>
        </div>
      </div>

      <div className="gpv-player" style={{
        background: `linear-gradient(135deg, ${tpl.accent}33, var(--bg-input))`,
      }}>
        <div className="gpv-player-icon">
          <I.Play size={18} />
        </div>
        <div className="gpv-progress">
          <div className="gpv-progress-time">00:05</div>
          <div className="gpv-progress-bar">
            <div></div>
          </div>
          <div className="gpv-progress-time">00:{String(tpl.duration).padStart(2, "0")}</div>
        </div>
      </div>

      <div className="gpv-body">
        <div className="gpv-sect-title">신 구성</div>
        {tpl.scenes.map((sc, i) => (
          <div key={i} className="gpv-scene-row">
            <span className="gpv-scene-num">{String(i + 1).padStart(2, "0")}</span>
            <span className="gpv-scene-label">{sc.label}</span>
            <span className="gpv-scene-dur">{sc.duration.toFixed(1)}s</span>
          </div>
        ))}

        <div className="gpv-sect-title" style={{ marginTop: 18 }}>설명</div>
        <div style={{ fontSize: 12, color: "var(--fg-mid)", lineHeight: 1.55 }}>{tpl.description}</div>

        <div className="gpv-sect-title" style={{ marginTop: 18 }}>필요한 에셋</div>
        <div className="gpv-asset-row">
          <span className="icon"><I.Image size={13} /></span>
          <span>이미지 {tpl.assets.images}장</span>
        </div>
        <div className="gpv-asset-row">
          <span className="icon"><I.Text size={13} /></span>
          <span>텍스트 슬롯 {tpl.assets.textSlots}개</span>
        </div>
        <div className="gpv-asset-row">
          <span className="icon"><I.Palette size={13} /></span>
          <span>브랜드 컬러 {tpl.assets.color}개</span>
        </div>
      </div>

      <div className="gpv-foot">
        <button
          className="btn btn-primary"
          style={{ width: "100%", justifyContent: "center", padding: "9px 14px", fontSize: 13 }}
          onClick={onApply}
        >
          <I.Zap size={12} />
          <span>이 템플릿 사용하기</span>
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SAVE AS TEMPLATE MODAL
   ───────────────────────────────────────────── */
function SaveTemplateModal({ onClose, onSave }) {
  const [name, setName] = useStateTp("HR 홍보영상");
  const [cat, setCat] = useStateTp("기업홍보");
  const [thumbIdx, setThumbIdx] = useStateTp(0);
  const [visibility, setVisibility] = useStateTp("private");
  const scenes = TEMPLATES[0].scenes;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ width: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">템플릿으로 저장</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><I.X size={14} /></button>
        </div>
        <div className="modal-body">
          <div className="fld">
            <label className="fld-label">템플릿 이름</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="fld">
            <label className="fld-label">카테고리</label>
            <select className="select" value={cat} onChange={(e) => setCat(e.target.value)}>
              {CATEGORIES.slice(1).map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="fld">
            <label className="fld-label">썸네일 선택</label>
            <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "2px 0 4px" }}>
              {scenes.map((sc, i) => (
                <div
                  key={i}
                  onClick={() => setThumbIdx(i)}
                  style={{
                    flex: "0 0 96px",
                    aspectRatio: "16/10",
                    border: thumbIdx === i ? "2px solid var(--accent)" : "1px solid var(--bd-soft)",
                    borderRadius: "var(--r-sm)",
                    background: "linear-gradient(135deg, #2a2a35, #1a1a22)",
                    display: "grid", placeItems: "center",
                    fontSize: 10, color: "var(--fg-mid)",
                    boxShadow: thumbIdx === i ? "0 0 0 3px var(--accent-soft)" : "none",
                  }}
                >
                  {String(i + 1).padStart(2, "0")} · {SCENE_LABEL_KR[sc.type]}
                </div>
              ))}
            </div>
          </div>
          <div className="fld">
            <label className="fld-label">공개 범위</label>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {[
                { id: "private", label: "나만 보기", desc: "내 계정에서만 볼 수 있습니다" },
                { id: "team", label: "팀 공유", desc: "팀원 모두 사용 가능" },
              ].map((opt) => (
                <div
                  key={opt.id}
                  onClick={() => setVisibility(opt.id)}
                  style={{
                    padding: "10px 12px",
                    background: visibility === opt.id ? "var(--accent-soft)" : "var(--bg-card)",
                    border: visibility === opt.id ? "1px solid var(--accent)" : "1px solid var(--bd-soft)",
                    borderRadius: "var(--r-sm)",
                    display: "flex", alignItems: "center", gap: 10,
                  }}
                >
                  <span style={{
                    width: 14, height: 14, borderRadius: "50%",
                    border: visibility === opt.id ? "4px solid var(--accent)" : "2px solid var(--bd-strong)",
                    background: visibility === opt.id ? "var(--bg-panel)" : "transparent",
                  }}></span>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 500 }}>{opt.label}</div>
                    <div style={{ fontSize: 11, color: "var(--fg-dim)" }}>{opt.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn btn-ghost" onClick={onClose}>취소</button>
          <button className="btn btn-primary" onClick={() => onSave({ name, cat, visibility })}>
            <I.Download size={12} />
            <span>저장하기</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SLOT-FILL INSPECTOR (for template mode hero scene)
   ───────────────────────────────────────────── */
function SlotInspector({ onPrev, onNext }) {
  const slots = [
    { id: "headline", label: "HEADLINE", required: true, filled: true, type: "text",
      value: "나의 하루가 한눈에" },
    { id: "subtext", label: "SUBTEXT", required: true, filled: true, type: "text",
      value: "근무 시간과 일정·휴가·결재를 한 곳에서 확인하세요." },
    { id: "hero_image", label: "HERO_IMAGE", required: true, filled: false, type: "image" },
    { id: "brand_curve", label: "BRAND_CURVE", required: false, filled: true, type: "asset",
      value: "기본 곡선 (스카이블루)" },
    { id: "curve_color", label: "CURVE_COLOR", required: false, filled: true, type: "color",
      value: "#00AAEE" },
  ];
  const filled = slots.filter((s) => s.filled).length;

  return (
    <div className="inspector">
      <div className="ins-head">
        <div className="ins-head-row">
          <div className="ins-name">신 02 — 히어로 신</div>
        </div>
        <div className="ins-meta">
          <span className="dot" style={{ background: "var(--gen)" }}></span>
          <span>TYPE-02</span>
          <span style={{ color: "var(--bd)" }}>·</span>
          <span>5.0s</span>
        </div>
      </div>
      <div className="slot-progress">
        <span>슬롯 진행률</span>
        <div className="slot-progress-bar"><div style={{ width: `${filled / slots.length * 100}%` }}></div></div>
        <span className="slot-progress-num">{filled}/{slots.length}</span>
      </div>
      <div className="ins-body">
        {slots.map((s) => (
          <div key={s.id} className="slot-item">
            <div className="slot-head">
              <span className="id">{s.label}</span>
              {s.required ? <span className="req">⚠ 필수</span> : <span className="opt">선택</span>}
              {s.filled
                ? <I.Check size={13} className="check" />
                : (s.required ? <I.Alert size={13} className="alert" /> : null)}
            </div>
            {s.type === "text" && (
              s.filled
                ? <textarea className="textarea" defaultValue={s.value} style={{ minHeight: 50 }} />
                : <textarea className="textarea" placeholder={`${s.label.toLowerCase()}를 입력하세요`} style={{ minHeight: 50 }} />
            )}
            {s.type === "image" && (
              <div className={`slot-dropzone ${!s.filled && s.required ? "error" : ""}`}>
                <div>
                  <I.Image size={18} style={{ marginBottom: 6 }} />
                  <div>+ 이미지 업로드</div>
                  <div style={{ fontSize: 10.5, marginTop: 4 }}>원형 크롭 적용</div>
                </div>
              </div>
            )}
            {s.type === "asset" && (
              <div className="fld-row">
                <div className="input" style={{ flex: 1, fontSize: 11.5 }}>{s.value}</div>
                <button className="btn btn-secondary btn-sm">변경</button>
              </div>
            )}
            {s.type === "color" && (
              <div className="fld-row">
                <div style={{
                  width: 28, height: 28, borderRadius: "var(--r-sm)",
                  background: s.value,
                  border: "1px solid var(--bd)",
                }}></div>
                <span className="mono" style={{ fontSize: 11.5, color: "var(--fg)" }}>{s.value}</span>
                <button className="btn btn-secondary btn-sm" style={{ marginLeft: "auto" }}>색상 변경</button>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="slot-nav">
        <button className="btn btn-secondary" onClick={onPrev}>
          <I.Chevron size={11} style={{ transform: "rotate(180deg)" }} />
          <span>이전 신</span>
        </button>
        <button className="btn btn-secondary" onClick={onNext}>
          <span>다음 신</span>
          <I.Chevron size={11} />
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   TOAST
   ───────────────────────────────────────────── */
function Toast({ msg, onAction, actionLabel, onClose }) {
  return (
    <div style={{
      position: "fixed",
      bottom: 24,
      left: "50%",
      transform: "translateX(-50%)",
      background: "var(--bg-elev)",
      border: "1px solid var(--bd)",
      borderRadius: "var(--r-md)",
      padding: "10px 14px",
      display: "flex", alignItems: "center", gap: 12,
      boxShadow: "var(--shadow-pop)",
      zIndex: 500,
      fontSize: 12.5,
      animation: "popIn 240ms cubic-bezier(0.2,0.9,0.3,1)",
    }}>
      <span style={{ color: "var(--out)" }}>✓</span>
      <span>{msg}</span>
      {onAction && (
        <button className="btn btn-primary btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
      <button className="btn btn-ghost btn-icon" onClick={onClose} style={{ width: 22, height: 22 }}>
        <I.X size={11} />
      </button>
    </div>
  );
}

Object.assign(window, {
  TEMPLATES, CATEGORIES, SCENE_LABEL_KR,
  NewProjectModal, TemplatesGallery, TemplateCard, TemplatePreview,
  SaveTemplateModal, SlotInspector, Toast,
});
