/**
 * Front2Chart - 메인 애플리케이션
 */

class Front2ChartApp {
  constructor() {
    this.config = null;
    this.files = [];
    this.results = [];
    this.currentTab = 'diagram';
    this.zoomLevel = 1;
    this.panX = 0;
    this.panY = 0;
    this.isDragging = false;
    this.startX = 0;
    this.startY = 0;
    
    this.init();
  }

  /**
   * 초기화
   */
  async init() {
    // 설정 로드
    this.loadConfig();
    
    // UI 렌더링
    this.render();
    
    // 이벤트 리스너
    this.setupEventListeners();
  }

  /**
   * 설정 로드
   */
  loadConfig() {
    const configElement = document.getElementById('app-config');
    if (configElement) {
      this.config = JSON.parse(configElement.textContent);
    }
  }

  /**
   * UI 렌더링
   */
  render() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="container">
        <header>
          <h1>Front2Chart</h1>
          <p>WebSquare 화면 흐름 자동 문서화 도구</p>
        </header>

        <section class="card">
          <h2>파일 선택</h2>
          <file-drop-zone></file-drop-zone>
        </section>

        <section id="configEditor" class="card hidden">
          <h2>룰 설정 편집기</h2>
          <p style="color: var(--text-secondary); margin-bottom: 1rem;">
            JSON 형식으로 룰을 직접 수정할 수 있습니다. 저장하면 즉시 반영됩니다.
          </p>
          <textarea id="configText" style="min-height: 500px; font-family: monospace;"></textarea>
          <div class="button-group mt-2">
            <button class="btn btn-primary" onclick="app.saveConfig()">
              저장
            </button>
            <button class="btn btn-secondary" onclick="app.resetConfig()">
              초기화
            </button>
            <button class="btn btn-secondary" onclick="app.showRegexGuide()">
              정규표현식 가이드
            </button>
            <button class="btn btn-secondary" onclick="app.hideConfigEditor()">
              닫기
            </button>
          </div>
        </section>

        <section class="actions" style="display:flex;flex-direction:column;gap:0.5rem;align-items:center">
          <button class="btn" style="background:#fff;color:#007AFF;border:1px solid #ddd;min-width:200px" onclick="app.showConfigEditor()">
            룰 설정 편집기
          </button>
          <button id="analyzeBtn" class="btn btn-primary" disabled>
            분석 시작
          </button>
          <progress-bar id="progress" class="hidden"></progress-bar>
        </section>

        <section id="results" class="card hidden">
          <h2>분석 결과</h2>
          
          <div class="tabs">
            <button class="tab active" data-tab="diagram">다이어그램</button>
            <button class="tab" data-tab="code">Mermaid 코드</button>
            <button class="tab" data-tab="data">추출 데이터</button>
          </div>

          <div id="tab-diagram" class="tab-content">
            <div class="diagram-wrapper">
              <div id="mermaidPreview" class="mermaid-preview"></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:1rem;gap:1rem">
              <div class="button-group" style="margin:0">
                <button class="btn btn-secondary" onclick="app.downloadMermaid()">
                  Mermaid 다운로드
                </button>
                <button class="btn btn-secondary" onclick="app.downloadHTML()">
                  HTML 다운로드
                </button>
              </div>
              <div style="display:flex;gap:4px;align-items:center">
                <button onclick="app.zoomOut()" style="width:32px;height:32px;border:none;background:#f2f2f7;color:#007AFF;border-radius:6px;font-size:1rem;font-weight:bold;cursor:pointer">-</button>
                <button onclick="app.setZoom(50)" style="width:40px;height:32px;padding:0;border:1px solid #ddd;background:#fff;color:#007AFF;border-radius:6px;font-size:0.75rem;cursor:pointer">50</button>
                <button onclick="app.setZoom(75)" style="width:40px;height:32px;padding:0;border:1px solid #ddd;background:#fff;color:#007AFF;border-radius:6px;font-size:0.75rem;cursor:pointer">75</button>
                <button onclick="app.setZoom(100)" style="width:40px;height:32px;padding:0;border:1px solid #ddd;background:#fff;color:#007AFF;border-radius:6px;font-size:0.75rem;cursor:pointer">100</button>
                <button onclick="app.setZoom(150)" style="width:40px;height:32px;padding:0;border:1px solid #ddd;background:#fff;color:#007AFF;border-radius:6px;font-size:0.75rem;cursor:pointer">150</button>
                <button onclick="app.setZoom(200)" style="width:40px;height:32px;padding:0;border:1px solid #ddd;background:#fff;color:#007AFF;border-radius:6px;font-size:0.75rem;cursor:pointer">200</button>
                <input type="number" id="zoomInput" min="50" max="400" step="10" value="100" onchange="app.setZoomFromInput()" style="width:50px;height:32px;padding:0;border:1px solid #ddd;border-radius:6px;background:#fff;font-size:0.8rem;text-align:center">
                <button onclick="app.zoomIn()" style="width:32px;height:32px;border:none;background:#f2f2f7;color:#007AFF;border-radius:6px;font-size:1rem;font-weight:bold;cursor:pointer">+</button>
                <button onclick="app.resetZoom()" style="height:32px;padding:0 12px;border:1px solid #ddd;background:#fff;color:#007AFF;border-radius:6px;font-size:0.75rem;cursor:pointer;white-space:nowrap">초기화</button>
              </div>
            </div>
          </div>

