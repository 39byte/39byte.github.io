import { Profile } from "../domain/Profile.js";
import { Project } from "../domain/Project.js";

/**
 * 포트폴리오 초기 데이터 생성 팩토리.
 * 기존 정적 HTML에 하드코딩되어 있던 개인 정보와 5개 프로젝트를 도메인 객체로 구성한다.
 */
export function createInitialProfile() {
  return new Profile({
    name: "한지원",
    handle: "39byte",
    school: "한국외국어대학교 글로벌캠퍼스",
    tagline: "PORTFOLIO · 한국외국어대학교",
    sloganLines: ["그래프로 리뷰의 진위를 가리고,", "웹과 게임으로 만듭니다."],
    summary:
      "한지원의 포트폴리오입니다. 웹 서비스, 데이터 분석·모델링, 게임을 만든 기록을 모았습니다.",
    bio: "한국외국어대학교 글로벌캠퍼스에서 공부하고 있습니다. 사진 동아리 카메라 대여 웹, 학술 대회 팀 프로젝트, 그래프 신경망(GNN) 기반 가짜 리뷰 탐지, 브라우저에서 돌아가는 정치 시뮬레이션 게임까지 데이터와 웹을 넘나들며 만듭니다. 작게 시작해서 실제로 쓰이게 하는 과정을 좋아합니다.",
    focusAreas: ["Web", "Data · GNN", "Game"],
    skills: ["Python", "TypeScript", "JavaScript", "GNN / SBERT", "Jupyter"],
    githubUrl: "https://github.com/39byte",
  });
}

export function createInitialProjects() {
  return [
    new Project({
      id: "nuriye-rental-web-v2",
      title: "누리예 카메라 대여 웹 v2",
      category: "웹 서비스",
      summary: "사진 동아리 카메라 대여 신청·관리 웹사이트의 두 번째 시즌.",
      description:
        "사진 동아리 부원들이 장비를 확인하고 대여를 신청·관리할 수 있도록 제작한 웹사이트의 두 번째 버전입니다. 실제 동아리 운영 흐름에 맞춰 신청과 관리 과정을 웹으로 정리했습니다.",
      primaryLanguage: "TypeScript",
      techStack: ["TypeScript", "Web"],
      repoUrl: "https://github.com/39byte/Nuriye_Rental_Web_v2",
      award: null,
    }),
    new Project({
      id: "itda-catchcatch-web",
      title: "ITDA 캐치캐치 웹",
      category: "팀 프로젝트",
      summary: "제3회 ITDA 학술제 도메인을 활용한 팀 웹사이트.",
      description:
        "제3회 ITDA 학술제 도메인을 바탕으로 팀 프로젝트 결과를 웹 인터페이스로 구현한 웹사이트입니다.",
      primaryLanguage: "TypeScript",
      techStack: ["TypeScript", "Web"],
      repoUrl: "https://github.com/39byte/itda3_DAT_CatchCatch-Web",
      award: null,
    }),
    new Project({
      id: "itda-catchcatch-prelim",
      title: "ITDA 캐치캐치 예선",
      category: "학술 대회",
      summary:
        "제3회 ITDA 한국외대 DAT 캐치캐치 팀의 예선 제출 레포지토리.",
      description:
        "제3회 ITDA 한국외대 DAT 캐치캐치 팀의 예선 과제 분석 및 구현 코드를 정리해 제출한 레포지토리입니다.",
      primaryLanguage: "Python",
      techStack: ["Python"],
      repoUrl: "https://github.com/39byte/itda3-DAT-CatchCatch_Regacy",
      award: null,
    }),
    new Project({
      id: "gnn-fake-review",
      title: "GNN 가짜 리뷰 탐지",
      category: "데이터 · ML",
      summary:
        "YelpZip 리뷰 그래프에 GNN을 적용해 사기 리뷰를 탐지. 3-way 앙상블 PR-AUC 0.94.",
      description:
        "YelpZip 리뷰 데이터를 그래프로 구성하고 그래프 신경망(GNN)과 텍스트 임베딩을 결합해 사기 리뷰를 탐지한 모델링 프로젝트입니다. 3-way 앙상블로 PR-AUC 0.94를 달성했습니다.",
      primaryLanguage: "Python",
      techStack: ["Python", "GNN", "SBERT", "Jupyter"],
      repoUrl: "https://github.com/39byte/fake_review",
      award: {
        title: "제2회 수도권 연합 ITDA 데이터사이언스 학술제 장려상 (3위)",
        year: 2026,
        organization: "성균관대학교 SW중심대학사업단",
      },
    }),
    new Project({
      id: "party-tycoon",
      title: "정당 키우기",
      category: "게임",
      summary:
        "창당부터 대통령 배출까지 이어지는 턴제 정치 시뮬레이션 게임. 설치 없이 브라우저에서 실행.",
      description:
        "창당부터 선거와 대통령 배출까지 이어지는 턴제 정치 시뮬레이션 웹 게임입니다. 별도 설치 없이 브라우저에서 바로 실행할 수 있도록 HTML과 JavaScript로 제작했습니다.",
      primaryLanguage: "JavaScript",
      techStack: ["JavaScript", "HTML"],
      repoUrl: "https://github.com/39byte/Party_Tycoon",
      award: null,
    }),
  ];
}
