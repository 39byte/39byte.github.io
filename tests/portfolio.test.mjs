import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { Profile } from "../src/domain/Profile.js";
import { Project } from "../src/domain/Project.js";
import { ProjectCatalog, ALL_LANGUAGES } from "../src/domain/ProjectCatalog.js";
import { LanguageFilter } from "../src/domain/LanguageFilter.js";
import { FilterChip } from "../src/ui/FilterChip.js";
import { ProjectModal } from "../src/ui/ProjectModal.js";
import {
  createInitialProfile,
  createInitialProjects,
} from "../src/data/portfolioData.js";

describe("1. 정상 동작 (Normal Behavior)", () => {
  it("초기 Profile과 5개 Project가 카탈로그에 정상 등록되고 언어별 칩이 생성된다", () => {
    const profile = createInitialProfile();
    const catalog = new ProjectCatalog(createInitialProjects());
    const filter = new LanguageFilter(catalog);

    assert.equal(profile.name, "한지원");
    assert.equal(catalog.count(), 5);
    assert.deepEqual(catalog.getLanguages(), [
      "TypeScript",
      "Python",
      "JavaScript",
    ]);
    assert.deepEqual(
      filter.chips.map((c) => c.label),
      ["전체 (5)", "TypeScript (2)", "Python (2)", "JavaScript (1)"]
    );
    assert.equal(filter.selectedLanguage, ALL_LANGUAGES);
  });

  it("FilterChip 클릭으로 언어별 필터링과 단일 선택 규칙이 동작하고 reset()으로 전체 복원된다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const filter = new LanguageFilter(catalog);

    const pythonChip = filter.chips.find((c) => c.language === "Python");
    assert.ok(pythonChip);
    pythonChip.click();

    assert.equal(filter.selectedLanguage, "Python");
    assert.deepEqual(
      filter.getFilteredProjects().map((p) => p.id),
      ["itda-catchcatch-prelim", "gnn-fake-review"]
    );
    const activeChips = filter.chips.filter((c) => c.isSelected);
    assert.equal(activeChips.length, 1);
    assert.equal(activeChips[0].language, "Python");

    const restored = filter.reset();
    assert.equal(filter.selectedLanguage, ALL_LANGUAGES);
    assert.equal(restored.length, 5);
  });

  it("ProjectModal.openById()가 ID로 프로젝트를 조회해 상세 팝업을 열고 close()로 닫는다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const modal = new ProjectModal(catalog);

    assert.equal(modal.isOpen, false);
    const view = modal.openById("gnn-fake-review");

    assert.equal(modal.isOpen, true);
    assert.equal(modal.currentProjectId, "gnn-fake-review");
    assert.equal(view.title, "GNN 가짜 리뷰 탐지");
    assert.equal(view.primaryLanguage, "Python");
    assert.equal(view.repoUrl, "https://github.com/39byte/fake_review");

    modal.close();
    assert.equal(modal.isOpen, false);
    assert.equal(modal.currentProjectId, null);
  });
});

describe("2. 경계 및 예외 상황 (Boundary & Invalid Requests)", () => {
  it("빈 제목, 잘못된 URL, 불완전한 수상 정보로 Project 생성을 거부한다", () => {
    const base = {
      id: "valid-id",
      title: "정상 프로젝트",
      category: "웹",
      summary: "요약",
      primaryLanguage: "Python",
      techStack: ["Python"],
      repoUrl: "https://github.com/39byte/valid",
    };

    assert.throws(() => new Project({ ...base, title: "   " }), TypeError);
    assert.throws(
      () => new Project({ ...base, id: "invalid id!" }),
      RangeError
    );
    assert.throws(
      () => new Project({ ...base, repoUrl: "javascript:alert(1)" }),
      TypeError
    );
    assert.throws(
      () => new Project({ ...base, award: { title: "   ", year: 2026 } }),
      TypeError
    );
    assert.throws(
      () => new Project({ ...base, award: { title: "대상" } }),
      RangeError
    );
  });

  it("초기 프로젝트에 수상 내역이 없는 경계 상황에서 getAwardedProjects()는 빈 배열을 반환한다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    assert.deepEqual(catalog.getAwardedProjects(), []);
  });

  it("잘못된 FilterChip 인자와 Profile 빈 값을 거부한다", () => {
    assert.throws(() => new FilterChip({ language: "   ", count: 1 }), TypeError);
    assert.throws(() => new FilterChip({ language: "Python", count: -1 }), RangeError);
    assert.throws(
      () =>
        new Profile({
          name: "",
          handle: "39byte",
          school: "HUFS",
          tagline: "tag",
          sloganLines: ["line"],
          summary: "summary",
          bio: "bio",
          focusAreas: ["Web"],
          skills: ["JS"],
          githubUrl: "https://github.com/39byte",
        }),
      TypeError
    );
  });
});

