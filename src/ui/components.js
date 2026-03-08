/**
 * Web Components - 재사용 가능한 UI 컴포넌트
 */

// 파일 드롭존 컴포넌트
class FileDropZone extends HTMLElement {
  constructor() {
    super();
    this.files = [];
  }

  connectedCallback() {
    this.innerHTML = `
      <div class="drop-zone" id="dropZone">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M7 18V15M12 18V12M17 18V9M7 10L12 5L17 10" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <p>📁 XML 파일을 드래그하거나 클릭하여 선택</p>
        <input type="file" id="fileInput" multiple accept=".xml" hidden>
      </div>
      <div id="fileList" class="file-list"></div>
    `;
    
    setTimeout(() => this.setupEvents(), 0);
  }
  
  setupEvents() {
    const dropZone = this.querySelector('#dropZone');
    const fileInput = this.querySelector('#fileInput');
    
    if (!dropZone || !fileInput) return;
    
    // 클릭으로 파일 선택
    dropZone.onclick = () => fileInput.click();
    
    // 파일 입력 변경
    fileInput.onchange = (e) => {
      console.log('File input changed:', e.target.files);
      if (e.target.files.length > 0) {
        this.handleFiles(e.target.files);
      }
    };
    
    // 드래그 오버 - 기본 동작 방지
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
      }, false);
    });
    
    // 드래그 시각적 피드백
    ['dragenter', 'dragover'].forEach(eventName => {
      dropZone.addEventListener(eventName, () => {
        dropZone.classList.add('drag-over');
      }, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
      dropZone.addEventListener(eventName, () => {
        dropZone.classList.remove('drag-over');
      }, false);
    });
    
    // 드롭 처리
    dropZone.addEventListener('drop', async (e) => {
      const dt = e.dataTransfer;
      
      let files = dt.files;
      
      // 일반 파일 드롭 (파일 탐색기에서)
      if (files && files.length > 0) {
        console.log('Files from file explorer:', files.length);
        this.handleFiles(files);
        return;
      }
      
      // VS Code/에디터에서 드롭 (URI로 전달됨)
      if (dt.items) {
        for (let i = 0; i < dt.items.length; i++) {
          const item = dt.items[i];
          
          // text/uri-list 타입 찾기
          if (item.type === 'text/uri-list' || item.type === 'text/plain') {
            item.getAsString((uriText) => {
              console.log('URI text:', uriText);
              
              // 파일 경로 파싱
              const uris = uriText.split('\n').filter(u => u.trim());
              const filePaths = uris.map(uri => {
                // file:// 프로토콜 제거
                return decodeURIComponent(uri.replace(/^file:\/\//, ''));
              });
              
              console.log('File paths:', filePaths);
              
              // 파일 경로를 사용자에게 안내
              if (filePaths.length > 0) {
                alert('VS Code에서 드래그한 파일은 지원되지 않습니다.\n\n파일 탐색기(Finder/Explorer)에서 직접 드래그하거나\n드롭존을 클릭하여 파일을 선택해주세요.');
              }
            });
            break;
          }
        }
      }
      
      console.warn('No files in drop event');
    }, false);
  }
  
  handleFiles(files) {
    const fileArray = Array.isArray(files) ? files : Array.from(files);
    const xmlFiles = fileArray.filter(f => f.name.toLowerCase().endsWith('.xml'));
    
    console.log('Files selected:', xmlFiles.length);
    
    this.files = xmlFiles;
    
    this.dispatchEvent(new CustomEvent('filesSelected', {
      detail: { files: this.files },
      bubbles: true
    }));
    
    this.displayFiles();
  }
  
  displayFiles() {
    const fileList = this.querySelector('#fileList');
    fileList.innerHTML = this.files.map((f, i) => `
      <div class="file-item">
        <span>✓ ${f.name}</span>
        <span class="remove" data-index="${i}">✕</span>
      </div>
    `).join('');
    
    // 삭제 버튼 이벤트
    fileList.querySelectorAll('.remove').forEach(btn => {
      btn.onclick = (e) => {
        const index = parseInt(e.target.dataset.index);
        this.removeFile(index);
      };
    });
  }
  
  removeFile(index) {
    this.files.splice(index, 1);
    
    this.dispatchEvent(new CustomEvent('filesSelected', {
      detail: { files: this.files },
      bubbles: true
    }));
    
    this.displayFiles();
  }
}

customElements.define('file-drop-zone', FileDropZone);

// 프로그레스 바 컴포넌트
class ProgressBar extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="progress">
        <div class="progress-bar" style="width: 0%"></div>
      </div>
    `;
  }
  
  set value(percent) {
    const bar = this.querySelector('.progress-bar');
    if (bar) {
      bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    }
  }
}

customElements.define('progress-bar', ProgressBar);
