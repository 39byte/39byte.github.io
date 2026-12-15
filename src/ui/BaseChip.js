/**
 * 모든 칩 UI 객체의 공통 외형 뼈대와 클릭 제어 흐름을 정의하는 최상위 추상 클래스.
 * - 직접 인스턴스화할 수 없으며, 자식 클래스가 onClick() 등 구체 동작을 오버라이딩한다.
 * - render()가 Template Method 역할을 수행해 공통 .chip UI 뼈대를 통일한다.
 */
export class BaseChip {
  #label;
  #disabled;
  #element = null;
  #labelEl = null;

  constructor({ label, disabled = false }) {
    if (new.target === BaseChip) {
      throw new TypeError(
        "BaseChip is an abstract class and cannot be instantiated directly."
      );
    }
    if (typeof label !== "string" || label.trim().length === 0) {
      throw new TypeError("BaseChip label must be a non-blank string.");
    }
    if (typeof disabled !== "boolean") {
      throw new TypeError("BaseChip disabled must be a boolean.");
    }

    this.#label = label.trim();
    this.#disabled = disabled;
  }

  get label() {
    return this.#label;
  }

  get isDisabled() {
    return this.#disabled;
  }

  get element() {
    return this.#element;
  }

  setLabel(nextLabel) {
    if (typeof nextLabel !== "string" || nextLabel.trim().length === 0) {
      throw new TypeError("BaseChip label must be a non-blank string.");
    }
    this.#label = nextLabel.trim();
    if (this.#labelEl) {
      this.#labelEl.textContent = this.#label;
    }
  }

  setDisabled(nextDisabled) {
    if (typeof nextDisabled !== "boolean") {
      throw new TypeError("nextDisabled must be a boolean.");
    }
    this.#disabled = nextDisabled;
    if (this.#element) {
      this.#element.disabled = this.#disabled;
      this.#element.setAttribute("aria-disabled", String(this.#disabled));
      this.syncElement(this.#element);
    }
  }

  click() {
    if (this.#disabled) {
      return false;
    }
    this.onClick();
    return true;
  }

  /**
   * Template Method: 공통 .chip 버튼 뼈대를 생성하고 자식 훅(renderAccessory, syncElement)을 호출한다.
   */
  render(doc = document) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.disabled = this.#disabled;
    button.setAttribute("aria-disabled", String(this.#disabled));

    const labelSpan = doc.createElement("span");
    labelSpan.className = "chip-label";
    labelSpan.textContent = this.#label;
    button.append(labelSpan);

    const accessory = this.renderAccessory(doc);
    if (accessory) {
      button.append(accessory);
    }

    button.addEventListener("click", () => this.click());

    this.#element = button;
    this.#labelEl = labelSpan;
    this.syncElement(button);
    return button;
  }

  // --- 자식 클래스가 필요에 따라 오버라이딩하는 훅 메서드 ---

  renderAccessory(_doc) {
    return null;
  }

  syncElement(_element) {
    // 기본 구현 없음 (자식 클래스가 필요한 클래스/ARIA 속성을 동기화)
  }

  onClick() {
    throw new Error("Subclasses of BaseChip must implement onClick().");
  }
}
