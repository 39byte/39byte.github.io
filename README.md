# 한지원의 포트폴리오 — 객체지향 프로그래밍 2차 과제

1차 과제에서 정적 HTML 단일 파일로 제작한 개인 포트폴리오를 **JavaScript 객체지향 설계(ES Modules)**로 리팩터링하고, **주 사용 언어별 분류칩 필터**, **프로젝트 상세 팝업**, **수상 내역 자동 파생 표시** 기능을 추가한 프로젝트입니다.

- **개선 전 비교 기준**: `main` 브랜치 커밋 `f88bd2a` (단일 정적 `index.html`, 인터랙션 없음)
- **개선 후 작업 브랜치**: `feat/oop-portfolio`

---

## 실행 및 검증 방법

### 1) 브라우저 실행
GitHub Pages에 게시하거나, 로컬에서 정적 HTTP 서버를 실행해 브라우저로 확인합니다. (`<script type="module">`은 브라우저 보안 정책상 `file://` 대신 HTTP 서버 환경에서 실행해야 합니다.)

```bash
python -m http.server 8000
# 브라우저에서 http://localhost:8000 접속
```

### 2) 자동 동작 검증 테스트 실행
Node.js 내장 테스트 러너(`node:test`, 외부 패키지 의존성 없음)로 12개 검증 케이스를 실행합니다.

```bash
node --test tests/portfolio.test.mjs
```

### 주요 코드 구조
```text
├── index.html                   # 시맨틱 마크업 및 상세 팝업 다이얼로그 구조
├── styles.css                   # 스타일시트 (분류칩·카드·모달·빈 상태 UI)
├── src/
│   ├── domain/
│   │   ├── Profile.js           # 소유자 기본 정보 불변 값 객체
│   │   ├── Project.js           # 개별 프로젝트 도메인 객체 (불변식·계약 메서드)
│   │   ├── ProjectCatalog.js    # 프로젝트 저장소 (중복 ID 차단·스냅샷 반환·파생 조회)
│   │   └── LanguageFilter.js    # 언어 필터 상태 및 단일 선택 규칙 조율
│   ├── ui/
│   │   ├── FilterChip.js        # 통일된 언어 분류칩 객체
│   │   ├── ProjectCard.js       # 통일된 프로젝트 카드 UI 객체
│   │   ├── ProjectModal.js      # 프로젝트 상세 팝업 객체 (생성자 주입·덕타이핑)
│   │   └── PortfolioView.js     # 프로필·프로젝트·수상 내역 화면 렌더링
│   ├── data/portfolioData.js    # 초기 프로필 및 5개 프로젝트 데이터 팩토리
│   ├── PortfolioApp.js          # Composition Root (객체 생성 및 의존성 조립)
│   └── main.js                  # 브라우저 진입점
└── tests/portfolio.test.mjs     # 정상·경계·상태 유지·덕타이핑·확장 자동 테스트
```

---

## 1. 어떤 기능을 왜 개선했는가?

### 이전 방식의 한계 (`main` 브랜치 `f88bd2a`)
- 프로필·프로젝트 5개가 `index.html` 마크업에 정적으로 하드코딩되어 있어, 프로젝트를 추가하거나 수정할 때 HTML 태그 구조를 반복 작성해야 했습니다.
- 카드 클릭 시 외부 GitHub 링크로 즉시 이동해 페이지 안에서 프로젝트 상세 설명이나 전체 기술 스택을 살펴보기 어려웠습니다.
- 주 사용 언어별 분류 기능이나 수상 내역 표시 섹션이 없었고, 이후 데이터를 추가해도 검증 규칙(빈 제목, 잘못된 URL, 중복 ID 등)을 강제할 장치가 없었습니다.

### 개선한 기능
1. **프로젝트·프로필의 객체화 및 단일 저장소 관리**: 개인 기본 정보(`Profile`)와 프로젝트(`Project`)를 검증 규칙을 가진 객체로 모델링하고, `ProjectCatalog`가 단일 진실 공급원(Single Source of Truth)으로 관리합니다.
2. **주 사용 언어별 분류칩 필터 (`LanguageFilter` + `FilterChip`)**: 카탈로그에서 각 프로젝트의 주 사용 언어를 자동 수집해 동일한 형태·동작의 분류칩(`전체`, `TypeScript`, `Python`, `JavaScript`)을 생성하고 단일 선택 규칙으로 필터링합니다.
3. **프로젝트 상세 팝업 (`ProjectModal`)**: 프로젝트 카드 클릭 시 고유 `id`를 전달받아 저장소에서 조회한 뒤 상세 설명·기술 스택·수상 정보·저장소 링크를 모달로 표시합니다.
4. **수상 내역 자동 파생 표시**: 별도 수상 목록을 중복 관리하지 않고 `ProjectCatalog.getAwardedProjects()`가 수상 정보가 있는 프로젝트만 필터링해 표시합니다. (현재 5개 프로젝트는 수상 정보가 비어 있어 빈 상태 안내를 표시하며, 수상 이력이 있는 프로젝트를 추가하면 코드 수정 없이 자동 반영됩니다.)

