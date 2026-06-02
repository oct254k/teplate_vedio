import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import fs from 'fs';
import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = new Hono();

// 필요한 디렉토리 초기화
for (const dir of ['uploads', 'output', 'public', 'assets']) {
  const dirPath = path.join(__dirname, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// GET / — public/index.html 반환
app.get('/', async (c) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  if (!fs.existsSync(indexPath)) {
    return c.text('index.html not found', 404);
  }
  const content = fs.readFileSync(indexPath, 'utf-8');
  return c.html(content);
});

// GET /public/* — 정적 파일 서빙
app.use('/public/*', serveStatic({ root: './' }));

// GET /assets/* — 정적 파일 서빙
app.use('/assets/*', serveStatic({ root: './' }));

// GET /output/* — 렌더링된 영상 파일 서빙 (타임라인 미리보기용)
app.use('/output/*', serveStatic({ root: './' }));

// POST /api/upload — multipart/form-data 파일 업로드
app.post('/api/upload', async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return c.json({ error: '파일이 없습니다.' }, 400);
    }

    const originalName = file.name ?? 'upload';
    const ext = path.extname(originalName) || '';
    const fileName = `${Date.now()}${ext}`;
    const filePath = path.join(__dirname, 'uploads', fileName);

    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(filePath, buffer);

    return c.json({ path: `uploads/${fileName}` });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// GET /uploads/* — 업로드 파일 서빙 (브라우저 미리보기용)
app.use('/uploads/*', serveStatic({ root: './' }));

// ── 템플릿 관리 유틸리티 ─────────────────────────────────────
const TEMPLATES_DIR = path.join(__dirname, 'templates');
const REGISTRY_PATH = path.join(__dirname, 'templates', 'registry.json');
const BUILTIN_TEMPLATES = new Set(['intro', 'hero', 'mockup', 'outro']);

async function readRegistry() {
  try {
    const raw = await readFile(REGISTRY_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function writeRegistry(reg) {
  await writeFile(REGISTRY_PATH, JSON.stringify(reg, null, 2), 'utf-8');
}

function convertPathsForBrowser(obj) {
  if (typeof obj === 'string') {
    return obj.startsWith('uploads/') ? '/' + obj : obj;
  }
  if (Array.isArray(obj)) return obj.map(convertPathsForBrowser);
  if (obj && typeof obj === 'object') {
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, convertPathsForBrowser(v)]));
  }
  return obj;
}

// GET /api/templates — 템플릿 목록
app.get('/api/templates', async (c) => {
  try {
    const reg = await readRegistry();
    const list = Object.entries(reg).map(([id, meta]) => ({
      id,
      name: meta.name,
      rendererType: meta.rendererType,
      category: meta.category,
    }));
    return c.json(list);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// GET /api/templates/:name — 템플릿 메타 + HTML
app.get('/api/templates/:name', async (c) => {
  const name = c.req.param('name');
  try {
    const reg = await readRegistry();
    const meta = reg[name];
    if (!meta) return c.json({ error: '템플릿을 찾을 수 없습니다' }, 404);
    const htmlPath = path.join(TEMPLATES_DIR, `${name}.html`);
    const html = await readFile(htmlPath, 'utf-8');
    return c.json({ meta: { ...meta, id: name }, html });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// PUT /api/templates/:name/html — HTML 파일 저장
app.put('/api/templates/:name/html', async (c) => {
  const name = c.req.param('name');
  try {
    const { html } = await c.req.json();
    if (typeof html !== 'string') return c.json({ error: 'html 필드가 필요합니다' }, 400);
    const htmlPath = path.join(TEMPLATES_DIR, `${name}.html`);
    await writeFile(htmlPath, html, 'utf-8');
    return c.json({ ok: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// PUT /api/templates/:name/meta — 메타데이터 저장
app.put('/api/templates/:name/meta', async (c) => {
  const name = c.req.param('name');
  try {
    const body = await c.req.json();
    const reg = await readRegistry();
    if (!reg[name]) return c.json({ error: '템플릿을 찾을 수 없습니다' }, 404);
    reg[name] = { ...reg[name], ...body };
    await writeRegistry(reg);
    return c.json({ ok: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// POST /api/templates — 새 템플릿 생성
app.post('/api/templates', async (c) => {
  try {
    const { id, name, category, rendererType, baseTemplate = 'hero' } = await c.req.json();
    if (!id || !name) return c.json({ error: 'id와 name이 필요합니다' }, 400);
    if (!/^[a-z0-9_-]+$/.test(id)) return c.json({ error: 'id는 영소문자/숫자/_- 만 허용됩니다' }, 400);
    const reg = await readRegistry();
    if (reg[id]) return c.json({ error: `"${id}" 이미 존재합니다` }, 409);
    const srcHtml = path.join(TEMPLATES_DIR, `${baseTemplate}.html`);
    const dstHtml = path.join(TEMPLATES_DIR, `${id}.html`);
    const baseHtml = await readFile(srcHtml, 'utf-8');
    await writeFile(dstHtml, baseHtml, 'utf-8');
    reg[id] = { name, category: category || '커스텀', rendererType: rendererType || '', slotSchema: [] };
    await writeRegistry(reg);
    return c.json({ id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// DELETE /api/templates/:name — 커스텀 템플릿 삭제 (기본 4개 보호)
app.delete('/api/templates/:name', async (c) => {
  const name = c.req.param('name');
  if (BUILTIN_TEMPLATES.has(name)) {
    return c.json({ error: '기본 템플릿은 삭제할 수 없습니다' }, 403);
  }
  try {
    const reg = await readRegistry();
    if (!reg[name]) return c.json({ error: '템플릿을 찾을 수 없습니다' }, 404);
    delete reg[name];
    await writeRegistry(reg);
    const htmlPath = path.join(TEMPLATES_DIR, `${name}.html`);
    fs.rmSync(htmlPath, { force: true });
    return c.json({ ok: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// GET /api/preview/:name?slots=BASE64 — 슬롯 주입 미리보기 HTML 반환
app.get('/api/preview/:name', async (c) => {
  const name = c.req.param('name');
  const slotsParam = c.req.query('slots');
  try {
    const htmlPath = path.join(TEMPLATES_DIR, `${name}.html`);
    let html = await readFile(htmlPath, 'utf-8');
    let slots = {};
    if (slotsParam) {
      try {
        const json = Buffer.from(slotsParam, 'base64').toString('utf-8');
        slots = convertPathsForBrowser(JSON.parse(json));
      } catch {}
    }
    const slotsScript = `<script>window.__SLOTS__ = ${JSON.stringify(slots)};</script>`;
    html = html.replace('</head>', slotsScript + '\n</head>');
    return c.html(html);
  } catch (err) {
    return c.text('Error: ' + err.message, 500);
  }
});

// ── 파일명 유틸리티 ──────────────────────────────────────────
function buildOutputName(now, templateLabel, seq) {
  // YYYYMMDD_HHMMSS_템플릿명_001.mp4
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  const date = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const seqStr = String(seq).padStart(3, '0');
  return `${date}_${time}_${templateLabel}_${seqStr}.mp4`;
}

function getTemplateLabel(type, slots) {
  if (type === 'IntroRenderer') return '인트로';
  if (type === 'HeroRenderer') return '히어로';
  if (type === 'OutroRenderer') return '아웃트로';
  if (type === 'MockupRenderer') {
    const t = slots?.mockupType || 'macbook';
    return t === 'iphone' ? '목업모바일' : '목업PC';
  }
  return type;
}

// POST /api/render — 파이프라인 렌더링
app.post('/api/render', async (c) => {
  try {
    const body = await c.req.json();
    const { pipeline } = body;

    if (!Array.isArray(pipeline) || pipeline.length === 0) {
      return c.json({ error: 'pipeline 배열이 필요합니다.' }, 400);
    }

    const { renderIntro } = await import('./pipeline/intro-renderer.js');
    const { renderMockup } = await import('./pipeline/mockup-renderer.js');
    const { renderHero }  = await import('./pipeline/hero-renderer.js');
    const { renderOutro } = await import('./pipeline/outro-renderer.js');
    const { concatVideos } = await import('./pipeline/concat.js');

    // 세션 기준 시각 + 날짜별 폴더
    const now = new Date();
    const datePad = (n) => String(n).padStart(2, '0');
    const dateFolder = `${now.getFullYear()}${datePad(now.getMonth()+1)}${datePad(now.getDate())}`;
    const sessionDir = path.join(__dirname, 'output', dateFolder);
    await mkdir(sessionDir, { recursive: true });

    const segmentPaths = [];
    const seqCounters = {};  // 타입별 시퀀스 번호

    for (const step of pipeline) {
      const { type, slots } = step;
      const label = getTemplateLabel(type, slots);
      seqCounters[label] = (seqCounters[label] || 0) + 1;
      const fileName = buildOutputName(now, label, seqCounters[label]);
      const segmentPath = path.join(sessionDir, fileName);

      if (type === 'IntroRenderer') {
        const outPath = await renderIntro({ slots, outputPath: segmentPath, projectRoot: __dirname });
        segmentPaths.push(outPath);
      } else if (type === 'MockupRenderer') {
        const outPath = await renderMockup({ slots, outputPath: segmentPath, projectRoot: __dirname });
        segmentPaths.push(outPath);
      } else if (type === 'HeroRenderer') {
        const outPath = await renderHero({ slots, outputPath: segmentPath, projectRoot: __dirname });
        segmentPaths.push(outPath);
      } else if (type === 'OutroRenderer') {
        const outPath = await renderOutro({ slots, outputPath: segmentPath, projectRoot: __dirname });
        segmentPaths.push(outPath);
      } else {
        return c.json({ error: `알 수 없는 renderer type: ${type}` }, 400);
      }
    }

    const finalName = buildOutputName(now, 'final', 1).replace('_001', '');
    const outputPath = path.join(sessionDir, finalName);

    await concatVideos({ inputs: segmentPaths, outputPath });

    return c.json({ outputPath: `output/${dateFolder}/${finalName}`, segments: segmentPaths.map(p => path.relative(__dirname, p)) });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// 서버 시작
serve(
  {
    fetch: app.fetch,
    port: 3000,
  },
  (info) => {
    console.log(`Server running at http://localhost:${info.port}`);
  }
);
