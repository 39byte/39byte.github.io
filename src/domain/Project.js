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
  if (award.organization !== undefined && award.organization !== null) {
    organization = requireNonBlank(award.organization, "award.organization");
  }
  return Object.freeze({ title, year: award.year, organization });
}

/**
 * 개별 포트폴리오 프로젝트 도메인 객체.
 * - private 필드(#)와 생성자 검증으로 프로젝트 불변식을 보장한다.
 * - UI DOM에 직접 의존하지 않고, 카드/팝업/언어 분류에 필요한 계약 메서드만 제공한다.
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
