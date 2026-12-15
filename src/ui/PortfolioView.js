import { ProjectCard } from "./ProjectCard.js";
import { ALL_LANGUAGES } from "../domain/ProjectCatalog.js";

/**
 * 포트폴리오 화면의 각 섹션(프로필, 관리자 버튼, 필터칩, 프로젝트 그리드, 수상 내역)을
 * 도메인 객체로부터 렌더링하는 뷰 객체.
 */
export class PortfolioView {
  #doc;

  constructor(doc = document) {
    this.#doc = doc;
  }

  renderProfile(profile) {
    const setText = (selector, text) => {
      const el = this.#doc.querySelector(selector);
      if (el) el.textContent = text;
    };

    setText("[data-profile-handle]", profile.handle);
    setText("[data-profile-tagline]", profile.tagline);
    setText("[data-profile-name]", profile.name);
    setText("[data-profile-summary]", profile.summary);
    setText("[data-profile-bio]", profile.bio);

    const sloganEl = this.#doc.querySelector("[data-profile-slogan]");
    if (sloganEl) {
      sloganEl.replaceChildren();
      profile.sloganLines.forEach((line, idx) => {
        if (idx > 0) {
          sloganEl.append(this.#doc.createElement("br"));
        }
        sloganEl.append(this.#doc.createTextNode(line));
      });
    }

    const focusList = this.#doc.querySelector("[data-profile-focus]");
    if (focusList) {
      focusList.replaceChildren();
      for (const area of profile.focusAreas) {
        const li = this.#doc.createElement("li");
        li.textContent = area;
        focusList.append(li);
      }
    }

    const skillsList = this.#doc.querySelector("[data-profile-skills]");
    if (skillsList) {
      skillsList.replaceChildren();
      for (const skill of profile.skills) {
        const li = this.#doc.createElement("li");
        li.textContent = skill;
        skillsList.append(li);
      }
    }

    const githubLinks = this.#doc.querySelectorAll("[data-profile-github]");
    for (const link of githubLinks) {
      link.href = profile.githubUrl;
    }
  }

  renderAdminChip(adminChip) {
    const slot = this.#doc.querySelector("[data-admin-slot]");
    if (!slot) return;
    slot.replaceChildren(adminChip.render(this.#doc));
  }

  renderAdminProjectControls({ isAdmin, onAddProject }) {
    const slot = this.#doc.querySelector("[data-project-admin-actions]");
    if (!slot) return;

    slot.replaceChildren();
    if (!isAdmin) {
      return;
    }

    const addBtn = this.#doc.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-sm";
    addBtn.dataset.addProjectBtn = "true";
    addBtn.textContent = "+ 프로젝트 추가";
    addBtn.addEventListener("click", () => onAddProject());
    slot.append(addBtn);
  }

  renderFilterChips(chips) {
    const container = this.#doc.querySelector("[data-filter-chips]");
    if (!container) return;

    container.replaceChildren();
    for (const chip of chips) {
      container.append(chip.render(this.#doc));
    }
  }

  renderProjects(
    projects,
    {
      selectedLanguage,
      totalCount,
      isAdmin = false,
      onSelectProject,
      onEditProject = null,
    }
  ) {
    const grid = this.#doc.querySelector("[data-project-grid]");
    const status = this.#doc.querySelector("[data-filter-status]");

    if (status) {
      status.textContent =
        selectedLanguage === ALL_LANGUAGES
          ? `전체 ${totalCount}개 프로젝트`
          : `${selectedLanguage} · ${projects.length} / ${totalCount}개 프로젝트`;
    }

    if (!grid) return;
    grid.replaceChildren();

    if (projects.length === 0) {
      const empty = this.#doc.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "선택한 언어에 해당하는 프로젝트가 없습니다.";
      grid.append(empty);
      return;
    }

    for (const project of projects) {
      const card = new ProjectCard(project, {
        onSelect: onSelectProject,
        isAdmin,
        onEdit: onEditProject,
      });
      grid.append(card.render(this.#doc));
    }
  }

  renderAwards(awardedProjects, { onSelectProject }) {
    const container = this.#doc.querySelector("[data-awards-list]");
    if (!container) return;

    container.replaceChildren();

    if (awardedProjects.length === 0) {
      const emptyBox = this.#doc.createElement("div");
      emptyBox.className = "empty-state-box";

      const headline = this.#doc.createElement("p");
      headline.className = "empty-state-title";
      headline.textContent = "현재 등록된 수상 내역이 없습니다.";

      const hint = this.#doc.createElement("p");
      hint.className = "empty-state-desc";
      hint.textContent =
        "프로젝트 데이터에 수상 정보(award)가 추가되면 카탈로그에서 자동 필터링되어 이 영역에 표시됩니다.";

      emptyBox.append(headline, hint);
      container.append(emptyBox);
      return;
    }

    const grid = this.#doc.createElement("div");
    grid.className = "grid awards-grid";

    for (const project of awardedProjects) {
      const view = project.toCardView();
      const award = view.award;

      const card = this.#doc.createElement("button");
      card.type = "button";
      card.className = "card award-card";
      card.dataset.projectId = view.id;

      const meta = this.#doc.createElement("span");
      meta.className = "kind";
      meta.textContent = award.organization
        ? `${award.year} · ${award.organization}`
        : String(award.year);

      const awardTitle = this.#doc.createElement("h3");
      awardTitle.textContent = award.title;

      const projectName = this.#doc.createElement("p");
      projectName.textContent = `관련 프로젝트: ${view.title}`;

      const cta = this.#doc.createElement("span");
      cta.className = "tags";
      cta.textContent = "프로젝트 상세 보기 →";

      card.append(meta, awardTitle, projectName, cta);
      card.addEventListener("click", () => onSelectProject(view.id));
      grid.append(card);
    }

    container.append(grid);
  }
}
