/**
 * Front2Chart 빌드 스크립트
 * 모든 소스를 단일 HTML 파일로 번들링
 */

const fs = require('fs');
const path = require('path');

console.log('🔨 Front2Chart 빌드 시작...\n');

// 파일 읽기
const readFile = (filePath) => {
  const fullPath = path.join(__dirname, filePath);
  console.log(`📖 읽는 중: ${filePath}`);
  return fs.readFileSync(fullPath, 'utf-8');
};

// 설정
const config = readFile('src/config/default-config.json');

// 핵심 로직
const ruleEngine = readFile('src/core/rule-engine.js');
const xmlParser = readFile('src/core/xml-parser.js');
const jsParser = readFile('src/core/js-parser.js');
const flowBuilder = readFile('src/core/flow-builder.js');
const mermaidGenerator = readFile('src/core/mermaid-generator.js');

// UI
const components = readFile('src/ui/components.js');
const app = readFile('src/ui/app.js');
const styles = readFile('src/ui/styles.css');

// Mermaid.js
// const mermaidJs = readFile('mermaid.min.js'); // 더 이상 필요 없음

// 템플릿
let template = readFile('src/template.html');

// 치환
console.log('\n🔧 파일 병합 중...');

template = template.replace('__CONFIG_PLACEHOLDER__', config);
template = template.replace('__RULE_ENGINE_PLACEHOLDER__', ruleEngine);
template = template.replace('__XML_PARSER_PLACEHOLDER__', xmlParser);
template = template.replace('__JS_PARSER_PLACEHOLDER__', jsParser);
template = template.replace('__FLOW_BUILDER_PLACEHOLDER__', flowBuilder);
template = template.replace('__MERMAID_GENERATOR_PLACEHOLDER__', mermaidGenerator);
template = template.replace('__COMPONENTS_PLACEHOLDER__', components);
template = template.replace('__APP_PLACEHOLDER__', app);
template = template.replace('__STYLES_PLACEHOLDER__', styles);

// mermaid.min.js를 dist 폴더에 복사
const mermaidSrc = path.join(__dirname, 'mermaid.min.js');
const mermaidDest = path.join(__dirname, 'dist/mermaid.min.js');
fs.copyFileSync(mermaidSrc, mermaidDest);
console.log('📦 mermaid.min.js 복사 완료');

// 출력
const outputPath = path.join(__dirname, 'dist/index.html');
fs.writeFileSync(outputPath, template, 'utf-8');

// 통계
const stats = fs.statSync(outputPath);
const sizeKB = (stats.size / 1024).toFixed(2);

console.log('\n✅ 빌드 완료!');
console.log(`📦 출력: dist/index.html (${sizeKB} KB)`);
console.log('\n🚀 사용 방법:');
console.log('   1. dist/index.html 파일을 브라우저에서 열기');
console.log('   2. XML 파일을 드래그 앤 드롭');
console.log('   3. 분석 시작 버튼 클릭\n');
