import { useState, useEffect, useCallback } from "react";

const SERVICES = {
  "Council Buildings": [
    { id: "1a", name: "Ealing Town Hall" },
    { id: "1b", name: "Perceval House" },
  ],
  "Sports & Leisure Facilities": [
    { id: 2, name: "West London Academy Sports Centre" },
    { id: 3, name: "Greenford Sports Centre" },
    { id: 4, name: "Southall Municipal Sports Ground" },
    { id: 5, name: "Southall Sports Centre (with library)" },
    { id: 6, name: "Featherstone Sports Centre / College" },
    { id: 7, name: "Dormers Wells Leisure Centre" },
    { id: 8, name: "Gurnell Leisure Centre (with library)" },
    { id: 9, name: "Perivale Park Athletics Track" },
    { id: 10, name: "Elthorne Sports Centre" },
    { id: 11, name: "Twyford Sports Centre" },
    { id: 12, name: "Acton Swimming Baths" },
    { id: 13, name: "Reynolds Sports Centre" },
    { id: 14, name: "Brentside High School" },
    { id: 15, name: "Northolt Leisure Centre (with library)" },
    { id: 16, name: "Northolt High Sports Centre" },
  ],
  "Libraries": [
    { id: 17, name: "Northolt Library" },
    { id: 18, name: "Wood End Library" },
    { id: 19, name: "Perivale Library" },
    { id: 20, name: "Greenford Library" },
    { id: 21, name: "Jubilee Gardens Library" },
    { id: 22, name: "Southall Library" },
    { id: 23, name: "Pitshanger Library" },
    { id: 24, name: "Northfields Library" },
    { id: 25, name: "West Ealing Library" },
    { id: 26, name: "Ealing Central Library" },
    { id: 27, name: "Acton Library" },
    { id: 28, name: "Hanwell Library" },
  ],
  "Community Centres": [
    { id: 29, name: "Northolt Grange Community Centre" },
    { id: 30, name: "Perivale Community Centre" },
    { id: 31, name: "Greenford Community Centre" },
    { id: 32, name: "Greenford Hall" },
    { id: 33, name: "Northfields Community Centre" },
    { id: 34, name: "Acton Vale Community Centre" },
    { id: 35, name: "Hanwell Community Centre" },
    { id: 36, name: "Priory Community Centre" },
    { id: 37, name: "Islip Manor Youth & Community Centre" },
    { id: 38, name: "Northolt Village Community Centre" },
    { id: 39, name: "Southall Community Centre" },
    { id: 40, name: "Viking Community Centre" },
    { id: 41, name: "West Acton Community Centre" },
  ],
  "Re-use & Recycling Centres": [
    { id: 42, name: "Southall Re-use and Recycling Centre" },
    { id: 43, name: "Greenford Road Re-use and Recycling Centre" },
    { id: 44, name: "Acton Re-use and Recycling Centre" },
  ],
  "Golf Courses": [
    { id: 45, name: "Horsenden Hill Golf Course" },
    { id: 46, name: "Perivale Park Golf Course" },
    { id: 47, name: "Brent Valley Golf Course" },
  ],
};

const STATUS_OPTIONS = [
  { value: "open",    label: "Still open",        rubber: "OPEN",    color: "#2d5a2d", bg: "#e8f0e8", border: "#5a8a5a", strike: false },
  { value: "changed", label: "Changed / reduced", rubber: "CHANGED", color: "#7a6020", bg: "#f5f0dc", border: "#c0a040", strike: false },
  { value: "closed",  label: "Closed",             rubber: "CLOSED",  color: "#8a2020", bg: "#f5e8e8", border: "#c05050", strike: true  },
  { value: "sold",    label: "Sold / Redeveloped", rubber: "SOLD",    color: "#5a2060", bg: "#f0e8f5", border: "#9060b0", strike: true  },
];

const getStatus = (val) => STATUS_OPTIONS.find(s => s.value === val) || null;

const Stamp = ({ text, color }) => (
  <div style={{
    display: "inline-block", border: `3px solid ${color}`, borderRadius: "4px",
    padding: "2px 8px", color, fontSize: "11px",
    fontFamily: "'Courier New', Courier, monospace", fontWeight: "700",
    letterSpacing: "2px", textTransform: "uppercase", opacity: 0.85,
    transform: "rotate(-2deg)", whiteSpace: "nowrap", flexShrink: 0,
  }}>{text}</div>
);

