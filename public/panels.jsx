// panels.jsx — TopBar, Palette, Inspector, StatusBar, ShareModal
// Loads after icons.jsx.

const { useState, useEffect, useRef, Fragment } = React;

/* ─────────────────────────────────────────────
   TOPBAR
   ───────────────────────────────────────────── */
function TopBar({ fileName, setFileName, isRunning, onRun, onStop, onShare, onChat, hasError, extraActions }) {
  return (
    <div className="topbar">
      <div className="tb">
        <div className="tb-logo">
          <div className="tb-logo-mark">H</div>
          <span>힉스필드</span>
        </div>
        <div className="tb-divider"></div>
        <div className="tb-filename">
          <input
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            spellCheck={false}
          />
          <div className="tb-save-status">
            <span className="dot"></span>
            <span>저장됨</span>
          </div>
        </div>
        <div className="tb-spacer"></div>
        <div className="tb-actions">
          <button className="btn btn-ghost" onClick={onChat}>
            <I.Chat size={14} />
            <span>팀채팅</span>
          </button>
          {isRunning ? (
            <button className="btn btn-danger" onClick={onStop}>
              <I.Stop size={12} />
              <span>중지</span>
            </button>
          ) : hasError ? (
            <button className="btn btn-primary" onClick={onRun}>
              <I.Play size={11} />
              <span>다시 실행</span>
            </button>
          ) : (
            <button className="btn btn-primary" onClick={onRun}>
              <I.Play size={11} />
              <span>실행</span>
            </button>
          )}
          <button className="btn btn-secondary" onClick={onShare}>
            <I.Share size={13} />
            <span>공유</span>
          </button>
          {extraActions}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   PALETTE
   ───────────────────────────────────────────── */
const PALETTE_GROUPS = [
  {
    id: "src",
    title: "소스",
    color: "var(--src)",
    nodes: [
      { type: "TextPrompt", icon: "Text", desc: "텍스트 프롬프트 입력" },
      { type: "ImageUpload", icon: "Image", desc: "이미지 파일 업로드" },
      { type: "VideoUpload", icon: "Video", desc: "영상 파일 업로드" },
      { type: "StyleRef", icon: "Palette", desc: "스타일 참조 이미지" },
    ],
  },
  {
    id: "gen",
    title: "생성",
    color: "var(--gen)",
    nodes: [
      { type: "ImageGen", icon: "Sparkles", desc: "텍스트/이미지로 이미지 생성" },
      { type: "Img2Video", icon: "Film", desc: "이미지를 영상 클립으로 변환" },
      { type: "VideoConcat", icon: "Layers", desc: "여러 영상 클립 이어붙이기" },
      { type: "IntroRenderer", icon: "Film", label: "인트로 렌더러", desc: "인트로 영상 생성" },
      { type: "MockupRenderer", icon: "Layers", label: "목업 렌더러", desc: "목업+텍스트 영상 생성" },
      { type: "HeroRenderer", icon: "Layout", label: "히어로 렌더러", desc: "히어로 슬라이드 영상 생성" },
      { type: "OutroRenderer", icon: "Star", label: "아웃트로 렌더러", desc: "협업 로고 최종 씬 생성" },
    ],
  },
  {
    id: "out",
    title: "출력",
    color: "var(--out)",
    nodes: [
      { type: "Preview", icon: "Eye", desc: "결과 인라인 미리보기" },
      { type: "Export", icon: "Download", desc: "최종 파일 내보내기" },
    ],
  },
];

function Palette({ recent, onPaletteDragStart }) {
  const [query, setQuery] = useState("");
  const filtered = PALETTE_GROUPS.map((g) => ({
    ...g,
    nodes: g.nodes.filter((n) => n.type.toLowerCase().includes(query.toLowerCase())),
  })).filter((g) => g.nodes.length > 0);

  return (
    <div className="palette">
      <div className="pal-search">
        <div className="pal-search-wrap">
          <span className="pal-search-icon"><I.Search size={12} /></span>
          <input
            placeholder="노드 검색..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      <div className="pal-body">
        {filtered.map((group) => (
          <div key={group.id} style={{display:"contents"}}>
            <div className="pal-sect">
              <span className="pal-sect-title">{group.title}</span>
              <span className="pal-sect-count">{group.nodes.length}</span>
            </div>
            {group.nodes.map((n) => {
              const IconC = I[n.icon];
              return (
                <div
                  key={n.type}
                  className="pal-item"
                  draggable
                  onDragStart={(e) => { e.dataTransfer.setData("text/plain", n.type); onPaletteDragStart && onPaletteDragStart(n.type); }}
                  onMouseDown={(e) => onPaletteDragStart && onPaletteDragStart(n.type, e)}
                >
                  <span className="pal-item-dot" style={{ background: group.color }}></span>
                  <span className="pal-item-icon"><IconC size={13} /></span>
                  <span className="pal-item-name">{n.type}</span>
                  <span className="pal-item-tooltip">{n.desc}</span>
                </div>
              );
            })}
          </div>
        ))}

        {recent && recent.length > 0 && (
          <div style={{display:"contents"}}>
            <div className="pal-sect" style={{ marginTop: 12 }}>
              <span className="pal-sect-title">최근 사용</span>
              <span className="pal-sect-count">{recent.length}</span>
            </div>
            {recent.map((r) => {
              const grp = PALETTE_GROUPS.find((g) => g.nodes.find((n) => n.type === r));
              const node = grp?.nodes.find((n) => n.type === r);
              if (!node) return null;
              const IconC = I[node.icon];
              return (
                <div key={r} className="pal-item">
                  <span className="pal-item-dot" style={{ background: grp.color }}></span>
                  <span className="pal-item-icon"><IconC size={13} /></span>
                  <span className="pal-item-name">{node.type}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   INSPECTOR
   ───────────────────────────────────────────── */
function Section({ title, action, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`ins-sect ${open ? "open" : ""}`}>
      <div className="ins-sect-head" onClick={() => setOpen(!open)}>
        <span className="ins-sect-title">{title}</span>
        <div className="flex gap-2" style={{ alignItems: "center" }}>
          {action}
          <span className="ins-sect-chevron"><I.Chevron size={12} /></span>
        </div>
      </div>
      <div className="ins-sect-body">{children}</div>
    </div>
  );
}

function Stepper({ value, min = 1, max = 99, onChange }) {
  return (
    <div className="stepper">
      <button onClick={() => onChange(Math.max(min, value - 1))}><I.Minus size={12} /></button>
      <span>{value}</span>
      <button onClick={() => onChange(Math.min(max, value + 1))}><I.Plus size={12} /></button>
    </div>
  );
}

function TextSequenceEditor({ value, onChange }) {
  const add = () => {
    const last = value[value.length - 1];
    const show = last ? last.hide + 1 : 0;
    onChange([...value, { text: '', show, hide: show + 3 }]);
  };
  const update = (i, field, val) => {
    const next = value.map((item, idx) =>
      idx === i ? { ...item, [field]: field === 'text' ? val : Number(val) } : item
    );
    onChange(next);
  };
  const remove = (i) => onChange(value.filter((_, idx) => idx !== i));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {value.map((item, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 4,
          background: 'var(--bg-card)', borderRadius: 6, padding: '8px 10px' }}>
          <textarea className="textarea" rows={2} value={item.text}
            onChange={e => update(i, 'text', e.target.value)}
            placeholder="설명 텍스트" />
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 11 }}>
            <span className="fg-dim">등장</span>
            <input type="number" className="input" style={{ width: 52 }}
              value={item.show} min={0} onChange={e => update(i, 'show', e.target.value)} />
            <span className="fg-dim">s 소멸</span>
            <input type="number" className="input" style={{ width: 52 }}
              value={item.hide} min={0} onChange={e => update(i, 'hide', e.target.value)} />
            <span className="fg-dim">s</span>
            <button className="btn btn-ghost btn-sm" onClick={() => remove(i)}
              style={{ marginLeft: 'auto', color: 'var(--err)' }}>✕</button>
          </div>
        </div>
      ))}
      <button className="btn btn-secondary btn-sm" onClick={add}>+ 텍스트 추가</button>
    </div>
  );
}

const TRANSITION_OPTIONS = [
  { value: 'none',      label: '컷',           desc: '전환 없이 바로 이어짐' },
  { value: 'fade',      label: '페이드 블랙',   desc: '화면이 어두워졌다 밝아짐' },
  { value: 'dissolve',  label: '디졸브',        desc: '두 장면이 겹쳐서 자연스럽게 전환' },
  { value: 'whiteout',  label: '화이트아웃',    desc: '화면이 하얗게 번쩍이며 전환' },
];

function EdgeInspector({ edge, allNodes, onEdgeTransitionChange }) {
  const fromNode = allNodes.find(n => n.id === edge.from);
  const toNode   = allNodes.find(n => n.id === edge.to);
  const edgeKey  = `${edge.from}__${edge.to}`;
  const tr = edge.transition || { type: 'none', duration: 0.5 };

  return (
    <div className="inspector">
      <div className="ins-head">
        <div className="ins-head-row">
          <div className="ins-name">전환 효과</div>
        </div>
        <div className="ins-meta" style={{ gap: 4 }}>
          <span style={{ color: 'var(--gen)' }}>{fromNode?.label || edge.from}</span>
          <span style={{ color: 'var(--fg-dim)' }}>→</span>
          <span style={{ color: 'var(--gen)' }}>{toNode?.label || edge.to}</span>
        </div>
      </div>
      <div className="ins-body">
        <div className="fld-section open">
          <div className="fld-section-label">전환 유형</div>
          <div className="edge-transition-list">
            {TRANSITION_OPTIONS.map(opt => (
              <label
                key={opt.value}
                className={`edge-tr-option${tr.type === opt.value ? ' active' : ''}`}
                onClick={() => onEdgeTransitionChange(edgeKey, 'type', opt.value)}
              >
                <span className="edge-tr-radio">{tr.type === opt.value ? '●' : '○'}</span>
                <span className="edge-tr-info">
                  <span className="edge-tr-label">{opt.label}</span>
                  <span className="edge-tr-desc">{opt.desc}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
        {tr.type !== 'none' && (
          <div className="fld-section open" style={{ marginTop: 12 }}>
            <div className="fld-section-label">전환 시간</div>
            <div className="fld" style={{ marginTop: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  type="range" min="0.2" max="2.0" step="0.1"
                  value={tr.duration ?? 0.5}
                  onChange={e => onEdgeTransitionChange(edgeKey, 'duration', parseFloat(e.target.value))}
                  style={{ flex: 1 }}
                />
                <span className="mono" style={{ fontSize: 12, minWidth: 32, textAlign: 'right' }}>
                  {(tr.duration ?? 0.5).toFixed(1)}s
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Inspector({ node, allNodes, onFocus, onConfigChange, selectedEdge, onEdgeTransitionChange }) {
  if (selectedEdge) {
    return (
      <EdgeInspector
        edge={selectedEdge}
        allNodes={allNodes}
        onEdgeTransitionChange={onEdgeTransitionChange}
      />
    );
  }

  if (!node) {
    return (
      <div className="inspector">
        <div className="ins-empty">
          <div className="ins-empty-icon"><I.Settings size={18} /></div>
          <div style={{ fontWeight: 500, color: "var(--fg-mid)", marginBottom: 4 }}>
            노드를 선택하세요
          </div>
          <div style={{ fontSize: 11.5 }}>
            노드를 클릭하면 속성을<br/>여기에서 편집할 수 있습니다
          </div>
        </div>
      </div>
    );
  }

  const groupInfo = PALETTE_GROUPS.find((g) => g.nodes.find((n) => n.type === node.type));
  const stateBadge = {
    idle: { label: "대기", color: "var(--fg-dim)" },
    running: { label: "실행 중", color: "var(--accent)" },
    done: { label: "완료", color: "var(--out)" },
    error: { label: "오류", color: "var(--err)" },
  }[node.state || "idle"];

  return (
    <div className="inspector">
      <div className="ins-head">
        <div className="ins-head-row">
          <div className="ins-name" contentEditable suppressContentEditableWarning>{node.label || node.type}</div>
        </div>
        <div className="ins-meta">
          <span className="dot" style={{ background: groupInfo?.color }}></span>
          <span>{node.type}</span>
          <span style={{ color: "var(--bd)" }}>·</span>
          <span style={{ color: stateBadge.color }}>{stateBadge.label}</span>
        </div>
      </div>
      <div className="ins-body">
        {renderInspectorBody(node, allNodes, onFocus, onConfigChange)}
      </div>
    </div>
  );
}

function renderInspectorBody(node, allNodes, onFocus, onConfigChange) {
  switch (node.type) {
    case 'IntroRenderer': return (
      <>
        <Section title="텍스트 / 로고" defaultOpen>
          <div className="fld">
            <label className="fld-label">브랜드명</label>
            <input className="input" value={node.config?.brandName || ''}
              onChange={e => onConfigChange(node.id, 'brandName', e.target.value)} />
          </div>
          <div className="fld">
            <label className="fld-label">브랜드명 폰트 크기 (px)</label>
            <input className="input" type="number" min="16" max="80"
              value={node.config?.brandFontSize ?? 32}
              onChange={e => onConfigChange(node.id, 'brandFontSize', Number(e.target.value))} />
          </div>
          <div className="fld">
            <label className="fld-label">제품명</label>
            <input className="input" value={node.config?.productName || ''}
              onChange={e => onConfigChange(node.id, 'productName', e.target.value)} />
          </div>
          <div className="fld">
            <label className="fld-label">제품명 폰트 크기 (px)</label>
            <input className="input" type="number" min="24" max="160"
              value={node.config?.productFontSize ?? 64}
              onChange={e => onConfigChange(node.id, 'productFontSize', Number(e.target.value))} />
          </div>
          <div className="fld">
            <label className="fld-label">영문 부제목 (선택)</label>
            <input className="input" value={node.config?.subTitle || ''}
              placeholder="예: Energy One Solution"
              onChange={e => onConfigChange(node.id, 'subTitle', e.target.value)} />
          </div>
          <div className="fld">
            <label className="fld-label">브랜드 색상</label>
            <input type="color" value={node.config?.colorTheme || '#0099ff'}
              onChange={e => onConfigChange(node.id, 'colorTheme', e.target.value)}
              style={{ width: '100%', height: 36, borderRadius: 6, border: 'none', cursor: 'pointer' }} />
          </div>
          <div className="fld">
            <label className="fld-label">로고 파일</label>
            <input type="file" accept="image/*"
              onChange={async e => {
                const path = await window.__uploadFile?.(e.target.files[0]);
                if (path) onConfigChange(node.id, 'logo', path);
              }} />
          </div>
        </Section>

        <Section title="데코 선 스타일">
          <div className="fld">
            <label className="fld-label">데코 스타일</label>
            <select className="select" value={node.config?.decoStyle || 'wave'}
              onChange={e => onConfigChange(node.id, 'decoStyle', e.target.value)}>
              <option value="wave">웨이브 (기본)</option>
              <option value="cursive">커시브 붓터치</option>
              <option value="none">없음</option>
            </select>
          </div>
          <div className="fld">
            <label className="fld-label">선 굵기 (px, 비워두면 스타일 기본값)</label>
            <input className="input" type="number" min="2" max="60"
              value={node.config?.decoStrokeWidth ?? ''}
              placeholder="기본값"
              onChange={e => {
                const v = e.target.value === '' ? null : Number(e.target.value);
                onConfigChange(node.id, 'decoStrokeWidth', v);
              }} />
          </div>
          <div className="fld" style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <label className="fld-label">위치 Top (px)</label>
              <input className="input" type="number"
                value={node.config?.decoTop ?? 40}
                onChange={e => onConfigChange(node.id, 'decoTop', Number(e.target.value))} />
            </div>
            <div style={{ flex: 1 }}>
              <label className="fld-label">Left (px)</label>
              <input className="input" type="number"
                value={node.config?.decoLeft ?? 40}
                onChange={e => onConfigChange(node.id, 'decoLeft', Number(e.target.value))} />
            </div>
          </div>
          <div className="fld" style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <label className="fld-label">너비 (px)</label>
              <input className="input" type="number" min="100" max="700"
                value={node.config?.decoWidth ?? 560}
                onChange={e => onConfigChange(node.id, 'decoWidth', Number(e.target.value))} />
            </div>
            <div style={{ flex: 1 }}>
              <label className="fld-label">높이 (px)</label>
              <input className="input" type="number" min="100" max="600"
                value={node.config?.decoHeight ?? 380}
                onChange={e => onConfigChange(node.id, 'decoHeight', Number(e.target.value))} />
            </div>
          </div>
        </Section>

        <Section title="원형 이미지 그리드">
          <div className="fld">
            <label className="fld-label">원 크기 (px, 기본 320)</label>
            <input className="input" type="number" min="100" max="500"
              value={node.config?.circleSize ?? 320}
              onChange={e => onConfigChange(node.id, 'circleSize', Number(e.target.value))} />
          </div>
          <div className="fld">
            <label className="fld-label">원 간격 (px, 기본 28)</label>
            <input className="input" type="number" min="0" max="100"
              value={node.config?.circleGap ?? 28}
              onChange={e => onConfigChange(node.id, 'circleGap', Number(e.target.value))} />
          </div>
          <div className="fld">
            <label className="fld-label">영상 클립 (최대 4개)</label>
            <input type="file" accept="video/*" multiple
              onChange={async e => {
                const files = Array.from(e.target.files).slice(0, 4);
                const paths = await Promise.all(files.map(f => window.__uploadFile?.(f)));
                onConfigChange(node.id, 'videos', paths.filter(Boolean));
              }} />
          </div>
        </Section>
      </>
    );

    case 'MockupRenderer': return (
      <>
        <Section title="목업 설정" defaultOpen>
          <div className="fld">
            <label className="fld-label">목업 타입</label>
            <select className="select" value={node.config?.mockupType || 'macbook'}
              onChange={e => onConfigChange(node.id, 'mockupType', e.target.value)}>
              <option value="macbook">MacBook (PC)</option>
              <option value="iphone">iPhone (모바일)</option>
            </select>
          </div>
          <div className="fld">
            <label className="fld-label">기능 뱃지</label>
            <input className="input" value={node.config?.badge || ''}
              onChange={e => onConfigChange(node.id, 'badge', e.target.value)}
              placeholder="예: HR PC화면" />
          </div>
          <div className="fld">
            <label className="fld-label">헤드라인</label>
            <textarea className="textarea" rows={2} value={node.config?.headline || ''}
              onChange={e => onConfigChange(node.id, 'headline', e.target.value)}
              placeholder="줄바꿈은 \n으로 입력" />
          </div>
          <div className="fld">
            <label className="fld-label">프로토타입 녹화 영상</label>
            <input type="file" accept="video/*"
              onChange={async e => {
                const path = await window.__uploadFile?.(e.target.files[0]);
                if (path) onConfigChange(node.id, 'video', path);
              }} />
            {node.config?.video && <div className="fg-dim" style={{fontSize:11, marginTop:4}}>{node.config.video}</div>}
          </div>
        </Section>
        <Section title="텍스트 시퀀스">
          <TextSequenceEditor
            value={node.config?.textSequence || []}
            onChange={seq => onConfigChange(node.id, 'textSequence', seq)}
          />
        </Section>
      </>
    );

    case 'HeroRenderer': return (
      <>
        <Section title="히어로 설정" defaultOpen>
          <div className="fld">
            <label className="fld-label">헤드라인</label>
            <textarea className="textarea" rows={3} value={node.config?.headline || ''}
              onChange={e => onConfigChange(node.id, 'headline', e.target.value)}
              placeholder="줄바꿈은 \n으로 입력" />
          </div>
          <div className="fld">
            <label className="fld-label">부제목 / 설명</label>
            <textarea className="textarea" rows={2} value={node.config?.subText || ''}
              onChange={e => onConfigChange(node.id, 'subText', e.target.value)}
              placeholder="2줄 이내 설명 텍스트" />
          </div>
          <div className="fld">
            <label className="fld-label">프로세스 흐름</label>
            <input className="input" value={node.config?.flowText || ''}
              onChange={e => onConfigChange(node.id, 'flowText', e.target.value)}
              placeholder="예: 발주 → 입찰 → 계약 → 진행 → 결산" />
          </div>
          <div className="fld">
            <label className="fld-label">브랜드 색상</label>
            <input type="color" value={node.config?.colorTheme || '#0055cc'}
              onChange={e => onConfigChange(node.id, 'colorTheme', e.target.value)}
              style={{ width: '100%', height: 36, borderRadius: 6, border: 'none', cursor: 'pointer' }} />
          </div>
          <div className="fld">
            <label className="fld-label">원형 영상</label>
            <input type="file" accept="video/*"
              onChange={async e => {
                const path = await window.__uploadFile?.(e.target.files[0]);
                if (path) onConfigChange(node.id, 'video', path);
              }} />
            {node.config?.video && <div className="fg-dim" style={{fontSize:11, marginTop:4}}>{node.config.video}</div>}
          </div>
          <div className="fld">
            <label className="fld-label">재생 시간 (ms)</label>
            <input type="number" className="input" value={node.config?.duration ?? 8000}
              min={3000} step={500}
              onChange={e => onConfigChange(node.id, 'duration', Number(e.target.value))} />
          </div>
        </Section>
      </>
    );

    case 'OutroRenderer': return (
      <>
        <Section title="아웃트로 설정" defaultOpen>
          <div className="fld">
            <label className="fld-label">고객사명</label>
            <input className="input" value={node.config?.clientName || ''}
              onChange={e => onConfigChange(node.id, 'clientName', e.target.value)}
              placeholder="예: 대한제분그룹" />
          </div>
          <div className="fld">
            <label className="fld-label">고객사 로고</label>
            <input type="file" accept="image/*"
              onChange={async e => {
                const p = await window.__uploadFile?.(e.target.files[0]);
                if (p) onConfigChange(node.id, 'clientLogo', p);
              }} />
            {node.config?.clientLogo && <div className="fg-dim" style={{fontSize:11,marginTop:4}}>{node.config.clientLogo}</div>}
          </div>
          <div className="fld">
            <label className="fld-label">파트너명</label>
            <input className="input" value={node.config?.partnerName || 'GS ITM'}
              onChange={e => onConfigChange(node.id, 'partnerName', e.target.value)} />
          </div>
          <div className="fld">
            <label className="fld-label">파트너 로고</label>
            <input type="file" accept="image/*"
              onChange={async e => {
                const p = await window.__uploadFile?.(e.target.files[0]);
                if (p) onConfigChange(node.id, 'partnerLogo', p);
              }} />
            {node.config?.partnerLogo && <div className="fg-dim" style={{fontSize:11,marginTop:4}}>{node.config.partnerLogo}</div>}
          </div>
          <div className="fld">
            <label className="fld-label">재생 시간 (ms)</label>
            <input type="number" className="input" value={node.config?.duration ?? 5000}
              min={2000} step={500}
              onChange={e => onConfigChange(node.id, 'duration', Number(e.target.value))} />
          </div>
        </Section>
      </>
    );

    default: break;
  }

  if (node.type === "ImageGen") {
    return (
      <div style={{display:"contents"}}>
        <Section title="Model">
          <div className="fld">
            <select className="select" defaultValue="gpt-image-2">
              <option value="gpt-image-2">GPT Image 2</option>
              <option value="sd-xl">Stable Diffusion XL</option>
              <option value="dalle-3">DALL·E 3</option>
              <option value="flux-pro">Flux Pro</option>
            </select>
          </div>
        </Section>
        <Section title="Prompt">
          <div className="fld">
            <textarea
              className="textarea"
              defaultValue="A cinematic scene of a lone astronaut walking across a glowing salt flat at golden hour, ultra-detailed, anamorphic lens, soft volumetric light"
            />
            <div className="counter">
              <span>긍정 프롬프트</span>
              <span>148 / 5000</span>
            </div>
          </div>
          <div className="fld">
            <label className="fld-label">제외할 요소 (Negative)</label>
            <textarea className="textarea" style={{ minHeight: 50 }} defaultValue="low quality, blurry, watermark" />
          </div>
        </Section>
        <Section title="Config">
          <div className="fld">
            <label className="fld-label">Aspect Ratio</label>
            <select className="select" defaultValue="16:9">
              <option>1:1</option>
              <option>16:9</option>
              <option>9:16</option>
              <option>4:3</option>
            </select>
          </div>
          <div className="fld">
            <label className="fld-label">Resolution</label>
            <select className="select" defaultValue="2k">
              <option value="1k">1K (1024)</option>
              <option value="2k">2K (2048)</option>
              <option value="4k">4K (4096)</option>
            </select>
          </div>
          <div className="fld">
            <label className="fld-label">Quality</label>
            <select className="select" defaultValue="high">
              <option value="standard">Standard</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="fld">
            <label className="fld-label">Batch Size</label>
            <Stepper value={1} min={1} max={4} onChange={() => {}} />
          </div>
        </Section>
        <Section title="Sources">
          <div className="flex gap-1" style={{ flexWrap: "wrap" }}>
            {(node.sources || []).map((s) => {
              const src = allNodes.find((n) => n.id === s);
              if (!src) return null;
              const grp = PALETTE_GROUPS.find((g) => g.nodes.find((n) => n.type === src.type));
              return (
                <div key={s} className="src-tag" onClick={() => onFocus(s)}>
                  <span className="dot" style={{ background: grp?.color }}></span>
                  {src.label || src.type}
                </div>
              );
            })}
            {(!node.sources || node.sources.length === 0) && (
              <div className="muted" style={{ fontSize: 11 }}>연결된 소스가 없습니다</div>
            )}
          </div>
        </Section>
      </div>
    );
  }

  if (node.type === "TextPrompt") {
    return (
      <div style={{display:"contents"}}>
        <Section title="Prompt">
          <div className="fld">
            <textarea
              className="textarea"
              defaultValue={node.config?.text || "황금빛 해질녘, 빛나는 소금사막을 가로지르는 외로운 우주인. 시네마틱 와이드 샷, 아나모픽 렌즈, 부드러운 볼류메트릭 라이팅"}
            />
            <div className="counter">
              <span>긍정 프롬프트</span>
              <span>62 / 5000</span>
            </div>
          </div>
        </Section>
        <Section title="Language">
          <select className="select" defaultValue="ko">
            <option value="ko">한국어</option>
            <option value="en">English</option>
            <option value="ja">日本語</option>
          </select>
        </Section>
      </div>
    );
  }

  if (node.type === "Img2Video") {
    return (
      <div style={{display:"contents"}}>
        <Section title="Model">
          <select className="select" defaultValue="runway-gen4">
            <option value="runway-gen4">Runway Gen-4</option>
            <option value="kling-1.6">Kling 1.6</option>
            <option value="veo-3">Google Veo 3</option>
          </select>
        </Section>
        <Section title="Config">
          <div className="fld">
            <label className="fld-label">Duration</label>
            <select className="select" defaultValue="5s">
              <option>5s</option>
              <option>10s</option>
            </select>
          </div>
          <div className="fld">
            <label className="fld-label">Motion Strength</label>
            <div className="slider-row">
              <input type="range" min="0" max="100" defaultValue="55" className="slider" />
              <span className="slider-val">0.55</span>
            </div>
          </div>
          <div className="fld">
            <label className="fld-label">FPS</label>
            <select className="select" defaultValue="24">
              <option>24</option>
              <option>30</option>
              <option>60</option>
            </select>
          </div>
        </Section>
      </div>
    );
  }

  if (node.type === "VideoConcat") {
    return (
      <div style={{display:"contents"}}>
        <Section title="Transition">
          <div className="fld">
            <select className="select" defaultValue="dissolve">
              <option value="cut">Cut</option>
              <option value="fade">Fade</option>
              <option value="dissolve">Dissolve</option>
            </select>
          </div>
          <div className="fld">
            <label className="fld-label">Transition Duration</label>
            <div className="slider-row">
              <input type="range" min="0" max="20" defaultValue="5" className="slider" />
              <span className="slider-val">0.5s</span>
            </div>
          </div>
        </Section>
        <Section title="Audio">
          <div className="fld">
            <label className="fld-label">BGM</label>
            <div className="input" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ color: "var(--fg-dim)" }}>파일을 드롭하거나 선택</span>
              <I.Plus size={12} />
            </div>
          </div>
        </Section>
      </div>
    );
  }

  if (node.type === "Export") {
    return (
      <div style={{display:"contents"}}>
        <Section title="Format">
          <select className="select" defaultValue="mp4">
            <option value="mp4">MP4</option>
            <option value="mov">MOV</option>
            <option value="gif">GIF</option>
            <option value="png">PNG</option>
          </select>
        </Section>
        <Section title="Filename">
          <input className="input" defaultValue="hitchfield-export-01" />
        </Section>
        <Section title="Quality">
          <select className="select" defaultValue="high">
            <option>Standard</option>
            <option>High</option>
            <option>Ultra</option>
          </select>
        </Section>
      </div>
    );
  }

  if (node.type === "StyleRef") {
    return (
      <div style={{display:"contents"}}>
        <Section title="Reference">
          <div className="fld" style={{ aspectRatio: "1/1", width: "100%" }}>
            <image-slot id={`inspector-styleref-${node.id}`} placeholder="스타일 참조 드롭" style={{ width: "100%", height: "100%", display: "block" }}></image-slot>
          </div>
        </Section>
        <Section title="Strength">
          <div className="slider-row">
            <input type="range" min="0" max="100" defaultValue="70" className="slider" />
            <span className="slider-val">0.70</span>
          </div>
        </Section>
      </div>
    );
  }

  if (node.type === "Preview") {
    return (
      <Section title="Source">
        <div className="muted" style={{ fontSize: 11.5 }}>
          연결된 소스의 결과를 표시합니다. 별도 설정 없음.
        </div>
      </Section>
    );
  }

  return null;
}

/* ─────────────────────────────────────────────
   STATUSBAR
   ───────────────────────────────────────────── */
function StatusBar({ selectedCount, state, currentNodeName, progress, total }) {
  let centerText = "준비 완료";
  let centerDot = "";
  if (state === "running") {
    centerText = currentNodeName ? `실행 중 — ${currentNodeName} 처리 중...` : "실행 중...";
    centerDot = "running";
  } else if (state === "done") {
    centerText = "파이프라인 완료";
    centerDot = "done";
  } else if (state === "error") {
    centerText = "오류 — 연결을 확인하세요";
    centerDot = "err";
  }

  return (
    <div className="statusbar">
      <div className="sb">
        <div className="sb-left">
          <span>{selectedCount > 0 ? `${selectedCount}개 선택됨` : "선택 없음"}</span>
        </div>
        <div className="sb-center">
          <span className={`dot ${centerDot}`}></span>
          <span>{centerText}</span>
        </div>
        <div className="sb-right">
          <span style={{ fontVariantNumeric: "tabular-nums" }}>{progress} / {total} 노드 완료</span>
          <div className="sb-progress">
            <div style={{ width: `${(progress / total) * 100}%` }}></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SHARE / EXPORT MODAL
   ───────────────────────────────────────────── */
function ShareModal({ onClose }) {
  const [tab, setTab] = useState("export");
  const [format, setFormat] = useState("mp4");
  const [perm, setPerm] = useState("view");
  const [copied, setCopied] = useState(false);

  const formats = [
    { id: "mp4", name: "MP4 영상", size: "~42 MB", icon: "Video" },
    { id: "gif", name: "GIF", size: "~8 MB", icon: "Film" },
    { id: "png", name: "PNG 이미지", size: "~2.4 MB", icon: "Image" },
    { id: "zip", name: "ZIP 전체", size: "~58 MB", icon: "Folder" },
  ];

  const link = "https://hitchfield.ai/c/u3kP4-9fLqA";

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">내보내기 및 공유</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><I.X size={14} /></button>
        </div>
        <div className="tabs">
          <div className={`tab ${tab === "export" ? "active" : ""}`} onClick={() => setTab("export")}>내보내기</div>
          <div className={`tab ${tab === "share" ? "active" : ""}`} onClick={() => setTab("share")}>공유</div>
        </div>
        <div className="modal-body">
          {tab === "export" ? (
            <div style={{display:"contents"}}>
              <div style={{ fontSize: 11, color: "var(--fg-mid)", marginBottom: 8, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" }}>포맷</div>
              <div className="fmt-grid">
                {formats.map((f) => {
                  const IconC = I[f.icon];
                  return (
                    <div
                      key={f.id}
                      className={`fmt-card ${format === f.id ? "selected" : ""}`}
                      onClick={() => setFormat(f.id)}
                    >
                      <div className="fmt-icon"><IconC size={20} /></div>
                      <div className="fmt-name">{f.name}</div>
                      <div className="fmt-size">{f.size}</div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 18 }}>
                <div className="fld">
                  <label className="fld-label">품질</label>
                  <select className="select" defaultValue="high">
                    <option>Standard</option>
                    <option>High</option>
                    <option>Ultra (느림)</option>
                  </select>
                </div>
                <div className="fld">
                  <label className="fld-label">파일명</label>
                  <input className="input" defaultValue="hitchfield-export-01" />
                </div>
              </div>
            </div>
          ) : (
            <div style={{display:"contents"}}>
              <div className="fld">
                <label className="fld-label">공유 링크</label>
                <div className="copy-row">
                  <input className="input" value={link} readOnly />
                  <button
                    className="btn btn-secondary"
                    onClick={() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                  >
                    {copied ? <I.Check size={13} /> : <I.Copy size={13} />}
                    <span>{copied ? "복사됨" : "복사"}</span>
                  </button>
                </div>
              </div>
              <div className="fld">
                <label className="fld-label">권한</label>
                <div className="perm-row">
                  {[
                    { id: "view", label: "보기 전용" },
                    { id: "comment", label: "댓글" },
                    { id: "edit", label: "편집" },
                  ].map((p) => (
                    <div key={p.id} className={`perm-opt ${perm === p.id ? "active" : ""}`} onClick={() => setPerm(p.id)}>
                      {p.label}
                    </div>
                  ))}
                </div>
              </div>
              <div className="fld">
                <label className="fld-label">팀원 초대</label>
                <div className="copy-row">
                  <input className="input" placeholder="이메일 주소를 입력하세요" />
                  <button className="btn btn-secondary">초대</button>
                </div>
              </div>
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 11, color: "var(--fg-mid)", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>현재 팀원</div>
                {[
                  { name: "현우 김", email: "hyunwoo@studio.co", color: "#5b9dff", initial: "현", role: "owner" },
                  { name: "지민 박", email: "jimin@studio.co", color: "#b274ff", initial: "지", role: "edit" },
                  { name: "Soyeon Lee", email: "soyeon@studio.co", color: "#5ddc9e", initial: "S", role: "comment" },
                ].map((m) => (
                  <div key={m.email} className="member-row">
                    <div className="avatar" style={{ background: `${m.color}33`, color: m.color }}>{m.initial}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 500 }}>{m.name}</div>
                      <div style={{ fontSize: 11, color: "var(--fg-dim)" }}>{m.email}</div>
                    </div>
                    <div style={{ fontSize: 11, color: "var(--fg-dim)" }}>
                      {m.role === "owner" ? "소유자" : m.role === "edit" ? "편집 가능" : "댓글 가능"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="modal-foot">
          <button className="btn btn-ghost" onClick={onClose}>취소</button>
          {tab === "export" ? (
            <button className="btn btn-primary"><I.Download size={12} /><span>내보내기 시작</span></button>
          ) : (
            <button className="btn btn-primary"><I.Link size={12} /><span>링크 공유</span></button>
          )}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, {
  TopBar, Palette, Inspector, StatusBar, ShareModal,
  PALETTE_GROUPS,
});
