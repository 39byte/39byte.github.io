import {
  createInitialProfile,
  createInitialProjects,
} from "./data/portfolioData.js";
import { PortfolioApp } from "./PortfolioApp.js";

function bootstrap() {
  const app = PortfolioApp.create({
    profile: createInitialProfile(),
    projects: createInitialProjects(),
    doc: document,
  });
  app.mount(document);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
