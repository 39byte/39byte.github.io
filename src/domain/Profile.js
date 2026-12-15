function requireNonBlank(value, fieldName) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-blank string.`);
  }
  return value.trim();
}

function requireValidHttpUrl(value, fieldName) {
  const normalized = requireNonBlank(value, fieldName);
  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new TypeError(`${fieldName} must be a valid URL.`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new TypeError(`${fieldName} must use http or https protocol.`);
  }
  return parsed.href;
}

function copyNonEmptyStringList(values, fieldName) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty array.`);
  }
  return Object.freeze(
    values.map((item, idx) => requireNonBlank(item, `${fieldName}[${idx}]`))
  );
}

/**
 * 포트폴리오 소유자의 기본 정보를 불변으로 보관하는 값 객체.
 * 전역 가변 변수 대신 생성 시 검증(Invariant)과 방어적 복사를 강제한다.
 */
export class Profile {
  #name;
  #handle;
  #school;
  #tagline;
  #sloganLines;
  #summary;
  #bio;
  #focusAreas;
  #skills;
  #githubUrl;

  constructor({
    name,
    handle,
    school,
    tagline,
    sloganLines,
    summary,
    bio,
    focusAreas,
    skills,
    githubUrl,
  }) {
    this.#name = requireNonBlank(name, "name");
    this.#handle = requireNonBlank(handle, "handle");
    this.#school = requireNonBlank(school, "school");
    this.#tagline = requireNonBlank(tagline, "tagline");
    this.#sloganLines = copyNonEmptyStringList(sloganLines, "sloganLines");
    this.#summary = requireNonBlank(summary, "summary");
    this.#bio = requireNonBlank(bio, "bio");
    this.#focusAreas = copyNonEmptyStringList(focusAreas, "focusAreas");
    this.#skills = copyNonEmptyStringList(skills, "skills");
    this.#githubUrl = requireValidHttpUrl(githubUrl, "githubUrl");

    Object.freeze(this);
  }

  get name() {
    return this.#name;
  }

  get handle() {
    return this.#handle;
  }

  get school() {
    return this.#school;
  }

  get tagline() {
    return this.#tagline;
  }

  get sloganLines() {
    return [...this.#sloganLines];
  }

  get summary() {
    return this.#summary;
  }

  get bio() {
    return this.#bio;
  }

  get focusAreas() {
    return [...this.#focusAreas];
  }

  get skills() {
    return [...this.#skills];
  }

  get githubUrl() {
    return this.#githubUrl;
  }
}