---

## 2. 주요 객체의 책임과 협력 구조

### CRC 요약

| 객체(클래스) | 주요 상태 (`#private`) | 핵심 책임 (동작·규칙) | 협력 객체 |
|---|---|---|---|
| `Profile` | `#name`, `#school`, `#skills` 등 | 기본 정보 검증 및 불변 보관, 배열 복사본 반환 | 없음 |
| `Project` | `#id`, `#title`, `#summary`, `#techStack`, `#primaryLanguage`, `#repoUrl`, `#award` | 생성 시 불변식 검증, `getPrimaryLanguage()`, `matchesLanguage()`, `hasAward()`, `toCardView()`, `toDetailView()` 제공 | 없음 |
| `ProjectCatalog` | `#items`, `#indexById` | 중복 ID 등록 차단, `findById(id)`, `getLanguages()`, `filterByLanguage(lang)`, `getAwardedProjects()`, 스냅샷 반환 | 덕타이핑 항목(`Project` 등) |
| `FilterChip` | `#language`, `#count`, `#selected`, `#element` | 분류칩 UI·접근성(`aria-pressed`) 통일, 자기 상태만 갱신, 클릭 시 콜백 호출 | `onSelect` 콜백 |
| `LanguageFilter` | `#catalog`, `#selectedLanguage`, `#chips` | 카탈로그 언어로 칩 생성, 없는 언어 선택 거부(상태 유지), 단일 선택 불변식 유지 | `ProjectCatalog`, `FilterChip` |
| `ProjectCard` | `#item`, `#onSelect` | `toCardView()`로 통일된 카드 렌더링, 클릭 시 `id` 전달 | `onSelect` 콜백 |
| `ProjectModal` | `#projectSource`, `#isOpen`, `#currentView` | `openById(id)` 조회 후 `toDetailView()` 덕타이핑으로 팝업 표시, 잘못된 요청 거부 및 기존 상태 보존 | `ProjectCatalog`(주입) |
| `PortfolioApp` | `#profile`, `#catalog`, `#filter`, `#modal`, `#view` | 객체 생성·의존성 주입(Composition Root), 필터 변경과 팝업 열기 흐름 조율 | 위 객체 전체 |

### 협력 흐름도

```mermaid
flowchart LR
    App["PortfolioApp (Composition Root)"]
    Cat["ProjectCatalog"]
    Proj["Project (0..*)"]
    Filter["LanguageFilter"]
    Chip["FilterChip (1..*)"]
    Card["ProjectCard"]
    Modal["ProjectModal"]
    View["PortfolioView"]

    App -->|생성자 주입| Filter
    App -->|생성자 주입| Modal
    App -->|렌더링 요청| View
    Cat -->|보관·조회| Proj
    Filter -->|언어 목록·필터링| Cat
    Filter -->|생성·단일 선택 동기화| Chip
    Chip -->|클릭 시 select 요청| Filter
    Card -->|클릭 시 projectId 전달| App
    App -->|openById 요청| Modal
    Modal -->|findById 조회 + toDetailView 호출| Cat
```

**주요 시나리오별 메시지 흐름**:
- **언어 필터링**: 사용자 칩 클릭 → `FilterChip.click()` → `LanguageFilter.select(lang)` → `ProjectCatalog.filterByLanguage(lang)` → 모든 `FilterChip.setSelected(...)` 동기화 → `PortfolioApp.renderProjectList(...)` → `PortfolioView.renderProjects(...)`
- **상세 팝업 열기**: 사용자 카드 클릭 → `ProjectCard`가 `project.id` 전달 → `PortfolioApp.openProjectDetail(id)` → `ProjectModal.openById(id)` → `ProjectCatalog.findById(id)` → 조회 객체의 `toDetailView()` 호출 → 팝업 상태 커밋 및 표시

---

## 3. 적용한 객체지향 개념과 핵심 설계 결정

