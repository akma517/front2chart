# Front2Chart

WebSquare 화면 흐름 자동 문서화 도구

XML과 JavaScript 코드를 분석하여 Mermaid 다이어그램으로 변환합니다.

## 🎯 주요 기능

- **룰 기반 파싱**: 하드코딩 없이 설정 파일로 커스터마이징
- **자동 흐름 생성**: 컴포넌트 → 이벤트 → 핸들러 → 서비스 호출 흐름 자동 추출
- **Mermaid 다이어그램**: 표준 Mermaid 문법으로 출력
- **완전 오프라인**: 폐쇄망 환경에서 동작 (단일 HTML 파일)
- **모던 UI**: iOS 스타일 디자인, 드래그 앤 드롭 지원
- **인터랙티브 뷰어**: 확대/축소, 드래그 이동, 배율 조정 기능

## 🚀 빠른 시작

### 1. 빌드

```bash
npm run build
```

### 2. 실행

`dist/index.html` 파일을 브라우저에서 열기

### 3. 사용

1. **파일 선택**
   - 드롭존 클릭 → XML 파일 선택 (권장)
   - 파일 탐색기에서 XML 파일 드래그 앤 드롭
   
   ⚠️ **주의**: IDE에서 직접 드래그는 지원되지 않습니다.

2. **룰 설정 (선택사항)**
   - "룰 설정 편집기" 버튼 클릭
   - JSON 형식으로 분석 규칙 커스터마이징
   - 저장 후 즉시 반영

3. **분석 실행**
   - "분석 시작" 버튼 클릭
   - 다이어그램 자동 생성

4. **결과 확인**
   - 다이어그램: 인터랙티브 뷰어로 확인
   - Mermaid 코드: 복사 가능
   - 추출 데이터: JSON 형식으로 다운로드

5. **다이어그램 조작**
   - 마우스 휠: 확대/축소
   - 드래그: 화면 이동
   - 배율 버튼: 50%, 75%, 100%, 150%, 200%
   - 초기화: 원래 상태로 복원

## 📁 프로젝트 구조

```
front2chart/
├── src/
│   ├── config/
│   │   └── default-config.json    # 통합 설정 파일
│   ├── core/
│   │   ├── rule-engine.js         # 룰 매칭 엔진
│   │   ├── xml-parser.js          # XML 파서
│   │   ├── js-parser.js           # JavaScript 파서
│   │   ├── flow-builder.js        # 플로우 생성기
│   │   └── mermaid-generator.js   # Mermaid 생성기
│   ├── ui/
│   │   ├── components.js          # Web Components
│   │   ├── app.js                 # 메인 앱 로직
│   │   └── styles.css             # iOS 스타일
│   └── template.html              # HTML 템플릿
├── dist/
│   └── index.html                 # 배포 파일 (단일 HTML)
├── build.js                       # 빌드 스크립트
└── package.json
```

## ⚙️ 커스터마이징

### 방법 1: UI에서 설정 (권장)

1. "룰 설정 편집기" 버튼 클릭
2. JSON 편집
3. "저장" 버튼 클릭
4. 다음 분석부터 즉시 반영

### 방법 2: 설정 파일 직접 수정

`src/config/default-config.json` 수정 후 재빌드

#### 컴포넌트 규칙 추가

```json
{
  "componentRules": [
    {
      "name": "커스텀 버튼",
      "tagPattern": "^w2:customButton$",
      "type": "button",
      "labelFrom": ["label", "id"],
      "eventAttributes": ["onclick"],
      "icon": "🔘",
      "color": "#007AFF"
    }
  ]
}
```

#### 함수 패턴 추가

```json
{
  "functionCallRules": [
    {
      "name": "비즈니스 로직",
      "patterns": ["^biz[A-Z]", "^proc[A-Z]"],
      "category": "business",
      "color": "#FF6B6B",
      "includeInDiagram": true
    }
  ]
}
```

#### 이벤트 패턴 추가

```json
{
  "eventRules": [
    {
      "name": "커스텀 이벤트",
      "strategy": "attribute",
      "attributePattern": "^data-event-",
      "enabled": true
    }
  ]
}
```

## 📊 지원 패턴

### WebSquare 컴포넌트
- `w2:button` - 버튼
- `w2:input*` - 입력 필드
- `w2:grid*` - 그리드
- `w2:combo*` - 콤보박스
- `w2:*frame` - 화면 전환

### 이벤트 추출
- 속성: `onclick="fnSearch"`
- 복합: `event="onclick:fnSearch;onchange:fnChange"`
- 노드: `<events><cellClick handler="fnClick"/></events>`

### 함수 분류
- 핸들러: `fn*`, `handle*`, `on*`
- 검증: `validate*`, `check*`
- 서비스: `svc.*`, `service.*`, `ajax.*`
- 공통: `gfn_*`, `common.*`

## 🎨 UI 기능

### 다이어그램 뷰어
- **확대/축소**: 마우스 휠 또는 +/- 버튼
- **이동**: 드래그
- **배율 선택**: 50%, 75%, 100%, 150%, 200%
- **직접 입력**: 50~400% 범위
- **초기화**: 배율 100%, 위치 중앙으로 복원

### 다운로드 옵션
- **Mermaid 파일**: `.mmd` 형식
- **HTML 파일**: 오프라인 뷰어 포함
- **JSON 데이터**: 추출된 구조 데이터

## 🔧 개발

### 개발 모드

```bash
npm run dev
```

### 프로덕션 빌드

```bash
npm run build
```

## 📝 출력 예시

```mermaid
flowchart TD
    start([SCR001 시작])
    btnSearch[조회 버튼]
    evt_click[[click]]
    fn_search[[fnSearch]]
    svc_call[[svc.searchData]]
    
    start --> btnSearch
    btnSearch -->|이벤트| evt_click
    evt_click -->|호출| fn_search
    fn_search --> svc_call
```

## 🌐 브라우저 지원

- Chrome 90+
- Edge 90+
- Firefox 88+
- Safari 14+

## 💡 팁

- 룰 설정 편집기에서 "정규표현식 가이드" 참고
- 복잡한 화면은 배율 조정으로 전체 구조 파악
- JSON 데이터 다운로드로 추가 분석 가능
- 단일 HTML 파일로 폐쇄망 환경 배포 가능

## 📄 라이선스

MIT

## 🤝 기여

이슈 및 PR 환영합니다.

## 📮 문의

프로젝트 관련 문의사항은 이슈로 등록해주세요.