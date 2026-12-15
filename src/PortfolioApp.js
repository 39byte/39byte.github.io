import { AdminSession } from "./domain/AdminSession.js";
import { ProjectCatalog } from "./domain/ProjectCatalog.js";
import { LanguageFilter } from "./domain/LanguageFilter.js";
import { AdminLoginChip } from "./ui/AdminLoginChip.js";
import { ProjectDetailModal } from "./ui/ProjectDetailModal.js";
import { AdminLoginModal } from "./ui/AdminLoginModal.js";
import { ProjectFormModal } from "./ui/ProjectFormModal.js";
import { PortfolioView } from "./ui/PortfolioView.js";

/**
 * Composition Root / Coordinator 객체.
 * - 도메인 객체(Profile, AdminSession, ProjectCatalog, LanguageFilter)와
 *   UI 객체(AdminLoginChip, ProjectDetailModal, AdminLoginModal, ProjectFormModal, PortfolioView)를
 *   생성자 주입으로 조립하고 전역 변수 없이 상호작용 흐름을 조율한다.
 */
export class PortfolioApp {
  #profile;
  #adminSession;
  #catalog;
  #filter;
  #adminChip;
  #detailModal;
  #loginModal;
  #formModal;
  #view;

  constructor({
    profile,
    adminSession,
    catalog,
    filter,
    adminChip,
    detailModal,
    loginModal,
    formModal,
    view,
  }) {
    this.#profile = profile;
    this.#adminSession = adminSession;
    this.#catalog = catalog;
    this.#filter = filter;
    this.#adminChip = adminChip;
    this.#detailModal = detailModal;
    this.#loginModal = loginModal;
    this.#formModal = formModal;
    this.#view = view;
  }

  static create({
    profile,
    projects,
    adminConfig = { enabled: false },
    doc = document,
  }) {
    const adminSession = new AdminSession(adminConfig);
    const catalog = new ProjectCatalog(projects);
    const view = new PortfolioView(doc);
    const detailModal = new ProjectDetailModal(catalog);
    const loginModal = new AdminLoginModal(adminSession);

    let app = null;

    const formModal = new ProjectFormModal({
      adminSession,
      onCreate: (project) => app.addProjectAsAdmin(project),
      onUpdate: (id, changes) => app.updateProjectAsAdmin(id, changes),
    });

    const adminChip = new AdminLoginChip({
      adminSession,
      onRequestLogin: () => loginModal.open(),
    });

    const filter = new LanguageFilter(catalog, {
      onChange: (selectedLanguage, filteredProjects) => {
        if (app) {
          app.renderProjectList(selectedLanguage, filteredProjects);
        }
      },
    });

    app = new PortfolioApp({
      profile,
      adminSession,
      catalog,
      filter,
      adminChip,
      detailModal,
      loginModal,
      formModal,
      view,
    });

    adminSession.subscribe(() => {
      app.syncAdminUI();
    });

    return app;
  }

  get adminSession() {
    return this.#adminSession;
  }

  get catalog() {
    return this.#catalog;
  }

  get filter() {
    return this.#filter;
  }

  get adminChip() {
    return this.#adminChip;
  }

  get detailModal() {
    return this.#detailModal;
  }

  get loginModal() {
    return this.#loginModal;
  }

  get formModal() {
    return this.#formModal;
  }

  mount(doc = document) {
    const modalHost = doc.querySelector("[data-modal-host]") ?? doc.body;
    this.#detailModal.mount(modalHost, doc);
    this.#loginModal.mount(modalHost, doc);
    this.#formModal.mount(modalHost, doc);

    this.#view.renderProfile(this.#profile);
    this.#view.renderAdminChip(this.#adminChip);
    this.#renderAllProjectViews();
  }

  syncAdminUI() {
    this.#adminChip.syncWithSession();
    this.#view.renderAdminProjectControls({
      isAdmin: this.#adminSession.isAuthenticated(),
      onAddProject: () => this.#formModal.openForCreate(),
    });
    this.renderProjectList(
      this.#filter.selectedLanguage,
      this.#filter.getFilteredProjects()
    );
  }

  renderProjectList(selectedLanguage, projects) {
    this.#view.renderProjects(projects, {
      selectedLanguage,
      totalCount: this.#catalog.count(),
      isAdmin: this.#adminSession.isAuthenticated(),
      onSelectProject: (id) => this.openProjectDetail(id),
      onEditProject: (id) => this.openProjectEditor(id),
    });
  }

  openProjectDetail(projectId) {
    return this.#detailModal.openById(projectId);
  }

  openProjectEditor(projectId) {
    this.#adminSession.requireAdmin("프로젝트 수정");
    const target = this.#catalog.findById(projectId);
    if (!target) {
      throw new Error(`Project not found for id: "${projectId}".`);
    }
    this.#formModal.openForEdit(target);
  }

  addProjectAsAdmin(project) {
    const added = this.#catalog.addAsAdmin(project, this.#adminSession);
    this.#filter.rebuildChips();
    this.#renderAllProjectViews();
    return added;
  }

  updateProjectAsAdmin(projectId, changes) {
    const updated = this.#catalog.updateAsAdmin(
      projectId,
      changes,
      this.#adminSession
    );
    this.#filter.rebuildChips();
    this.#renderAllProjectViews();
    return updated;
  }

  #renderAllProjectViews() {
    this.#view.renderAdminProjectControls({
      isAdmin: this.#adminSession.isAuthenticated(),
      onAddProject: () => this.#formModal.openForCreate(),
    });
    this.#view.renderFilterChips(this.#filter.chips);
    this.renderProjectList(
      this.#filter.selectedLanguage,
      this.#filter.getFilteredProjects()
    );
    this.#view.renderAwards(this.#catalog.getAwardedProjects(), {
      onSelectProject: (id) => this.openProjectDetail(id),
    });
  }
}