describe("3. 상태 유지·실패 원자성 및 방어적 복사 (State Preservation & Encapsulation)", () => {
  it("중복 ID 프로젝트 등록을 거부하며 기존 카탈로그 상태를 그대로 유지한다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const beforeIds = catalog.getAll().map((p) => p.id);

    const duplicate = new Project({
      id: "party-tycoon",
      title: "중복 테스트",
      category: "게임",
      summary: "중복 ID",
      primaryLanguage: "JavaScript",
      techStack: ["JavaScript"],
      repoUrl: "https://github.com/39byte/dup",
    });

    assert.throws(() => catalog.add(duplicate), /Duplicate project id/);
    assert.equal(catalog.count(), 5);
    assert.deepEqual(
      catalog.getAll().map((p) => p.id),
      beforeIds
    );
  });

  it("반환된 배열(스냅샷)을 외부에서 수정해도 내부 상태가 오염되지 않는다", () => {
    const profile = createInitialProfile();
    const catalog = new ProjectCatalog(createInitialProjects());
    const project = catalog.findById("gnn-fake-review");

    const leakedSkills = profile.skills;
    leakedSkills.push("HackedSkill");
    assert.equal(profile.skills.includes("HackedSkill"), false);

    const leakedStack = project.techStack;
    leakedStack.length = 0;
    assert.equal(project.techStack.length, 4);

    const leakedProjects = catalog.getAll();
    leakedProjects.length = 0;
    assert.equal(catalog.count(), 5);
  });

  it("존재하지 않는 언어 선택 요청은 거부되고 기존 선택 필터와 칩 상태가 유지된다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const filter = new LanguageFilter(catalog);

    filter.select("TypeScript");
    assert.throws(() => filter.select("Rust"), RangeError);

    assert.equal(filter.selectedLanguage, "TypeScript");
    assert.equal(filter.getFilteredProjects().length, 2);
    assert.equal(
      filter.chips.find((c) => c.language === "TypeScript")?.isSelected,
      true
    );
    assert.equal(
      filter.chips.find((c) => c.language === ALL_LANGUAGES)?.isSelected,
      false
    );
  });

  it("열려 있는 ProjectModal에 없는 ID나 계약 위반 객체를 전달해도 기존 팝업 상태가 유지된다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const modal = new ProjectModal(catalog);

    modal.openById("party-tycoon");
    assert.throws(() => modal.openById("non-existent"), /Project not found/);
    assert.throws(() => modal.open({ id: "broken" }), TypeError);

    assert.equal(modal.isOpen, true);
    assert.equal(modal.currentProjectId, "party-tycoon");
  });
});

describe("4. 덕타이핑 계약 및 확장성 (Duck Typing & Extension)", () => {
  it("Project를 상속하지 않은 객체라도 계약 메서드를 구현하면 카탈로그·필터·팝업과 협력한다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const duckTypedStudyItem = {
      id: "oop-study-note",
      getPrimaryLanguage: () => "Java",
      matchesLanguage: (lang) => lang === ALL_LANGUAGES || lang === "Java",
      hasAward: () => false,
      toDetailView: () => ({
        id: "oop-study-note",
        title: "객체지향 실습 기록",
        category: "학습 기록",
        summary: "Java와 Python 객체 모델 비교 정리",
        description: "덕타이핑 계약(toDetailView)만으로 모달과 협력하는 별도 타입 객체.",
        primaryLanguage: "Java",
        techStack: ["Java", "Python"],
        repoUrl: "https://github.com/39byte",
        award: null,
      }),
    };

    catalog.add(duckTypedStudyItem);
    const filter = new LanguageFilter(catalog);
    const modal = new ProjectModal(catalog);

    assert.equal(catalog.getLanguages().includes("Java"), true);
    assert.equal(filter.select("Java").length, 1);

    const view = modal.openById("oop-study-note");
    assert.equal(view.title, "객체지향 실습 기록");
    assert.equal(modal.isOpen, true);
  });

  it("수상 이력이 있는 새 프로젝트를 추가하면 기존 로직 수정 없이 수상 내역과 언어 칩에 자동 반영된다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const filter = new LanguageFilter(catalog);

    const awardedProject = new Project({
      id: "hufs-ai-hackathon",
      title: "HUFS AI 해커톤 출품작",
      category: "해커톤",
      summary: "그래프 탐색 기반 추천 데모.",
      primaryLanguage: "Go",
      techStack: ["Go", "Docker"],
      repoUrl: "https://github.com/39byte/hufs-ai-hackathon",
      award: {
        title: "최우수상",
        year: 2026,
        organization: "한국외국어대학교",
      },
    });

    catalog.add(awardedProject);
    filter.rebuildChips();

    const awarded = catalog.getAwardedProjects();
    assert.equal(awarded.length, 1);
    assert.equal(awarded[0].id, "hufs-ai-hackathon");
    assert.equal(awarded[0].award.title, "최우수상");

    assert.equal(filter.chips.some((c) => c.language === "Go" && c.count === 1), true);
    assert.equal(filter.select("Go")[0].id, "hufs-ai-hackathon");
  });
});
