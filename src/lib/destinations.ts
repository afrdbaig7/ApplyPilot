export const destinations: Record<string, string> = {
  home: "/",
  workspace: "/workspace",
  jobs: "/jobs",
  apply: "/workspace#tracker",
  tailor: "/workspace#resumes",
  ats: "/workspace/tools#ats",
};

export function destination(key: unknown) {
  return typeof key === "string" && Object.hasOwn(destinations, key) ? destinations[key] : destinations.home;
}
