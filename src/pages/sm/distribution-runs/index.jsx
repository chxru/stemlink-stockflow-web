import { fetchDistributionRuns } from "@/api/distributionRuns";
import LoadState from "@/components/LoadState";
import { useApi } from "@/hooks/useApi";
import SMLayout from "@/layouts/SMLayout";

import DistributionRunsTable from "./com/DistributionRunsTable";

function DistributionRuns() {
  const { data: runs, loading, error } = useApi(fetchDistributionRuns, [], []);
  const closedRunCount = runs.filter((run) => run.status === "closed").length;
  const activeRunCount = runs.length - closedRunCount;

  return (
    <SMLayout>
      <div className="mx-auto w-full max-w-6xl space-y-5">
        <div>
          <h1 className="text-lg font-semibold">Distribution Runs</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeRunCount} active runs — {closedRunCount} closed
          </p>
        </div>

        <LoadState loading={loading} error={error} loadingText="Loading distribution runs..." />
        {!loading && !error ? <DistributionRunsTable runs={runs} /> : null}
      </div>
    </SMLayout>
  );
}

export default DistributionRuns;