### 적용한 개념
1. **캡슐화와 객체 불변식(Invariants)**:
   - 모든 도메인·UI 클래스의 내부 상태를 ES private 필드(`#`)로 은닉하고, 생성자에서 공백 문자열·잘못된 URL 프로토콜(`javascript:` 등)·불완전한 수상 객체(제목 공백 또는 연도 누락)를 즉시 거부합니다.
   - `Profile.skills`, `Project.techStack`, `ProjectCatalog.getAll()` 등 컬렉션은 **생성 시 복사(Copy In), 반환 시 스냅샷(Snapshot Out)**하여 외부 배열 수정으로 내부 상태가 깨지지 않도록 막았습니다.
2. **실패 원자성(Failure Atomicity)**:
   - `ProjectCatalog.add()`(중복 ID), `LanguageFilter.select()`(미등록 언어), `ProjectModal.openById()`(없는 ID)·`open()`(계약 미충족 객체) 모두 모든 가드 검사를 통과한 뒤에만 상태를 커밋합니다. 거부 시 예외를 던지고 직전의 유효 상태를 그대로 유지합니다.
3. **책임 분리와 생성자 주입(Dependency Injection)**:
   - `Project`는 DOM이나 팝업을 직접 알지 못하며 순수 도메인 규칙만 소유합니다.
   - `ProjectModal`과 `LanguageFilter`는 전역 변수 대신 생성자로 저장소(`projectSource`, `catalog`)를 주입받아 결합도를 낮추고, 브라우저 DOM 없이도 Node 환경에서 단독 검증할 수 있게 했습니다.
4. **덕타이핑(Duck Typing) 기반 협력**:
   - `ProjectModal`은 `instanceof Project`를 검사하지 않고 `toDetailView()` 메서드 존재와 반환 구조만 확인합니다. `ProjectCatalog` 역시 `getPrimaryLanguage()`, `matchesLanguage()`, `hasAward()` 계약만 충족하면 `Project`를 상속하지 않은 별도 객체도 동일하게 분류·필터링·팝업 표시할 수 있습니다.

### 주요 설계 결정 2가지
- **결정 1 — 전역 배열·전역 함수 대신 `ProjectCatalog` + 생성자 주입 선택**:
  초기 구상에서는 프로필과 프로젝트 배열을 전역 변수로 두고 수상 내역 필터도 전역 함수로 처리하려 했습니다. 그러나 전역 가변 배열은 외부에서 규칙을 우회해 중복 ID를 넣거나 배열을 비울 위험이 크고, 팝업·필터가 전역 이름에 강결합됩니다. `ProjectCatalog`로 저장·검증·파생 조회 책임을 모으고 생성자 주입으로 연결해 불변식 소유자를 하나로 고정했습니다.
- **결정 2 — 상속(`AwardedProject extends Project`) 대신 조합·덕타이핑 계약 선택**:
  수상 여부는 프로젝트 생애주기 중 나중에 추가될 수 있는 속성이며, 수상 프로젝트라고 해서 카드·팝업의 핵심 타입 계층이 달라지지는 않습니다. 불필요한 서브클래스 분기 대신 `Project` 내부의 선택적 불변 값(`#award`)과 덕타이핑 계약(`toCardView`, `toDetailView`, `hasAward`)으로 확장성을 확보했습니다.

---

## 4. 동작 확인 결과

자동 테스트(`node --test tests/portfolio.test.mjs`, **12/12 통과**)와 로컬 서버(`http://127.0.0.1:8799`) 브라우저 검증(콘솔 오류 0건, 리소스 16/16 정상 로드)으로 아래 사례를 확인했습니다.

