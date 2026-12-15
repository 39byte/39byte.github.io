import {
  createInitialProfile,
  createInitialProjects,
} from "./data/portfolioData.js";
import { PortfolioApp } from "./PortfolioApp.js";

function isLocalDevelopmentHost() {
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

/**
 * 로컬 개발 환경에서만 gitignore된 관리자 설정 파일(src/config/admin.local.js)을 로드한다.
 * GitHub Pages 등 공개 환경에서는 요청 자체를 보내지 않고 관리자 기능을 비활성화한다.
 */
async function loadLocalAdminConfig() {
  if (!isLocalDevelopmentHost()) {
    return { enabled: false };
  }
  try {
    const mod = await import("./config/admin.local.js");
    if (mod?.localAdminConfig?.enabled === true) {
      return mod.localAdminConfig;
    }
  } catch {
    // 로컬 설정 파일이 없으면 관리자 기능 비활성화 유지
  }
  return { enabled: false };
}

async function bootstrap() {
  const adminConfig = await loadLocalAdminConfig();
  const app = PortfolioApp.create({
    profile: createInitialProfile(),
    projects: createInitialProjects(),
    adminConfig,
    doc: document,
  });
  app.mount(document);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
