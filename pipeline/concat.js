import { execFile } from 'node:child_process';
import { writeFile, unlink } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const execFileAsync = promisify(execFile);

/**
 * 여러 MP4 클립을 concat demuxer 방식으로 하나의 파일로 이어붙입니다.
 *
 * @param {object} options
 * @param {string[]} options.inputs     - 입력 MP4 파일 경로 배열 (절대 경로 또는 작업 디렉토리 기준 상대 경로)
 * @param {string}  options.outputPath  - 출력 파일 경로
 * @returns {Promise<string>}           - resolve 시 outputPath 반환
 */
export async function concatVideos({ inputs, outputPath }) {
  if (!inputs || inputs.length === 0) {
    throw new Error('inputs 배열이 비어 있습니다.');
  }
  if (!outputPath) {
    throw new Error('outputPath가 지정되지 않았습니다.');
  }

  // 절대 경로로 정규화
  const absInputs = inputs.map((p) => resolve(p));
  const absOutput = resolve(outputPath);

  // concat demuxer용 임시 목록 파일 (출력 파일과 같은 디렉토리에 생성)
  const listPath = absOutput.replace(/\.mp4$/i, '') + '_concat_list.txt';

  // ffconcat 형식 목록 작성
  const listContent =
    'ffconcat version 1.0\n' +
    absInputs.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n') +
    '\n';

  await writeFile(listPath, listContent, 'utf8');

  try {
    console.log(`[concat] 목록 파일 생성: ${listPath}`);
    console.log(`[concat] 이어붙이기 시작 (${inputs.length}개 클립) → ${absOutput}`);

    const args = [
      '-y',
      '-f', 'concat',
      '-safe', '0',
      '-i', listPath,
      // 재인코딩으로 타임스탬프 불연속/키프레임 미스매치 번쩍임 제거
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '23',
      '-r', '25',           // 프레임레이트 통일
      '-pix_fmt', 'yuv420p', // 호환성 최대화
      '-c:a', 'aac',
      absOutput,
    ];

    const { stdout, stderr } = await execFileAsync(ffmpegPath, args);

    if (stderr) {
      // ffmpeg는 정상 동작 시에도 stderr에 진행 정보를 출력하므로 로그만 기록
      console.log('[concat] ffmpeg stderr:\n' + stderr);
    }
    if (stdout) {
      console.log('[concat] ffmpeg stdout:\n' + stdout);
    }

    console.log(`[concat] 완료: ${absOutput}`);
    return absOutput;
  } catch (err) {
    throw new Error(`[concat] ffmpeg 실행 오류: ${err.message}`);
  } finally {
    // 임시 목록 파일 삭제
    await unlink(listPath).catch((e) =>
      console.warn(`[concat] 임시 파일 삭제 실패 (${listPath}): ${e.message}`)
    );
  }
}
