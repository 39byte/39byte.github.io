import { ProjectCatalog } from "./domain/ProjectCatalog.js";
import { LanguageFilter } from "./domain/LanguageFilter.js";
import { ProjectModal } from "./ui/ProjectModal.js";
import { PortfolioView } from "./ui/PortfolioView.js";

/**
 * Composition Root / Coordinator 객체.
 * - 도메인 객체(Profile, ProjectCatalog, LanguageFilter)와 UI 객체(ProjectModal, PortfolioView)를
 *   생성자 주입으로 연결하고, 전역 변수 없이 전체 상호작용 흐름을 조율한다.
 */
export class PortfolioApp {
  #profile;
  #catalog;
  #filter;
  #modal;
  #view;

  constructor({ profile, catalog, filter, modal, view }) {
    this.#profile = profile;
    this.#catalog = catalog;
    this.#filter = filter;
    this.#modal = modal;
    this.#view = view;
  }

  static create({ profile, projects, doc = document }) {
    const catalog = new ProjectCatalog(projects);
    const view = new PortfolioView(doc);
    const modal = new ProjectModal(catalog);

    let app = null;
    const filter = new LanguageFilter(catalog, {
      onChange: (selectedLanguage, filteredProjects) => {
        if (app) {
          app.renderProjectList(selectedLanguage, filteredProjects);
        }
      },
    });

    app = new PortfolioApp({ profile, catalog, filter, modal, view });
    return app;
  }

  get catalog() {
    return this.#catalog;
  }

  get filter() {
    return this.#filter;
  }

  get modal() {
    return this.#modal;
  }

  mount(doc = document) {
    const modalRoot = doc.querySelector("[data-project-modal]");
    if (modalRoot) {
      this.#modal.mount(modalRoot, doc);
    }

    this.#view.renderProfile(this.#profile);
    this.#view.renderFilterChips(this.#filter.chips);
    this.renderProjectList(
      this.#filter.selectedLanguage,
      this.#filter.getFilteredProjects()
    );
    this.#view.renderAwards(this.#catalog.getAwardedProjects(), {
      onSelectProject: (id) => this.openProjectDetail(id),
    });
  }

  renderProjectList(selectedLanguage, projects) {
    this.#view.renderProjects(projects, {
      selectedLanguage,
      totalCount: this.#catalog.count(),
      onSelectProject: (id) => this.openProjectDetail(id),
    });
  }

  openProjectDetail(projectId) {
    return this.#modal.openById(projectId);
  }
}
