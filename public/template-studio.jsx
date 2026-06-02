// template-studio.jsx — 렌더러 HTML 템플릿 관리 페이지

const {
  useState: useSt,
  useEffect: useEf,
  useRef: useRf,
} = React;

// ── 메인 컴포넌트 ─────────────────────────────────────────────
function TemplateStudio({ onClose }) {
  const [templates, setTemplates] = useSt([]);
  const [selectedId, setSelectedId] = useSt(null);
  const [meta, setMeta] = useSt(null);
  const [slots, setSlots] = useSt({});
  const [htmlDraft, setHtmlDraft] = useSt('');
  const [editorTab, setEditorTab] = useSt('slots');
  const [iframeSrc, setIframeSrc] = useSt('');
  const [htmlSaving, setHtmlSaving] = useSt(false);
  const [renderLoading, setRenderLoading] = useSt(false);
  const [showAddModal, setShowAddModal] = useSt(false);
  const [toast, setToast] = useSt(null);
  const debounceRef = useRf(null);

  useEf(() => { loadTemplates(true); }, []);

  const loadTemplates = (pickFirst = false) => {
    fetch('/api/templates')
      .then(r => r.json())
      .then(data => {
        setTemplates(data);
        if (pickFirst && data.length > 0) selectTemplate(data[0].id);
      })
      .catch(() => setToast('템플릿 목록 로드 실패'));
  };

  const selectTemplate = async (id) => {
    setSelectedId(id);
    try {
      const data = await fetch(`/api/templates/${id}`).then(r => r.json());
      if (data.error) { setToast(data.error); return; }
      setMeta(data.meta);
      setHtmlDraft(data.html);
      const initial = {};
      for (const s of (data.meta.slotSchema || [])) {
        initial[s.field] = s.default ?? '';
      }
      setSlots(initial);
      schedulePreview(id, initial, true);
    } catch {
      setToast('템플릿 로드 실패');
    }
  };

  const buildPreviewUrl = (id, slotValues) => {
    try {
      const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(slotValues)))));
      return `/api/preview/${id}?slots=${encoded}`;
    } catch {
      return `/api/preview/${id}`;
    }
  };

  const schedulePreview = (id, slotValues, immediate = false) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const delay = immediate ? 0 : 400;
    debounceRef.current = setTimeout(() => {
      setIframeSrc(buildPreviewUrl(id, slotValues));
    }, delay);
  };

  const handleSlotChange = (field, value) => {
    const next = { ...slots, [field]: value };
    setSlots(next);
    schedulePreview(selectedId, next);
  };

  const saveHtml = async () => {
    if (!selectedId) return;
    setHtmlSaving(true);
    try {
      const res = await fetch(`/api/templates/${selectedId}/html`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: htmlDraft }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setToast('HTML 저장 완료');
      setIframeSrc(buildPreviewUrl(selectedId, slots) + `&_t=${Date.now()}`);
    } catch (e) {
      setToast('저장 실패: ' + e.message);
    } finally {
      setHtmlSaving(false);
    }
  };

  const renderTest = async () => {
    if (!meta || !selectedId) return;
    setRenderLoading(true);
    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pipeline: [{ type: meta.rendererType, slots }] }),
      });
      const data = await res.json();
      if (data.outputPath) {
        setToast('렌더 완료 → ' + data.outputPath);
      } else {
        setToast('렌더 실패: ' + (data.error || '알 수 없는 오류'));
      }
    } catch (e) {
      setToast('렌더 오류: ' + e.message);
    } finally {
      setRenderLoading(false);
    }
  };

  const deleteTemplate = async (id) => {
    const tpl = templates.find(t => t.id === id);
    if (!window.confirm(`"${tpl?.name || id}" 템플릿을 삭제할까요?`)) return;
    try {
      await fetch(`/api/templates/${id}`, { method: 'DELETE' });
      const next = templates.filter(t => t.id !== id);
      setTemplates(next);
      if (selectedId === id) {
        if (next.length > 0) selectTemplate(next[0].id);
        else { setSelectedId(null); setMeta(null); setIframeSrc(''); }
      }
    } catch {
      setToast('삭제 실패');
    }
  };

  useEf(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--bg)', color: 'var(--fg)', overflow: 'hidden' }}>
      <TsTemplateList
        templates={templates}
        selectedId={selectedId}
        onSelect={selectTemplate}
        onDelete={deleteTemplate}
        onAdd={() => setShowAddModal(true)}
      />
      <TsPreview iframeSrc={iframeSrc} meta={meta} onClose={onClose} />
      <TsEditorPanel
        meta={meta}
        slots={slots}
        onSlotChange={handleSlotChange}
        htmlDraft={htmlDraft}
        setHtmlDraft={setHtmlDraft}
        editorTab={editorTab}
        setEditorTab={setEditorTab}
        onSaveHtml={saveHtml}
        htmlSaving={htmlSaving}
        onRenderTest={renderTest}
        renderLoading={renderLoading}
      />
      {showAddModal && (
        <TsAddTemplateModal
          onClose={() => setShowAddModal(false)}
          onCreated={(id) => {
            loadTemplates(false);
            setTimeout(() => selectTemplate(id), 300);
            setShowAddModal(false);
          }}
        />
      )}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)',
          background: 'var(--bg-elev)', border: '1px solid var(--bd)',
          borderRadius: 6, padding: '8px 16px', fontSize: 12,
          boxShadow: 'var(--shadow-pop)', zIndex: 2000, whiteSpace: 'nowrap',
        }}>
          {toast}
        </div>
      )}
    </div>
  );
}

