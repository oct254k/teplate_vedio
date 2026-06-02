import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const execFileAsync = promisify(execFile);

/**
 * Playwright Chromium으로 templates/hero.html을 열고 녹화해서 MP4로 저장.
 *
 * @param {Object} options
 * @param {Object} options.slots              - 슬롯 데이터
 * @param {string} options.slots.headline     - 헤드라인 (줄바꿈: \n)
 * @param {string} [options.slots.subText]    - 부제목/설명
 * @param {string} [options.slots.flowText]   - 프로세스 흐름 텍스트
 * @param {string} [options.slots.video]      - 원형 영상 파일 경로
 * @param {string} [options.slots.colorTheme] - 브랜드 색상 (hex)
 * @param {number} [options.slots.duration]   - 재생 시간(ms), 기본 8000
 * @param {string} options.outputPath         - 출력 MP4 경로
 * @param {string} options.projectRoot        - 프로젝트 루트 절대경로
 * @returns {Promise<string>} 저장된 MP4 파일의 절대경로
 */
export async function renderHero({ slots, outputPath, projectRoot }) {
  if (!projectRoot) throw new Error('projectRoot is required');
  if (!slots) throw new Error('slots is required');
  if (!outputPath) throw new Error('outputPath is required');

  const resolvedProjectRoot = path.resolve(projectRoot);

  const resolvedOutputPath = path.isAbsolute(outputPath)
    ? outputPath
    : path.resolve(resolvedProjectRoot, outputPath);

  await fs.mkdir(path.dirname(resolvedOutputPath), { recursive: true });

  const resolvedSlots = { ...slots };

  if (slots.video) {
    const abs = path.isAbsolute(slots.video)
      ? slots.video
      : path.resolve(resolvedProjectRoot, slots.video);
    resolvedSlots.video = `file://${abs}`;
  }

  const duration = typeof slots.duration === 'number' ? slots.duration : 8000;
  resolvedSlots.duration = duration;

  const videoTmpDir = path.join(resolvedProjectRoot, '.video_tmp');
  await fs.mkdir(videoTmpDir, { recursive: true });

  const templatePath = path.join(resolvedProjectRoot, 'templates', 'hero.html');
  if (!existsSync(templatePath)) {
    throw new Error(`hero.html을 찾을 수 없습니다: ${templatePath}`);
  }

  let browser;
  let webmPath;

  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--autoplay-policy=no-user-gesture-required'],
    });

    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      recordVideo: {
        dir: videoTmpDir,
        size: { width: 1920, height: 1080 },
      },
    });

    const page = await context.newPage();

    await page.addInitScript((s) => { window.__SLOTS__ = s; }, resolvedSlots);
    await page.goto(`file://${templatePath}`, { waitUntil: 'load' });
    await page.waitForTimeout(duration);

    const videoHandle = page.video();
    await page.close();
    await context.close();

    if (videoHandle) webmPath = await videoHandle.path();
  } finally {
    if (browser) await browser.close();
  }

  if (!webmPath) throw new Error('녹화 파일 경로를 가져올 수 없습니다.');

  await execFileAsync(ffmpegPath, [
    '-y', '-i', webmPath,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '23',
    '-r', '25', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    resolvedOutputPath,
  ]);

  await fs.unlink(webmPath).catch(() => {});
  try { await fs.rmdir(videoTmpDir); } catch { /* 다른 파일 있으면 무시 */ }

  return resolvedOutputPath;
}
