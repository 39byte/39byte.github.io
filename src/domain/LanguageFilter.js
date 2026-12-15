import { ALL_LANGUAGES } from "./ProjectCatalog.js";
import { LanguageFilterChip } from "../ui/LanguageFilterChip.js";

function assertCatalogLike(catalog) {
  const requiredMethods = [
    "getLanguages",
    "filterByLanguage",
    "count",
    "countByLanguage",
  ];
  for (const method of requiredMethods) {
    if (!catalog || typeof catalog[method] !== "function") {
      throw new TypeError(`catalog must implement ${method}().`);
    }
  }
}

/**
 * 주 사용 언어별 분류 상태와 LanguageFilterChip 목록을 조율하는 객체.
 * - 카탈로그에서 언어 목록을 덕타이핑으로 수집해 LanguageFilterChip을 생성한다.
 * - 존재하지 않는 언어 선택 요청은 거부하고 기존 유효 상태를 유지한다(실패 원자성).
 * - 항상 정확히 1개의 칩만 선택되도록 단일 선택 불변식을 유지한다.
 */
export class LanguageFilter {
  #catalog;
  #selectedLanguage = ALL_LANGUAGES;
  #chips = [];
  #chipFactory;
  #onChange;

  constructor(
    catalog,
    {
      chipFactory = (spec) => new LanguageFilterChip(spec),
      onChange = null,
    } = {}
  ) {
    assertCatalogLike(catalog);
    if (typeof chipFactory !== "function") {
      throw new TypeError("chipFactory must be a function.");
    }
    if (onChange !== null && typeof onChange !== "function") {
      throw new TypeError("onChange must be null or a function.");
    }
    this.#catalog = catalog;
    this.#chipFactory = chipFactory;
    this.#onChange = onChange;

    this.rebuildChips();
  }

  get selectedLanguage() {
    return this.#selectedLanguage;
  }

  get chips() {
    return [...this.#chips];
  }

  getAvailableLanguages() {
    return [ALL_LANGUAGES, ...this.#catalog.getLanguages()];
  }

  rebuildChips() {
    const available = this.getAvailableLanguages();
    if (!available.includes(this.#selectedLanguage)) {
      this.#selectedLanguage = ALL_LANGUAGES;
    }
    this.#chips = available.map((language) =>
      this.#chipFactory({
        language,
        count: this.#catalog.countByLanguage(language),
        selected: language === this.#selectedLanguage,
        onSelect: (lang) => this.select(lang),
      })
    );
    return this.chips;
  }

  select(language) {
    if (typeof language !== "string" || language.trim().length === 0) {
      throw new RangeError("Selected language must be a non-blank string.");
    }
    const normalized = language.trim();
    const available = this.getAvailableLanguages();
    if (!available.includes(normalized)) {
      throw new RangeError(`Cannot select unknown language: "${normalized}".`);
    }

    this.#selectedLanguage = normalized;
    for (const chip of this.#chips) {
      chip.setSelected(chip.language === normalized);
    }

    const filtered = this.getFilteredProjects();
    if (this.#onChange) {
      this.#onChange(this.#selectedLanguage, filtered);
    }
    return filtered;
  }

  reset() {
    return this.select(ALL_LANGUAGES);
  }

  getFilteredProjects() {
    return this.#catalog.filterByLanguage(this.#selectedLanguage);
  }
}
