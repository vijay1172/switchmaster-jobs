# SwitchMaster public jobs feed

A separate public data-only repository. Runs hourly at minute 17 UTC via GitHub Actions; no secrets, personal information, database, server or paid APIs. The public snapshot is `public/jobs.json`, served through GitHub's public raw content CDN. Optionally enable Pages with a custom publishing workflow; the SwitchMaster frontend uses the raw feed directly to avoid needing Pages or a site rebuild. Schedules can be delayed, and GitHub can disable inactive public repo schedules. Manually run **Refresh jobs** under Actions whenever needed.

## Sources and policy

The allowlist (`sources.json`) contains company board URLs verified through public career posting search results, not a guarantee of current jobs or API uptime. Documented public ATS endpoints only: [Greenhouse](https://developers.greenhouse.io/job-board.html), [Lever](https://github.com/lever/postings-api), [Ashby](https://developers.ashbyhq.com/docs/public-job-posting-api). Review source terms before expanding; no scraping or reposting full descriptions. Only factual metadata and links to original postings are published. Descriptions are processed transiently for explicit skill/experience mentions, never persisted. Report removal requests via repository issues; remove the board from the allowlist to stop indexing it.

India-first: location must explicitly indicate India or an Indian city. Remote global positions are not assumed to be open to India. The age of jobs is first observed, not necessarily original publication. Experience and skill detection is heuristic; ambiguous requirements may be missing or imperfect. Missing jobs are hidden after the first successful miss and removed after the second; explicitly unlisted jobs are removed at once when present in the response. Failed/partial boards retain their last successful snapshot; old data is hidden after 48 hours. All-board failure leaves the prior snapshot intact. Git history naturally retains previous public snapshots. The app fetches the feed with no credentials.

## Development

Node.js 24+, zero dependencies. `node --test collector.test.mjs`, then `node collector.mjs` (requires network access to public ATS APIs). Add a board only after verifying the API and applicable source terms. Each workflow commits the generated snapshot with the workflow token; generated-file commits don't retrigger the workflow. No full site deployment is needed. Ensure Actions are enabled and the workflow can write repository contents.
