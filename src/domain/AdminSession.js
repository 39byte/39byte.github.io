/**
 * 관리자 인증 및 활성화 상태를 캡슐화하는 세션 객체.
 * - 전역 가변 플래그 대신 private 필드(#enabled, #isAdmin, #passcode)로 상태를 보호한다.
 * - 공개 환경에서는 enabled=false로 고정되어 로그인 시도가 모두 거부된다.
 * - 로컬 테스트 환경에서만 gitignore된 설정을 주입해 활성화할 수 있다.
 */
export class AdminSession {
  #enabled = false;
  #isAdmin = false;
  #passcode = null;
  #listeners = new Set();

  constructor({ enabled = false, passcode = null } = {}) {
    if (typeof enabled !== "boolean") {
      throw new TypeError("AdminSession enabled must be a boolean.");
    }
    if (enabled) {
      if (typeof passcode !== "string" || passcode.trim().length === 0) {
        throw new TypeError(
          "Enabled AdminSession requires a non-blank passcode."
        );
      }
      this.#enabled = true;
      this.#passcode = passcode.trim();
    }
  }

  isEnabled() {
    return this.#enabled;
  }

  isAuthenticated() {
    return this.#enabled && this.#isAdmin;
  }

  requireAdmin(actionName = "이 작업") {
    if (!this.#enabled) {
      throw new Error(
        `관리자 기능이 비활성화된 환경에서는 ${actionName}을(를) 수행할 수 없습니다.`
      );
    }
    if (!this.#isAdmin) {
      throw new Error(`관리자 인증이 필요합니다: ${actionName}.`);
    }
  }

  login(inputPasscode) {
    if (!this.#enabled) {
      throw new Error("관리자 기능이 비활성화되어 로그인할 수 없습니다.");
    }
    if (typeof inputPasscode !== "string" || inputPasscode.trim().length === 0) {
      throw new TypeError("비밀번호를 입력해주세요.");
    }
    if (inputPasscode.trim() !== this.#passcode) {
      throw new Error("관리자 비밀번호가 일치하지 않습니다.");
    }
    if (!this.#isAdmin) {
      this.#isAdmin = true;
      this.#notify();
    }
    return true;
  }

  logout() {
    if (!this.#isAdmin) {
      return false;
    }
    this.#isAdmin = false;
    this.#notify();
    return true;
  }

  subscribe(listener) {
    if (typeof listener !== "function") {
      throw new TypeError("AdminSession listener must be a function.");
    }
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  #notify() {
    const authenticated = this.isAuthenticated();
    for (const listener of this.#listeners) {
      listener(authenticated);
    }
  }
}
