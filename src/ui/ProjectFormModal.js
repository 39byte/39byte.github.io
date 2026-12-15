import { BaseModal } from "./BaseModal.js";
import { Project } from "../domain/Project.js";

function parseTechStack(raw) {
  if (Array.isArray(raw)) {
    return raw;
  }
  if (typeof raw !== "string") {
    return [];
  }
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function parseAward({ awardTitle, awardYear, awardOrganization }) {
  const title = typeof awardTitle === "string" ? awardTitle.trim() : "";
  const yearStr =
    awardYear === null || awardYear === undefined
      ? ""
      : String(awardYear).trim();
  const org =
    typeof awardOrganization === "string" ? awardOrganization.trim() : "";

  if (!title && !yearStr && !org) {
    return null;
  }
  const yearNum = yearStr === "" ? NaN : Number(yearStr);
  return {
    title,
    year: yearNum,
    organization: org || null,
  };
}

/**
 * 프로젝트 추가/수정 겸용 폼 팝업 객체 (BaseModal 상속).
 * - openForCreate(): 빈 입력 폼으로 새 프로젝트 추가
 * - openForEdit(project): 기존 프로젝트 내용이 채워진 폼으로 수정 (ID는 읽기 전용)
 * - 권한 검사 및 도메인 불변식 검증 실패 시 팝업을 유지한 채 오류를 안내한다.
 */
export class ProjectFormModal extends BaseModal {
  #session;
  #onCreate;
  #onUpdate;
  #mode = null;
  #editingView = null;
  #errorMessage = null;
  #errorEl = null;

  constructor({ adminSession, onCreate, onUpdate }) {
    super();
    if (!adminSession || typeof adminSession.requireAdmin !== "function") {
      throw new TypeError("ProjectFormModal requires a valid AdminSession.");
    }
    if (typeof onCreate !== "function" || typeof onUpdate !== "function") {
      throw new TypeError(
        "ProjectFormModal requires onCreate and onUpdate callbacks."
      );
    }
    this.#session = adminSession;
    this.#onCreate = onCreate;
    this.#onUpdate = onUpdate;
  }

  get mode() {
    return this.#mode;
  }

  get editingProjectId() {
    return this.#editingView ? this.#editingView.id : null;
  }

  get errorMessage() {
    return this.#errorMessage;
  }

  openForCreate() {
    this.#session.requireAdmin("프로젝트 추가");
    this.#mode = "create";
    this.#editingView = null;
    this.#errorMessage = null;
    this.show();
  }

  openForEdit(project) {
    this.#session.requireAdmin("프로젝트 수정");
    if (!project || typeof project.toDetailView !== "function") {
      throw new TypeError("openForEdit requires an item implementing toDetailView().");
    }
    this.#mode = "edit";
    this.#editingView = project.toDetailView();
    this.#errorMessage = null;
    this.show();
  }

  submitFormData(formData) {
    if (this.#mode !== "create" && this.#mode !== "edit") {
      throw new Error("ProjectFormModal is not currently open.");
    }
    this.#session.requireAdmin(
      this.#mode === "create" ? "프로젝트 추가" : "프로젝트 수정"
    );

    try {
      const payload = {
        title: formData.title,
        category: formData.category,
        summary: formData.summary,
        description:
          typeof formData.description === "string" &&
          formData.description.trim().length > 0
            ? formData.description
            : null,
        primaryLanguage: formData.primaryLanguage,
        techStack: parseTechStack(formData.techStack),
        repoUrl: formData.repoUrl,
        award: parseAward(formData),
      };

      let result;
      if (this.#mode === "create") {
        const project = new Project({ id: formData.id, ...payload });
        result = this.#onCreate(project);
      } else {
        result = this.#onUpdate(this.#editingView.id, payload);
      }

      this.#errorMessage = null;
      this.close();
      return result;
    } catch (err) {
      this.#errorMessage = err.message;
      this.#syncErrorElement();
      throw err;
    }
  }

  getDialogTitle() {
    return this.#mode === "edit" ? "프로젝트 수정" : "새 프로젝트 추가";
  }

  renderHeaderMeta(doc) {
    const badge = doc.createElement("span");
    badge.className = "modal-pill lang mono";
    badge.textContent =
      this.#mode === "edit" ? "ADMIN · EDIT" : "ADMIN · CREATE";
    return badge;
  }

  renderBody(doc) {
    const isEdit = this.#mode === "edit";
    const initial = this.#editingView;

    const form = doc.createElement("form");
    form.className = "modal-form";

    const createField = ({
      name,
      label,
      value = "",
      type = "text",
      placeholder = "",
      required = false,
      readOnly = false,
      multiline = false,
    }) => {
      const wrapper = doc.createElement("label");
      wrapper.className = "form-field";

      const span = doc.createElement("span");
      span.className = "form-label";
      span.textContent = label;

      const control = multiline
        ? doc.createElement("textarea")
        : doc.createElement("input");
      if (!multiline) {
        control.type = type;
      } else {
        control.rows = 3;
      }
      control.name = name;
      control.className = "form-input";
      control.value = value;
      control.placeholder = placeholder;
      control.required = required;
      control.readOnly = readOnly;

      wrapper.append(span, control);
      return wrapper;
    };

    form.append(
      createField({
        name: "id",
        label: "프로젝트 고유 ID (영문/숫자/하이픈)",
        value: isEdit ? initial.id : "",
        placeholder: "예: my-new-project",
        required: true,
        readOnly: isEdit,
      }),
      createField({
        name: "title",
        label: "프로젝트 제목",
        value: isEdit ? initial.title : "",
        placeholder: "예: 객체지향 포트폴리오",
        required: true,
      }),
      createField({
        name: "category",
        label: "분류",
        value: isEdit ? initial.category : "",
        placeholder: "예: 웹 서비스 / 데이터 · ML / 게임",
        required: true,
      }),
      createField({
        name: "primaryLanguage",
        label: "주 사용 언어",
        value: isEdit ? initial.primaryLanguage : "",
        placeholder: "예: TypeScript / Python / JavaScript",
        required: true,
      }),
      createField({
        name: "techStack",
        label: "기술 스택 (쉼표로 구분)",
        value: isEdit ? initial.techStack.join(", ") : "",
        placeholder: "예: JavaScript, HTML, CSS",
        required: true,
      }),
      createField({
        name: "summary",
        label: "요약 설명",
        value: isEdit ? initial.summary : "",
        placeholder: "카드에 표시될 한 줄 요약",
        required: true,
      }),
      createField({
        name: "description",
        label: "상세 설명 (선택)",
        value: isEdit ? initial.description : "",
        placeholder: "팝업에 표시될 상세 설명",
        multiline: true,
      }),
      createField({
        name: "repoUrl",
        label: "GitHub 레포 링크",
        type: "url",
        value: isEdit ? initial.repoUrl ?? "" : "",
        placeholder: "https://github.com/39byte/...",
        required: true,
      })
    );

    const awardGroup = doc.createElement("fieldset");
    awardGroup.className = "form-fieldset";
    const legend = doc.createElement("legend");
    legend.className = "form-legend mono";
    legend.textContent = "수상 정보 (선택)";
    awardGroup.append(
      legend,
      createField({
        name: "awardTitle",
        label: "수상명",
        value: isEdit && initial.award ? initial.award.title : "",
        placeholder: "수상 시 입력 (예: 최우수상)",
      }),
      createField({
        name: "awardYear",
        label: "수상 연도",
        type: "number",
        value: isEdit && initial.award ? String(initial.award.year) : "",
        placeholder: "예: 2026",
      }),
      createField({
        name: "awardOrganization",
        label: "주관 기관 (선택)",
        value:
          isEdit && initial.award && initial.award.organization
            ? initial.award.organization
            : "",
        placeholder: "예: 한국외국어대학교",
      })
    );
    form.append(awardGroup);

    const errorEl = doc.createElement("p");
    errorEl.className = "form-error";
    errorEl.setAttribute("role", "alert");
    errorEl.hidden = !this.#errorMessage;
    errorEl.textContent = this.#errorMessage ?? "";
    this.#errorEl = errorEl;

    const actions = doc.createElement("div");
    actions.className = "modal-actions";

    const submitBtn = doc.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "btn";
    submitBtn.textContent = isEdit ? "수정 저장" : "프로젝트 추가";

    actions.append(submitBtn);
    form.append(errorEl, actions);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fd = new FormData(form);
      try {
        this.submitFormData({
          id: fd.get("id"),
          title: fd.get("title"),
          category: fd.get("category"),
          primaryLanguage: fd.get("primaryLanguage"),
          techStack: fd.get("techStack"),
          summary: fd.get("summary"),
          description: fd.get("description"),
          repoUrl: fd.get("repoUrl"),
          awardTitle: fd.get("awardTitle"),
          awardYear: fd.get("awardYear"),
          awardOrganization: fd.get("awardOrganization"),
        });
      } catch {
        // 오류 메시지는 #errorEl에 표시됨
      }
    });

    return form;
  }

  getInitialFocusElement(bodyEl) {
    const selector =
      this.#mode === "edit" ? 'input[name="title"]' : 'input[name="id"]';
    return bodyEl?.querySelector(selector) ?? null;
  }

  onClose() {
    this.#mode = null;
    this.#editingView = null;
    this.#errorMessage = null;
    this.#errorEl = null;
  }

  #syncErrorElement() {
    if (!this.#errorEl) return;
    this.#errorEl.hidden = !this.#errorMessage;
    this.#errorEl.textContent = this.#errorMessage ?? "";
  }
}