          <div id="tab-code" class="tab-content hidden">
            <textarea id="mermaidCode" readonly></textarea>
            <div class="button-group mt-2">
              <button class="btn btn-secondary" onclick="app.copyCode()">
                코드 복사
              </button>
            </div>
          </div>

          <div id="tab-data" class="tab-content hidden">
            <pre id="extractedData"></pre>
            <div class="button-group mt-2">
              <button class="btn btn-secondary" onclick="app.downloadJSON()">
                JSON 다운로드
              </button>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /**
   * 이벤트 리스너 설정
   */
  setupEventListeners() {
    // 파일 선택
    document.addEventListener('filesSelected', (e) => {
      console.log('Event received:', e.detail);
      this.files = e.detail.files;
      console.log('Files in app:', this.files.length);
      document.getElementById('analyzeBtn').disabled = this.files.length === 0;
    });

    // 분석 시작
    document.getElementById('analyzeBtn').onclick = () => this.analyze();

    // 탭 전환
    document.querySelectorAll('.tab').forEach(tab => {
      tab.onclick = () => this.switchTab(tab.dataset.tab);
    });
  }

  /**
   * 분석 실행
   */
  async analyze() {
    const btn = document.getElementById('analyzeBtn');
    const progress = document.getElementById('progress');
    
    btn.disabled = true;
    btn.textContent = '분석 중...';
    progress.classList.remove('hidden');

    try {
      // 현재 설정 사용
      const analysisConfig = this.config;
      
      // 룰 엔진 초기화
      const ruleEngine = new RuleEngine(analysisConfig);
      const xmlParser = new XMLParser(ruleEngine, analysisConfig);
      const jsParser = new JSParser(ruleEngine, analysisConfig);
      const flowBuilder = new FlowBuilder(analysisConfig);
      const mermaidGenerator = new MermaidGenerator(analysisConfig);

      this.results = [];

      for (let i = 0; i < this.files.length; i++) {
        const file = this.files[i];
        progress.value = ((i + 1) / this.files.length) * 100;

        // 파일 읽기
        const content = await this.readFile(file);

        // XML 파싱
        const xmlModel = xmlParser.parse(content, file.name);

        // JS 분석
        const jsAnalysis = jsParser.parse(xmlModel.scripts, xmlModel.events);

        // 플로우 생성
        const flow = flowBuilder.build(xmlModel, jsAnalysis);

        // Mermaid 생성
        const mermaidCode = mermaidGenerator.generateWithMetadata(flow, xmlModel);

        this.results.push({
          fileName: file.name,
          xmlModel,
          jsAnalysis,
          flow,
          mermaidCode
        });
      }

      // 결과 표시
      this.displayResults();

    } catch (error) {
      alert('분석 중 오류가 발생했습니다: ' + error.message);
      console.error(error);
    } finally {
      btn.disabled = false;
      btn.textContent = '분석 시작';
      progress.classList.add('hidden');
    }
  }

