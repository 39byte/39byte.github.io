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
 * - 클릭 시 프로젝트 고유 ID를 주입된 콜백(onSelect)으로 전달해 팝업 열기를 요청한다.
 */
export class ProjectCard {
  #item;
  #onSelect;

  constructor(item, { onSelect }) {
    assertCardRenderable(item);
    if (typeof onSelect !== "function") {
      throw new TypeError("ProjectCard requires an onSelect callback function.");
    }
    this.#item = item;
    this.#onSelect = onSelect;
  }

  get projectId() {
    return this.#item.toCardView().id;
  }

  render(doc = document) {
    const view = this.#item.toCardView();

    const button = doc.createElement("button");
    button.type = "button";
    button.className = "card project-card";
    button.dataset.projectId = view.id;
    button.setAttribute("aria-label", `${view.title} 상세 정보 열기`);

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
    button.append(header, title, summary, footer);
    button.addEventListener("click", () => this.#onSelect(view.id));

    return button;
  }
}
