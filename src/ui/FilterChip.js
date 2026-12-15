/**
 * 주 사용 언어 분류칩 객체.
 * - 분류칩의 상태(#language, #count, #selected)와 UI 형태, 클릭 동작을 하나로 통일한다.
 * - 각 칩은 자기 자신의 선택 상태와 DOM 표시만 변경하며 다른 칩에 직접 간섭하지 않는다.
 */
export class FilterChip {
  #language;
  #count;
  #selected;
  #onSelect;
  #element = null;

  constructor({ language, count = 0, selected = false, onSelect = null }) {
    if (typeof language !== "string" || language.trim().length === 0) {
      throw new TypeError("FilterChip language must be a non-blank string.");
    }
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
      throw new RangeError("FilterChip count must be a non-negative integer.");
    }
    if (typeof selected !== "boolean") {
      throw new TypeError("FilterChip selected must be a boolean.");
    }
    if (onSelect !== null && typeof onSelect !== "function") {
      throw new TypeError("FilterChip onSelect must be null or a function.");
    }

    this.#language = language.trim();
    this.#count = count;
    this.#selected = selected;
    this.#onSelect = onSelect;
  }

  get language() {
    return this.#language;
  }

  get count() {
    return this.#count;
  }

  get isSelected() {
    return this.#selected;
  }

  get label() {
    return `${this.#language} (${this.#count})`;
  }

  setSelected(nextSelected) {
    if (typeof nextSelected !== "boolean") {
      throw new TypeError("nextSelected must be a boolean.");
    }
    this.#selected = nextSelected;
    this.#syncElementState();
  }

  click() {
    if (this.#onSelect) {
      this.#onSelect(this.#language);
    }
  }

  render(doc = document) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.dataset.language = this.#language;

    const nameSpan = doc.createElement("span");
    nameSpan.className = "chip-label";
    nameSpan.textContent = this.#language;

    const countSpan = doc.createElement("span");
    countSpan.className = "chip-count mono";
    countSpan.textContent = String(this.#count);

    button.append(nameSpan, countSpan);
    button.addEventListener("click", () => this.click());

    this.#element = button;
    this.#syncElementState();
    return button;
  }

  #syncElementState() {
    if (!this.#element) {
      return;
    }
    this.#element.setAttribute("aria-pressed", String(this.#selected));
    this.#element.classList.toggle("is-active", this.#selected);
  }
}
