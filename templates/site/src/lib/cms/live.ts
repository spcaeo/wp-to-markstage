// Which entries are built: not drafts, and not scheduled for later. A Markstage server builds with
// MARKSTAGE_BUILD_TIME so a scheduled entry goes live on its own (Markstage docs/API.md "Site-side contract").
// Every list and every page route uses this one helper.
interface Statused {
  data: { draft?: boolean; publishAt?: Date };
}
export const isLive = (entry: Statused) =>
  entry.data.draft !== true &&
  (!entry.data.publishAt || entry.data.publishAt <= new Date(process.env.MARKSTAGE_BUILD_TIME ?? Date.now()));
