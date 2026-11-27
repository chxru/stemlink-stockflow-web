import { useState } from "react";
import { useUser } from "@clerk/react";
import { Navigate } from "react-router-dom";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import AccessMessage from "../com/AccessMessage";

function MissingRole() {
  const { user } = useUser();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Once a role is set in Clerk, let the home route send the user onward.
  if (user?.publicMetadata?.role) return <Navigate to="/" replace />;

  async function refreshUser() {
    setIsRefreshing(true);
    setError("");
    try {
      await user.reload();
    } catch {
      setError("Could not reload your account. Please try again.");
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <AccessMessage title="Role not configured">
      <div
        role="alert"
        className="flex gap-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
      >
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <p>Public metadata field is empty, check Clerk.</p>
      </div>
      <p className="text-sm text-muted-foreground">
        In the Clerk dashboard, open Users → this user → Metadata and set the
        public metadata to <code>{'{ "role": "stock-manager" }'}</code> or{" "}
        <code>{'{ "role": "fdo" }'}</code>.
      </p>
      <Button onClick={refreshUser} disabled={isRefreshing}>
        {isRefreshing ? "Checking..." : "Check again"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </AccessMessage>
  );
}

export default MissingRole;
