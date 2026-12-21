# M03 production verification and EOD walkthrough

The owner approved Phase 3 merges in dependency order. [PR #41](https://github.com/Mahesh1325/scale_forge/pull/41) introduced traffic controls. [PR #42](https://github.com/Mahesh1325/scale_forge/pull/42) was reconciled with main and passed fresh hosted checks at `1724a12`. The resulting production revision was `f2cb98b`.

Edge ran three Playwright tests against the Vercel production site. The saved 700 requests/s spike replayed three times with identical worker results and yielded 34,000 offered and 30,000 successful requests. The timeline test verified play, pause, reset, keyboard scrubbing and the single API's 600 requests/s and 300 queued operations in the final spike interval. The editor-to-worker test compared the full browser result against Node.

## Pending owner walkthrough

1. Open the single-API starter and set the second interval to 700 requests/s at both endpoints. Apply, save, reload, reopen, and run. Confirm the expected counts above. Reset the results and run again.
2. Play and pause the timeline. Use the arrow keys and End on the interval slider. Inspect successful throughput, p95, queue depth and the canvas overload label. Check visible focus and control names at a narrow width with assistive technology.
3. Review how immutable snapshots and run IDs preserve deterministic replay. Compare an interval rate with the run average. Discuss why p95 uses successful completions in its own window and why queue depth is measured at the window boundary.
4. Record manual observations separately from the automated browser results.
