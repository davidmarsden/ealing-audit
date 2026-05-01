import { getStore } from "@netlify/blobs";

export default async (req, context) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const store = getStore({ name: "ealing-audit", consistency: "strong" });

  try {
    const { id, status, note } = await req.json();

    if (!id) {
      return new Response("Missing id", { status: 400 });
    }

    // Get existing data
    const existing = (await store.get("audit-data", { type: "json" })) || {
      statuses: {},
      notes: {},
    };

    // Update only the provided fields
    if (status !== undefined) {
      if (status === null) {
        delete existing.statuses[id];
      } else {
        existing.statuses[id] = status;
      }
    }

    if (note !== undefined) {
      if (note === null || note === "") {
        delete existing.notes[id];
      } else {
        existing.notes[id] = {
          text: note,
          timestamp: new Date().toISOString(),
        };
      }
    }

    await store.setJSON("audit-data", existing);

    return Response.json({ ok: true, data: existing });
  } catch (err) {
    console.error("audit-update error:", err);
    return new Response("Internal server error", { status: 500 });
  }
};

export const config = {
  path: "/api/audit-update",
};
