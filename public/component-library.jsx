// component-library.jsx — Design System / Components page
// Showcases buttons (with brightness hierarchy), colors, type, controls, etc.

const { useState: useStateCL, useEffect: useEffectCL } = React;

function ComponentLibrary({ onClose }) {
  const [tab, setTab] = useStateCL("foundations");

  return (
    <div className="lib">
      <div className="lib-inner">
        <div className="lib-hero">
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <button className="btn btn-ghost btn-sm" onClick={onClose}>
              <I.Chevron size={11} style={{ transform: "rotate(180deg)" }} />
              <span>돌아가기</span>
            </button>
            <span style={{ fontSize: 11, color: "var(--fg-dim)" }}>힉스필드 캔버스 디자인 시스템 · v0.3</span>
          </div>
          <h1>컴포넌트 라이브러리</h1>
          <p>
            힉스필드 캔버스에서 사용하는 기본 컴포넌트와 토큰을 한곳에 모았습니다.
            버튼 위계는 강조색의 밝기 단계로 표현하며, 가장 밝은 색이 가장 강한 행동(CTA)을 의미합니다.
          </p>
          <div style={{ display: "flex", gap: 4, marginTop: 18 }}>
            {[
              { id: "foundations", label: "기초 (색·타이포·간격)" },
              { id: "buttons", label: "버튼" },
              { id: "forms", label: "폼 컨트롤" },
              { id: "feedback", label: "피드백" },
              { id: "data", label: "데이터 표시" },
            ].map((t) => (
              <button
                key={t.id}
                className={`gtab ${tab === t.id ? "active" : ""}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === "foundations" && <Foundations />}
        {tab === "buttons" && <ButtonShowcase />}
        {tab === "forms" && <FormControls />}
        {tab === "feedback" && <FeedbackShowcase />}
        {tab === "data" && <DataShowcase />}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   FOUNDATIONS — Colors, Type, Spacing, Radii
   ───────────────────────────────────────────── */
function Foundations() {
  return (
    <>
      <LibSection title="강조색 토널 스케일" desc="brightness gradient — 버튼·뱃지·상태의 위계를 만듭니다">
        <div className="lib-row" style={{ flexDirection: "column", alignItems: "stretch" }}>
          <div className="lib-scale">
            {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map((step) => (
              <div
                key={step}
                className={`lib-swatch ${step <= 200 ? "light" : ""}`}
                style={{ background: `var(--accent-${step})` }}
              >
                <div className="name">accent-{step}</div>
                <div className="hex">{step === 300 ? "● base" : ""}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 10.5, color: "var(--fg-dim)", fontFamily: "JetBrains Mono, monospace" }}>
            <span>가장 밝음 (강조)</span>
            <span>중간 톤</span>
            <span>가장 어두움 (그림자)</span>
          </div>
        </div>
      </LibSection>

      <LibSection title="중성 표면 / 텍스트" desc="UI 표면의 깊이감 — 배경부터 카드까지">
        <div className="lib-grid">
          {[
            ["bg-app", "#0a0a0c", "앱 배경"],
            ["bg-canvas", "#0c0c0f", "캔버스 배경"],
            ["bg-panel", "#111114", "패널 / 사이드바"],
            ["bg-card", "#17171c", "카드 / 노드"],
            ["bg-elev", "#1f1f26", "팝오버 / 메뉴"],
            ["bd", "#26262d", "기본 보더"],
            ["fg", "#e8e8ed", "기본 텍스트"],
            ["fg-mid", "#a7a7b2", "보조 텍스트"],
          ].map(([token, hex, role]) => (
            <div key={token} className="lib-spec">
              <div className="demo" style={{ background: `var(--${token})`, border: "1px solid var(--bd-soft)" }}></div>
              <div className="label">--{token}</div>
              <div className="val">{role} · {hex}</div>
            </div>
          ))}
        </div>
      </LibSection>

      <LibSection title="타이포그래피" desc="Pretendard Variable · 본문은 13px, 모노는 JetBrains">
        <div className="lib-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 0 }}>
          {[
            { meta: "Display · 28/700", size: 28, weight: 700, sample: "힉스필드 캔버스" },
            { meta: "Title · 17/600", size: 17, weight: 600, sample: "AI 영상 파이프라인을 시각적으로 설계하세요" },
            { meta: "Subtitle · 14/500", size: 14, weight: 500, sample: "노드를 연결해 한 번에 결과를 얻습니다." },
            { meta: "Body · 13/450", size: 13, weight: 450, sample: "프롬프트 → 이미지 생성 → 영상 변환 → 이어붙이기 → 내보내기" },
            { meta: "Caption · 11/400", size: 11, weight: 400, sample: "1024 × 1024 · 2K · 4.2초 소요" },
            { meta: "Mono · 11", size: 11, weight: 400, sample: "00:12.3 / 00:22.0  ·  1.25x", mono: true },
          ].map((t, i) => (
            <div key={i} className="lib-type-row">
              <div className="lib-type-meta">{t.meta}</div>
              <div
                className="lib-type-sample"
                style={{
                  fontSize: t.size,
                  fontWeight: t.weight,
                  fontFamily: t.mono ? "JetBrains Mono, monospace" : "inherit",
                  letterSpacing: t.size >= 24 ? "-0.02em" : "normal",
                }}
              >
                {t.sample}
              </div>
            </div>
          ))}
        </div>
      </LibSection>

      <LibSection title="모서리 반경" desc="radius scale">
        <div className="lib-grid">
          {[
            ["r-xs", "4px"],
            ["r-sm", "6px"],
            ["r-md", "8px"],
            ["r-lg", "10px"],
            ["r-xl", "14px"],
          ].map(([t, v]) => (
            <div key={t} className="lib-spec">
              <div className="demo" style={{ borderRadius: `var(--${t})` }}></div>
              <div className="label">--{t}</div>
              <div className="val">{v}</div>
            </div>
          ))}
        </div>
      </LibSection>

      <LibSection title="간격 (Spacing)" desc="기본 4 / 8 / 12 / 16 / 24 / 32 px">
        <div className="lib-grid">
          {[4, 8, 12, 16, 24, 32].map((p) => (
            <div key={p} className="lib-spec">
              <div style={{
                width: p, height: p,
                background: "var(--accent)",
                borderRadius: 2,
              }}></div>
              <div className="label">{p}px</div>
              <div className="val">{p === 16 ? "기본" : p < 16 ? "조밀" : "여유"}</div>
            </div>
          ))}
        </div>
      </LibSection>
    </>
  );
}

/* ─────────────────────────────────────────────
   BUTTONS — hierarchy by brightness
   ───────────────────────────────────────────── */
function ButtonShowcase() {
  return (
    <>
      <LibSection title="버튼 위계" desc="강조색의 밝기 단계로 행동의 중요도를 표현합니다">
        <div style={{ background: "var(--bg-panel)", border: "1px solid var(--bd-soft)", borderRadius: 12, padding: 24 }}>
          <div style={{ display: "grid", gridTemplateColumns: "auto 1fr 2fr", gap: 16, alignItems: "center" }}>
            {[
              {
                cls: "btn-strong", label: "내보내기 시작", icon: "Download",
                tone: "accent-200 (가장 밝음)",
                desc: "한 화면에 단 하나의 CTA. 사용자가 가장 중요하게 인식해야 하는 행동.",
              },
              {
                cls: "btn-primary", label: "실행", icon: "Play",
                tone: "accent-300 (기본)",
                desc: "주요 행동. 일반적인 페이지의 메인 버튼.",
              },
              {
                cls: "btn-soft", label: "이 템플릿 사용", icon: "Zap",
                tone: "accent-soft 배경, accent 텍스트",
                desc: "강조색을 유지하면서 약하게 표현. 정보 카드 내부 행동.",
              },
              {
                cls: "btn-tonic", label: "구간 설정", icon: "Settings",
                tone: "accent-700 (중간 톤)",
                desc: "다크 톤의 accent 변종. 메뉴·인스펙터 등 어두운 영역의 강조.",
              },
              {
                cls: "btn-secondary", label: "변경", icon: null,
                tone: "neutral card",
                desc: "강조색을 쓰지 않는 일반 보조 행동.",
              },
              {
                cls: "btn-ghost", label: "취소", icon: null,
                tone: "transparent",
                desc: "무게감 없는 액션. 모달 푸터의 취소 버튼 등.",
              },
              {
                cls: "btn-quiet", label: "더 보기", icon: null,
                tone: "fg-dim 텍스트",
                desc: "거의 보이지 않는 정도. 부가 정보로 이어지는 링크.",
              },
              {
                cls: "btn-danger", label: "삭제", icon: "X",
                tone: "err-soft / err",
                desc: "파괴적 행동. 빨간색으로 분리.",
              },
            ].map((b) => (
              <Fragment key={b.cls}>
                <button className={`btn ${b.cls}`}>
                  {b.icon && (() => { const Ic = I[b.icon]; return <Ic size={12} />; })()}
                  <span>{b.label}</span>
                </button>
                <code className="lib-code" style={{ padding: "4px 8px", display: "inline-block" }}>.{b.cls}<br/><span style={{ color: "var(--fg-faint)" }}>{b.tone}</span></code>
                <div style={{ fontSize: 12, color: "var(--fg-mid)", lineHeight: 1.55 }}>{b.desc}</div>
              </Fragment>
            ))}
          </div>
        </div>
      </LibSection>

      <LibSection title="크기 변형" desc="버튼 크기 일관성">
        <div className="lib-row">
          <button className="btn btn-primary">기본</button>
          <button className="btn btn-primary btn-sm">작게 (sm)</button>
          <button className="btn btn-primary btn-icon"><I.Plus size={12} /></button>
          <button className="btn btn-primary"><I.Play size={11} /><span>아이콘 + 라벨</span></button>
        </div>
      </LibSection>

      <LibSection title="조합 예시 — 모달 푸터" desc="실제 컨텍스트에서 위계가 어떻게 작동하는지">
        <div style={{ background: "var(--bg-panel)", border: "1px solid var(--bd)", borderRadius: 14, overflow: "hidden", maxWidth: 480 }}>
          <div style={{ padding: 18, borderBottom: "1px solid var(--bd-soft)", fontSize: 14, fontWeight: 600 }}>
            정말 프로젝트를 삭제할까요?
          </div>
          <div style={{ padding: 18, fontSize: 12, color: "var(--fg-mid)", lineHeight: 1.55 }}>
            이 행동은 되돌릴 수 없습니다. 프로젝트 안의 모든 노드와 결과물이 영구 삭제됩니다.
          </div>
          <div style={{ padding: 14, borderTop: "1px solid var(--bd-soft)", background: "var(--bg-panel-2)", display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button className="btn btn-ghost">취소</button>
            <button className="btn btn-danger"><I.X size={11} /><span>영구 삭제</span></button>
          </div>
        </div>
      </LibSection>
    </>
  );
}

/* ─────────────────────────────────────────────
   FORM CONTROLS
   ───────────────────────────────────────────── */
function FormControls() {
  const [val, setVal] = useStateCL(55);
  const [num, setNum] = useStateCL(2);
  const [pick, setPick] = useStateCL("opt2");
  const [tog, setTog] = useStateCL(true);

  return (
    <>
      <LibSection title="입력 필드">
        <div className="lib-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 14 }}>
          <div className="fld">
            <label className="fld-label">텍스트 입력 (Input)</label>
            <input className="input" defaultValue="우주인 시네마틱 — 시퀀스 03" />
          </div>
          <div className="fld">
            <label className="fld-label">긴 텍스트 (Textarea)</label>
            <textarea className="textarea" defaultValue="황금빛 해질녘, 빛나는 소금사막을 가로지르는 외로운 우주인."></textarea>
            <div className="counter">
              <span>0 / 5000</span>
              <span>한국어</span>
            </div>
          </div>
          <div className="fld">
            <label className="fld-label">선택 (Select)</label>
            <select className="select">
              <option>GPT Image 2</option>
              <option>Stable Diffusion XL</option>
              <option>DALL·E 3</option>
            </select>
          </div>
          <div className="fld">
            <label className="fld-label">검색</label>
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--fg-dim)" }}>
                <I.Search size={12} />
              </span>
              <input className="input" style={{ paddingLeft: 30 }} placeholder="프로젝트·노드·템플릿 검색..." />
            </div>
          </div>
        </div>
      </LibSection>

      <LibSection title="컨트롤">
        <div className="lib-row">
          <span className="lib-row-label">Toggle</span>
          <button
            onClick={() => setTog(!tog)}
            style={{
              width: 36, height: 20, borderRadius: 999,
              background: tog ? "var(--accent)" : "var(--bd)",
              position: "relative",
              transition: "background 120ms",
            }}
          >
            <span style={{
              position: "absolute", top: 2,
              left: tog ? 18 : 2,
              width: 16, height: 16, borderRadius: "50%",
              background: tog ? "var(--accent-900)" : "var(--bg-panel)",
              transition: "left 120ms",
            }}></span>
          </button>
          <span style={{ fontSize: 12, color: "var(--fg-mid)" }}>{tog ? "ON" : "OFF"}</span>
        </div>
        <div className="lib-row">
          <span className="lib-row-label">Slider</span>
          <div className="slider-row" style={{ flex: 1 }}>
            <input type="range" min="0" max="100" value={val} onChange={(e) => setVal(+e.target.value)} className="slider" />
            <span className="slider-val">{(val/100).toFixed(2)}</span>
          </div>
        </div>
        <div className="lib-row">
          <span className="lib-row-label">Stepper</span>
          <div className="stepper">
            <button onClick={() => setNum(Math.max(1, num - 1))}><I.Minus size={12} /></button>
            <span>{num}</span>
            <button onClick={() => setNum(num + 1)}><I.Plus size={12} /></button>
          </div>
        </div>
        <div className="lib-row">
          <span className="lib-row-label">Segmented</span>
          <div style={{ display: "flex", gap: 4, padding: 4, background: "var(--bg-input)", borderRadius: 6, border: "1px solid var(--bd-soft)" }}>
            {["opt1", "opt2", "opt3"].map((o) => (
              <button
                key={o}
                onClick={() => setPick(o)}
                className={pick === o ? "perm-opt active" : "perm-opt"}
                style={{
                  padding: "5px 12px", borderRadius: 4,
                  background: pick === o ? "var(--bg-card)" : "transparent",
                  color: pick === o ? "var(--fg)" : "var(--fg-mid)",
                  fontSize: 11.5, fontWeight: 500,
                }}
              >
                옵션 {o.slice(-1)}
              </button>
            ))}
          </div>
        </div>
        <div className="lib-row">
          <span className="lib-row-label">Radio</span>
          {[
            { id: "view", label: "보기 전용" },
            { id: "comment", label: "댓글" },
            { id: "edit", label: "편집" },
          ].map((r, i) => (
            <label key={r.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, cursor: "default" }}>
              <span style={{
                width: 16, height: 16, borderRadius: "50%",
                border: i === 1 ? "5px solid var(--accent)" : "2px solid var(--bd-strong)",
                background: i === 1 ? "var(--bg-panel)" : "transparent",
              }}></span>
              {r.label}
            </label>
          ))}
        </div>
      </LibSection>
    </>
  );
}

/* ─────────────────────────────────────────────
   FEEDBACK — alerts, toasts, badges, statuses
   ───────────────────────────────────────────── */
function FeedbackShowcase() {
  return (
    <>
      <LibSection title="상태 뱃지 & 닷">
        <div className="lib-row">
          {[
            { c: "var(--accent)", l: "실행 중", note: "running" },
            { c: "var(--out)", l: "완료", note: "done" },
            { c: "var(--err)", l: "오류", note: "error" },
            { c: "var(--fg-dim)", l: "대기", note: "idle" },
          ].map((b) => (
            <span key={b.l} style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "4px 10px",
              background: "var(--bg-card)",
              border: "1px solid var(--bd-soft)",
              borderRadius: 999,
              fontSize: 11.5,
            }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: b.c }}></span>
              <span>{b.l}</span>
              <span style={{ color: "var(--fg-faint)", fontFamily: "JetBrains Mono, monospace", fontSize: 10 }}>{b.note}</span>
            </span>
          ))}
        </div>
        <div className="lib-row">
          <span className="lib-row-label">노드 타입</span>
          {[
            { c: "var(--src)", l: "소스" },
            { c: "var(--gen)", l: "생성" },
            { c: "var(--out)", l: "출력" },
          ].map((b) => (
            <span key={b.l} className="src-tag">
              <span className="dot" style={{ background: b.c }}></span>
              {b.l}
            </span>
          ))}
        </div>
      </LibSection>

      <LibSection title="인라인 알림">
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr 1fr" }}>
          {[
            { c: "var(--out)", bg: "rgba(93,220,158,0.10)", bd: "rgba(93,220,158,0.3)", icon: "Check", t: "파이프라인 실행 완료", m: "결과를 미리보기 또는 내보내기로 확인하세요." },
            { c: "var(--accent)", bg: "var(--accent-soft)", bd: "color-mix(in oklch, var(--accent), transparent 60%)", icon: "Zap", t: "새 템플릿이 추가되었습니다", m: "기업홍보 카테고리에서 확인할 수 있습니다." },
            { c: "var(--warn)", bg: "rgba(255,179,64,0.10)", bd: "rgba(255,179,64,0.3)", icon: "Alert", t: "크레딧 잔량 20%", m: "충전을 권장합니다." },
            { c: "var(--err)", bg: "var(--err-soft)", bd: "rgba(255,93,108,0.3)", icon: "Alert", t: "프롬프트 노드를 연결하세요", m: "ImageGen 노드의 필수 포트가 비어 있습니다. (E002)" },
          ].map((a) => {
            const Ic = I[a.icon];
            return (
              <div key={a.t} style={{
                background: a.bg, border: `1px solid ${a.bd}`,
                borderRadius: 10, padding: 12,
                display: "flex", gap: 10,
              }}>
                <span style={{ color: a.c, flex: "0 0 auto" }}><Ic size={15} /></span>
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--fg)" }}>{a.t}</div>
                  <div style={{ fontSize: 11.5, color: "var(--fg-mid)", marginTop: 2 }}>{a.m}</div>
                </div>
              </div>
            );
          })}
        </div>
      </LibSection>

      <LibSection title="아바타">
        <div className="lib-row">
          {[
            { c: "linear-gradient(135deg,#5b9dff,#b274ff)", i: "현", s: 40 },
            { c: "linear-gradient(135deg,#ff5ad9,#5b9dff)", i: "지", s: 32 },
            { c: "linear-gradient(135deg,#5ddc9e,#4ddcff)", i: "S", s: 28 },
            { c: "var(--bg-card)", i: "?", s: 24, faint: true },
          ].map((a, i) => (
            <div key={i} style={{
              width: a.s, height: a.s, borderRadius: "50%",
              background: a.c,
              color: a.faint ? "var(--fg-dim)" : "white",
              fontSize: a.s * 0.4, fontWeight: 700,
              display: "grid", placeItems: "center",
              border: a.faint ? "1px dashed var(--bd)" : "none",
            }}>{a.i}</div>
          ))}
          <span style={{ marginLeft: 16, fontSize: 11.5, color: "var(--fg-dim)" }}>40 · 32 · 28 · 24 px</span>
        </div>
        <div className="lib-row">
          <span className="lib-row-label">스택</span>
          <div style={{ display: "flex" }}>
            {["현", "지", "S", "+3"].map((i, idx) => (
              <div key={idx} style={{
                width: 28, height: 28, borderRadius: "50%",
                background: idx === 3 ? "var(--bg-card)" : ["linear-gradient(135deg,#5b9dff,#b274ff)","linear-gradient(135deg,#ff5ad9,#5b9dff)","linear-gradient(135deg,#5ddc9e,#4ddcff)"][idx],
                color: idx === 3 ? "var(--fg-mid)" : "white",
                fontSize: 11, fontWeight: 700,
                display: "grid", placeItems: "center",
                marginLeft: idx === 0 ? 0 : -8,
                border: "2px solid var(--bg-panel)",
              }}>{i}</div>
            ))}
          </div>
        </div>
      </LibSection>
    </>
  );
}

/* ─────────────────────────────────────────────
   DATA DISPLAY — cards, list rows, tabs
   ───────────────────────────────────────────── */
function DataShowcase() {
  return (
    <>
      <LibSection title="카드">
        <div className="lib-grid">
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--bd-soft)", borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 12, color: "var(--fg-dim)", fontWeight: 500 }}>이번 달 사용량</div>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "JetBrains Mono, monospace", marginTop: 4 }}>1,248</div>
            <div style={{ fontSize: 11, color: "var(--accent)", marginTop: 4 }}>↑ 18% vs 지난 달</div>
          </div>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--bd-soft)", borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 12, color: "var(--fg-dim)", fontWeight: 500 }}>크레딧 잔량</div>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "JetBrains Mono, monospace", marginTop: 4 }}>2,300</div>
            <div style={{ height: 4, background: "var(--bd)", borderRadius: 2, overflow: "hidden", marginTop: 8 }}>
              <div style={{ height: "100%", background: "var(--warn)", width: "22%" }}></div>
            </div>
          </div>
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--bd-soft)", borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 12, color: "var(--fg-dim)", fontWeight: 500 }}>활성 프로젝트</div>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "JetBrains Mono, monospace", marginTop: 4 }}>12</div>
            <div style={{ fontSize: 11, color: "var(--fg-mid)", marginTop: 4 }}>3개 공유 · 9개 개인</div>
          </div>
        </div>
      </LibSection>

      <LibSection title="리스트 행">
        <div style={{ background: "var(--bg-panel)", border: "1px solid var(--bd-soft)", borderRadius: 10, overflow: "hidden" }}>
          {[
            { name: "우주인 시네마틱 — 시퀀스 03", meta: "5분 전 · 6 노드 · 1.2GB", state: "running" },
            { name: "브랜드 스토리 — 봄 캠페인", meta: "1시간 전 · 4 신 · 480MB", state: "done" },
            { name: "신제품 런칭 영상 v2", meta: "어제 · 6 신 · 720MB", state: "done" },
            { name: "사내 교육 인트로", meta: "3일 전 · 4 신 · 220MB", state: "error" },
          ].map((row, i) => (
            <div
              key={i}
              style={{
                padding: "12px 16px",
                borderBottom: i === 3 ? "none" : "1px solid var(--bd-soft)",
                display: "flex", alignItems: "center", gap: 12,
              }}
            >
              <div style={{ width: 32, height: 32, borderRadius: 6, background: "linear-gradient(135deg, var(--bg-input), var(--bg-card))", display: "grid", placeItems: "center", color: "var(--fg-faint)" }}>
                <I.Film size={14} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{row.name}</div>
                <div style={{ fontSize: 11, color: "var(--fg-dim)" }}>{row.meta}</div>
              </div>
              <span className={`sb dot ${row.state}`} style={{
                width: 8, height: 8, borderRadius: "50%",
                background: row.state === "running" ? "var(--accent)" : row.state === "done" ? "var(--out)" : "var(--err)",
              }}></span>
              <button className="btn btn-ghost btn-icon"><I.Drag size={13} /></button>
            </div>
          ))}
        </div>
      </LibSection>

      <LibSection title="탭">
        <div style={{ borderBottom: "1px solid var(--bd-soft)", paddingLeft: 18, display: "flex", gap: 4 }}>
          {["개요", "노드", "버전 기록", "공유 설정", "활동"].map((tab, i) => (
            <div key={tab} className={`tab ${i === 0 ? "active" : ""}`}>{tab}</div>
          ))}
        </div>
      </LibSection>
    </>
  );
}

/* ─────────────────────────────────────────────
   SECTION HELPER
   ───────────────────────────────────────────── */
function LibSection({ title, desc, children }) {
  return (
    <div className="lib-sect">
      <div className="lib-sect-head">
        <h2>{title}</h2>
        {desc && <span className="lib-sect-desc">{desc}</span>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {children}
      </div>
    </div>
  );
}

Object.assign(window, { ComponentLibrary });