| 구분 | 확인 사례 (입력·요청 조건) | 예상 결과 | 실제 확인 결과 |
|---|---|---|---|
| **정상 동작** | 초기 5개 프로젝트 로드 후 `LanguageFilter` 생성 | 언어 목록 `TypeScript, Python, JavaScript` 파생, 칩 4개(`전체 5`, `TypeScript 2`, `Python 2`, `JavaScript 1`) 생성 | 테스트 통과 및 브라우저에서 4개 칩·5개 카드 정상 렌더링 |
| **정상 동작** | `"Python"` `FilterChip` 클릭 후 `reset()`(또는 `"전체"` 클릭) | Python 프로젝트 2건(`itda-catchcatch-prelim`, `gnn-fake-review`)만 표시, 칩 1개만 활성 → 복원 시 5건 표시 | 테스트 통과 및 브라우저 상태 문구 `Python · 2 / 5개 프로젝트` → `전체 5개 프로젝트` 확인 |
| **정상 동작** | `"GNN 가짜 리뷰 탐지"` 카드 클릭 → `ProjectModal.openById("gnn-fake-review")` → 닫기 | 모달 열림, 제목·Python 배지·기술 스택 4개·GitHub 링크 표시, 닫기 시 숨김 | 테스트 통과 및 브라우저 모달 레이아웃·링크(`fake_review`)·닫기 동작 확인 |
| **경계·예외** | 공백 제목, `javascript:` URL, 제목 빈 `award`로 `Project` 생성 시도 | 생성자 가드에서 `TypeError`/`RangeError` 발생, 잘못된 객체 생성 차단 | 5가지 잘못된 입력 모두 예외로 거부 확인 |
| **경계 상황** | 초기 프로젝트 5개 모두 `award: null`인 상태에서 수상 내역 조회 | `getAwardedProjects()`가 `[]` 반환, 화면에 빈 상태 안내 표시 | 테스트 `[]` 반환 및 브라우저 `"현재 등록된 수상 내역이 없습니다."` 표시 확인 |
| **상태 유지** | 중복 ID(`"party-tycoon"`) 추가 시도 / 반환 배열(`getAll()`, `techStack`, `skills`) 외부 변조 | 중복 등록 거부 및 카탈로그 크기 5 유지 / 외부 배열 변조가 내부 상태에 영향 없음 | 거부 후 ID 목록 불변 및 원본 배열 길이·요소 불변 확인 |
| **상태 유지** | `"TypeScript"` 선택 상태에서 미지원 언어 `"Rust"` 선택 요청 | `RangeError` 거부, 기존 `"TypeScript"` 선택 및 칩 활성화 상태 유지 | 예외 발생 후 `selectedLanguage === "TypeScript"`, 2건 유지 확인 |
| **상태 유지** | `"party-tycoon"` 모달이 열린 상태에서 없는 ID(`"non-existent"`)·계약 위반 객체 전달 | 예외 거부, 기존 `"party-tycoon"` 모달 열림 상태 유지 | 예외 발생 후 `isOpen === true`, `currentProjectId === "party-tycoon"` 유지 |
| **덕타이핑·확장** | `Project` 미상속 객체(`oop-study-note`, 계약 메서드 구현) 등록 + 수상 프로젝트(`Go`, 최우수상) 추가 | 기존 코드 수정 없이 카탈로그·언어칩(`Java`, `Go`)·수상 내역·모달에 자동 반영 | 두 확장 케이스 모두 테스트 통과 |

---

## 5. 다른 방법과의 비교 (이점·비용·한계)

- **이점**:
  - 정적 HTML 복사-붙여넣기나 전역 배열+절차적 함수 방식 대비 **데이터와 UI·검증 규칙이 분리**되어, 프로젝트를 하나 추가할 때 `portfolioData.js`에 객체 1개만 추가하면 카드·언어 칩·필터 카운트·팝업·수상 내역이 일관되게 갱신됩니다.
  - 프레임워크나 빌드 도구 없이 순수 ES Modules와 Node 내장 테스트만으로 동작해 GitHub Pages에 바로 게시할 수 있습니다.
- **비용**:
  - 단순 정적 페이지에 비해 파일 수(모듈 10개)와 생성자 검증·스냅샷 복사 코드가 늘어 초기 작성량이 증가합니다.
  - ES Modules 특성상 로컬 확인 시 `file://` 직접 열기가 불가능해 간단한 정적 서버 실행이 필요합니다.
- **한계**:
  - JavaScript 덕타이핑은 실행 시점(런타임)에 계약 메서드를 검사하므로, Java 인터페이스나 TypeScript 정적 타입처럼 컴파일 시점에 메서드 오타를 잡지는 못합니다. (`ProjectCatalog`/`ProjectModal`의 진입 가드와 자동 테스트로 보완했습니다.)
  - 현재 데이터는 클라이언트 코드(`portfolioData.js`)에 정적으로 포함되어 있어, 브라우저에서 사용자가 직접 프로젝트를 영구 추가·저장하는 기능(백엔드/스토리지)은 범위 밖으로 두었습니다.

---

## 참고 자료
- 한국외국어대학교 객체지향프로그래밍 강의자료 (Chapter 01–04: Object Model, Encapsulation & Invariants, Object Collaboration & Duck Typing, Inheritance vs Composition)
- 웹 폰트: Google Fonts (`Space Grotesk`, `Archivo`)