// ── 템플릿 목록 사이드바 ──────────────────────────────────────
function TsTemplateList({ templates, selectedId, onSelect, onDelete, onAdd }) {
  const BUILTIN = ['intro', 'hero', 'mockup', 'outro'];
  return (
    <div style={{
      width: 210, flexShrink: 0,
      borderRight: '1px solid var(--bd)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{
        padding: '10px 12px 8px',
        borderBottom: '1px solid var(--bd-soft)',
        fontSize: 10, fontWeight: 700,
        letterSpacing: '0.08em', textTransform: 'uppercase',
        color: 'var(--fg-dim)',
      }}>
        렌더러 템플릿
      </div>
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {templates.map(tpl => (
          <TsTemplateItem
            key={tpl.id}
            tpl={tpl}
            selected={tpl.id === selectedId}
            isBuiltin={BUILTIN.includes(tpl.id)}
            onSelect={() => onSelect(tpl.id)}
            onDelete={() => onDelete(tpl.id)}
          />
        ))}
      </div>
      <div style={{ padding: '8px', borderTop: '1px solid var(--bd-soft)' }}>
        <button
          className="btn btn-ghost"
          style={{ width: '100%', justifyContent: 'center', gap: 6, fontSize: 12 }}
          onClick={onAdd}
        >
          <I.Plus size={12} /> 새 템플릿
        </button>
      </div>
    </div>
  );
}

