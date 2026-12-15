import { BaseModal } from "./BaseModal.js";

/**
 * 관리자 로그인 팝업 객체 (BaseModal 상속).
 * - BaseModal의 공통 팝업 뼈대를 상속하고 비밀번호 입력 폼과 로그인 인증 요청만 오버라이딩한다.
 * - 관리자 기능이 비활성화된 공개 환경에서는 열기 요청 자체를 거부한다.
 */
export class AdminLoginModal extends BaseModal {
  #session;
  #errorMessage = null;
  #errorEl = null;

  constructor(adminSession) {
    super();
    if (
      !adminSession ||
      typeof adminSession.isEnabled !== "function" ||
      typeof adminSession.login !== "function"
    ) {
      throw new TypeError("AdminLoginModal requires a valid AdminSession.");
    }
    this.#session = adminSession;
  }

  get errorMessage() {
    return this.#errorMessage;
  }

  open() {
    if (!this.#session.isEnabled()) {
      throw new Error(
        "관리자 기능이 비활성화된 공개 환경에서는 로그인 팝업을 열 수 없습니다."
      );
    }
    this.#errorMessage = null;
    this.show();
  }

  submitPasscode(passcode) {
    try {
      this.#session.login(passcode);
      this.#errorMessage = null;
      this.close();
      return true;
    } catch (err) {
      this.#errorMessage = err.message;
      this.#syncErrorElement();
      throw err;
    }
  }

  getDialogTitle() {
    return "관리자 로그인";
  }

  renderHeaderMeta(doc) {
    const badge = doc.createElement("span");
    badge.className = "modal-pill lang mono";
    badge.textContent = "LOCAL ADMIN";
    return badge;
  }

  renderBody(doc) {
    const form = doc.createElement("form");
    form.className = "modal-form";

    const guide = doc.createElement("p");
    guide.className = "modal-description";
    guide.textContent =
      "로컬 테스트 환경 전용 관리자 인증입니다. 인증 후 프로젝트를 추가하거나 수정할 수 있습니다.";

    const field = doc.createElement("label");
    field.className = "form-field";

    const labelText = doc.createElement("span");
    labelText.className = "form-label";
    labelText.textContent = "관리자 비밀번호";

    const input = doc.createElement("input");
    input.type = "password";
    input.name = "passcode";
    input.className = "form-input";
    input.autocomplete = "current-password";
    input.placeholder = "로컬 설정 파일의 비밀번호 입력";
    input.required = true;

    field.append(labelText, input);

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
    submitBtn.textContent = "로그인";

    actions.append(submitBtn);
    form.append(guide, field, errorEl, actions);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        this.submitPasscode(input.value);
      } catch {
        // 오류 메시지는 submitPasscode 내부에서 #errorEl에 반영됨
        input.select();
      }
    });

    return form;
  }

  getInitialFocusElement(bodyEl) {
    return bodyEl?.querySelector('input[name="passcode"]') ?? null;
  }

  onClose() {
    this.#errorMessage = null;
    this.#errorEl = null;
  }

  #syncErrorElement() {
    if (!this.#errorEl) return;
    this.#errorEl.hidden = !this.#errorMessage;
    this.#errorEl.textContent = this.#errorMessage ?? "";
  }
}
