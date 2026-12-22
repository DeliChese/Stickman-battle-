import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

function extractEngineRegions(engineContent) {
  const lines = engineContent.split('\n');
  const markers = [];
  const keyMethods = [
    { re: /^\s*private get economyState\(/, label: 'EconomyState facade & Progression methods' },
    { re: /^\s*private clearProjectiles\(/, label: 'clearProjectiles & Wave-0 legacy reset' },
    { re: /^\s*private resetRun\(/, label: 'resetRun (match lifecycle reset)' },
    { re: /^\s*private step\(/, label: 'step() fixed-timestep simulation loop' },
    { re: /^\s*private applyHit\(/, label: 'applyHit() combat damage pipeline' },
    { re: /^\s*private emitHud\(/, label: 'emitHud() lazy 27-hero HUD snapshot' },
  ];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const sectionMatch = line.match(/^  \/\/ --- (.+) ---\s*$/);
    if (sectionMatch) {
      markers.push({ line: i + 1, label: sectionMatch[1].trim() });
      continue;
    }
    for (const km of keyMethods) {
      if (km.re.test(line)) {
        markers.push({ line: i + 1, label: km.label });
        break;
      }
    }
  }
  return { totalLines: lines.length, markers };
}

function listStyleModules(rootDir) {
  const stylesDir = path.join(rootDir, 'src', 'styles');
  if (!fs.existsSync(stylesDir)) return [];
  return fs
    .readdirSync(stylesDir)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((file) => {
      const content = fs.readFileSync(path.join(stylesDir, file), 'utf8');
      const lines = content.split('\n').length;
      const firstHeader = content
        .split('\n')
        .find((l) => l.trim().startsWith('/*'))
        ?.replace(/^\/\*+|\*+\/$/g, '')
        .replace(/=+/g, '')
        .trim();
      return { file: `src/styles/${file}`, lines, summary: firstHeader || file };
    });
}

function listLargestSrcFiles(rootDir, topN = 8) {
  const results = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx|css|json)$/.test(entry.name)) {
        const content = fs.readFileSync(full, 'utf8');
        results.push({
          file: path.relative(rootDir, full).replace(/\\/g, '/'),
          lines: content.split('\n').length,
          kb: Math.round((Buffer.byteLength(content, 'utf8') / 1024) * 10) / 10,
        });
      }
    }
  };
  walk(path.join(rootDir, 'src'));
  return results.sort((a, b) => b.lines - a.lines).slice(0, topN);
}

export function buildAiCodeIndex(rootDir = DEFAULT_ROOT) {
  const enginePath = path.join(rootDir, 'src', 'game', 'engine.ts');
  const engineContent = fs.readFileSync(enginePath, 'utf8');
  const { totalLines, markers } = extractEngineRegions(engineContent);
  const styleModules = listStyleModules(rootDir);
  const largestFiles = listLargestSrcFiles(rootDir, 8);

  const out = [
    '# AI Code Index — Tọa Độ Nhanh Vùng Mã Nóng',
    '',
    '> Tự sinh bởi `npm run ai:index`. Dùng để nhảy thẳng tới đúng dòng trong file lớn thay vì đọc toàn file.',
    '',
    `## 1. \`src/game/engine.ts\` (${totalLines} dòng — đọc theo khoảng dòng)`,
    '',
    '| Dòng | Vùng / Hàm mốc |',
    '| ---: | :--- |',
    ...markers.map((m) => `| L${m.line} | ${m.label} |`),
    '',
  ];

  if (styleModules.length > 0) {
    out.push('## 2. Mô-đun CSS theo miền (`src/index.css` nhập theo đúng thứ tự)', '');
    out.push('| Tệp | Số dòng | Phạm vi |');
    out.push('| :--- | ---: | :--- |');
    for (const mod of styleModules) {
      out.push(`| \`${mod.file}\` | ${mod.lines} | ${mod.summary} |`);
    }
    out.push('');
  }

  out.push('## 3. Top tệp lớn cần đọc từng đoạn (tránh nạp nguyên file)', '');
  out.push('| Tệp | Dòng | Kích thước |');
  out.push('| :--- | ---: | ---: |');
  for (const f of largestFiles) {
    out.push(`| \`${f.file}\` | ${f.lines} | ${f.kb} KB |`);
  }
  out.push('');

  return out.join('\n');
}

export function writeAiCodeIndex(rootDir = DEFAULT_ROOT) {
  const md = buildAiCodeIndex(rootDir);
  const target = path.join(rootDir, 'docs', 'AI_CODE_INDEX.md');
  fs.writeFileSync(target, md, 'utf8');
  return { target, bytes: Buffer.byteLength(md, 'utf8') };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  const { target, bytes } = writeAiCodeIndex(DEFAULT_ROOT);
  console.log(`[ai:index] GENERATED — ${path.relative(DEFAULT_ROOT, target)} (${bytes} bytes)`);
}
