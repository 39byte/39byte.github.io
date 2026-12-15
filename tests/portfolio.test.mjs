import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { Profile } from "../src/domain/Profile.js";
import { Project } from "../src/domain/Project.js";
import { AdminSession } from "../src/domain/AdminSession.js";
import { ProjectCatalog, ALL_LANGUAGES } from "../src/domain/ProjectCatalog.js";
import { LanguageFilter } from "../src/domain/LanguageFilter.js";
import { BaseChip } from "../src/ui/BaseChip.js";
import { LanguageFilterChip } from "../src/ui/LanguageFilterChip.js";
import { AdminLoginChip } from "../src/ui/AdminLoginChip.js";
import { BaseModal } from "../src/ui/BaseModal.js";
import { ProjectDetailModal } from "../src/ui/ProjectDetailModal.js";
import { AdminLoginModal } from "../src/ui/AdminLoginModal.js";
import { ProjectFormModal } from "../src/ui/ProjectFormModal.js";
import { ProjectCard } from "../src/ui/ProjectCard.js";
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
      filter.chips.map((c) => c.displayLabel),
      ["전체 (5)", "TypeScript (2)", "Python (2)", "JavaScript (1)"]
    );
    assert.equal(filter.selectedLanguage, ALL_LANGUAGES);
  });

  it("LanguageFilterChip 클릭으로 언어별 필터링과 단일 선택 규칙이 동작하고 reset()으로 전체 복원된다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const filter = new LanguageFilter(catalog);

    const pythonChip = filter.chips.find((c) => c.language === "Python");
    assert.ok(pythonChip instanceof BaseChip);
    assert.equal(pythonChip.click(), true);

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

  it("ProjectDetailModal.openById()가 ID로 프로젝트를 조회해 상세 팝업을 열고 close()로 닫는다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const modal = new ProjectDetailModal(catalog);

    assert.ok(modal instanceof BaseModal);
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

  it("수상 이력이 있는 프로젝트만 자동 필터링되고, 수상 프로젝트가 없는 경계 상황에서는 빈 배열을 반환한다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const awarded = catalog.getAwardedProjects();
    assert.equal(awarded.length, 1);
    assert.equal(awarded[0].id, "gnn-fake-review");
    assert.equal(
      awarded[0].award.title,
      "제2회 수도권 연합 ITDA 데이터사이언스 학술제 장려상 (3위)"
    );
    assert.equal(awarded[0].award.year, 2026);
    assert.equal(
      awarded[0].award.organization,
      "성균관대학교 SW중심대학사업단"
    );

    const nonAwardedCatalog = new ProjectCatalog(
      createInitialProjects().filter((p) => !p.hasAward())
    );
    assert.deepEqual(nonAwardedCatalog.getAwardedProjects(), []);
  });

  it("잘못된 LanguageFilterChip 인자와 Profile 빈 값을 거부한다", () => {
    assert.throws(
      () => new LanguageFilterChip({ language: "   ", count: 1 }),
      TypeError
    );
    assert.throws(
      () => new LanguageFilterChip({ language: "Python", count: -1 }),
      RangeError
    );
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
      id: "nuriye-rental-web-v2",
      title: "중복 테스트",
      category: "웹 서비스",
      summary: "중복 ID",
      primaryLanguage: "TypeScript",
      techStack: ["TypeScript"],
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

  it("열려 있는 ProjectDetailModal에 없는 ID나 계약 위반 객체를 전달해도 기존 팝업 상태가 유지된다", () => {
    const catalog = new ProjectCatalog(createInitialProjects());
    const modal = new ProjectDetailModal(catalog);

    modal.openById("nuriye-rental-web-v2");
    assert.throws(() => modal.openById("non-existent"), /Project not found/);
    assert.throws(() => modal.open({ id: "broken" }), TypeError);

    assert.equal(modal.isOpen, true);
    assert.equal(modal.currentProjectId, "nuriye-rental-web-v2");
  });
});

describe("4. 추상 클래스 상속 계층 및 덕타이핑 (Inheritance & Duck Typing)", () => {
  it("추상 클래스 BaseChip과 BaseModal은 직접 인스턴스화할 수 없다", () => {
    assert.throws(() => new BaseChip({ label: "추상칩" }), TypeError);
    assert.throws(() => new BaseModal(), TypeError);

    class IncompleteChip extends BaseChip {}
    const incomplete = new IncompleteChip({ label: "미구현" });
    assert.throws(() => incomplete.click(), /must implement onClick/);
  });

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
        description:
          "덕타이핑 계약(toDetailView)만으로 모달과 협력하는 별도 타입 객체.",
        primaryLanguage: "Java",
        techStack: ["Java", "Python"],
        repoUrl: "https://github.com/39byte",
        award: null,
      }),
    };

    catalog.add(duckTypedStudyItem);
    const filter = new LanguageFilter(catalog);
    const modal = new ProjectDetailModal(catalog);

    assert.equal(catalog.getLanguages().includes("Java"), true);
    assert.equal(filter.select("Java").length, 1);

    const view = modal.openById("oop-study-note");
    assert.equal(view.title, "객체지향 실습 기록");
    assert.equal(modal.isOpen, true);
  });
});

