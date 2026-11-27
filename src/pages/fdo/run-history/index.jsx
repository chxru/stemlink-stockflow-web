import { fetchRunHistory } from "@/api/fdo";
import LoadState from "@/components/LoadState";
import { useApi } from "@/hooks/useApi";
import FDOLayout from "@/layouts/FDOLayout";

import RunHistoryTable from "./com/RunHistoryTable";

function FDORunHistory() {
  const { data: runs, loading, error } = useApi(fetchRunHistory, [], []);

  return (
    <FDOLayout>
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header>
          <h1 className="text-lg font-semibold">Run History</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Completed and closed distribution runs for your record.
          </p>
        </header>

        <LoadState loading={loading} error={error} loadingText="Loading run history..." />
        {!loading && !error ? <RunHistoryTable runs={runs} /> : null}
      </div>
    </FDOLayout>
  );
}

export default FDORunHistory;
