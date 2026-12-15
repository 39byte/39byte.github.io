function assertProjectSource(projectSource) {
  if (!projectSource || typeof projectSource.findById !== "function") {
    throw new TypeError(
      "ProjectModal requires a projectSource implementing findById(id)."
    );
  }
}

function extractDetailView(item) {
  if (!item || typeof item.toDetailView !== "function") {
    throw new TypeError(
      "ProjectModal target must implement toDetailView() (duck typing contract)."
    );
  }
  const view = item.toDetailView();
  if (
    !view ||
    typeof view !== "object" ||
    typeof view.id !== "string" ||
    view.id.trim().length === 0 ||
    typeof view.title !== "string" ||
    view.title.trim().length === 0
  ) {
    throw new TypeError(
      "toDetailView() must return an object with non-blank id and title."
    );
  }
  return Object.freeze({
    id: view.id.trim(),
    title: view.title.trim(),
    category: typeof view.category === "string" ? view.category.trim() : "",
    summary: typeof view.summary === "string" ? view.summary.trim() : "",
    description:
      typeof view.description === "string" && view.description.trim().length > 0
        ? view.description.trim()
        : typeof view.summary === "string"
        ? view.summary.trim()
        : "",
    primaryLanguage:
      typeof view.primaryLanguage === "string"
        ? view.primaryLanguage.trim()
        : "",
    techStack: Array.isArray(view.techStack) ? Object.freeze([...view.techStack]) : Object.freeze([]),
    repoUrl: typeof view.repoUrl === "string" ? view.repoUrl.trim() : null,
    award: view.award ? Object.freeze({ ...view.award }) : null,
  });
}

/**
 * 프로젝트 상세 팝업 객체.
 * - 생성자 주입으로 findById(id) 저장소를 받아 전역 변수 의존을 제거한다.
 * - 조회된 객체의 클래스 타입이 아니라 toDetailView() 덕타이핑 계약에 의존해 팝업을 표시한다.
 * - 존재하지 않는 ID나 계약 미충족 객체 요청 시 예외를 발생시키고 기존 팝업 상태를 보존한다.
 */
export class ProjectModal {
  #projectSource;
  #isOpen = false;
  #currentView = null;
  #rootElement = null;
  #doc = null;
  #lastFocusedElement = null;
  #onKeyDownBound = null;

  constructor(projectSource) {
    assertProjectSource(projectSource);
    this.#projectSource = projectSource;
  }

  get isOpen() {
    return this.#isOpen;
  }

  get currentProjectId() {
    return this.#currentView ? this.#currentView.id : null;
  }

  get currentView() {
    return this.#currentView;
  }

  mount(rootElement, doc = document) {
    if (!rootElement) {
      throw new TypeError("ProjectModal mount requires a valid rootElement.");
    }
    this.#rootElement = rootElement;
    this.#doc = doc;
    this.#rootElement.hidden = !this.#isOpen;

    this.#rootElement.addEventListener("click", (event) => {
      if (event.target === this.#rootElement) {
        this.close();
      }
    });

    const closeBtn = this.#rootElement.querySelector("[data-modal-close]");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.close());
    }

    this.#onKeyDownBound = (event) => {
      if (event.key === "Escape" && this.#isOpen) {
        this.close();
      }
    };
    this.#doc.addEventListener("keydown", this.#onKeyDownBound);
  }

  open(item) {
    // 1. 검증 먼저 수행 (실패 시 기존 #isOpen / #currentView 유지)
    const detailView = extractDetailView(item);

    // 2. 상태 커밋
    if (
      this.#doc &&
      this.#doc.activeElement &&
      typeof this.#doc.activeElement.focus === "function"
    ) {
      this.#lastFocusedElement = this.#doc.activeElement;
    }
    this.#isOpen = true;
    this.#currentView = detailView;

    // 3. DOM 동기화
    this.#renderToDom();
    return detailView;
  }

  openById(id) {
    if (typeof id !== "string" || id.trim().length === 0) {
      throw new TypeError("Project id must be a non-blank string.");
    }
    const found = this.#projectSource.findById(id.trim());
    if (!found) {
      throw new Error(`Project not found for id: "${id.trim()}".`);
    }
    return this.open(found);
  }

  close() {
    if (!this.#isOpen) {
      return;
    }
    this.#isOpen = false;
    this.#currentView = null;

    if (this.#rootElement) {
      this.#rootElement.hidden = true;
      if (this.#doc?.body) {
        this.#doc.body.classList.remove("modal-open");
      }
    }
    if (this.#lastFocusedElement && typeof this.#lastFocusedElement.focus === "function") {
      this.#lastFocusedElement.focus();
      this.#lastFocusedElement = null;
    }
  }

  #renderToDom() {
    if (!this.#rootElement || !this.#doc || !this.#currentView) {
      return;
    }
    const view = this.#currentView;
    const setText = (selector, value) => {
      const el = this.#rootElement.querySelector(selector);
      if (el) el.textContent = value;
    };

    setText("[data-modal-category]", view.category);
    setText("[data-modal-language]", view.primaryLanguage);
    setText("[data-modal-title]", view.title);
    setText("[data-modal-summary]", view.summary);
    setText("[data-modal-description]", view.description);

    const stackList = this.#rootElement.querySelector("[data-modal-stack]");
    if (stackList) {
      stackList.replaceChildren();
      for (const tech of view.techStack) {
        const li = this.#doc.createElement("li");
        li.textContent = tech;
        stackList.append(li);
      }
    }

    const awardBox = this.#rootElement.querySelector("[data-modal-award]");
    if (awardBox) {
      if (view.award) {
        awardBox.hidden = false;
        const orgPart = view.award.organization
          ? ` · ${view.award.organization}`
          : "";
        awardBox.textContent = `수상: ${view.award.title} (${view.award.year}${orgPart})`;
      } else {
        awardBox.hidden = true;
        awardBox.textContent = "";
      }
    }

    const repoLink = this.#rootElement.querySelector("[data-modal-repo]");
    if (repoLink) {
      if (view.repoUrl) {
        repoLink.hidden = false;
        repoLink.href = view.repoUrl;
      } else {
        repoLink.hidden = true;
        repoLink.removeAttribute("href");
      }
    }

    this.#rootElement.hidden = false;
    if (this.#doc.body) {
      this.#doc.body.classList.add("modal-open");
    }

    const closeBtn = this.#rootElement.querySelector("[data-modal-close]");
    if (closeBtn && typeof closeBtn.focus === "function") {
      closeBtn.focus();
    }
  }
}
