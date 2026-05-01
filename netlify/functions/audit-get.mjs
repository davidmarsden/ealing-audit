import { getStore } from "@netlify/blobs";

export default async (req, context) => {
  const store = getStore({ name: "ealing-audit", consistency: "strong" });

  try {
    const data = await store.get("audit-data", { type: "json" });
    return Response.json(data || { statuses: {}, notes: {} });
  } catch (err) {
    return Response.json({ statuses: {}, notes: {} });
  }
};

export const config = {
  path: "/api/audit-get",
};
