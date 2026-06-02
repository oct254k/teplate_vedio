import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';

export async function renderIntro({ slots, outputPath, projectRoot }) {
  if (!projectRoot) throw new Error('projectRoot is required');
  if (!slots) throw new Error('slots is required');
  if (!outputPath) throw new Error('outputPath is required');

  const resolvedProjectRoot = path.resolve(projectRoot);

  const resolvedOutputPath = path.isAbsolute(outputPath)
    ? outputPath
    : path.resolve(resolvedProjectRoot, outputPath);

  await fs.mkdir(path.dirname(resolvedOutputPath), { recursive: true });

  const resolvedSlots = { ...slots };

  if (Array.isArray(slots.videos)) {
    resolvedSlots.videos = slots.videos.map((v) => {
      const abs = path.isAbsolute(v) ? v : path.resolve(resolvedProjectRoot, v);
      return `file://${abs}`;
    });
  }

  if (slots.logo) {
    const abs = path.isAbsolute(slots.logo)
      ? slots.logo
      : path.resolve(resolvedProjectRoot, slots.logo);
    resolvedSlots.logo = `file://${abs}`;
  }

  const duration = typeof slots.duration === 'number' ? slots.duration : 6000;
  resolvedSlots.duration = duration;

  const templatePath = path.join(resolvedProjectRoot, 'templates', 'intro.html');
  if (!existsSync(templatePath)) {
    throw new Error(`intro.html을 찾을 수 없습니다: ${templatePath}`);
  }
  const templateUrl = `file://${templatePath}`;

  const fps = 25;
  const frameCount = Math.ceil((duration / 1000) * fps);
  const frames = [];

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--autoplay-policy=no-user-gesture-required'],
    });

    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
    });

    const page = await context.newPage();
    await page.addInitScript((s) => { window.__SLOTS__ = s; }, resolvedSlots);
    await page.goto(templateUrl, { waitUntil: 'load' });

    // 폰트·이미지 로드 안정화
    await page.waitForTimeout(200);

    // 25fps로 프레임 캡처 (PNG, 무손실)
    const startTime = Date.now();
    for (let i = 0; i < frameCount; i++) {
      const targetTime = startTime + Math.round(i * 1000 / fps);
      const delay = targetTime - Date.now();
      if (delay > 0) await page.waitForTimeout(delay);
      frames.push(await page.screenshot({ type: 'png' }));
    }

    await page.close();
    await context.close();
  } finally {
    if (browser) await browser.close();
  }

  // PNG 프레임 → ffmpeg stdin → H.264 MP4 (단일 인코딩)
  await new Promise((resolve, reject) => {
    const proc = spawn(ffmpegPath, [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-r', String(fps),
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-preset', 'slow',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      resolvedOutputPath,
    ]);

    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg 종료 코드: ${code}`));
    });

    // 백프레셔 처리하며 순서대로 전송
    (async () => {
      for (const frame of frames) {
        const ok = proc.stdin.write(frame);
        if (!ok) await new Promise((r) => proc.stdin.once('drain', r));
      }
      proc.stdin.end();
    })().catch(reject);
  });

  return resolvedOutputPath;
}
