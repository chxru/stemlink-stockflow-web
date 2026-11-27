import { useUser } from "@clerk/react";
import { homeByRole } from "@/data/access";
import { Navigate } from "react-router-dom";

function Continue() {
  const { user } = useUser();

  const role = user?.publicMetadata?.role;

  if (!role) return <Navigate to="/missing-role" replace />;

  return <Navigate to={homeByRole[role] || "/access-pending"} replace />;
}

export default Continue;
