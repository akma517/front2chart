# Front2Chart 사용 가이드

## 📦 배포 파일

폐쇄망 환경에서 사용하기 위한 완전 독립 실행형 도구입니다.

### 포함된 파일
- `dist/index.html` (3.3MB) - 모든 기능이 포함된 단일 HTML 파일
  - Mermaid 라이브러리 (3.2MB) 내장
  - 모든 JavaScript 로직 포함
  - CSS 스타일 포함
  - 설정 파일 포함

### 외부 의존성
**없음** - 완전 오프라인 동작

## 🚀 사용 방법

### 1. 실행
```bash
# 방법 1: 파일 더블클릭
dist/index.html 더블클릭

# 방법 2: 브라우저에서 직접 열기
Chrome/Edge/Firefox에서 파일 > 열기 > dist/index.html
```

### 2. XML 파일 분석
1. 드래그 앤 드롭 영역에 WebSquare XML 파일 드롭
2. 또는 클릭하여 파일 선택
3. 분석 옵션 설정 (선택사항)
4. "분석 시작" 버튼 클릭

### 3. 결과 확인
- **다이어그램 탭**: Mermaid 플로우차트 시각화
- **Mermaid 코드 탭**: 생성된 Mermaid 소스 코드
- **추출 데이터 탭**: JSON 형식의 원본 데이터

### 4. 결과 다운로드
- **Mermaid 다운로드**: `.mmd` 파일 (다른 도구에서 사용 가능)
- **HTML 다운로드**: 독립 실행형 HTML (Mermaid 포함)
- **JSON 다운로드**: 추출된 데이터

## ⚙️ 커스터마이징

### 설정 수정 방법

1. `dist/index.html` 파일을 텍스트 에디터로 열기
2. `<script id="app-config" type="application/json">` 섹션 찾기
3. JSON 설정 수정
4. 파일 저장

### 주요 설정 항목

#### 컴포넌트 규칙 추가
```json
{
  "componentRules": [
    {
      "name": "새 컴포넌트",
      "tagPattern": "^w2:myComponent$",
      "type": "custom",
      "labelFrom": ["label", "id"],
      "eventAttributes": ["onclick"],
      "icon": "🎨",
      "color": "#ff6b6b"
    }
  ]
}
```

#### 함수 패턴 추가
```json
{
  "functionCallRules": [
    {
      "name": "프로젝트 함수",
      "patterns": ["^myPrefix[A-Z]", "^customFn"],
      "category": "custom",
      "color": "#00ff00",
      "includeInDiagram": true
    }
  ]
}
```

## 🔍 지원하는 WebSquare 패턴

### 컴포넌트
- `w2:button` - 버튼
- `w2:input*` - 입력 필드
- `w2:grid*` - 그리드
- `w2:combo*` - 콤보박스
- `w2:*frame` - 화면 전환

### 이벤트 추출
1. **속성 기반**: `onclick="fnSearch"`
2. **복합 문자열**: `event="onclick:fnSearch;onchange:fnChange"`
3. **자식 노드**: `<events><cellClick handler="fnClick"/></events>`

### 함수 인식
- 핸들러: `fn*`, `handle*`, `on*`
- 검증: `validate*`, `check*`, `verify*`
- 저장: `save*`, `submit*`, `insert*`, `update*`, `delete*`
- 서비스: `svc.*`, `service.*`, `ajax.*`
- 공통: `gfn_*`, `common.*`, `util.*`
- 화면전환: `openPopup`, `closePopup`, `moveToPage`

## 📊 출력 예시

### Mermaid 코드
```mermaid
flowchart TD
    start([SCR001_사원조회 시작])
    btnSearch[조회]
    evt_btnSearch_click[[click]]
    fn_fnSearch[[fnSearch]]
    call_validateSearch[[validateSearch]]
    call_gfn_showLoading[[gfn_showLoading]]
    call_svc_searchEmployee[[svc.searchEmployee]]
    
    start --> btnSearch
    btnSearch -->|click| evt_btnSearch_click
    evt_btnSearch_click -->|호출| fn_fnSearch
    fn_fnSearch --> call_validateSearch
    fn_fnSearch --> call_gfn_showLoading
    fn_fnSearch --> call_svc_searchEmployee
```

## 🛠️ 문제 해결

### 다이어그램이 표시되지 않음
- 브라우저 콘솔(F12) 확인
- XML 파일 형식 확인
- 설정 JSON 문법 오류 확인

### 함수가 인식되지 않음
- `functionCallRules`에 패턴 추가
- `includeInDiagram: true` 설정 확인

### 이벤트가 추출되지 않음
- `eventRules`의 `enabled: true` 확인
- XML 이벤트 정의 방식 확인

## 📝 샘플 파일

`sample/SCR001_사원조회.xml` 파일로 테스트 가능

## 🔒 보안

- 모든 처리는 브라우저 내부에서 수행
- 서버 전송 없음
- 파일은 메모리에서만 처리
- 네트워크 연결 불필요

## 💡 팁

1. **여러 파일 동시 분석**: 여러 XML 파일을 한 번에 드롭 가능
2. **설정 백업**: 수정한 `index.html`을 별도 저장
3. **Mermaid 편집**: 생성된 `.mmd` 파일을 Mermaid Live Editor에서 수정 가능
4. **HTML 공유**: 다운로드한 HTML 파일은 독립 실행 가능

## 📞 지원

프로젝트 GitHub 이슈로 문의
