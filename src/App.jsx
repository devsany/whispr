import { useState, useEffect, useRef } from "react";
import {
  collection,
  addDoc,
  onSnapshot,
  updateDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "./firebase";

const IDENTITIES = [
  { name: "Ghost", emoji: "👻", color: "#7c3aed" },
  { name: "Shadow", emoji: "🌑", color: "#1d4ed8" },
  { name: "Phantom", emoji: "🎭", color: "#be185d" },
  { name: "Cipher", emoji: "🔐", color: "#0f766e" },
];

const MOODS = ["🌙 Venting", "💭 Random", "🔥 Spicy", "💚 Kind"];

const MAX_CHARS = 280;

function timeAgo(ts) {
  if (!ts) return "just now";
  const diff = Math.floor((Date.now() - ts.toMillis()) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [mood, setMood] = useState(MOODS[0]);
  const [identity, setIdentity] = useState(IDENTITIES[0]);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState("");
  const feedRef = useRef(null);

  useEffect(() => {
    const q = query(collection(db, "messages"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const sendMessage = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await addDoc(collection(db, "messages"), {
        text: text.trim(),
        mood,
        identity: {
          name: identity.name,
          emoji: identity.emoji,
          color: identity.color,
        },
        reactions: { "❤️": 0, "👀": 0, "🔥": 0 },
        createdAt: serverTimestamp(),
      });
      setText("");
      showToast("Sent into the void 👻");
    } catch (e) {
      showToast("Error sending message");
    }
    setSending(false);
  };

  const toggleReaction = async (msgId, emoji, currentReactions) => {
    const updated = { ...currentReactions };
    updated[emoji] = (updated[emoji] || 0) + 1;
    await updateDoc(doc(db, "messages", msgId), { reactions: updated });
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [messages]);

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}>👻</div>
          <span style={styles.logoText}>Whispr</span>
        </div>
        <div style={styles.stats}>
          <span>
            <span style={styles.statVal}>{messages.length}</span> messages
          </span>
        </div>
      </header>

      <div style={styles.content}>
        {/* LEFT PANEL */}
        <div style={styles.panelLeft}>
          <div>
            <p style={styles.sectionLabel}>compose</p>
            <div style={styles.composeBox}>
              <textarea
                style={styles.textarea}
                maxLength={MAX_CHARS}
                placeholder="Say anything... no one knows it's you."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <div style={styles.composeFooter}>
                <span
                  style={{
                    ...styles.charCount,
                    ...(MAX_CHARS - text.length < 40 ? styles.charWarn : {}),
                  }}
                >
                  {MAX_CHARS - text.length} left
                </span>
                <button
                  style={styles.sendBtn}
                  onClick={sendMessage}
                  disabled={!text.trim() || sending}
                >
                  {sending ? "Sending..." : "Send Anonymously"}
                </button>
              </div>
            </div>
          </div>

          <div>
            <p style={styles.sectionLabel}>mood</p>
            <div style={styles.moodRow}>
              {MOODS.map((m) => (
                <button
                  key={m}
                  style={{
                    ...styles.moodChip,
                    ...(mood === m ? styles.moodActive : {}),
                  }}
                  onClick={() => setMood(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p style={styles.sectionLabel}>identity mask</p>
            <div style={styles.optionsGrid}>
              {IDENTITIES.map((id) => (
                <div
                  key={id.name}
                  style={{
                    ...styles.optCard,
                    ...(identity.name === id.name ? styles.optSelected : {}),
                  }}
                  onClick={() => setIdentity(id)}
                >
                  <div style={styles.optEmoji}>{id.emoji}</div>
                  <div style={styles.optName}>{id.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div style={styles.panelRight} ref={feedRef}>
          <p style={styles.sectionLabel}>
            <span style={styles.liveDot} />
            live feed
          </p>
          {messages.length === 0 && (
            <div style={styles.emptyState}>
              <div style={{ fontSize: 36 }}>👻</div>
              <div>The void is listening…</div>
            </div>
          )}
          {messages.map((msg) => (
            <div
              key={msg.id}
              style={{
                ...styles.msgCard,
                accent: msg.identity?.color || "#7c3aed",
              }}
            >
           
              <div
                style={{
                  ...styles.accentBar,
                  background: msg.identity?.color || "#7c3aed",
                }}
              />
              <div style={styles.msgHeader}>
                <div style={styles.msgIdentity}>
                  <div
                    style={{
                      ...styles.identityBadge,
                      background: msg.identity?.color,
                    }}
                  >
                    {msg.identity?.emoji}
                  </div>
                  <span style={styles.identityName}>
                    {msg.identity?.name}_{msg.id.slice(-4)}
                  </span>
                </div>
                <span style={styles.msgTime}>{timeAgo(msg.createdAt)}</span>
              </div>
              <div style={styles.msgMood}>{msg.mood}</div>
              <p style={styles.msgText}>{msg.text}</p>
              <div style={styles.msgFooter}>
                <div style={styles.reactRow}>
                  {Object.entries(msg.reactions || {}).map(([emoji, count]) => (
                    <button
                      key={emoji}
                      style={styles.reactBtn}
                      onClick={() =>
                        toggleReaction(msg.id, emoji, msg.reactions)
                      }
                    >
                      {emoji} {count}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {toast && <div style={styles.toast}>{toast}</div>}
    </div>
  );
}

const styles = {
  app: {
    fontFamily: "'Syne', sans-serif",
    background: "#0a0a0f",
    color: "#e8e6f0",
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    padding: "1.25rem 1.5rem",
    borderBottom: "1px solid #1e1e2e",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    background: "#0d0d15",
  },
  logo: { display: "flex", alignItems: "center", gap: 10 },
  logoIcon: {
    width: 32,
    height: 32,
    background: "linear-gradient(135deg,#7c3aed,#db2777)",
    borderRadius: 8,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 15,
  },
  logoText: {
    fontSize: 20,
    fontWeight: 800,
    letterSpacing: -0.5,
    background: "linear-gradient(90deg,#a78bfa,#f472b6)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  stats: {
    fontSize: 12,
    color: "#6b6b8a",
    fontFamily: "'Space Mono', monospace",
  },
  statVal: { color: "#a78bfa", fontWeight: 700 },
  content: { display: "grid", gridTemplateColumns: "1fr 1fr", flex: 1 },
  panelLeft: {
    padding: "1.25rem 1.5rem",
    borderRight: "1px solid #1e1e2e",
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  },
  panelRight: {
    padding: "1.25rem 1.5rem",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
    overflowY: "auto",
    maxHeight: "calc(100vh - 72px)",
  },
  sectionLabel: {
    fontSize: 10,
    letterSpacing: 2,
    textTransform: "uppercase",
    color: "#4a4a6a",
    fontFamily: "'Space Mono', monospace",
    marginBottom: 6,
  },
  composeBox: {
    background: "#12121e",
    border: "1px solid #2a2a3e",
    borderRadius: 12,
    padding: "1rem",
  },
  textarea: {
    background: "transparent",
    border: "none",
    outline: "none",
    width: "100%",
    resize: "none",
    fontFamily: "'Syne', sans-serif",
    fontSize: 14,
    color: "#e8e6f0",
    lineHeight: 1.6,
    height: 100,
  },
  composeFooter: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 12,
    borderTop: "1px solid #1e1e2e",
  },
  charCount: {
    fontSize: 11,
    fontFamily: "'Space Mono', monospace",
    color: "#4a4a6a",
  },
  charWarn: { color: "#f472b6" },
  sendBtn: {
    background: "linear-gradient(135deg,#7c3aed,#db2777)",
    color: "white",
    border: "none",
    borderRadius: 8,
    padding: "7px 18px",
    fontFamily: "'Syne', sans-serif",
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  },
  moodRow: { display: "flex", gap: 8, flexWrap: "wrap" },
  moodChip: {
    background: "#12121e",
    border: "1px solid #2a2a3e",
    borderRadius: 999,
    padding: "4px 12px",
    fontSize: 12,
    cursor: "pointer",
    color: "#6b6b8a",
  },
  moodActive: {
    background: "#1a0f2e",
    borderColor: "#7c3aed",
    color: "#a78bfa",
  },
  optionsGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
  optCard: {
    background: "#12121e",
    border: "1px solid #2a2a3e",
    borderRadius: 10,
    padding: "0.75rem",
    cursor: "pointer",
  },
  optSelected: { border: "1px solid #7c3aed", background: "#1a0f2e" },
  optEmoji: { fontSize: 20, marginBottom: 4 },
  optName: { fontSize: 12, fontWeight: 600, color: "#c4b5fd" },
  liveDot: {
    display: "inline-block",
    width: 6,
    height: 6,
    background: "#7c3aed",
    borderRadius: "50%",
    marginRight: 6,
  },
  emptyState: {
    textAlign: "center",
    padding: "2rem",
    color: "#3a3a55",
    fontSize: 13,
  },
  msgCard: {
    background: "#12121e",
    border: "1px solid #1e1e2e",
    borderRadius: 12,
    padding: "1rem",
    position: "relative",
  
  },
  accentBar: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 3,
    height: "100%",
  },
  msgHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  msgIdentity: { display: "flex", alignItems: "center", gap: 8 },
  identityBadge: {
    width: 24,
    height: 24,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
  },
  identityName: {
    fontSize: 12,
    fontWeight: 600,
    color: "#6b6b8a",
    fontFamily: "'Space Mono', monospace",
  },
  msgTime: {
    fontSize: 10,
    color: "#3a3a55",
    fontFamily: "'Space Mono', monospace",
  },
  msgMood: {
    display: "inline-block",
    fontSize: 10,
    padding: "2px 8px",
    borderRadius: 999,
    background: "#1e1e2e",
    color: "#6b6b8a",
    marginBottom: 8,
  },
  msgText: { fontSize: 14, lineHeight: 1.6, color: "#c8c6d8" },
  msgFooter: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 12,
    borderTop: "1px solid #1a1a2e",
  },
  reactRow: { display: "flex", gap: 8 },
  reactBtn: {
    background: "#1a1a2e",
    border: "1px solid #2a2a3e",
    borderRadius: 999,
    padding: "3px 10px",
    fontSize: 12,
    cursor: "pointer",
    color: "#6b6b8a",
  },
  toast: {
    position: "fixed",
    bottom: 24,
    left: "50%",
    transform: "translateX(-50%)",
    background: "#7c3aed",
    color: "white",
    padding: "8px 24px",
    borderRadius: 999,
    fontSize: 13,
    fontWeight: 600,
    zIndex: 999,
  },
};