function formatTimestamp(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function App() {
  const [statuses, setStatuses] = useState({});
  const [notes, setNotes] = useState({});
  const [editingNote, setEditingNote] = useState(null);
  const [noteInput, setNoteInput] = useState("");
  const [expandedItem, setExpandedItem] = useState(null);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    fetch("/api/audit-get")
      .then(r => r.json())
      .then(data => { setStatuses(data.statuses || {}); setNotes(data.notes || {}); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const persistUpdate = useCallback(async (id, status, note) => {
    setSaving(prev => ({ ...prev, [id]: true }));
    setSaveError(null);
    try {
      const payload = { id: String(id) };
      if (status !== undefined) payload.status = status;
      if (note !== undefined) payload.note = note;
      const res = await fetch("/api/audit-update", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.ok) { setStatuses(data.data.statuses || {}); setNotes(data.data.notes || {}); }
    } catch { setSaveError("Could not save — please try again."); }
    finally { setSaving(prev => ({ ...prev, [id]: false })); }
  }, []);

  const setStatus = (id, value) => persistUpdate(id, value, undefined);
  const saveNote = (id) => { persistUpdate(id, undefined, noteInput); setEditingNote(null); setNoteInput(""); };
  const startNote = (id) => { setNoteInput(notes[id]?.text || ""); setEditingNote(id); };

  const totalItems = Object.values(SERVICES).flat().length;
  const totalKnown = Object.values(statuses).filter(Boolean).length;
  const counts = STATUS_OPTIONS.reduce((acc, s) => { acc[s.value] = Object.values(statuses).filter(v => v === s.value).length; return acc; }, {});

  const filteredServices = Object.entries(SERVICES).reduce((acc, [section, items]) => {
    const filtered = filter === "all" ? items : items.filter(item => statuses[item.id] === filter);
    if (filtered.length > 0) acc[section] = filtered;
    return acc;
  }, {});

  if (loading) return (
    <div style={{ minHeight: "100vh", background: "#e8e4dc", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Courier New', monospace", color: "#4a6741", fontSize: "14px", letterSpacing: "2px" }}>
      LOADING AUDIT DATA…
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#e8e4dc", backgroundImage: "radial-gradient(ellipse at 20% 50%, rgba(180,170,150,0.3) 0%, transparent 60%)", color: "#2a2a2a", fontFamily: "'Courier New', Courier, monospace" }}>

      {/* Header */}
      <div style={{ background: "linear-gradient(180deg, #4a6741 0%, #3d5535 100%)", borderBottom: "6px solid #2d3d28", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)", pointerEvents: "none" }} />
        <div style={{ background: "#2d3d28", padding: "10px 24px", display: "flex", alignItems: "center", gap: "12px", borderBottom: "2px solid #1a2416", flexWrap: "wrap" }}>
          <div style={{ width: 28, height: 28, border: "2px solid #8aaa80", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", color: "#8aaa80", flexShrink: 0 }}>⚑</div>
          <div style={{ color: "#8aaa80", fontSize: "11px", letterSpacing: "2px", textTransform: "uppercase" }}>London Borough of Ealing — Community Audit</div>
          <div style={{ marginLeft: "auto", color: "#5a7a55", fontSize: "11px", whiteSpace: "nowrap" }}>REF: ID/488 &nbsp;|&nbsp; ISSUED: JAN 2010</div>
        </div>
        <div style={{ padding: "32px 28px 28px", position: "relative" }}>
          <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#8aaa80", textTransform: "uppercase", marginBottom: "8px" }}>Welcome Guide for New Residents — Public Audit</div>
          <h1 style={{ fontFamily: "'Courier New', Courier, monospace", fontSize: "clamp(22px, 4vw, 36px)", fontWeight: "700", color: "#e8f0e0", margin: "0 0 4px 0", lineHeight: 1.2 }}>WHAT'S STILL THERE?</h1>
          <div style={{ fontSize: "15px", color: "#a0c090", marginTop: "12px", maxWidth: "520px", lineHeight: 1.7 }}>
            In 2010, Ealing Council listed 47 facilities in their welcome guide.
            The guide is still on their website — unchanged. Help us crowdsource
            what survived sixteen years of Ealing Labour-managed austerity.
          </div>
          <div style={{ marginTop: "24px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {[
              { label: "Total listed", value: totalItems, color: "#a0c090" },
              { label: "Verified", value: totalKnown, color: "#c8e0b8" },
              ...STATUS_OPTIONS.filter(s => counts[s.value] > 0).map(s => ({
                label: s.label, value: counts[s.value],
                color: s.value === "open" ? "#90d080" : s.value === "changed" ? "#d0c080" : "#e08080",
              }))
            ].map(stat => (
              <div key={stat.label} style={{ background: "rgba(0,0,0,0.2)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "3px", padding: "8px 14px" }}>
                <div style={{ fontSize: "20px", fontWeight: "700", color: stat.color, lineHeight: 1 }}>{stat.value}</div>
                <div style={{ fontSize: "9px", color: "#6a8a60", textTransform: "uppercase", letterSpacing: "1px", marginTop: "3px" }}>{stat.label}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: "20px", maxWidth: "400px" }}>
            <div style={{ height: "6px", background: "rgba(0,0,0,0.3)", borderRadius: "3px", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(totalKnown / totalItems) * 100}%`, background: "linear-gradient(90deg, #5a8a5a, #c0a040)", borderRadius: "3px", transition: "width 0.5s ease" }} />
            </div>
            <div style={{ fontSize: "9px", color: "#6a8a60", marginTop: "4px", letterSpacing: "1px" }}>{Math.round((totalKnown / totalItems) * 100)}% VERIFIED BY READERS</div>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div style={{ background: "#ddd8cc", borderBottom: "2px solid #b8b0a0", padding: "10px 24px", display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: "9px", letterSpacing: "2px", color: "#7a7060", textTransform: "uppercase", marginRight: "6px" }}>Filter:</span>
        {[{ value: "all", label: "Show all", color: "#4a6741" }, ...STATUS_OPTIONS].map(opt => (
          <button key={opt.value} onClick={() => setFilter(opt.value)} style={{
            padding: "4px 12px", border: filter === opt.value ? `2px solid ${opt.color}` : "2px solid #b8b0a0",
            background: filter === opt.value ? opt.color : "#e8e4dc",
            color: filter === opt.value ? "#fff" : "#5a5040",
            fontSize: "11px", cursor: "pointer", fontFamily: "'Courier New', Courier, monospace",
            borderRadius: "2px", fontWeight: filter === opt.value ? "700" : "400", transition: "all 0.15s",
          }}>{opt.label}</button>
        ))}
      </div>

      {saveError && (
        <div style={{ background: "#f5e8e8", borderBottom: "1px solid #c05050", padding: "8px 24px", fontSize: "12px", color: "#8a2020", textAlign: "center" }}>⚠ {saveError}</div>
      )}

      {/* Items */}
      <div style={{ maxWidth: 780, margin: "0 auto", padding: "28px 20px 60px" }}>
        {Object.keys(filteredServices).length === 0 ? (
          <div style={{ textAlign: "center", color: "#8a8070", padding: "60px 0", fontSize: "14px", fontStyle: "italic", borderTop: "1px dashed #b8b0a0" }}>No entries match this filter yet.</div>
        ) : Object.entries(filteredServices).map(([section, items]) => (
          <div key={section} style={{ marginBottom: "36px" }}>
            <div style={{ background: "#4a6741", color: "#e8f0e0", padding: "6px 14px", fontSize: "12px", letterSpacing: "2px", textTransform: "uppercase", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>{section}</span>
              <span style={{ color: "#8aaa80" }}>{items.length} entries</span>
            </div>
            <div style={{ border: "1px solid #b8b0a0", borderTop: "none", background: "#f0ece4" }}>
              {items.map((item, idx) => {
                const statusVal = statuses[item.id] || null;
                const status = getStatus(statusVal);
                const isExpanded = expandedItem === item.id;
                const noteData = notes[item.id];
                const isSaving = saving[item.id];

                return (
                  <div key={item.id} style={{ borderBottom: idx === items.length - 1 ? "none" : "1px solid #d8d0c4", background: status ? status.bg : (idx % 2 === 0 ? "#f0ece4" : "#ece8e0"), transition: "background 0.3s" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "9px 14px", cursor: "pointer" }} onClick={() => setExpandedItem(isExpanded ? null : item.id)}>
                      <div style={{ width: 26, height: 26, border: `1px solid ${status ? status.border : "#b8b0a0"}`, borderRadius: "2px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "700", color: status ? status.color : "#8a8070", background: status ? `${status.border}22` : "#e8e4dc", flexShrink: 0 }}>{item.id}</div>
                      <div style={{ flex: 1, fontSize: "16px", color: status ? status.color : "#3a3530", textDecoration: status?.strike ? "line-through" : "none", textDecorationColor: status?.color, textDecorationThickness: "2px", opacity: status?.strike ? 0.72 : 1, transition: "all 0.2s" }}>{item.name}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                        {isSaving && <span style={{ fontSize: "9px", color: "#7a7060", letterSpacing: "1px" }}>SAVING…</span>}
                        {noteData && !isSaving && <div style={{ fontSize: "9px", color: "#7a6020", background: "#f5f0dc", border: "1px solid #c0a040", padding: "1px 5px", borderRadius: "2px", letterSpacing: "1px", textTransform: "uppercase" }}>NOTE</div>}
                        {status ? <Stamp text={status.rubber} color={status.color} /> : <div style={{ fontSize: "10px", color: "#aaa090", fontStyle: "italic" }}>unverified</div>}
                        <div style={{ fontSize: "10px", color: "#8a8070" }}>{isExpanded ? "▲" : "▼"}</div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div style={{ borderTop: "1px dashed #c8c0b4", padding: "16px 14px 16px 52px", background: "#e8e4dc" }}>
                        <div style={{ marginBottom: "16px" }}>
                          <div style={{ fontSize: "11px", letterSpacing: "2px", textTransform: "uppercase", color: "#8a8070", marginBottom: "8px" }}>Mark status:</div>
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {STATUS_OPTIONS.map(s => (
                              <button key={s.value} onClick={() => setStatus(item.id, s.value)} style={{ padding: "6px 14px", border: statusVal === s.value ? `2px solid ${s.color}` : "1px solid #c0b8a8", background: statusVal === s.value ? s.bg : "#f0ece4", color: statusVal === s.value ? s.color : "#6a6050", fontSize: "13px", cursor: "pointer", fontFamily: "'Courier New', Courier, monospace", fontWeight: statusVal === s.value ? "700" : "400", borderRadius: "2px", transition: "all 0.15s" }}>{s.label}</button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: "11px", letterSpacing: "2px", textTransform: "uppercase", color: "#8a8070", marginBottom: "8px" }}>
                            What do you know?
                            {noteData && <span style={{ color: "#2d5a2d", marginLeft: "8px", textTransform: "none", letterSpacing: 0, fontSize: "13px" }}>✓ note recorded {formatTimestamp(noteData.timestamp)}</span>}
                          </div>
                          {editingNote === item.id ? (
                            <div>
                              <textarea value={noteInput} onChange={e => setNoteInput(e.target.value)} placeholder="e.g. Closed 2018, demolished for housing. Pool filled in. No replacement provided." rows={3} autoFocus
                                style={{ width: "100%", background: "#faf8f4", border: "1px solid #b8b0a0", borderRadius: "2px", color: "#2a2520", padding: "10px", fontSize: "15px", fontFamily: "'Courier New', Courier, monospace", resize: "vertical", outline: "none", boxSizing: "border-box", lineHeight: 1.6 }} />
                              <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                                <button onClick={() => saveNote(item.id)} style={{ padding: "8px 18px", background: "#4a6741", border: "none", borderRadius: "2px", color: "#e8f0e0", fontSize: "13px", cursor: "pointer", fontFamily: "'Courier New', Courier, monospace", letterSpacing: "1px" }}>SAVE NOTE</button>
                                <button onClick={() => setEditingNote(null)} style={{ padding: "8px 14px", background: "transparent", border: "1px solid #b8b0a0", borderRadius: "2px", color: "#8a8070", fontSize: "13px", cursor: "pointer", fontFamily: "'Courier New', Courier, monospace" }}>CANCEL</button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              {noteData && <div style={{ background: "#faf8f4", border: "1px solid #c0b8a8", borderLeft: "3px solid #7a6020", padding: "10px 12px", fontSize: "15px", color: "#4a4030", marginBottom: "8px", lineHeight: 1.7, fontStyle: "italic", fontFamily: "'Courier New', Courier, monospace" }}>{noteData.text}</div>}
                              <button onClick={() => startNote(item.id)} style={{ padding: "6px 14px", background: "transparent", border: "1px dashed #b8b0a0", borderRadius: "2px", color: "#7a7060", fontSize: "13px", cursor: "pointer", fontFamily: "'Courier New', Courier, monospace", letterSpacing: "0.5px" }}>{noteData ? "EDIT NOTE" : "+ ADD NOTE"}</button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div style={{ marginTop: "40px", padding: "16px", borderTop: "2px solid #b8b0a0", borderBottom: "2px solid #b8b0a0", background: "#e8e4dc", fontSize: "13px", color: "#7a7060", lineHeight: 1.8 }}>
          <span style={{ fontWeight: "700", color: "#4a4030" }}>NOTE: </span>
          All 47 entries are taken directly from Ealing Council's 2010 Welcome Guide for New Residents (ref. ID/488), which remains live and unmodified on the council website as of 1 May 2026. Reader contributions are saved and shared with all visitors. Part of the <em>Back to the Future</em> investigation on{" "}
          <a href="https://southallstories.uk" style={{ color: "#4a6741" }}>southallstories.uk</a>.
        </div>
        <div style={{ marginTop: "12px", textAlign: "center", fontSize: "9px", color: "#aaa090", letterSpacing: "2px", textTransform: "uppercase" }}>
          London Borough of Ealing · Welcome to Ealing Guide · Page 26 · © 2010
        </div>
      </div>
    </div>
  );
}
