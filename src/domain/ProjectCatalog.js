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

function assertAdminSession(session, actionName) {
  if (!session || typeof session.isAuthenticated !== "function") {
    throw new TypeError("A valid admin session is required.");
  }
  if (typeof session.requireAdmin === "function") {
    session.requireAdmin(actionName);
    return;
  }
  if (!session.isAuthenticated()) {
    throw new Error(`관리자 인증이 필요합니다: ${actionName}.`);
  }
}

/**
 * 프로젝트 컬렉션과 조회·필터링·관리자 추가/수정 규칙을 소유하는 저장소(Repository) 객체.
 * - DOM/UI 렌더링에 직접 의존하지 않고 순수 도메인 저장·검증 책임만 수행한다.
 * - 관리자 추가/수정 요청 시 AdminSession 권한을 검사하고 실패 원자성을 보장한다.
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

  addAsAdmin(item, adminSession) {
    assertAdminSession(adminSession, "프로젝트 추가");
    this.add(item);
    return item;
  }

  updateAsAdmin(id, changes, adminSession) {
    assertAdminSession(adminSession, "프로젝트 수정");
    const target = this.findById(id);
    if (!target) {
      throw new Error(`Project not found for id: "${id}".`);
    }
    if (typeof target.update !== "function") {
      throw new TypeError("Target item does not support update().");
    }
    target.update(changes, adminSession);
    return target;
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