describe("5. 관리자 모드·권한 가드·추가/수정 실패 원자성 (Admin Mode & Security)", () => {
  it("공개 환경(enabled=false)에서는 AdminLoginChip이 비활성화되고 로그인·추가·수정 요청이 모두 거부된다", () => {
    const session = new AdminSession({ enabled: false });
    const catalog = new ProjectCatalog(createInitialProjects());
    const loginModal = new AdminLoginModal(session);
    let loginRequested = false;

    const adminChip = new AdminLoginChip({
      adminSession: session,
      onRequestLogin: () => {
        loginRequested = true;
      },
    });

    assert.ok(adminChip instanceof BaseChip);
    assert.equal(adminChip.isDisabled, true);
    assert.equal(adminChip.click(), false);
    assert.equal(loginRequested, false);

    assert.throws(() => session.login("dev-admin"), /비활성화/);
    assert.throws(() => loginModal.open(), /비활성화/);
    assert.throws(
      () =>
        catalog.updateAsAdmin(
          "nuriye-rental-web-v2",
          { title: "변조" },
          session
        ),
      /비활성화/
    );
    assert.equal(
      catalog.findById("nuriye-rental-web-v2").title,
      "누리예 카메라 대여 웹 v2"
    );
  });

  it("로컬 활성 환경에서 틀린 비밀번호는 거부되며, 로그인 성공 후 로그아웃까지 상태가 일관되게 전이된다", () => {
    const session = new AdminSession({ enabled: true, passcode: "dev-admin" });
    const loginModal = new AdminLoginModal(session);
    const adminChip = new AdminLoginChip({
      adminSession: session,
      onRequestLogin: () => loginModal.open(),
    });

    assert.equal(adminChip.isDisabled, false);
    assert.equal(adminChip.label, "관리자");

    adminChip.click();
    assert.equal(loginModal.isOpen, true);

    assert.throws(() => loginModal.submitPasscode("wrong-pass"), /일치하지/);
    assert.equal(session.isAuthenticated(), false);
    assert.equal(loginModal.isOpen, true);
    assert.ok(loginModal.errorMessage);

    assert.equal(loginModal.submitPasscode("dev-admin"), true);
    assert.equal(session.isAuthenticated(), true);
    assert.equal(loginModal.isOpen, false);

    adminChip.syncWithSession();
    assert.equal(adminChip.label, "관리자 로그아웃");

    adminChip.click();
    assert.equal(session.isAuthenticated(), false);
    adminChip.syncWithSession();
    assert.equal(adminChip.label, "관리자");
  });

  it("Project.update()는 권한 없는 수정과 부분 오류 수정을 거부하며 실패 원자성을 보장한다", () => {
    const session = new AdminSession({ enabled: true, passcode: "dev-admin" });
    const catalog = new ProjectCatalog(createInitialProjects());
    const target = catalog.findById("nuriye-rental-web-v2");

    // 1. 미인증 상태 수정 거부
    assert.throws(
      () => target.update({ title: "무단 수정" }, session),
      /관리자 인증/
    );
    assert.equal(target.title, "누리예 카메라 대여 웹 v2");

    // 2. 인증 후에도 부분 오류(제목은 정상, URL은 잘못됨) 시 원자적으로 거부되어 제목도 유지
    session.login("dev-admin");
    assert.throws(
      () =>
        target.update(
          { title: "변경되면 안 되는 제목", repoUrl: "javascript:alert(1)" },
          session
        ),
      TypeError
    );
    assert.equal(target.title, "누리예 카메라 대여 웹 v2");
    assert.equal(
      target.repoUrl,
      "https://github.com/39byte/Nuriye_Rental_Web_v2"
    );

    // 3. 고유 ID 변경 거부
    assert.throws(
      () => target.update({ id: "another-id" }, session),
      RangeError
    );
    assert.equal(target.id, "nuriye-rental-web-v2");
  });

  it("관리자 모드에서 ProjectFormModal로 프로젝트를 추가·수정하면 카탈로그·언어칩·수상 내역에 자동 반영된다", () => {
    const session = new AdminSession({ enabled: true, passcode: "dev-admin" });
    const catalog = new ProjectCatalog(createInitialProjects());
    const filter = new LanguageFilter(catalog);

    const formModal = new ProjectFormModal({
      adminSession: session,
      onCreate: (project) => {
        const added = catalog.addAsAdmin(project, session);
        filter.rebuildChips();
        return added;
      },
      onUpdate: (id, changes) => {
        const updated = catalog.updateAsAdmin(id, changes, session);
        filter.rebuildChips();
        return updated;
      },
    });

    assert.ok(formModal instanceof BaseModal);
    // 비관리자 상태에서 카드 연필 버튼 미표시 & 추가 팝업 거부
    const cardBeforeLogin = new ProjectCard(
      catalog.findById("nuriye-rental-web-v2"),
      {
        onSelect: () => {},
        isAdmin: session.isAuthenticated(),
        onEdit: () => {},
      }
    );
    assert.equal(cardBeforeLogin.showsEditButton, false);
    assert.throws(() => formModal.openForCreate(), /관리자 인증/);

    // 로그인 후 프로젝트 추가 (수상 포함 + 새 언어 Go)
    session.login("dev-admin");
    formModal.openForCreate();
    assert.equal(formModal.mode, "create");
    formModal.submitFormData({
      id: "hufs-ai-hackathon",
      title: "HUFS AI 해커톤 출품작",
      category: "해커톤",
      primaryLanguage: "Go",
      techStack: "Go, Docker",
      summary: "그래프 탐색 기반 추천 데모.",
      description: "실시간 추천 백엔드 데모.",
      repoUrl: "https://github.com/39byte/hufs-ai-hackathon",
      awardTitle: "최우수상",
      awardYear: "2026",
      awardOrganization: "한국외국어대학교",
    });

    assert.equal(formModal.isOpen, false);
    assert.equal(catalog.count(), 6);
    assert.equal(catalog.getAwardedProjects().length, 2);
    assert.equal(
      filter.chips.some((c) => c.language === "Go" && c.count === 1),
      true
    );

    // 관리자 모드 카드 연필 버튼 표시 + 수정 팝업으로 기존 프로젝트 내용 수정
    const target = catalog.findById("nuriye-rental-web-v2");
    const cardAfterLogin = new ProjectCard(target, {
      onSelect: () => {},
      isAdmin: session.isAuthenticated(),
      onEdit: () => {},
    });
    assert.equal(cardAfterLogin.showsEditButton, true);

    formModal.openForEdit(target);
    assert.equal(formModal.mode, "edit");
    assert.equal(formModal.editingProjectId, "nuriye-rental-web-v2");

    formModal.submitFormData({
      id: "nuriye-rental-web-v2",
      title: "누리예 카메라 대여 웹 v2.1",
      category: "웹 서비스",
      primaryLanguage: "TypeScript",
      techStack: "TypeScript, React, Web",
      summary: "사진 동아리 카메라 대여 신청·관리 웹사이트 개편판.",
      description: "예약 관리 흐름을 개선한 버전.",
      repoUrl: "https://github.com/39byte/Nuriye_Rental_Web_v2",
      awardTitle: "",
      awardYear: "",
      awardOrganization: "",
    });

    assert.equal(target.title, "누리예 카메라 대여 웹 v2.1");
    assert.deepEqual(target.techStack, ["TypeScript", "React", "Web"]);
  });
});