  /**
   * 파일 읽기
   */
  readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsText(file, 'UTF-8');
    });
  }

  /**
   * 결과 표시
   */
  async displayResults() {
    if (this.results.length === 0) return;

    const resultsSection = document.getElementById('results');
    resultsSection.classList.remove('hidden');

    // 첫 번째 결과 표시
    const result = this.results[0];

    // Mermaid 코드
    document.getElementById('mermaidCode').value = result.mermaidCode;

    // Mermaid 다이어그램
    const preview = document.getElementById('mermaidPreview');
    const mermaidDiv = document.createElement('div');
    mermaidDiv.className = 'mermaid';
    mermaidDiv.textContent = result.mermaidCode;
    preview.innerHTML = '';
    preview.appendChild(mermaidDiv);
    
    // Mermaid 렌더링
    if (typeof mermaid !== 'undefined') {
      try {
        await mermaid.run({ nodes: [mermaidDiv] });
        this.setupDiagramInteraction();
      } catch (error) {
        console.error('Mermaid render error:', error);
        preview.innerHTML = `<div style="color: red; padding: 20px;">
          <h3>다이어그램 렌더링 오류</h3>
          <p>생성된 Mermaid 코드에 문제가 있습니다.</p>
          <pre>${JSON.stringify(error, null, 2)}</pre>
        </div>`;
      }
    }

    // 추출 데이터
    document.getElementById('extractedData').textContent = JSON.stringify({
      components: result.xmlModel.components,
      events: result.xmlModel.events,
      functions: result.jsAnalysis.functions.map(f => f.name),
      calls: result.jsAnalysis.calls
    }, null, 2);

    // 스크롤
    resultsSection.scrollIntoView({ behavior: 'smooth' });
  }

  /**
   * 탭 전환
   */
  switchTab(tabName) {
    // 탭 버튼
    document.querySelectorAll('.tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.tab === tabName);
    });

    // 탭 컨텐츠
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.add('hidden');
    });
    document.getElementById(`tab-${tabName}`).classList.remove('hidden');

    this.currentTab = tabName;
  }

  /**
   * Mermaid 다운로드
   */
  downloadMermaid() {
    if (this.results.length === 0) return;
    
    const result = this.results[0];
    const blob = new Blob([result.mermaidCode], { type: 'text/plain' });
    this.download(blob, `${result.xmlModel.screenId}.mmd`);
  }

  /**
   * HTML 다운로드 (오프라인 지원)
   */
  downloadHTML() {
    if (this.results.length === 0) return;
    
    const result = this.results[0];
    
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${result.xmlModel.screenId} - Flow Diagram</title>
  <script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js"><\/script>
  <style>
    body { font-family: sans-serif; padding: 20px; }
    .mermaid { background: white; padding: 20px; border-radius: 8px; }
  </style>
</head>
<body>
  <h1>${result.xmlModel.screenId} 화면 흐름도</h1>
  <div class="mermaid">
${result.mermaidCode}
  </div>
  <script>
    mermaid.initialize({ startOnLoad: true });
  <\/script>
</body>
</html>`;
    
    const blob = new Blob([html], { type: 'text/html' });
    this.download(blob, `${result.xmlModel.screenId}.html`);
  }

  /**
   * JSON 다운로드
   */
  downloadJSON() {
    if (this.results.length === 0) return;
    
    const result = this.results[0];
    const data = {
      screenId: result.xmlModel.screenId,
      components: result.xmlModel.components,
      events: result.xmlModel.events,
      functions: result.jsAnalysis.functions.map(f => f.name),
      calls: result.jsAnalysis.calls,
      flow: result.flow
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    this.download(blob, `${result.xmlModel.screenId}.json`);
  }

  /**
   * 코드 복사
   */
  copyCode() {
    const code = document.getElementById('mermaidCode');
    code.select();
    document.execCommand('copy');
    alert('코드가 클립보드에 복사되었습니다.');
  }

  /**
   * 파일 다운로드
   */
  download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * 설정 편집기 표시 (토글)
   */
  showConfigEditor() {
    const editor = document.getElementById('configEditor');
    
    // 이미 열려있으면 닫기
    if (!editor.classList.contains('hidden')) {
      this.hideConfigEditor();
      return;
    }
    
    const textarea = document.getElementById('configText');
    textarea.value = JSON.stringify(this.config, null, 2);
    editor.classList.remove('hidden');
    editor.scrollIntoView({ behavior: 'smooth' });
  }

  /**
   * 정규표현식 가이드 표시 (새 창)
   */
  showRegexGuide() {
    const guideHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>정규표현식 가이드</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif;
      padding: 2rem;
      background: #F2F2F7;
      color: #000;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
      background: white;
      padding: 2rem;
      border-radius: 14px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    h1 { color: #000; margin-bottom: 2rem; }
    h2 { color: #000; margin-top: 2rem; margin-bottom: 1rem; font-size: 1.3rem; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2rem;
    }
    tr {
      border-bottom: 1px solid #E5E5EA;
    }
    td {
      padding: 0.75rem;
      vertical-align: top;
    }
    .pattern {
      font-family: 'SF Mono', 'Menlo', monospace;
      font-weight: bold;
      color: #000;
    }
    .example {
      font-family: 'SF Mono', 'Menlo', monospace;
      color: #007AFF;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>정규표현식 가이드</h1>
    
    <h2>기본 문법</h2>
    <table>
      <tr>
        <td class="pattern">^</td>
        <td>문자열 시작</td>
        <td class="example">^fn</td>
        <td>→ fnSearch, fnSave</td>
      </tr>
      <tr>
        <td class="pattern">$</td>
        <td>문자열 끝</td>
        <td class="example">.xml$</td>
        <td>→ test.xml, screen.xml</td>
      </tr>
      <tr>
        <td class="pattern">.</td>
        <td>임의의 한 문자</td>
        <td class="example">a.c</td>
        <td>→ abc, a1c, a_c</td>
      </tr>
      <tr>
        <td class="pattern">\\.</td>
        <td>마침표 그대로</td>
        <td class="example">scwin\\.</td>
        <td>→ scwin.fn, scwin.init</td>
      </tr>
      <tr>
        <td class="pattern">[A-Z]</td>
        <td>대문자 한 글자</td>
        <td class="example">fn[A-Z]</td>
        <td>→ fnS, fnA, fnB</td>
      </tr>
      <tr>
        <td class="pattern">[a-z]</td>
        <td>소문자 한 글자</td>
        <td class="example">[a-z]+</td>
        <td>→ test, name, id</td>
      </tr>
      <tr>
        <td class="pattern">\\d</td>
        <td>숫자 (0-9)</td>
        <td class="example">\\d{6}</td>
        <td>→ 123456, 590501</td>
      </tr>
      <tr>
        <td class="pattern">\\w</td>
        <td>단어 문자</td>
        <td class="example">\\w+</td>
        <td>→ test123, fn_name</td>
      </tr>
      <tr>
        <td class="pattern">+</td>
        <td>1번 이상 반복</td>
        <td class="example">[A-Z]+</td>
        <td>→ A, ABC, HELLO</td>
      </tr>
      <tr>
        <td class="pattern">*</td>
        <td>0번 이상 반복</td>
        <td class="example">fn.*</td>
        <td>→ fn, fnTest, fn123</td>
      </tr>
      <tr>
        <td class="pattern">{n}</td>
        <td>정확히 n번</td>
        <td class="example">[A-Z]{3}</td>
        <td>→ SFA, COM, ERP</td>
      </tr>
      <tr>
        <td class="pattern">()</td>
        <td>그룹화</td>
        <td class="example">(fn|gfn)</td>
        <td>→ fn, gfn</td>
      </tr>
    </table>

    <h2>실제 사용 예제</h2>
    <table>
      <tr>
        <td class="example" style="font-weight: bold;">^fn[A-Z]</td>
        <td>→ fnSearch, fnSave, fnDelete</td>
      </tr>
      <tr>
        <td class="example" style="font-weight: bold;">^scwin\\.</td>
        <td>→ scwin.onPageLoad, scwin.fnInit</td>
      </tr>
      <tr>
        <td class="example" style="font-weight: bold;">^\\w+Lib\\.</td>
        <td>→ comLib.fn, sfaLib.util, erpLib.service</td>
      </tr>
      <tr>
        <td class="example" style="font-weight: bold;">^S([A-Z]{3})(\\d{6})$</td>
        <td>→ SSFA590501, SCOM123456</td>
      </tr>
      <tr>
        <td class="example" style="font-weight: bold;">^([A-Z]{3})(\\d{5})([TPMS])\\.xml$</td>
        <td>→ SFA12345P.xml, COM00001M.xml</td>
      </tr>
      <tr>
        <td class="example" style="font-weight: bold;">^w2:.*[Bb]utton$</td>
        <td>→ w2:button, w2:textButton, w2:imageButton</td>
      </tr>
    </table>
  </div>
</body>
</html>
    `;
    
    const newWindow = window.open('', '정규표현식 가이드', 'width=900,height=700,scrollbars=yes');
    if (newWindow) {
      newWindow.document.write(guideHTML);
      newWindow.document.close();
    }
  }

  /**
   * 설정 편집기 숨기기
   */
  hideConfigEditor() {
    document.getElementById('configEditor').classList.add('hidden');
  }

  /**
   * 설정 저장
   */
  saveConfig() {
    try {
      const textarea = document.getElementById('configText');
      const newConfig = JSON.parse(textarea.value);
      this.config = newConfig;
      alert('설정이 저장되었습니다. 다음 분석부터 반영됩니다.');
      this.hideConfigEditor();
    } catch (error) {
      alert('JSON 형식 오류: ' + error.message);
    }
  }

  /**
   * 설정 초기화
   */
  resetConfig() {
    if (confirm('설정을 초기화하시겠습니까?')) {
      this.loadConfig();
      const textarea = document.getElementById('configText');
      textarea.value = JSON.stringify(this.config, null, 2);
      alert('설정이 초기화되었습니다.');
    }
  }

  /**
   * 다이어그램 인터랙션 설정
   */
  setupDiagramInteraction() {
    const preview = document.getElementById('mermaidPreview');
    const svg = preview.querySelector('svg');
    if (!svg) return;

    this.zoomLevel = 1;
    this.panX = 0;
    this.panY = 0;

    // 휴일 이벤트
    preview.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -10 : 10;
      const input = document.getElementById('zoomInput');
      let percent = parseInt(input.value) || 100;
      percent = Math.max(50, Math.min(400, percent + delta));
      this.setZoom(percent);
    });

    // 드래그 이벤트
    preview.addEventListener('mousedown', (e) => {
      this.isDragging = true;
      this.startX = e.clientX - this.panX;
      this.startY = e.clientY - this.panY;
      preview.style.cursor = 'grabbing';
    });

    preview.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      this.panX = e.clientX - this.startX;
      this.panY = e.clientY - this.startY;
      this.updateTransform(svg);
    });

    preview.addEventListener('mouseup', () => {
      this.isDragging = false;
      preview.style.cursor = 'grab';
    });

    preview.addEventListener('mouseleave', () => {
      this.isDragging = false;
      preview.style.cursor = 'grab';
    });

    preview.style.cursor = 'grab';
    this.updateTransform(svg);
  }

  /**
   * 변환 적용
   */
  updateTransform(svg) {
    svg.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoomLevel})`;
    svg.style.transformOrigin = 'center center';
    svg.style.transition = 'transform 0.1s ease-out';
    
    // UI 업데이트
    this.updateZoomUI();
  }

  /**
   * 확대/축소 UI 업데이트
   */
  updateZoomUI() {
    const percent = Math.round(this.zoomLevel * 100);
    const input = document.getElementById('zoomInput');
    
    if (input) input.value = percent;
  }

  /**
   * 입력 필드에서 배율 설정
   */
  setZoomFromInput() {
    const input = document.getElementById('zoomInput');
    let percent = parseInt(input.value);
    
    // 범위 제한
    percent = Math.max(50, Math.min(400, percent));
    input.value = percent;
    
    this.setZoom(percent);
  }

  /**
   * 배율 설정
   */
  setZoom(percent) {
    const preview = document.getElementById('mermaidPreview');
    const svg = preview.querySelector('svg');
    if (!svg) return;
    
    this.zoomLevel = percent / 100;
    this.updateTransform(svg);
  }

  /**
   * 확대
   */
  zoomIn() {
    const input = document.getElementById('zoomInput');
    let percent = parseInt(input.value) || 100;
    percent = Math.min(400, percent + 10);
    this.setZoom(percent);
  }

  /**
   * 축소
   */
  zoomOut() {
    const input = document.getElementById('zoomInput');
    let percent = parseInt(input.value) || 100;
    percent = Math.max(50, percent - 10);
    this.setZoom(percent);
  }

  /**
   * 확대/축소 초기화
   */
  resetZoom() {
    this.setZoom(100);
    this.panX = 0;
    this.panY = 0;
    
    const preview = document.getElementById('mermaidPreview');
    const svg = preview.querySelector('svg');
    if (svg) {
      this.updateTransform(svg);
    }
  }
}

// 전역 앱 인스턴스
let app;

// DOM 로드 후 초기화
document.addEventListener('DOMContentLoaded', () => {
  app = new Front2ChartApp();
});