function TsTemplateItem({ tpl, selected, isBuiltin, onSelect, onDelete }) {
  const [hover, setHover] = useSt(false);
  return (
    <div
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        padding: '8px 12px', cursor: 'default',
        background: selected ? 'var(--accent-soft, rgba(0,153,255,0.12))' : hover ? 'var(--bg-card-hover)' : 'transparent',
        borderLeft: `2px solid ${selected ? 'var(--accent)' : 'transparent'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 4,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: selected ? 600 : 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {tpl.name}
        </div>
        <div style={{ fontSize: 10, color: 'var(--fg-dim)', marginTop: 1 }}>{tpl.rendererType || tpl.id}</div>
      </div>
      {!isBuiltin && hover && (
        <button
          className="btn btn-ghost btn-icon"
          style={{ padding: 2, flexShrink: 0 }}
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          title="삭제"
        >
          <I.X size={11} />
        </button>
      )}
    </div>
  );
}

// ── 미리보기 패널 (중앙) ──────────────────────────────────────
function TsPreview({ iframeSrc, meta, onClose }) {
  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{
        padding: '6px 12px', borderBottom: '1px solid var(--bd)',
        display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0,
      }}>
        <button className="btn btn-ghost" style={{ gap: 4, fontSize: 12 }} onClick={onClose}>
          <I.X size={12} /> 닫기
        </button>
        <div style={{ width: 1, height: 16, background: 'var(--bd)' }} />
        <span style={{ fontSize: 13, fontWeight: 600 }}>{meta?.name || '템플릿 스튜디오'}</span>
        {meta?.rendererType && (
          <span style={{
            fontSize: 10, color: 'var(--fg-dim)',
            background: 'var(--bg-card)', border: '1px solid var(--bd)',
            borderRadius: 4, padding: '1px 6px',
          }}>
            {meta.rendererType}
          </span>
        )}
        <span style={{ marginLeft: 'auto', fontSize: 10, color: 'var(--fg-dim)' }}>
          {iframeSrc ? '슬롯 변경 후 400ms 자동 갱신' : ''}
        </span>
      </div>
      <div style={{
        flex: 1, background: '#0e0e0e',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', padding: 20,
      }}>
        {iframeSrc ? (
          <div style={{ width: '100%', maxWidth: 960, position: 'relative' }}>
            <div style={{ paddingTop: '56.25%', position: 'relative' }}>
              <iframe
                key={iframeSrc}
                src={iframeSrc}
                style={{
                  position: 'absolute', top: 0, left: 0,
                  width: '100%', height: '100%',
                  border: 'none', borderRadius: 4,
                  background: '#000',
                }}
                title="template-preview"
                sandbox="allow-scripts allow-same-origin"
              />
            </div>
          </div>
        ) : (
          <div style={{ color: '#444', fontSize: 13 }}>왼쪽에서 템플릿을 선택하세요</div>
        )}
      </div>
    </div>
  );
}

// ── 에디터 패널 (우측) ────────────────────────────────────────
function TsEditorPanel({
  meta, slots, onSlotChange,
  htmlDraft, setHtmlDraft,
  editorTab, setEditorTab,
  onSaveHtml, htmlSaving,
  onRenderTest, renderLoading,
}) {
  const tabBtn = (tab, label) => (
    <button
      key={tab}
      onClick={() => setEditorTab(tab)}
      style={{
        flex: 1, padding: '8px 0', fontSize: 12, border: 'none', cursor: 'default',
        background: editorTab === tab ? 'var(--bg-elev)' : 'transparent',
        color: editorTab === tab ? 'var(--fg)' : 'var(--fg-dim)',
        borderBottom: editorTab === tab ? '2px solid var(--accent)' : '2px solid transparent',
        fontWeight: editorTab === tab ? 600 : 400,
        outline: 'none',
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{
      width: 320, flexShrink: 0,
      borderLeft: '1px solid var(--bd)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{ display: 'flex', borderBottom: '1px solid var(--bd)', flexShrink: 0 }}>
        {tabBtn('slots', '슬롯 편집')}
        {tabBtn('html', 'HTML 코드')}
      </div>
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        {editorTab === 'slots'
          ? <TsSlotEditor meta={meta} slots={slots} onSlotChange={onSlotChange} />
          : <TsHtmlEditor html={htmlDraft} onChange={setHtmlDraft} />
        }
      </div>
      <div style={{ padding: '8px 10px', borderTop: '1px solid var(--bd)', display: 'flex', gap: 6, flexShrink: 0 }}>
        {editorTab === 'html' && (
          <button
            className="btn btn-primary"
            style={{ flex: 1, justifyContent: 'center', fontSize: 12 }}
            onClick={onSaveHtml}
            disabled={htmlSaving}
          >
            {htmlSaving ? '저장 중…' : 'HTML 저장'}
          </button>
        )}
        <button
          className="btn btn-ghost"
          style={{ flex: editorTab === 'html' ? '0 0 auto' : 1, justifyContent: 'center', fontSize: 12 }}
          onClick={onRenderTest}
          disabled={renderLoading || !meta?.rendererType}
          title="현재 슬롯 값으로 실제 MP4 렌더링"
        >
          {renderLoading ? '렌더 중…' : '렌더 테스트'}
        </button>
      </div>
    </div>
  );
}

// ── 슬롯 에디터 ───────────────────────────────────────────────
function TsSlotEditor({ meta, slots, onSlotChange }) {
  if (!meta) return (
    <div style={{ padding: 20, color: 'var(--fg-dim)', fontSize: 12, textAlign: 'center' }}>
      템플릿을 선택하세요
    </div>
  );
  const schema = meta.slotSchema || [];
  if (!schema.length) return (
    <div style={{ padding: 20, color: 'var(--fg-dim)', fontSize: 12 }}>
      슬롯 스키마가 없습니다
    </div>
  );
  return (
    <div style={{ padding: '4px 0' }}>
      {schema.map(s => (
        <TsSlotField
          key={s.field}
          schema={s}
          value={slots[s.field] ?? s.default ?? ''}
          onChange={(val) => onSlotChange(s.field, val)}
        />
      ))}
    </div>
  );
}

function TsSlotField({ schema, value, onChange }) {
  const { type, label, default: def } = schema;

  const wrap = (children) => (
    <div style={{ padding: '6px 12px', borderBottom: '1px solid var(--bd-soft)' }}>
      <label style={{ fontSize: 10, color: 'var(--fg-dim)', marginBottom: 4, display: 'block' }}>
        {label}
      </label>
      {children}
    </div>
  );

  const inp = {
    width: '100%', boxSizing: 'border-box',
    background: 'var(--bg-card)',
    border: '1px solid var(--bd)',
    borderRadius: 4, padding: '5px 8px',
    fontSize: 12, color: 'var(--fg)', outline: 'none',
  };

  if (type === 'string') return wrap(
    <input type="text" value={value || ''} onChange={e => onChange(e.target.value)}
      style={inp} placeholder={String(def || '')} />
  );

  if (type === 'number') return wrap(
    <input type="number" value={value ?? def ?? 0} onChange={e => onChange(Number(e.target.value))}
      style={inp} />
  );

  if (type === 'color') return wrap(
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      <input type="color" value={value || '#000000'} onChange={e => onChange(e.target.value)}
        style={{ width: 32, height: 28, padding: 2, border: '1px solid var(--bd)', borderRadius: 4, cursor: 'pointer', background: 'none' }} />
      <input type="text" value={value || ''} onChange={e => onChange(e.target.value)}
        style={{ ...inp, flex: 1 }} placeholder="#000000" />
    </div>
  );

  if (type === 'image' || type === 'video') return wrap(
    <TsFileUpload accept={type === 'image' ? 'image/*' : 'video/*'} value={value} onChange={onChange} />
  );

  if (type === 'video[]') return wrap(
    <TsVideoArrayUpload value={Array.isArray(value) ? value : []} onChange={onChange} />
  );

  if (type === 'textSequence') return wrap(
    <TsTextSequenceEditor value={Array.isArray(value) ? value : []} onChange={onChange} />
  );

  // fallback
  return wrap(
    <input type="text" value={String(value || '')} onChange={e => onChange(e.target.value)}
      style={inp} />
  );
}

// 단일 파일 업로드
function TsFileUpload({ accept, value, onChange }) {
  const [uploading, setUploading] = useSt(false);
  const inputRef = useRf(null);

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploadedPath = await window.__uploadFile(file);
      onChange(uploadedPath);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <input ref={inputRef} type="file" accept={accept} style={{ display: 'none' }} onChange={handleFile} />
      <button
        className="btn btn-ghost"
        style={{ fontSize: 11, padding: '4px 8px', flexShrink: 0 }}
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
      >
        {uploading ? '…' : '파일 선택'}
      </button>
      <span style={{ fontSize: 10, color: 'var(--fg-dim)', wordBreak: 'break-all' }}>
        {value ? value.split('/').pop() : '—'}
      </span>
    </div>
  );
}

// video[] 타입 — 4개 슬롯
function TsVideoArrayUpload({ value, onChange }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {[0, 1, 2, 3].map(idx => (
        <TsVideoSlot
          key={idx}
          idx={idx}
          value={value[idx] || ''}
          onChange={(path) => {
            const next = [...value];
            while (next.length <= idx) next.push('');
            next[idx] = path;
            onChange(next);
          }}
        />
      ))}
    </div>
  );
}

function TsVideoSlot({ idx, value, onChange }) {
  const [uploading, setUploading] = useSt(false);
  const inputRef = useRf(null);

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const path = await window.__uploadFile(file);
      onChange(path);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span style={{ fontSize: 10, color: 'var(--fg-dim)', width: 14, textAlign: 'right', flexShrink: 0 }}>{idx + 1}</span>
      <input ref={inputRef} type="file" accept="video/*" style={{ display: 'none' }} onChange={handleFile} />
      <button
        className="btn btn-ghost"
        style={{ fontSize: 10, padding: '3px 7px', flexShrink: 0 }}
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
      >
        {uploading ? '…' : '선택'}
      </button>
      <span style={{ fontSize: 10, color: 'var(--fg-dim)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {value ? value.split('/').pop() : '—'}
      </span>
    </div>
  );
}

// textSequence 타입 — 배열 행 편집
function TsTextSequenceEditor({ value, onChange }) {
  const addRow = () => {
    const lastHide = value.length > 0 ? value[value.length - 1].hide : 0;
    onChange([...value, { text: '', show: lastHide + 1, hide: lastHide + 4 }]);
  };
  const removeRow = (i) => onChange(value.filter((_, idx) => idx !== i));
  const updateRow = (i, field, val) => {
    onChange(value.map((row, idx) =>
      idx === i ? { ...row, [field]: field === 'text' ? val : Number(val) } : row
    ));
  };

  const cell = {
    border: '1px solid var(--bd)', borderRadius: 3,
    padding: '3px 5px', fontSize: 11,
    background: 'var(--bg-card)', color: 'var(--fg)',
    boxSizing: 'border-box', outline: 'none',
  };

  return (
    <div>
      {value.length > 0 && (
        <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
          <span style={{ flex: 1, fontSize: 9, color: 'var(--fg-dim)' }}>텍스트</span>
          <span style={{ width: 36, fontSize: 9, color: 'var(--fg-dim)', textAlign: 'center' }}>표시(s)</span>
          <span style={{ width: 36, fontSize: 9, color: 'var(--fg-dim)', textAlign: 'center' }}>숨김(s)</span>
          <span style={{ width: 16 }} />
        </div>
      )}
      {value.map((row, i) => (
        <div key={i} style={{ display: 'flex', gap: 4, marginBottom: 4, alignItems: 'center' }}>
          <input value={row.text} onChange={e => updateRow(i, 'text', e.target.value)}
            placeholder="텍스트" style={{ ...cell, flex: 1 }} />
          <input type="number" value={row.show} onChange={e => updateRow(i, 'show', e.target.value)}
            style={{ ...cell, width: 36 }} />
          <input type="number" value={row.hide} onChange={e => updateRow(i, 'hide', e.target.value)}
            style={{ ...cell, width: 36 }} />
          <button onClick={() => removeRow(i)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--fg-dim)', padding: 2 }}>
            <I.X size={10} />
          </button>
        </div>
      ))}
      <button className="btn btn-ghost" style={{ fontSize: 10, padding: '3px 8px', marginTop: 2 }} onClick={addRow}>
        <I.Plus size={10} /> 행 추가
      </button>
    </div>
  );
}

// ── HTML 코드 에디터 ──────────────────────────────────────────
function TsHtmlEditor({ html, onChange }) {
  return (
    <textarea
      value={html}
      onChange={e => onChange(e.target.value)}
      spellCheck={false}
      style={{
        flex: 1, width: '100%', minHeight: 400,
        background: 'var(--bg-card, #1a1a1a)',
        color: 'var(--fg)',
        border: 'none', outline: 'none',
        padding: 12, fontFamily: 'monospace', fontSize: 11,
        lineHeight: 1.6, resize: 'none', boxSizing: 'border-box',
        tabSize: 2,
      }}
    />
  );
}

// ── 새 템플릿 추가 모달 ───────────────────────────────────────
function TsAddTemplateModal({ onClose, onCreated }) {
  const [id, setId] = useSt('');
  const [name, setName] = useSt('');
  const [category, setCategory] = useSt('커스텀');
  const [rendererType, setRendererType] = useSt('');
  const [baseTemplate, setBaseTemplate] = useSt('hero');
  const [creating, setCreating] = useSt(false);
  const [error, setError] = useSt('');

  const handleCreate = async () => {
    if (!id.trim() || !name.trim()) { setError('ID와 이름을 입력하세요'); return; }
    if (!/^[a-z0-9_-]+$/.test(id.trim())) { setError('ID는 영소문자·숫자·_- 만 허용'); return; }
    setCreating(true);
    setError('');
    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: id.trim(),
          name: name.trim(),
          category: category.trim() || '커스텀',
          rendererType: rendererType.trim() || undefined,
          baseTemplate,
        }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      onCreated(data.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  };

  const inp = {
    width: '100%', boxSizing: 'border-box',
    background: 'var(--bg-card)', border: '1px solid var(--bd)',
    borderRadius: 4, padding: '6px 8px', fontSize: 12, color: 'var(--fg)', outline: 'none',
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500 }}
      onClick={onClose}
    >
      <div
        style={{ background: 'var(--bg-elev)', border: '1px solid var(--bd)', borderRadius: 8, padding: 24, width: 380, boxShadow: 'var(--shadow-pop)' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>새 템플릿 추가</div>

        {[
          { label: 'ID (영소문자·숫자·_-)', val: id, set: setId, ph: 'my-template' },
          { label: '이름',                  val: name, set: setName, ph: '내 템플릿' },
          { label: '카테고리',              val: category, set: setCategory, ph: '커스텀' },
          { label: '렌더러 타입 (선택)',    val: rendererType, set: setRendererType, ph: 'HeroRenderer' },
        ].map(({ label, val, set, ph }) => (
          <div key={label} style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 11, color: 'var(--fg-dim)', display: 'block', marginBottom: 4 }}>{label}</label>
            <input style={inp} value={val} onChange={e => set(e.target.value)} placeholder={ph} />
          </div>
        ))}

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 11, color: 'var(--fg-dim)', display: 'block', marginBottom: 4 }}>기반 HTML 템플릿</label>
          <select style={inp} value={baseTemplate} onChange={e => setBaseTemplate(e.target.value)}>
            <option value="intro">인트로 (intro.html)</option>
            <option value="hero">히어로 (hero.html)</option>
            <option value="mockup">목업 (mockup.html)</option>
            <option value="outro">아웃트로 (outro.html)</option>
          </select>
        </div>

        {error && <div style={{ color: '#f66', fontSize: 11, marginBottom: 10 }}>{error}</div>}

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose}>취소</button>
          <button className="btn btn-primary" onClick={handleCreate} disabled={creating}>
            {creating ? '생성 중…' : '생성'}
          </button>
        </div>
      </div>
    </div>
  );
}
