const ID_PATTERN = /^[a-z0-9-]+$/i;

function requireNonBlank(value, fieldName) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-blank string.`);
  }
  return value.trim();
}

function requireValidId(value) {
  const id = requireNonBlank(value, "id");
  if (!ID_PATTERN.test(id)) {
    throw new RangeError(
      `id must contain only ASCII letters, digits, and hyphens: "${id}".`
    );
  }
  return id;
}

function requireValidRepoUrl(value) {
  const normalized = requireNonBlank(value, "repoUrl");
  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new TypeError("repoUrl must be a valid URL.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new TypeError("repoUrl must use http or https protocol.");
  }
  return parsed.href;
}

function normalizeTechStack(techStack) {
  if (!Array.isArray(techStack) || techStack.length === 0) {
    throw new TypeError("techStack must be a non-empty array.");
  }
  const normalized = [];
  const seen = new Set();
  for (let i = 0; i < techStack.length; i += 1) {
    const item = requireNonBlank(techStack[i], `techStack[${i}]`);
    if (!seen.has(item)) {
      seen.add(item);
      normalized.push(item);
    }
  }
  return Object.freeze(normalized);
}

function normalizeAward(award) {
  if (award === null || award === undefined) {
    return null;
  }
  if (typeof award !== "object" || Array.isArray(award)) {
    throw new TypeError("award must be null or an award info object.");
  }
  const title = requireNonBlank(award.title, "award.title");
  if (
    typeof award.year !== "number" ||
    !Number.isInteger(award.year) ||
    award.year < 2000 ||
    award.year > 2100
  ) {
    throw new RangeError("award.year must be an integer between 2000 and 2100.");
  }
  let organization = null;
  if (
    award.organization !== undefined &&
    award.organization !== null &&
    String(award.organization).trim().length > 0
  ) {
    organization = requireNonBlank(award.organization, "award.organization");
  }
  return Object.freeze({ title, year: award.year, organization });
}

function assertAuthorizedSession(session, actionName) {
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
 * 개별 포트폴리오 프로젝트 도메인 객체.
 * - 모든 필드는 private(#)으로 은닉되어 외부에서 직접 변경할 수 없다.
 * - 관리자 인증 세션이 있을 때만 update()를 통해 수정 가능하며,
 *   모든 변경 후보값을 먼저 검증한 뒤 원자적으로 커밋한다(실패 원자성).
 */
export class Project {
  #id;
  #title;
  #category;
  #summary;
  #description;
  #techStack;
  #primaryLanguage;
  #repoUrl;
  #award;

  constructor({
    id,
    title,
    category,
    summary,
    description = null,
    techStack,
    primaryLanguage,
    repoUrl,
    award = null,
  }) {
    this.#id = requireValidId(id);
    this.#title = requireNonBlank(title, "title");
    this.#category = requireNonBlank(category, "category");
    this.#summary = requireNonBlank(summary, "summary");
    this.#description =
      description === null || description === undefined
        ? this.#summary
        : requireNonBlank(description, "description");
    this.#techStack = normalizeTechStack(techStack);
    this.#primaryLanguage = requireNonBlank(primaryLanguage, "primaryLanguage");
    this.#repoUrl = requireValidRepoUrl(repoUrl);
    this.#award = normalizeAward(award);

    Object.freeze(this);
  }

  get id() {
    return this.#id;
  }

  get title() {
    return this.#title;
  }

  get category() {
    return this.#category;
  }

  get summary() {
    return this.#summary;
  }

  get description() {
    return this.#description;
  }

  get primaryLanguage() {
    return this.#primaryLanguage;
  }

  get repoUrl() {
    return this.#repoUrl;
  }

  get techStack() {
    return [...this.#techStack];
  }

  get award() {
    return this.#award ? { ...this.#award } : null;
  }

  /**
   * 관리자 권한으로 프로젝트 내용을 수정한다.
   * 1) 권한 검사 → 2) 모든 후보값 검증 → 3) 통과 시에만 내부 필드 커밋 (실패 원자성)
   */
  update(changes, adminSession) {
    assertAuthorizedSession(adminSession, "프로젝트 수정");
    if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
      throw new TypeError("changes must be an object.");
    }
    if (changes.id !== undefined && changes.id !== this.#id) {
      throw new RangeError("Project id cannot be changed after creation.");
    }

    const nextTitle =
      changes.title !== undefined
        ? requireNonBlank(changes.title, "title")
        : this.#title;
    const nextCategory =
      changes.category !== undefined
        ? requireNonBlank(changes.category, "category")
        : this.#category;
    const nextSummary =
      changes.summary !== undefined
        ? requireNonBlank(changes.summary, "summary")
        : this.#summary;
    const nextDescription =
      changes.description !== undefined
        ? changes.description === null
          ? nextSummary
          : requireNonBlank(changes.description, "description")
        : this.#description;
    const nextTechStack =
      changes.techStack !== undefined
        ? normalizeTechStack(changes.techStack)
        : this.#techStack;
    const nextPrimaryLanguage =
      changes.primaryLanguage !== undefined
        ? requireNonBlank(changes.primaryLanguage, "primaryLanguage")
        : this.#primaryLanguage;
    const nextRepoUrl =
      changes.repoUrl !== undefined
        ? requireValidRepoUrl(changes.repoUrl)
        : this.#repoUrl;
    const nextAward =
      changes.award !== undefined
        ? normalizeAward(changes.award)
        : this.#award;

    // 모든 검증 통과 후 원자적 커밋
    this.#title = nextTitle;
    this.#category = nextCategory;
    this.#summary = nextSummary;
    this.#description = nextDescription;
    this.#techStack = nextTechStack;
    this.#primaryLanguage = nextPrimaryLanguage;
    this.#repoUrl = nextRepoUrl;
    this.#award = nextAward;
  }

  // --- Duck-typing 계약 메서드 ---

  getPrimaryLanguage() {
    return this.#primaryLanguage;
  }

  matchesLanguage(language) {
    if (typeof language !== "string" || language.trim().length === 0) {
      return false;
    }
    const normalized = language.trim();
    return normalized === "전체" || this.#primaryLanguage === normalized;
  }

  hasAward() {
    return this.#award !== null;
  }

  toCardView() {
    return Object.freeze({
      id: this.#id,
      title: this.#title,
      category: this.#category,
      summary: this.#summary,
      primaryLanguage: this.#primaryLanguage,
      techStack: [...this.#techStack],
      hasAward: this.hasAward(),
      award: this.award,
    });
  }

  toDetailView() {
    return Object.freeze({
      id: this.#id,
      title: this.#title,
      category: this.#category,
      summary: this.#summary,
      description: this.#description,
      primaryLanguage: this.#primaryLanguage,
      techStack: [...this.#techStack],
      repoUrl: this.#repoUrl,
      award: this.award,
    });
  }
}
