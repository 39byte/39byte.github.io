import { BaseChip } from "./BaseChip.js";

/**
 * 주 사용 언어 분류칩 객체 (BaseChip 상속).
 * - 부모의 공통 .chip UI 뼈대를 재사용하고, 프로젝트 개수 배지와 선택 상태(aria-pressed) 및
 *   필터 선택 클릭 동작을 오버라이딩한다.
 */
export class LanguageFilterChip extends BaseChip {
  #count;
  #selected;
  #onSelect;

  constructor({ language, count = 0, selected = false, onSelect = null }) {
    super({ label: language, disabled: false });
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
      throw new RangeError(
        "LanguageFilterChip count must be a non-negative integer."
      );
    }
    if (typeof selected !== "boolean") {
      throw new TypeError("LanguageFilterChip selected must be a boolean.");
    }
    if (onSelect !== null && typeof onSelect !== "function") {
      throw new TypeError(
        "LanguageFilterChip onSelect must be null or a function."
      );
    }

    this.#count = count;
    this.#selected = selected;
    this.#onSelect = onSelect;
  }

  get language() {
    return this.label;
  }

  get count() {
    return this.#count;
  }

  get isSelected() {
    return this.#selected;
  }

  get displayLabel() {
    return `${this.language} (${this.#count})`;
  }

  setSelected(nextSelected) {
    if (typeof nextSelected !== "boolean") {
      throw new TypeError("nextSelected must be a boolean.");
    }
    this.#selected = nextSelected;
    if (this.element) {
      this.syncElement(this.element);
    }
  }

  renderAccessory(doc) {
    const countSpan = doc.createElement("span");
    countSpan.className = "chip-count mono";
    countSpan.textContent = String(this.#count);
    return countSpan;
  }

  syncElement(element) {
    element.dataset.language = this.language;
    element.setAttribute("aria-pressed", String(this.#selected));
    element.classList.toggle("is-active", this.#selected);
  }

  onClick() {
    if (this.#onSelect) {
      this.#onSelect(this.language);
    }
  }
}
