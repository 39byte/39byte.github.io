import { BaseModal } from "./BaseModal.js";

function assertProjectSource(projectSource) {
  if (!projectSource || typeof projectSource.findById !== "function") {
    throw new TypeError(
      "ProjectDetailModal requires a projectSource implementing findById(id)."
    );
  }
}

function extractDetailView(item) {
  if (!item || typeof item.toDetailView !== "function") {
    throw new TypeError(
      "ProjectDetailModal target must implement toDetailView() (duck typing contract)."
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
    techStack: Array.isArray(view.techStack)
      ? Object.freeze([...view.techStack])
      : Object.freeze([]),
    repoUrl: typeof view.repoUrl === "string" ? view.repoUrl.trim() : null,
    award: view.award ? Object.freeze({ ...view.award }) : null,
  });
}

/**
 * 프로젝트 상세 팝업 객체 (BaseModal 상속).
 * - BaseModal의 공통 팝업 뼈대를 상속하며, 프로젝트 조회 및 상세 정보 표시만 오버라이딩한다.
 * - 조회 대상의 구체 클래스가 아니라 toDetailView() 덕타이핑 계약으로 협력한다.
 */
export class ProjectDetailModal extends BaseModal {
  #projectSource;
  #currentView = null;

  constructor(projectSource) {
    super();
    assertProjectSource(projectSource);
    this.#projectSource = projectSource;
  }

  get currentProjectId() {
    return this.#currentView ? this.#currentView.id : null;
  }

  get currentView() {
    return this.#currentView;
  }

  open(item) {
    const detailView = extractDetailView(item);
    this.#currentView = detailView;
    this.show();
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

  getDialogTitle() {
    return this.#currentView ? this.#currentView.title : "";
  }

  renderHeaderMeta(doc) {
    if (!this.#currentView) return null;
    const frag = doc.createDocumentFragment();

    if (this.#currentView.category) {
      const category = doc.createElement("span");
      category.className = "modal-pill";
      category.textContent = this.#currentView.category;
      frag.append(category);
    }

    if (this.#currentView.primaryLanguage) {
      const lang = doc.createElement("span");
      lang.className = "modal-pill lang mono";
      lang.textContent = this.#currentView.primaryLanguage;
      frag.append(lang);
    }

    return frag;
  }

  renderBody(doc) {
    if (!this.#currentView) return null;
    const view = this.#currentView;
    const frag = doc.createDocumentFragment();

    const summary = doc.createElement("p");
    summary.className = "modal-summary";
    summary.textContent = view.summary;

    const description = doc.createElement("p");
    description.className = "modal-description";
    description.textContent = view.description;

    frag.append(summary, description);

    if (view.award) {
      const awardBox = doc.createElement("p");
      awardBox.className = "modal-award";
      const orgPart = view.award.organization
        ? ` · ${view.award.organization}`
        : "";
      awardBox.textContent = `수상: ${view.award.title} (${view.award.year}${orgPart})`;
      frag.append(awardBox);
    }

    const stackLabel = doc.createElement("p");
    stackLabel.className = "modal-section-label mono";
    stackLabel.textContent = "Tech Stack";

    const stackList = doc.createElement("ul");
    stackList.className = "skills";
    stackList.setAttribute("aria-label", "프로젝트 기술 스택");
    for (const tech of view.techStack) {
      const li = doc.createElement("li");
      li.textContent = tech;
      stackList.append(li);
    }
    frag.append(stackLabel, stackList);

    if (view.repoUrl) {
      const actions = doc.createElement("div");
      actions.className = "modal-actions";

      const repoLink = doc.createElement("a");
      repoLink.className = "btn";
      repoLink.href = view.repoUrl;
      repoLink.target = "_blank";
      repoLink.rel = "noopener noreferrer";
      repoLink.textContent = "GitHub 저장소 열기";

      actions.append(repoLink);
      frag.append(actions);
    }

    return frag;
  }

  onClose() {
    this.#currentView = null;
  }
}
