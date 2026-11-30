import { useEffect, useState } from "react";
import { apiGet, type CurrentUser } from "../api/client";

/** This browser's workspace identity from /api/me (used to tell your own results from shared ones). */
export function useMe(): CurrentUser | null {
  const [me, setMe] = useState<CurrentUser | null>(null);
  useEffect(() => {
    apiGet<CurrentUser>("/me")
      .then(setMe)
      .catch(() => setMe(null));
  }, []);
  return me;
}
