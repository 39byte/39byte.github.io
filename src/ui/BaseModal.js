let modalSeq = 0;

/**
 * 모든 팝업 UI의 공통 외형 뼈대와 열기/닫기 생명주기를 담당하는 최상위 추상 클래스.
 * - 백드롭, 다이얼로그 프레임, 헤더/닫기 버튼(×), ESC·바깥 클릭 닫기, 포커스 복원을 공통 구현한다.
 * - 직접 인스턴스화할 수 없으며, 자식 클래스가 getDialogTitle(), renderBody() 등을 오버라이딩한다.
 */
export class BaseModal {
  #isOpen = false;
  #backdropEl = null;
  #metaEl = null;
  #titleEl = null;
  #bodyEl = null;
  #closeBtn = null;
  #doc = null;
  #lastFocusedEl = null;
  #titleId;

  constructor() {
    if (new.target === BaseModal) {
      throw new TypeError(
        "BaseModal is an abstract class and cannot be instantiated directly."
      );
    }
    modalSeq += 1;
    this.#titleId = `modal-title-${modalSeq}`;
  }

  get isOpen() {
    return this.#isOpen;
  }

  get documentRef() {
    return this.#doc;
  }

  get bodyElement() {
    return this.#bodyEl;
  }

  mount(hostElement, doc = document) {
    if (!hostElement) {
      throw new TypeError("BaseModal mount requires a valid hostElement.");
    }
    this.#doc = doc;

    const backdrop = doc.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.hidden = !this.#isOpen;
    backdrop.dataset.modalType = this.constructor.name;

    const dialog = doc.createElement("div");
    dialog.className = "modal-dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", this.#titleId);

    const header = doc.createElement("div");
    header.className = "modal-header";

    const meta = doc.createElement("div");
    meta.className = "modal-meta";

    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "modal-close";
    closeBtn.setAttribute("aria-label", "팝업 닫기");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => this.close());

    header.append(meta, closeBtn);

    const title = doc.createElement("h3");
    title.className = "modal-title";
    title.id = this.#titleId;

    const body = doc.createElement("div");
    body.className = "modal-body";

    dialog.append(header, title, body);
    backdrop.append(dialog);

    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        this.close();
      }
    });

    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && this.#isOpen) {
        this.close();
      }
    });

    hostElement.append(backdrop);

    this.#backdropEl = backdrop;
    this.#metaEl = meta;
    this.#titleEl = title;
    this.#bodyEl = body;
    this.#closeBtn = closeBtn;
  }

  /**
   * Template Method: 자식 클래스가 상태 검증을 마친 뒤 호출하면 공통 팝업 프레임에 내용을 그린다.
   */
  show() {
    if (
      !this.#isOpen &&
      this.#doc &&
      this.#doc.activeElement &&
      typeof this.#doc.activeElement.focus === "function"
    ) {
      this.#lastFocusedEl = this.#doc.activeElement;
    }

    this.#isOpen = true;
    this.#renderFrame();
  }

  close() {
    if (!this.#isOpen) {
      return;
    }
    this.#isOpen = false;
    this.onClose();

    if (this.#backdropEl) {
      this.#backdropEl.hidden = true;
    }
    if (this.#doc?.body) {
      const anyVisibleModal = this.#doc.querySelector(
        ".modal-backdrop:not([hidden])"
      );
      if (!anyVisibleModal) {
        this.#doc.body.classList.remove("modal-open");
      }
    }
    if (
      this.#lastFocusedEl &&
      typeof this.#lastFocusedEl.focus === "function"
    ) {
      this.#lastFocusedEl.focus();
      this.#lastFocusedEl = null;
    }
  }

  #renderFrame() {
    if (!this.#backdropEl || !this.#doc) {
      return;
    }

    this.#titleEl.textContent = this.getDialogTitle();

    this.#metaEl.replaceChildren();
    const metaContent = this.renderHeaderMeta(this.#doc);
    if (metaContent) {
      this.#metaEl.append(metaContent);
    }

    this.#bodyEl.replaceChildren();
    const bodyContent = this.renderBody(this.#doc);
    if (bodyContent) {
      this.#bodyEl.append(bodyContent);
    }

    this.#backdropEl.hidden = false;
    if (this.#doc.body) {
      this.#doc.body.classList.add("modal-open");
    }

    const focusTarget =
      this.getInitialFocusElement(this.#bodyEl) ?? this.#closeBtn;
    if (focusTarget && typeof focusTarget.focus === "function") {
      focusTarget.focus();
    }
  }

  // --- 자식 클래스가 오버라이딩할 추상/훅 메서드 ---

  getDialogTitle() {
    throw new Error("Subclasses of BaseModal must implement getDialogTitle().");
  }

  renderHeaderMeta(_doc) {
    return null;
  }

  renderBody(_doc) {
    throw new Error("Subclasses of BaseModal must implement renderBody(doc).");
  }

  getInitialFocusElement(_bodyEl) {
    return null;
  }

  onClose() {
    // 필요 시 자식 클래스가 내부 상태를 초기화
  }
}
