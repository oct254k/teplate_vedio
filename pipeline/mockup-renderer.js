import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const execFileAsync = promisify(execFile);

/**
 * Playwright Chromium으로 templates/mockup.html을 열고 녹화해서 MP4로 저장.
 *
 * @param {Object} options
 * @param {Object} options.slots          - 슬롯 데이터
 * @param {string} options.slots.video    - 영상 파일 경로 (상대 or 절대)
 * @param {string} options.slots.mockupType - "macbook" | "iphone"
 * @param {string} [options.slots.badge]
 * @param {string} [options.slots.headline]
 * @param {Array}  [options.slots.textSequence] - [{ text, show, hide }, ...]
 * @param {string} options.outputPath     - 최종 저장 경로 (상대 or 절대)
 * @param {string} options.projectRoot    - 프로젝트 절대 경로
 * @returns {Promise<string>}             - 최종 MP4 절대 경로
 */
export async function renderMockup({ slots, outputPath, projectRoot }) {
  // ── 경로 정규화 ──────────────────────────────────────────────
  const root = path.resolve(projectRoot);
  const templatePath = path.join(root, 'templates', 'mockup.html');
  const finalOutputPath = path.isAbsolute(outputPath)
    ? outputPath
    : path.join(root, outputPath);

  // video 슬롯을 file:// URL로 변환 (업로드 없으면 빈 문자열)
  let videoUrl = '';
  if (slots.video) {
    const videoAbsPath = path.isAbsolute(slots.video)
      ? slots.video
      : path.join(root, slots.video);
    videoUrl = `file://${videoAbsPath}`;
  }
  const injectedSlots = {
    ...slots,
    video: videoUrl,
  };

  // textSequence 마지막 hide 시간 계산
  const textSequence = slots.textSequence ?? [];
  const lastHide = textSequence.length > 0
    ? Math.max(...textSequence.map(t => t.hide))
    : 3;
  const totalMs = (lastHide + 1) * 1000;

  // 녹화 임시 디렉터리 (outputPath 디렉터리와 동일)
  const outputDir = path.dirname(finalOutputPath);
  await fs.mkdir(outputDir, { recursive: true });

  // 녹화 임시 WebM 저장 디렉터리
  const webmTmpDir = path.join(root, '.video_tmp');
  await fs.mkdir(webmTmpDir, { recursive: true });

  // ── Playwright 실행 ───────────────────────────────────────────
  // fix-1: autoplay 허용 플래그
  const browser = await chromium.launch({
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });

  let webmPath;
  try {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      recordVideo: {
        dir: webmTmpDir,
        size: { width: 1920, height: 1080 },
      },
    });

    const page = await context.newPage();

    // fix-2: addInitScript로 goto 전에 슬롯 주입 → reload 불필요
    await page.addInitScript((s) => { window.__SLOTS__ = s; }, injectedSlots);

    await page.goto(`file://${templatePath}`, { waitUntil: 'load' });

    // 영상 재생 시간만큼 대기
    await page.waitForTimeout(totalMs);

    // 녹화 경로를 page.close() 전에 캡처
    const videoObj = page.video();
    if (!videoObj) throw new Error('Playwright recordVideo 객체를 가져오지 못했습니다.');

    await page.close();
    await context.close();

    webmPath = await videoObj.path();
  } finally {
    await browser.close();
  }

  if (!webmPath) throw new Error('녹화 임시 파일 경로를 알 수 없습니다.');

  // fix-3: WebM → MP4 변환
  await execFileAsync(ffmpegPath, [
    '-y', '-i', webmPath,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '23',
    '-r', '25', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    finalOutputPath,
  ]);

  await fs.unlink(webmPath).catch(() => {});
  try { await fs.rmdir(webmTmpDir); } catch { /* 다른 파일 있으면 무시 */ }

  return finalOutputPath;
}
