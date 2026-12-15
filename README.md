# 한지원의 포트폴리오: 객체지향 프로그래밍 2차 과제

1차 과제에서 정적 HTML 단일 파일로 제작한 개인 포트폴리오를 **JavaScript 객체지향 설계**(ES Modules)로 리팩터링하고, **주 사용 언어별 분류칩 필터**, **프로젝트 상세 팝업**, **수상 내역 자동 파생 표시**, **로컬 테스트 전용 관리자 추가·수정 모드**를 구현한 프로젝트이다.

- **실행 페이지 (GitHub Pages)**: https://39byte.github.io/OOP_Potfolio/
- **개선 전 비교 기준**: `before` 브랜치 (1차 제출물 커밋 `f88bd2a`, 단일 정적 `index.html`)
- **개선 후 코드**: `main` 브랜치
- **개선 전후 변경 비교**: https://github.com/39byte/OOP_Potfolio/compare/before...main

---

## 실행 및 검증 방법

### 1) 브라우저 실행
GitHub Pages(https://39byte.github.io/OOP_Potfolio/)에서 바로 실행하거나, 로컬에서 정적 HTTP 서버를 실행해 브라우저로 확인한다. (`<script type="module">`은 브라우저 보안 정책상 `file://` 직접 열기 대신 HTTP 서버 환경에서 실행해야 한다.)

```bash
python -m http.server 8000
# 브라우저에서 http://localhost:8000 접속
```

- **관리자 모드 보안 정책**: 공개 환경(GitHub Pages)에서는 화면 우상단의 관리자 버튼이 비활성화(`disabled`)되어 기능을 사용할 수 없다. 로컬(`localhost` / `127.0.0.1`)에서만 `.gitignore`에 등록된 `src/config/admin.local.js`를 통해 관리자 로그인과 프로젝트 추가·수정을 테스트할 수 있다.

### 2) 자동 동작 검증 테스트 실행
Node.js 내장 테스트 러너(`node:test`, 외부 패키지 의존성 없음)로 16개 검증 케이스를 실행한다.

```bash
node --test tests/portfolio.test.mjs
```

### 주요 코드 구조
```text
├── index.html                        # 시맨틱 마크업 및 관리자 버튼·모달 호스트 슬롯
├── styles.css                        # 스타일시트 (칩·카드·연필 수정 버튼·공통 모달·폼 UI)
├── src/
│   ├── domain/
│   │   ├── Profile.js                # 소유자 기본 정보 불변 값 객체
│   │   ├── AdminSession.js           # 관리자 활성화·인증 상태 캡슐화 및 구독 알림
│   │   ├── Project.js                # 개별 프로젝트 도메인 객체 (private 필드·update 가드)
│   │   ├── ProjectCatalog.js         # 프로젝트 저장소 (중복 ID 차단·관리자 추가/수정·파생 조회)
│   │   └── LanguageFilter.js         # 언어 필터 상태 및 단일 선택 규칙 조율
│   ├── ui/
│   │   ├── BaseChip.js               # 최상위 추상 칩 UI 클래스 (공통 .chip 뼈대·Template Method)
│   │   ├── LanguageFilterChip.js     # BaseChip 상속: 언어 분류칩 (개수 배지·선택 상태)
│   │   ├── AdminLoginChip.js         # BaseChip 상속: 우상단 관리자 로그인/로그아웃 버튼
│   │   ├── BaseModal.js              # 최상위 추상 팝업 UI 클래스 (프레임·ESC·포커스 복원)
│   │   ├── ProjectDetailModal.js     # BaseModal 상속: 프로젝트 상세 팝업 (덕타이핑)
│   │   ├── AdminLoginModal.js        # BaseModal 상속: 관리자 로그인 팝업
│   │   ├── ProjectFormModal.js       # BaseModal 상속: 프로젝트 추가/수정 겸용 폼 팝업
│   │   ├── ProjectCard.js            # 프로젝트 카드 UI (관리자 모드 시 우상단 연필 버튼 포함)
│   │   └── PortfolioView.js          # 프로필·관리자 추가 버튼·프로젝트·수상 내역 렌더링
│   ├── data/portfolioData.js         # 초기 프로필 및 5개 프로젝트 데이터 팩토리
│   ├── PortfolioApp.js               # Composition Root (객체 생성 및 의존성 조립)
│   └── main.js                       # 브라우저 진입점 (로컬 호스트에서만 admin.local.js 로드)
└── tests/portfolio.test.mjs          # 정상·경계·상태 유지·추상 상속·관리자 권한 자동 테스트
```

---

## 1. 어떤 기능을 왜 개선했는가?

### 이전 방식의 한계 (`before` 브랜치 `f88bd2a`)
- 프로필·프로젝트 5개가 `index.html` 마크업에 정적으로 하드코딩되어 있어, 프로젝트를 추가하거나 수정할 때 HTML 태그 구조를 반복 작성해야 했다.
- 카드 클릭 시 외부 GitHub 링크로 즉시 이동해 페이지 안에서 프로젝트 상세 설명이나 전체 기술 스택을 살펴보기 어려웠다.
- 주 사용 언어별 분류 기능이나 수상 내역 표시 섹션이 없었고, 이후 데이터를 추가·수정할 때 검증 규칙(빈 제목, 잘못된 URL, 중복 ID 등)이나 권한을 강제할 장치가 없었다.

### 개선한 기능
1. **프로젝트·프로필의 객체화 및 단일 저장소 관리**: 개인 기본 정보(`Profile`)와 프로젝트(`Project`)를 검증 규칙을 가진 객체로 모델링하고, `ProjectCatalog`가 단일 진실 공급원(Single Source of Truth)으로 관리한다.
2. **주 사용 언어별 분류칩 필터** (`LanguageFilter` + `LanguageFilterChip`): 카탈로그에서 각 프로젝트의 주 사용 언어를 자동 수집해 동일한 형태·동작의 분류칩(`전체`, `TypeScript`, `Python`, `JavaScript`)을 생성하고 단일 선택 규칙으로 필터링한다.
3. **프로젝트 상세 팝업** (`ProjectDetailModal`): 프로젝트 카드 클릭 시 고유 `id`를 전달받아 저장소에서 조회한 뒤 상세 설명·기술 스택·수상 정보·저장소 링크를 모달로 표시한다.
4. **수상 내역 자동 파생 표시**: 별도 수상 목록을 중복 관리하지 않고 `ProjectCatalog.getAwardedProjects()`가 수상 정보가 있는 프로젝트(`GNN 가짜 리뷰 탐지` 등)만 필터링해 수상 내역 섹션에 자동 표시한다. (수상 프로젝트가 없는 경우에도 빈 상태 안내를 안전하게 표시한다.)
5. **보안 격리된 관리자 추가·수정 모드** (`AdminSession`, `AdminLoginChip`, `AdminLoginModal`, `ProjectFormModal`): 각 프로젝트의 모든 필드를 `private`으로 보호하되, 로컬 테스트 환경에서 관리자 인증을 통과한 경우에만 프로젝트 추가 버튼과 카드 우상단 연필(수정) 버튼이 나타나 프로젝트를 추가·수정할 수 있다.

---

## 2. 주요 객체의 책임과 협력 구조

### CRC 요약

| 객체(클래스) | 주요 상태 (`#private`) | 핵심 책임 (동작·규칙) | 협력 객체 |
|---|---|---|---|
| `Profile` | `#name`, `#school`, `#skills` 등 | 기본 정보 검증 및 불변 보관, 배열 복사본 반환 | 없음 |
| `AdminSession` | `#enabled`, `#isAdmin`, `#passcode` | 관리자 활성화·인증 상태 캡슐화, `login()`, `logout()`, `requireAdmin()`, 상태 변경 구독 알림 | 없음 |
| `Project` | `#id`, `#title`, `#summary`, `#techStack`, `#primaryLanguage`, `#repoUrl`, `#award` | 생성 시 불변식 검증, 관리자 전용 `update(changes, session)`(실패 원자성), 덕타이핑 메서드 제공 | `AdminSession`(검증 시) |
| `ProjectCatalog` | `#items`, `#indexById` | 중복 ID 등록 차단, `addAsAdmin()`, `updateAsAdmin()`, `findById()`, `getLanguages()`, `filterByLanguage()`, `getAwardedProjects()` | `Project`, `AdminSession` |
| `LanguageFilter` | `#catalog`, `#selectedLanguage`, `#chips` | 카탈로그 언어로 칩 생성, 없는 언어 선택 거부(상태 유지), 단일 선택 불변식 유지 | `ProjectCatalog`, `LanguageFilterChip` |
| `BaseChip` (추상) | `#label`, `#disabled`, `#element` | 공통 `.chip` 버튼 뼈대 생성(`render()`), 비활성화 제어, 자식 훅(`onClick`, `renderAccessory`, `syncElement`) 호출 | 없음 |
| `LanguageFilterChip` | `#count`, `#selected`, `#onSelect` | `BaseChip` 상속, 개수 배지와 `aria-pressed` 선택 상태 및 언어 필터 클릭 동작 오버라이딩 | `onSelect` 콜백 |
| `AdminLoginChip` | `#session`, `#onRequestLogin` | `BaseChip` 상속, 우상단 배치, 공개 환경 비활성화 및 로그인/로그아웃 라벨·동작 오버라이딩 | `AdminSession` |
| `BaseModal` (추상) | `#isOpen`, `#backdropEl`, `#lastFocusedEl` | 공통 팝업 프레임·닫기 버튼·ESC/바깥 클릭·포커스 복원 구현, 자식 훅(`getDialogTitle`, `renderBody`) 호출 | 없음 |
| `ProjectDetailModal` | `#projectSource`, `#currentView` | `BaseModal` 상속, `openById(id)` 조회 후 `toDetailView()` 덕타이핑으로 프로젝트 상세 표시 | `ProjectCatalog`(주입) |
| `AdminLoginModal` | `#session`, `#errorMessage` | `BaseModal` 상속, 비밀번호 입력 폼과 로그인 인증 요청 처리 | `AdminSession` |
| `ProjectFormModal` | `#session`, `#mode`, `#editingView` | `BaseModal` 상속, `openForCreate()`(빈 폼) / `openForEdit(project)`(기존 내용 채움) 추가·수정 폼 처리 | `AdminSession`, `Project` |
| `ProjectCard` | `#item`, `#isAdmin`, `#onSelect`, `#onEdit` | `toCardView()` 기반 통일된 카드 렌더링, 관리자 모드 시 우상단 연필(수정) 버튼 표시 | `onSelect`, `onEdit` 콜백 |
| `PortfolioApp` | 각 도메인·UI 객체 참조 | Composition Root, 의존성 주입, 관리자 상태 변경 및 추가/수정 시 전체 UI 재동기화 | 위 객체 전체 |

### 클래스 상속 및 협력 흐름도

```mermaid
flowchart TB
    subgraph Inheritance["추상 UI 상속 계층 (Template Method)"]
        BM["BaseModal (추상)"]
        PDM["ProjectDetailModal"]
        ALM["AdminLoginModal"]
        PFM["ProjectFormModal"]
        BC["BaseChip (추상)"]
        LFC["LanguageFilterChip"]
        ALC["AdminLoginChip"]
        PDM -->|extends| BM
        ALM -->|extends| BM
        PFM -->|extends| BM
        LFC -->|extends| BC
        ALC -->|extends| BC
    end

    subgraph Runtime["도메인 및 조율 계층"]
        App["PortfolioApp (Composition Root)"]
        Sess["AdminSession"]
        Cat["ProjectCatalog"]
        Proj["Project (0..*)"]
        Filter["LanguageFilter"]
        View["PortfolioView"]
        Card["ProjectCard"]
    end

    App -->|생성자 주입| Filter
    App -->|생성자 주입| PDM
    App -->|생성자 주입| ALM
    App -->|생성자 주입| PFM
    App -->|상태 구독| Sess
    App -->|렌더링 조율| View
    Cat -->|보관·권한 검증 수정| Proj
    Filter -->|언어 목록·필터링| Cat
    Filter -->|생성·동기화| LFC
    ALC -->|로그인 요청·상태 동기화| Sess
    Card -->|상세 요청 id / 수정 요청 id| App
```

**주요 시나리오별 메시지 흐름**:
- **언어 필터링**: 사용자 칩 클릭 → `LanguageFilterChip.click()` → `LanguageFilter.select(lang)` → `ProjectCatalog.filterByLanguage(lang)` → 모든 `LanguageFilterChip.setSelected(...)` 동기화 → `PortfolioView.renderProjects(...)`
- **상세 팝업 열기**: 사용자 카드 클릭 → `ProjectCard`가 `project.id` 전달 → `PortfolioApp.openProjectDetail(id)` → `ProjectDetailModal.openById(id)` → `ProjectCatalog.findById(id)` → 조회 객체의 `toDetailView()` 호출 → `BaseModal.show()`로 표시
- **관리자 로그인 및 추가·수정**: 로컬 우상단 `AdminLoginChip` 클릭 → `AdminLoginModal.open()` → `AdminSession.login(passcode)` → 구독 콜백으로 `+ 프로젝트 추가` 버튼 및 카드 우상단 연필 버튼 표시 → `ProjectFormModal.openForCreate()` / `openForEdit(project)` → `ProjectCatalog.addAsAdmin()` / `updateAsAdmin()` → 언어칩·카드·수상 내역 즉시 갱신

---

## 3. 적용한 객체지향 개념과 핵심 설계 결정

### 적용한 개념
1. **캡슐화와 객체 불변식** (Invariants):
   - 모든 도메인·UI 클래스의 내부 상태를 ES private 필드(`#`)로 은닉하고, 생성자에서 공백 문자열·잘못된 URL 프로토콜(`javascript:` 등)·불완전한 수상 객체(제목 공백 또는 연도 누락)를 즉시 거부한다.
   - `Profile.skills`, `Project.techStack`, `ProjectCatalog.getAll()` 등 컬렉션은 **생성 시 복사**(Copy In)와 **반환 시 스냅샷**(Snapshot Out)을 적용해 외부 배열 수정으로 내부 상태가 깨지지 않도록 막았다.
   - `Project`의 모든 필드는 기본적으로 외부에서 변경할 수 없으며, 오직 인증된 `AdminSession`을 전달한 `update(changes, session)` 호출을 통해서만 검증된 수정이 가능하다.
2. **실패 원자성** (Failure Atomicity):
   - `Project.update()`는 권한 검사 후 변경될 모든 후보값을 임시 변수로 먼저 검증하고, 전부 통과한 뒤에만 내부 필드를 일괄 갱신한다. (예: 제목은 정상이고 URL이 잘못된 수정 요청 시 제목까지 기존 값으로 유지된다.)
   - `ProjectCatalog.add()`(중복 ID), `LanguageFilter.select()`(미등록 언어), `ProjectDetailModal.openById()`(없는 ID)·`open()`(계약 미충족 객체), `AdminSession.login()`(비활성 환경·틀린 비밀번호) 모두 거부 시 직전의 유효 상태를 보존한다.
3. **추상 클래스 상속과 동적 바인딩** (Inheritance & Template Method):
   - 팝업 UI(`BaseModal`)와 칩 UI(`BaseChip`)의 공통 외형 뼈대와 이벤트 제어 흐름을 최상위 추상 클래스로 끌어올리고, `new.target` 가드로 직접 인스턴스화를 차단했다.
   - 각 자식 클래스(`ProjectDetailModal`, `AdminLoginModal`, `ProjectFormModal`, `LanguageFilterChip`, `AdminLoginChip`)는 `getDialogTitle()`, `renderBody()`, `onClick()`, `renderAccessory()` 등 필요한 훅 메서드만 오버라이딩해 UI 일관성과 확장성을 확보했다.
4. **책임 분리·생성자 주입·덕타이핑** (Collaboration & Duck Typing):
   - `Project`와 `ProjectCatalog`는 DOM에 전혀 의존하지 않으며, UI 표시와 이벤트 조율은 `PortfolioView`와 `PortfolioApp`이 담당한다.
   - `ProjectDetailModal`은 `instanceof Project` 대신 `toDetailView()` 계약으로 협력하며, `ProjectCatalog` 역시 `getPrimaryLanguage()`, `matchesLanguage()`, `hasAward()` 계약만 충족하면 별도 타입 객체도 동일하게 처리한다.

### 주요 설계 결정 3가지
- **결정 1. 전역 변수 대신 `AdminSession` 캡슐화 및 로컬 전용 `.gitignore` 보안 격리**:
  관리자 상태를 전역 변수로 두면 콘솔에서 우회 수정이 가능하고, 저장소가 `ProjectCatalog` 안에서 DOM 버튼까지 직접 제어하면 도메인·UI 책임이 뒤섞인다. `AdminSession`으로 인증 상태를 캡슐화하고, `src/main.js`가 `localhost`/`127.0.0.1`일 때만 `.gitignore`에 등록된 `src/config/admin.local.js`를 불러오도록 분리해 공개 환경(GitHub Pages)에서는 설정 파일 자체가 존재하지 않고 버튼이 비활성화되도록 했다.
- **결정 2. UI 뼈대는 상속(`BaseModal`, `BaseChip`), 도메인 확장은 조합·덕타이핑 선택**:
  팝업과 칩은 명확한 is-a 관계(공통 UI 뼈대 + 하위 기능 확장)이므로 추상 클래스 상속과 Template Method로 중복을 제거했다. 반면 프로젝트의 수상 여부는 생애주기 중 추가·수정될 수 있는 속성이므로 `AwardedProject extends Project` 같은 서브클래스 대신 `Project` 내부 선택 속성(`#award`)과 덕타이핑 계약으로 설계했다.
- **결정 3. 프로젝트 추가·수정 팝업을 `ProjectFormModal` 단일 하위 클래스로 통합**:
  추가 팝업과 수정 팝업은 동일한 입력 필드와 검증 흐름을 공유하며 초기값(빈 폼 vs 기존 값 프리필, ID 읽기 전용 여부)과 제출 콜백만 다르다. 불필요한 3단계 상속 깊이 대신 `ProjectFormModal`이 `openForCreate()`와 `openForEdit(project)`를 제공하도록 설계해 중복 코드를 줄였다.

---

## 4. 실제로 어떤 동작을 확인했는가?

자동 테스트(`node --test tests/portfolio.test.mjs`, **16/16 통과**)와 로컬 HTTP 서버 브라우저 검증(콘솔 오류 0건)으로 아래 사례를 확인했다.

| 구분 | 입력·요청 조건 | 예상 결과 | 실제 확인 결과 |
|---|---|---|---|
| **정상 동작** | 초기 5개 프로젝트 로드 후 `LanguageFilter` 생성 및 `"Python"` 칩 클릭 → `reset()` | 언어 칩 4개(`전체 5`, `TypeScript 2`, `Python 2`, `JavaScript 1`) 생성, `"Python"` 선택 시 2건(`itda-catchcatch-prelim`, `gnn-fake-review`)만 표시 후 복원 시 5건 표시 | 자동 테스트 및 브라우저에서 칩 활성화(`aria-pressed`), 필터 카운트, 복원 모두 일치 |
| **정상 동작** | `"GNN 가짜 리뷰 탐지"` 카드 클릭 → `ProjectDetailModal.openById("gnn-fake-review")` → 닫기 | 상세 팝업 열림, 기술 스택(`Python`, `GNN`, `SBERT`, `Jupyter`)·수상 정보·GitHub 링크 표시, 닫기 시 숨김 | 테스트 통과 및 브라우저 모달 렌더링·닫기·포커스 복원 확인 |
| **정상·경계** | `ProjectCatalog.getAwardedProjects()` 호출 (수상 프로젝트 포함 / 수상 0건 카탈로그) | 수상 포함 시 `gnn-fake-review`(ITDA 장려상 3위, 2026) 1건만 파생, 수상 0건 시 `[]` 반환 | 테스트에서 1건 파생 및 0건 경계 `[]` 반환 확인 |
| **경계·예외** | 공백 제목, `javascript:` URL, 제목 빈 `award`, 연도 누락 `award`로 `Project` 생성 시도 | 생성자 가드에서 `TypeError`/`RangeError` 발생, 잘못된 객체 생성 차단 | 5가지 잘못된 입력 모두 예외로 거부 확인 |
| **상태 유지** | 중복 ID(`"nuriye-rental-web-v2"`) 추가 시도 및 반환 스냅샷(`getAll()`, `techStack`, `skills`) 외부 변조 | 중복 등록 거부 후 카탈로그 크기 5 유지, 외부 배열 변조가 내부 상태에 영향 없음 | 거부 후 ID 목록 불변 및 원본 배열 길이·요소 불변 확인 |
| **상태 유지** | `"TypeScript"` 선택 중 미지원 언어 `"Rust"` 선택 / `"nuriye-rental-web-v2"` 팝업 열림 중 없는 ID(`"non-existent"`)·계약 위반 객체 전달 | 예외로 거부하고 기존 선택 필터(`"TypeScript"`) 및 열려 있던 팝업 상태(`"nuriye-rental-web-v2"`) 유지 | 거부 후 필터 선택·칩 상태·모달 열림 상태 모두 변경 없음 확인 |
| **상속·덕타이핑** | `new BaseChip()`/`new BaseModal()` 직접 생성 시도 및 `Project` 미상속 객체(`oop-study-note`) 등록·팝업 조회 | 추상 클래스 직접 생성은 `TypeError` 거부, 계약 메서드(`getPrimaryLanguage`, `toDetailView` 등) 구현 객체는 정상 협력 | 추상 생성 차단 및 미상속 객체의 언어칩(`Java`)·팝업 표시 통과 |
| **관리자 보안** | 공개 환경(`enabled=false`)에서 `AdminLoginChip.click()`, `AdminSession.login()`, `updateAsAdmin()` 호출 | 칩 비활성화(`isDisabled=true`), 클릭 무시(`false`), 로그인·수정 요청 전부 예외 거부 및 원본 유지 | 공개 환경 모든 변경 시도 차단 확인 |
| **관리자 수정·추가** | 로컬 활성 환경에서 틀린 비밀번호 입력 → 올바른 비밀번호 로그인 → 부분 오류(`repoUrl` 오류) 수정 시도 → 정상 추가(`Go`, 최우수상)·수정 | 틀린 비밀번호 및 부분 오류 수정 거부(기존 `title` 유지, 실패 원자성), 정상 추가·수정 시 언어칩(`Go 1`)·수상 내역·카드 즉시 반영 및 로그아웃 시 관리자 UI 제거 | 자동 테스트 및 브라우저에서 로그인·추가·연필 수정·로그아웃 전 흐름 정상 확인 |

---

## 5. 다른 방법과의 비교 (이점·비용·한계)

- **이점**:
  - 정적 HTML 복사-붙여넣기나 전역 배열+절차적 함수 방식 대비 **데이터·권한 규칙·UI 뼈대가 분리**되어, 프로젝트를 추가·수정할 때 카드·언어 칩·필터 카운트·팝업·수상 내역이 일관되게 갱신된다.
  - 새로운 팝업이나 칩 버튼이 필요할 때 `BaseModal`/`BaseChip`을 상속해 핵심 메서드만 오버라이딩하면 접근성(ESC 닫기, 포커스 복원, `aria-disabled`)과 디자인을 그대로 재사용할 수 있다.
  - 프레임워크나 빌드 도구 없이 순수 ES Modules와 Node 내장 테스트만으로 동작해 GitHub Pages에 바로 게시할 수 있다.
- **비용**:
  - 단순 정적 페이지에 비해 모듈 파일 수와 생성자 검증·스냅샷 복사·추상 클래스 보일러플레이트가 늘어 초기 작성량이 증가한다.
  - ES Modules 특성상 로컬 확인 시 `file://` 직접 열기가 불가능해 간단한 정적 HTTP 서버 실행이 필요하다.
- **한계**:
  - JavaScript 덕타이핑과 추상 메서드 가드는 실행 시점(런타임)에 검사되므로, Java나 TypeScript처럼 컴파일 시점에 미구현 메서드나 오타를 잡지는 못한다. (진입 가드와 자동 테스트로 보완했다.)
  - 정적 프론트엔드 구조이므로 로컬 관리자 모드에서 추가·수정한 내용은 현재 브라우저 세션 메모리에만 반영되며, 새로고침 시 초기 데이터(`portfolioData.js`)로 되돌아간다. (영구 저장을 위한 백엔드/DB 연동은 과제 범위 밖으로 두었다.)
