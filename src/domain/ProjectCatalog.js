export const ALL_LANGUAGES = "전체";

function assertCatalogItem(item) {
  if (item === null || item === undefined || typeof item !== "object") {
    throw new TypeError("Catalog item must be an object.");
  }
  if (typeof item.id !== "string" || item.id.trim().length === 0) {
    throw new TypeError("Catalog item must have a non-blank string id.");
  }
  if (typeof item.getPrimaryLanguage !== "function") {
    throw new TypeError(
      "Catalog item must implement getPrimaryLanguage() (duck typing contract)."
    );
  }
  if (typeof item.matchesLanguage !== "function") {
    throw new TypeError(
      "Catalog item must implement matchesLanguage(language) (duck typing contract)."
    );
  }
  if (typeof item.hasAward !== "function") {
    throw new TypeError(
      "Catalog item must implement hasAward() (duck typing contract)."
    );
  }
  const language = item.getPrimaryLanguage();
  if (typeof language !== "string" || language.trim().length === 0) {
    throw new TypeError("getPrimaryLanguage() must return a non-blank string.");
  }
}

/**
 * 프로젝트 컬렉션과 조회·필터링 규칙을 소유하는 저장소(Repository) 객체.
 * - 전역 배열 대신 private 저장소(#items)를 관리하며 중복 ID 등록을 거부한다.
 * - 외부에는 항상 복사본(Snapshot)을 반환해 내부 상태 오염을 차단한다.
 * - 덕타이핑 계약(getPrimaryLanguage, matchesLanguage, hasAward)을 통해 항목과 협력한다.
 */
export class ProjectCatalog {
  #items = [];
  #indexById = new Map();

  constructor(initialItems = []) {
    if (!Array.isArray(initialItems)) {
      throw new TypeError("initialItems must be an array.");
    }
    for (const item of initialItems) {
      this.add(item);
    }
  }

  add(item) {
    assertCatalogItem(item);
    const id = item.id.trim();
    if (this.#indexById.has(id)) {
      throw new Error(`Duplicate project id is not allowed: "${id}".`);
    }
    this.#items.push(item);
    this.#indexById.set(id, item);
  }

  count() {
    return this.#items.length;
  }

  getAll() {
    return [...this.#items];
  }

  findById(id) {
    if (typeof id !== "string" || id.trim().length === 0) {
      return null;
    }
    return this.#indexById.get(id.trim()) ?? null;
  }

  getAwardedProjects() {
    return this.#items.filter((item) => Boolean(item.hasAward()));
  }

  getLanguages() {
    const languages = [];
    const seen = new Set();
    for (const item of this.#items) {
      const lang = item.getPrimaryLanguage().trim();
      if (!seen.has(lang)) {
        seen.add(lang);
        languages.push(lang);
      }
    }
    return languages;
  }

  countByLanguage(language) {
    if (typeof language !== "string" || language.trim().length === 0) {
      return 0;
    }
    const normalized = language.trim();
    if (normalized === ALL_LANGUAGES) {
      return this.#items.length;
    }
    return this.#items.filter((item) => Boolean(item.matchesLanguage(normalized)))
      .length;
  }

  filterByLanguage(language) {
    if (typeof language !== "string" || language.trim().length === 0) {
      throw new RangeError("language must be a non-blank string.");
    }
    const normalized = language.trim();
    if (normalized === ALL_LANGUAGES) {
      return this.getAll();
    }
    const available = this.getLanguages();
    if (!available.includes(normalized)) {
      throw new RangeError(`Unsupported language filter: "${normalized}".`);
    }
    return this.#items.filter((item) => Boolean(item.matchesLanguage(normalized)));
  }
}
