import { BaseChip } from "./BaseChip.js";

/**
 * 화면 우상단 관리자 로그인/로그아웃 버튼 객체 (BaseChip 상속).
 * - BaseChip의 공통 UI 뼈대를 상속하며, AdminSession 상태에 따라 활성화·라벨·클릭 동작을 오버라이딩한다.
 * - 공개 환경(session.isEnabled() === false)에서는 비활성화(disabled)되어 클릭할 수 없다.
 */
export class AdminLoginChip extends BaseChip {
  #session;
  #onRequestLogin;

  constructor({ adminSession, onRequestLogin }) {
    if (
      !adminSession ||
      typeof adminSession.isEnabled !== "function" ||
      typeof adminSession.isAuthenticated !== "function" ||
      typeof adminSession.logout !== "function"
    ) {
      throw new TypeError("AdminLoginChip requires a valid AdminSession.");
    }
    if (typeof onRequestLogin !== "function") {
      throw new TypeError(
        "AdminLoginChip requires an onRequestLogin callback function."
      );
    }

    const enabled = adminSession.isEnabled();
    const initialLabel = adminSession.isAuthenticated()
      ? "관리자 로그아웃"
      : "관리자";
    super({ label: initialLabel, disabled: !enabled });

    this.#session = adminSession;
    this.#onRequestLogin = onRequestLogin;
  }

  syncWithSession() {
    const enabled = this.#session.isEnabled();
    const authenticated = this.#session.isAuthenticated();
    this.setLabel(authenticated ? "관리자 로그아웃" : "관리자");
    this.setDisabled(!enabled);
    if (this.element) {
      this.syncElement(this.element);
    }
  }

  syncElement(element) {
    const enabled = this.#session.isEnabled();
    const authenticated = this.#session.isAuthenticated();

    element.classList.add("chip-admin");
    element.classList.toggle("is-active", authenticated);
    element.dataset.adminState = !enabled
      ? "disabled"
      : authenticated
      ? "authenticated"
      : "ready";

    if (!enabled) {
      element.title =
        "보안상 공개 환경에서는 관리자 기능이 비활성화되어 있습니다.";
    } else if (authenticated) {
      element.title = "클릭하여 관리자 모드 종료";
    } else {
      element.title = "로컬 테스트용 관리자 로그인";
    }
  }

  onClick() {
    if (!this.#session.isEnabled()) {
      return;
    }
    if (this.#session.isAuthenticated()) {
      this.#session.logout();
      return;
    }
    this.#onRequestLogin();
  }
}
