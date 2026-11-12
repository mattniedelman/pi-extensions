# cache-status

Shows a red `NO CACHE` warning below the editor only when two consecutive Claude calls report no cache reads or writes. Healthy cache activity renders no row.

Uses `setWidget` with `belowEditor` placement. Counts assistant messages in the current session branch only, not subagents or auxiliary calls.

## Test

`node stats.mjs`
