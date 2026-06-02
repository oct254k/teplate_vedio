import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const execFileAsync = promisify(execFile);

/**
 * Playwright Chromium으로 templates/outro.html을 열고 녹화해서 MP4로 저장.
 *
 * @param {Object} options
 * @param {Object} options.slots
 * @param {string} [options.slots.clientLogo]  - 고객사 로고 이미지 경로
 * @param {string} [options.slots.clientName]  - 고객사명 (로고 없을 때 텍스트)
 * @param {string} [options.slots.partnerLogo] - 파트너 로고 이미지 경로
 * @param {string} [options.slots.partnerName] - 파트너명 (로고 없을 때 텍스트)
 * @param {number} [options.slots.duration]    - 재생 시간(ms), 기본 5000
 * @param {string} options.outputPath
 * @param {string} options.projectRoot
 * @returns {Promise<string>}
 */
export async function renderOutro({ slots, outputPath, projectRoot }) {
  if (!projectRoot) throw new Error('projectRoot is required');
  if (!slots)       throw new Error('slots is required');
  if (!outputPath)  throw new Error('outputPath is required');

  const root = path.resolve(projectRoot);
  const resolvedOutput = path.isAbsolute(outputPath)
    ? outputPath
    : path.resolve(root, outputPath);

  await fs.mkdir(path.dirname(resolvedOutput), { recursive: true });

  const resolvedSlots = { ...slots };
  const duration = typeof slots.duration === 'number' ? slots.duration : 5000;
  resolvedSlots.duration = duration;

  // 로고 파일 경로 → file:// URL 변환
  for (const key of ['clientLogo', 'partnerLogo']) {
    if (slots[key]) {
      const abs = path.isAbsolute(slots[key])
        ? slots[key]
        : path.resolve(root, slots[key]);
      resolvedSlots[key] = `file://${abs}`;
    }
  }

  const videoTmpDir = path.join(root, '.video_tmp');
  await fs.mkdir(videoTmpDir, { recursive: true });

  const templatePath = path.join(root, 'templates', 'outro.html');
  if (!existsSync(templatePath)) {
    throw new Error(`outro.html을 찾을 수 없습니다: ${templatePath}`);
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
    resolvedOutput,
  ]);

  await fs.unlink(webmPath).catch(() => {});
  try { await fs.rmdir(videoTmpDir); } catch { /* 다른 파일 있으면 무시 */ }

  return resolvedOutput;
}
