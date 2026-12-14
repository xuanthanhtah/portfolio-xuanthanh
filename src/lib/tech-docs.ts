/**
 * Official documentation per skill, keyed by lower-cased skill name.
 * Where there is no single official site (REST, GitFlow), it is the reference
 * or original source.
 */
const TECH_DOCS: Record<string, string> = {
  typescript: "https://www.typescriptlang.org/docs/",
  javascript: "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
  "html / css": "https://developer.mozilla.org/en-US/docs/Web",
  react: "https://react.dev",
  "next.js": "https://nextjs.org/docs",
  "react hook form": "https://react-hook-form.com/get-started",
  jquery: "https://api.jquery.com/",
  "tailwind css": "https://tailwindcss.com/docs",
  "ant design": "https://ant.design/docs/react/introduce",
  "material ui": "https://mui.com/material-ui/getting-started/",
  "bootstrap 5": "https://getbootstrap.com/docs/5.3/getting-started/introduction/",
  "react query": "https://tanstack.com/query/latest/docs/framework/react/overview",
  zustand: "https://zustand.docs.pmnd.rs/",
  "redux toolkit": "https://redux-toolkit.js.org/introduction/getting-started",
  "restful apis": "https://developer.mozilla.org/en-US/docs/Glossary/REST",
  axios: "https://axios-http.com/docs/intro",
  jwt: "https://jwt.io/introduction",
  "azure ad oauth2": "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow",
  i18n: "https://www.i18next.com/",
  gitflow: "https://nvie.com/posts/a-successful-git-branching-model/",
  jira: "https://support.atlassian.com/jira-software-cloud/",
  "agile/scrum": "https://scrumguides.org/scrum-guide.html",
  "iis server": "https://learn.microsoft.com/en-us/iis/",
  "vite / webpack": "https://vite.dev/guide/",
  claude: "https://docs.claude.com",
  chatgpt: "https://help.openai.com/en/collections/3742473-chatgpt",
  antigravity: "https://antigravity.google/docs",
};

export function getTechDocs(name: string): string | undefined {
  return TECH_DOCS[name.toLowerCase()];
}
