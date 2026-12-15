function assertCardRenderable(item) {
  if (!item || typeof item.toCardView !== "function") {
    throw new TypeError(
      "ProjectCard item must implement toCardView() (duck typing contract)."
    );
  }
}

/**
 * 프로젝트 카드 UI 객체.
 * - 덕타이핑 계약(toCardView())을 통해 카드에 필요한 스냅샷만 받아 통일된 UI를 생성한다.
 * - 카드 본문 클릭 시 프로젝트 고유 ID를 전달해 상세 팝업을 연다.
 * - 관리자 모드(isAdmin=true)일 때 우상단에 연필(수정) 버튼을 표시해 수정 팝업과 연결한다.
 */
export class ProjectCard {
  #item;
  #onSelect;
  #isAdmin;
  #onEdit;

  constructor(item, { onSelect, isAdmin = false, onEdit = null }) {
    assertCardRenderable(item);
    if (typeof onSelect !== "function") {
      throw new TypeError("ProjectCard requires an onSelect callback function.");
    }
    if (typeof isAdmin !== "boolean") {
      throw new TypeError("ProjectCard isAdmin must be a boolean.");
    }
    if (onEdit !== null && typeof onEdit !== "function") {
      throw new TypeError("ProjectCard onEdit must be null or a function.");
    }

    this.#item = item;
    this.#onSelect = onSelect;
    this.#isAdmin = isAdmin;
    this.#onEdit = onEdit;
  }

  get projectId() {
    return this.#item.toCardView().id;
  }

  get showsEditButton() {
    return this.#isAdmin && this.#onEdit !== null;
  }

  render(doc = document) {
    const view = this.#item.toCardView();

    const card = doc.createElement("article");
    card.className = "card project-card";
    card.dataset.projectId = view.id;

    const mainBtn = doc.createElement("button");
    mainBtn.type = "button";
    mainBtn.className = "card-main";
    mainBtn.setAttribute("aria-label", `${view.title} 상세 정보 열기`);

    const header = doc.createElement("div");
    header.className = "card-head";

    const kind = doc.createElement("span");
    kind.className = "kind";
    kind.textContent = view.category;
    header.append(kind);

    if (view.hasAward && view.award) {
      const awardBadge = doc.createElement("span");
      awardBadge.className = "award-badge";
      awardBadge.textContent = `수상 · ${view.award.year}`;
      header.append(awardBadge);
    }

    const title = doc.createElement("h3");
    title.textContent = view.title;

    const summary = doc.createElement("p");
    summary.textContent = view.summary;

    const footer = doc.createElement("div");
    footer.className = "card-foot";

    const tags = doc.createElement("span");
    tags.className = "tags";
    tags.textContent = view.techStack.join(" · ");

    const cta = doc.createElement("span");
    cta.className = "card-cta mono";
    cta.setAttribute("aria-hidden", "true");
    cta.textContent = "상세 →";

    footer.append(tags, cta);
    mainBtn.append(header, title, summary, footer);
    mainBtn.addEventListener("click", () => this.#onSelect(view.id));

    card.append(mainBtn);

    if (this.showsEditButton) {
      const editBtn = doc.createElement("button");
      editBtn.type = "button";
      editBtn.className = "card-edit-btn";
      editBtn.dataset.editProjectId = view.id;
      editBtn.setAttribute("aria-label", `${view.title} 수정`);
      editBtn.title = "프로젝트 수정";
      editBtn.textContent = "✎";
      editBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        this.#onEdit(view.id);
      });
      card.append(editBtn);
    }

    return card;
  }
}
