import { useState, useEffect } from "react";
import { Loader2, Bell, X, Send, Share2, Music, MapPin, ImageIcon, ChevronRight } from "lucide-react";
import {
  useGetCommunityPosts,
  useCreateCommunityPost,
  useReactToCommunityPost,
  getGetCommunityPostsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// ── Dimension config ──────────────────────────────────────────────────────────
const DIM: Record<string, { color: string; bg: string; emoji: string; label: string }> = {
  social:        { color: "#059669", bg: "#ecfdf5", emoji: "🤝", label: "Social" },
  financial:     { color: "#D97706", bg: "#fffbeb", emoji: "💰", label: "Financial" },
  belonging:     { color: "#0891B2", bg: "#ecfeff", emoji: "🫂", label: "Belonging" },
  purpose:       { color: "#7C3AED", bg: "#f5f3ff", emoji: "🎯", label: "Purpose" },
  physical:      { color: "#DB2777", bg: "#fdf2f8", emoji: "💪", label: "Physical" },
  emotional:     { color: "#C0392B", bg: "#fef2f2", emoji: "💛", label: "Emotional" },
  environmental: { color: "#65A30D", bg: "#f7fee7", emoji: "🌍", label: "Environmental" },
  academic:      { color: "#2563EB", bg: "#eff6ff", emoji: "📚", label: "Academic" },
};

const VIBES = [
  { emoji: "😊", label: "Good" },
  { emoji: "😔", label: "Stressed" },
  { emoji: "😤", label: "Motivated" },
  { emoji: "😴", label: "Tired" },
  { emoji: "🔥", label: "Excited" },
  { emoji: "😌", label: "Peaceful" },
  { emoji: "😰", label: "Overwhelmed" },
  { emoji: "🤩", label: "Inspired" },
];

const SLAP_REACTIONS = [
  { emoji: "🔥", label: "Fire" },
  { emoji: "💧", label: "Felt this" },
  { emoji: "✨", label: "Spark" },
];

const TRENDING_TAGS = [
  { tag: "#MidtermSeason", bg: "#fef2f2", color: "#C0392B" },
  { tag: "#GymLife",        bg: "#f5f3ff", color: "#7C3AED" },
  { tag: "#MentalHealth",   bg: "#eff6ff", color: "#2563EB" },
  { tag: "#StudyVibes",     bg: "#fffbeb", color: "#D97706" },
  { tag: "#SaintsPride",    bg: "#fdf2f8", color: "#DB2777" },
  { tag: "#WellnessWins",   bg: "#ecfdf5", color: "#059669" },
  { tag: "#CampusLife",     bg: "#ecfeff", color: "#0891B2" },
];

const VIBE_CHECKS = [
  { name: "Maya C.",   initials: "MC", dim: "physical",     emoji: "🔥" },
  { name: "Jordan L.", initials: "JL", dim: "emotional",    emoji: "😔" },
  { name: "Alex R.",   initials: "AR", dim: "belonging",    emoji: "😌" },
  { name: "Sam P.",    initials: "SP", dim: "purpose",      emoji: "🤩" },
  { name: "Riley T.",  initials: "RT", dim: "social",       emoji: "😊" },
];

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

// ── Story Overlay ─────────────────────────────────────────────────────────────
function StoryOverlay({ check, onClose }: { check: typeof VIBE_CHECKS[0]; onClose: () => void }) {
  const dim = DIM[check.dim];
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 9000,
        background: `linear-gradient(160deg, ${dim.color}f0 0%, ${dim.color}b0 100%)`,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        padding: 32, backdropFilter: "blur(20px)",
      }}
    >
      {/* Progress bar */}
      <div style={{ position: "absolute", top: 16, left: 16, right: 16, height: 3, background: "rgba(255,255,255,0.3)", borderRadius: 99 }}>
        <div style={{ width: "60%", height: "100%", background: "#fff", borderRadius: 99 }} />
      </div>
      <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginBottom: 32, marginTop: 24 }}>tap anywhere to close</p>
      <div style={{
        width: 84, height: 84, borderRadius: "50%",
        background: "rgba(255,255,255,0.25)",
        border: "3px solid rgba(255,255,255,0.8)",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 28, fontWeight: 800, color: "#fff",
        marginBottom: 16,
      }}>
        {check.initials}
      </div>
      <p style={{ color: "#fff", fontSize: 20, fontWeight: 700, margin: "0 0 4px" }}>{check.name}</p>
      <div style={{
        background: "rgba(255,255,255,0.2)", borderRadius: 999,
        padding: "5px 16px", fontSize: 13, color: "#fff",
        fontWeight: 500, marginBottom: 40,
      }}>
        {dim.emoji} {dim.label}
      </div>
      <div style={{
        background: "rgba(255,255,255,0.15)", borderRadius: 20,
        padding: "24px 32px", textAlign: "center",
        border: "1px solid rgba(255,255,255,0.25)",
      }}>
        <span style={{ fontSize: 48 }}>{check.emoji}</span>
        <p style={{ color: "#fff", fontSize: 18, fontWeight: 700, margin: "12px 0 0" }}>
          Sharing their wellness journey
        </p>
      </div>
    </div>
  );
}

// ── Post Composer ─────────────────────────────────────────────────────────────
function PostComposer({ onClose, onPosted }: { onClose: () => void; onPosted: () => void }) {
  const [text, setText] = useState("");
  const [vibe, setVibe] = useState("");
  const [dim, setDim] = useState("");
  const [showMusic, setShowMusic] = useState(false);
  const [nowPlaying, setNowPlaying] = useState("");
  const createMutation = useCreateCommunityPost();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const charsLeft = 280 - text.length;
  const canPost = text.trim().length > 0;

  const handlePost = () => {
    if (!canPost) return;
    createMutation.mutate({
      data: { content: text.trim(), postType: vibe || "discussion", dimension: dim || undefined },
    }, {
      onSuccess: () => {
        toast({ title: "Your vibe is live! 🎉" });
        queryClient.invalidateQueries({ queryKey: getGetCommunityPostsQueryKey() });
        onPosted();
        onClose();
      },
      onError: () => toast({ title: "Failed to post", variant: "destructive" }),
    });
  };

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 900 }} />
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0, height: "85vh",
        background: "var(--app-card)", borderRadius: "24px 24px 0 0",
        zIndex: 901, display: "flex", flexDirection: "column",
        animation: "slideUp 0.28s cubic-bezier(0.32,0.72,0,1)",
        boxShadow: "0 -4px 60px rgba(0,0,0,0.15)",
      }}>
        {/* Drag handle */}
        <div style={{ display: "flex", justifyContent: "center", paddingTop: 12, paddingBottom: 4 }}>
          <div style={{ width: 36, height: 4, borderRadius: 99, background: "var(--app-border)" }} />
        </div>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 20px 14px", borderBottom: "1px solid var(--app-border)" }}>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-text3)", fontSize: 14, fontWeight: 600 }}>
            Cancel
          </button>
          <p style={{ fontSize: 15, fontWeight: 700, color: "var(--app-text)", margin: 0 }}>New Vibe</p>
          <button
            onClick={handlePost}
            disabled={!canPost || createMutation.isPending}
            style={{
              background: canPost ? "#C0392B" : "var(--app-border)",
              color: canPost ? "#fff" : "var(--app-text3)",
              border: "none", borderRadius: 999, padding: "8px 20px",
              fontSize: 14, fontWeight: 700, cursor: canPost ? "pointer" : "default",
              display: "flex", alignItems: "center", gap: 6, transition: "background 0.15s",
            }}
          >
            {createMutation.isPending && <Loader2 size={13} className="animate-spin" />}
            Post
          </button>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px 0" }}>
          {/* Avatar + textarea row */}
          <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
            <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#C0392B", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 16, flexShrink: 0 }}>
              Y
            </div>
            <div style={{ flex: 1 }}>
              <textarea
                value={text}
                onChange={e => setText(e.target.value.slice(0, 280))}
                placeholder="What's on your mind? How are you really doing?"
                rows={5}
                style={{
                  width: "100%", border: "none", outline: "none", resize: "none",
                  background: "transparent", fontSize: 16, color: "var(--app-text)",
                  lineHeight: 1.65, fontFamily: "inherit",
                }}
                autoFocus
              />
              <div style={{ textAlign: "right", fontSize: 12, color: charsLeft < 20 ? "#C0392B" : "var(--app-text3)" }}>
                {text.length} / 280
              </div>
            </div>
          </div>

          {/* Vibe row */}
          <div style={{ marginBottom: 18 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: "var(--app-text3)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
              Your vibe right now
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {VIBES.map(v => {
                const sel = vibe === v.label;
                return (
                  <button
                    key={v.label}
                    onClick={() => setVibe(sel ? "" : v.label)}
                    style={{
                      border: `1.5px solid ${sel ? "#C0392B" : "var(--app-border)"}`,
                      background: sel ? "#fef2f2" : "var(--app-card)",
                      color: sel ? "#C0392B" : "var(--app-text2)",
                      borderRadius: 999, padding: "7px 14px", fontSize: 13,
                      cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                      fontWeight: sel ? 700 : 500, transition: "all 0.15s",
                    }}
                  >
                    {v.emoji} {v.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dimension row */}
          <div style={{ marginBottom: 18 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: "var(--app-text3)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
              Wellness dimension
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {Object.entries(DIM).map(([key, d]) => {
                const sel = dim === key;
                return (
                  <button
                    key={key}
                    onClick={() => setDim(sel ? "" : key)}
                    style={{
                      border: `1.5px solid ${sel ? d.color : "var(--app-border)"}`,
                      background: sel ? d.bg : "var(--app-card)",
                      color: sel ? d.color : "var(--app-text2)",
                      borderRadius: 999, padding: "7px 14px", fontSize: 13,
                      cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                      fontWeight: sel ? 700 : 500, transition: "all 0.15s",
                    }}
                  >
                    {d.emoji} {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Now playing */}
          {showMusic && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, background: "var(--app-surface)", borderRadius: 12, padding: "10px 14px" }}>
              <Music size={15} style={{ color: "var(--app-text3)", flexShrink: 0 }} />
              <input
                value={nowPlaying}
                onChange={e => setNowPlaying(e.target.value)}
                placeholder="What are you listening to?"
                style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: 14, color: "var(--app-text)" }}
              />
            </div>
          )}
        </div>

        {/* Bottom toolbar */}
        <div style={{ display: "flex", gap: 4, padding: "12px 20px 32px", borderTop: "1px solid var(--app-border)" }}>
          {[
            { icon: <ImageIcon size={17} />, label: "Photo" },
            { icon: <MapPin size={17} />, label: "Location" },
          ].map(({ icon, label }) => (
            <button key={label} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-text3)", display: "flex", alignItems: "center", gap: 5, fontSize: 13, padding: "4px 8px" }}>
              {icon} {label}
            </button>
          ))}
          <button
            onClick={() => setShowMusic(p => !p)}
            style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 5, fontSize: 13, padding: "4px 8px", color: showMusic ? "#C0392B" : "var(--app-text3)" }}
          >
            <Music size={17} /> Now Playing
          </button>
        </div>
      </div>
      <style>{`@keyframes slideUp { from { transform: translateY(100%) } to { transform: translateY(0) } }`}</style>
    </>
  );
}

// ── Comments Sheet ────────────────────────────────────────────────────────────
interface Comment { id: number; user: string; text: string; time: string; }
function CommentsSheet({ onClose }: { onClose: () => void }) {
  const [comments, setComments] = useState<Comment[]>([
    { id: 1, user: "Maya C.",    text: "Same!! 💪 keep going!", time: "2m" },
    { id: 2, user: "Jordan L.", text: "I really feel this one",  time: "5m" },
    { id: 3, user: "Alex R.",   text: "You're not alone 🤝",      time: "8m" },
  ]);
  const [reply, setReply] = useState("");

  const send = () => {
    if (!reply.trim()) return;
    setComments(p => [...p, { id: Date.now(), user: "You", text: reply.trim(), time: "now" }]);
    setReply("");
  };

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 900 }} />
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0, height: "72vh",
        background: "var(--app-card)", borderRadius: "24px 24px 0 0",
        zIndex: 901, display: "flex", flexDirection: "column",
        animation: "slideUp 0.25s cubic-bezier(0.32,0.72,0,1)",
        boxShadow: "0 -4px 60px rgba(0,0,0,0.15)",
      }}>
        <div style={{ display: "flex", justifyContent: "center", paddingTop: 12, paddingBottom: 4 }}>
          <div style={{ width: 36, height: 4, borderRadius: 99, background: "var(--app-border)" }} />
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 20px 14px", borderBottom: "1px solid var(--app-border)" }}>
          <p style={{ fontSize: 16, fontWeight: 700, color: "var(--app-text)", margin: 0 }}>Comments</p>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-text3)" }}><X size={18} /></button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
          {comments.map(c => (
            <div key={c.id} style={{ display: "flex", gap: 12, marginBottom: 20 }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#C0392B", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, flexShrink: 0 }}>
                {c.user[0]}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--app-text)" }}>{c.user}</span>
                  <span style={{ fontSize: 11, color: "var(--app-text3)" }}>{c.time}</span>
                </div>
                <p style={{ fontSize: 14, color: "var(--app-text2)", margin: "3px 0 0", lineHeight: 1.5 }}>{c.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div style={{ padding: "10px 16px 32px", borderTop: "1px solid var(--app-border)", display: "flex", gap: 10, alignItems: "center" }}>
          <input
            value={reply}
            onChange={e => setReply(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
            placeholder="Add a reply..."
            style={{ flex: 1, border: "1px solid var(--app-border)", borderRadius: 999, padding: "10px 16px", fontSize: 14, background: "var(--app-surface)", color: "var(--app-text)", outline: "none" }}
          />
          <button
            onClick={send}
            style={{ width: 40, height: 40, borderRadius: "50%", background: "#C0392B", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
          >
            <Send size={15} color="#fff" />
          </button>
        </div>
      </div>
      <style>{`@keyframes slideUp { from { transform: translateY(100%) } to { transform: translateY(0) } }`}</style>
    </>
  );
}

// ── Vibe Post Card ────────────────────────────────────────────────────────────
interface VibePost {
  id: number;
  userName: string;
  userAvatarUrl: string | null;
  userSchool: string;
  content: string;
  postType: string;
  dimension: string | null;
  reactions: { emoji: string; count: number }[];
  totalVibes: number;
  hasReacted: boolean;
  createdAt: string;
}

function VibePostCard({ post, onComments }: { post: VibePost; onComments: () => void }) {
  const queryClient = useQueryClient();
  const reactMutation = useReactToCommunityPost();
  const [localReactions, setLocalReactions] = useState<Record<string, number>>({});
  const [poppedEmoji, setPoppedEmoji] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const dim = post.dimension ? DIM[post.dimension.toLowerCase()] : null;
  const vibe = VIBES.find(v => v.label.toLowerCase() === post.postType?.toLowerCase());

  const getCount = (emoji: string) =>
    (post.reactions.find(r => r.emoji === emoji)?.count ?? 0) + (localReactions[emoji] ?? 0);

  const handleReact = (emoji: string) => {
    setLocalReactions(p => ({ ...p, [emoji]: (p[emoji] ?? 0) + 1 }));
    setPoppedEmoji(emoji);
    setTimeout(() => setPoppedEmoji(null), 500);
    reactMutation.mutate({ id: post.id, data: { emoji } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCommunityPostsQueryKey() }),
    });
  };

  const isLong = post.content.length > 220;
  const displayContent = isLong && !expanded ? post.content.slice(0, 220) + "…" : post.content;
  const initial = post.userName.charAt(0).toUpperCase();

  return (
    <div style={{
      background: "var(--app-card)",
      borderRadius: 16,
      marginBottom: 12,
      border: "1px solid var(--app-border)",
      boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.04)",
      overflow: "hidden",
    }}>
      <div style={{ padding: "16px 16px 12px" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 11, marginBottom: 12 }}>
          {/* Avatar */}
          <div style={{ position: "relative", flexShrink: 0 }}>
            <div style={{
              width: 44, height: 44, borderRadius: "50%",
              background: dim ? dim.bg : "#fef2f2",
              border: `2px solid ${dim ? dim.color : "#C0392B"}22`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 17, fontWeight: 800,
              color: dim ? dim.color : "#C0392B",
              overflow: "hidden",
            }}>
              {post.userAvatarUrl
                ? <img src={post.userAvatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : initial
              }
            </div>
            {/* Vibe emoji badge */}
            {vibe && (
              <div style={{
                position: "absolute", bottom: -2, right: -4,
                fontSize: 14, lineHeight: 1,
                background: "var(--app-card)",
                borderRadius: "50%", padding: 2,
                border: "1px solid var(--app-border)",
              }}>
                {vibe.emoji}
              </div>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "var(--app-text)" }}>
                {post.userName}
              </span>
              <span style={{ fontSize: 12, color: "var(--app-text3)" }}>{timeAgo(post.createdAt)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2, flexWrap: "wrap" }}>
              {post.userSchool && (
                <span style={{ fontSize: 12, color: "var(--app-text3)" }}>{post.userSchool}</span>
              )}
              {dim && (
                <span style={{
                  display: "inline-flex", alignItems: "center", gap: 4,
                  background: dim.bg, color: dim.color,
                  fontSize: 11, fontWeight: 600,
                  padding: "2px 8px", borderRadius: 999,
                }}>
                  {dim.emoji} {dim.label}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <p style={{ fontSize: 15, color: "var(--app-text)", lineHeight: 1.7, margin: 0 }}>
          {displayContent}
          {isLong && !expanded && (
            <button
              onClick={() => setExpanded(true)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#C0392B", fontSize: 14, fontWeight: 600, padding: "0 0 0 4px" }}
            >
              more
            </button>
          )}
        </p>
        {isLong && expanded && (
          <button
            onClick={() => setExpanded(false)}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-text3)", fontSize: 13, fontWeight: 500, padding: "4px 0 0", display: "block" }}
          >
            Show less
          </button>
        )}
      </div>

      {/* Reaction bar */}
      <div style={{
        display: "flex", alignItems: "center", gap: 6,
        padding: "10px 16px 14px",
        borderTop: "1px solid var(--app-border)",
      }}>
        {SLAP_REACTIONS.map(({ emoji, label }) => {
          const count = getCount(emoji);
          const popped = poppedEmoji === emoji;
          return (
            <button
              key={emoji}
              onClick={() => handleReact(emoji)}
              title={label}
              style={{
                display: "flex", alignItems: "center", gap: 5,
                background: popped ? "#fef2f2" : "var(--app-surface)",
                border: `1px solid ${popped ? "#C0392B33" : "var(--app-border)"}`,
                borderRadius: 999, padding: "6px 12px",
                cursor: "pointer", fontSize: 13, color: "var(--app-text2)",
                transform: popped ? "scale(1.22)" : "scale(1)",
                transition: "transform 0.18s cubic-bezier(0.34,1.56,0.64,1), background 0.15s",
                fontWeight: 600,
              }}
            >
              <span style={{ fontSize: 15 }}>{emoji}</span>
              {count > 0 && <span>{count}</span>}
            </button>
          );
        })}

        <button
          onClick={onComments}
          style={{
            display: "flex", alignItems: "center", gap: 5,
            background: "var(--app-surface)", border: "1px solid var(--app-border)",
            borderRadius: 999, padding: "6px 12px",
            cursor: "pointer", fontSize: 13, color: "var(--app-text2)", fontWeight: 600,
          }}
        >
          <span>💬</span>
          {post.totalVibes > 0 && <span>{post.totalVibes}</span>}
        </button>

        <button
          style={{
            marginLeft: "auto", background: "none", border: "none",
            cursor: "pointer", color: "var(--app-text3)", padding: 4,
          }}
          title="Share"
        >
          <Share2 size={15} />
        </button>
      </div>
    </div>
  );
}

// ── Main Community Page ───────────────────────────────────────────────────────
export default function Community() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"foryou" | "following" | "dimensions">("foryou");
  const [dimFilter, setDimFilter] = useState("all");
  const [composerOpen, setComposerOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [storyCheck, setStoryCheck] = useState<typeof VIBE_CHECKS[0] | null>(null);
  const [liveCount, setLiveCount] = useState(() => Math.floor(Math.random() * 28) + 18);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setLiveCount(Math.floor(Math.random() * 28) + 18), 30000);
    return () => clearInterval(t);
  }, []);

  const params = {
    sort: activeTab === "foryou" ? ("vibes" as const) : ("latest" as const),
    dimension: dimFilter !== "all" ? dimFilter : undefined,
  };
  const { data: posts, isLoading } = useGetCommunityPosts(params, {
    query: { queryKey: getGetCommunityPostsQueryKey(params) },
  });

  const filteredPosts = posts ?? [];

  const NOTIFS = [
    { emoji: "🔥", text: "Jordan reacted Fire to your post", unread: true },
    { emoji: "💧", text: "Alex felt your post about midterms", unread: true },
    { emoji: "✨", text: "3 people sparked your wellness post", unread: false },
    { emoji: "👥", text: "Maya started following you", unread: false },
    { emoji: "🌀", text: "New posts in Physical dimension", unread: false },
  ];

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>

      {/* ── Header Card ──────────────────────────────────────────────── */}
      <div style={{
        background: "var(--app-card)",
        borderRadius: 16,
        marginBottom: 16,
        border: "1px solid var(--app-border)",
        overflow: "hidden",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}>
        {/* Top bar */}
        <div style={{
          background: "linear-gradient(135deg, #C0392B 0%, #96281B 100%)",
          padding: "18px 18px 16px",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <p style={{ fontSize: 22, fontWeight: 800, color: "#fff", margin: 0, letterSpacing: "-0.3px" }}>
                The Vibe 🎭
              </p>
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", margin: "3px 0 0" }}>
                What's happening at Maryville
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {/* Bell */}
              <div style={{ position: "relative" }}>
                <button
                  onClick={() => setNotifOpen(p => !p)}
                  style={{
                    background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.25)",
                    borderRadius: "50%", width: 38, height: 38, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  <Bell size={17} color="#fff" />
                </button>
                <div style={{
                  position: "absolute", top: -3, right: -3,
                  background: "#fff", color: "#C0392B",
                  fontSize: 9, fontWeight: 800, width: 17, height: 17,
                  borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                  border: "1.5px solid #C0392B",
                }}>
                  5
                </div>
              </div>
              {/* Post button */}
              <button
                data-testid="btn-community-post"
                onClick={() => setComposerOpen(true)}
                style={{
                  background: "#fff", color: "#C0392B", border: "none",
                  borderRadius: 999, padding: "9px 18px", fontSize: 14,
                  fontWeight: 700, cursor: "pointer",
                }}
              >
                + Post
              </button>
            </div>
          </div>
        </div>

        {/* Live pill */}
        <div style={{ padding: "10px 18px", display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ position: "relative", width: 8, height: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22C55E", position: "absolute" }} />
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22C55E", position: "absolute", animation: "livePulse 2s ease-out infinite", opacity: 0 }} />
          </div>
          <span style={{ fontSize: 13, color: "var(--app-text2)", fontWeight: 500 }}>
            <strong style={{ color: "var(--app-text)" }}>{liveCount}</strong> students vibing right now
          </span>
        </div>
      </div>

      {/* Notification dropdown */}
      {notifOpen && (
        <>
          <div onClick={() => setNotifOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 400 }} />
          <div style={{
            position: "fixed", right: 16, top: 140,
            background: "var(--app-card)", border: "1px solid var(--app-border)",
            borderRadius: 16, boxShadow: "0 8px 32px rgba(0,0,0,0.16)",
            zIndex: 500, width: 310, overflow: "hidden", maxWidth: "calc(100vw - 32px)",
          }}>
            <div style={{ padding: "12px 16px 8px", borderBottom: "1px solid var(--app-border)" }}>
              <p style={{ fontSize: 14, fontWeight: 700, color: "var(--app-text)", margin: 0 }}>Notifications</p>
            </div>
            {NOTIFS.map((n, i) => (
              <div
                key={i}
                onClick={() => setNotifOpen(false)}
                style={{
                  display: "flex", gap: 12, padding: "12px 16px", cursor: "pointer",
                  background: n.unread ? "rgba(192,57,43,0.04)" : "transparent",
                  borderBottom: i < NOTIFS.length - 1 ? "1px solid var(--app-border)" : "none",
                }}
              >
                <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--app-surface)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
                  {n.emoji}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, color: "var(--app-text)", margin: 0, lineHeight: 1.4 }}>{n.text}</p>
                  {n.unread && <span style={{ fontSize: 11, color: "#C0392B", fontWeight: 600 }}>New</span>}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Vibe Checks ──────────────────────────────────────────────── */}
      <div style={{
        background: "var(--app-card)", borderRadius: 16,
        border: "1px solid var(--app-border)", marginBottom: 16,
        padding: "14px 16px 16px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: "var(--app-text)", margin: 0 }}>Vibe Checks</p>
          <button style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-text3)", display: "flex", alignItems: "center", gap: 2, fontSize: 12 }}>
            See all <ChevronRight size={14} />
          </button>
        </div>
        <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 2, scrollbarWidth: "none" }}>
          {/* Your Vibe */}
          <button
            onClick={() => setComposerOpen(true)}
            style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0, padding: 0 }}
          >
            <div style={{
              width: 62, height: 62, borderRadius: "50%",
              border: "2px dashed #C0392B",
              display: "flex", alignItems: "center", justifyContent: "center",
              background: "#fef2f2",
            }}>
              <span style={{ fontSize: 24, color: "#C0392B", fontWeight: 700, lineHeight: 1 }}>+</span>
            </div>
            <span style={{ fontSize: 11, color: "var(--app-text3)", fontWeight: 600 }}>Add Vibe</span>
          </button>

          {VIBE_CHECKS.map(vc => {
            const d = DIM[vc.dim] ?? DIM.social;
            return (
              <button
                key={vc.name}
                onClick={() => setStoryCheck(vc)}
                style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0, padding: 0 }}
              >
                {/* Instagram-style ring: outer colored border → gap → inner circle */}
                <div style={{
                  width: 66, height: 66, borderRadius: "50%",
                  border: `2.5px solid ${d.color}`,
                  padding: 3,
                  background: "var(--app-card)",
                }}>
                  <div style={{
                    width: "100%", height: "100%", borderRadius: "50%",
                    background: d.bg,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 17, fontWeight: 800, color: d.color,
                    position: "relative",
                  }}>
                    {vc.initials}
                    {/* Small emoji badge */}
                    <div style={{
                      position: "absolute", bottom: -1, right: -1,
                      fontSize: 13, lineHeight: 1,
                      background: "var(--app-card)", borderRadius: "50%",
                      width: 20, height: 20,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      border: "1.5px solid var(--app-border)",
                    }}>
                      {vc.emoji}
                    </div>
                  </div>
                </div>
                <span style={{ fontSize: 11, color: "var(--app-text2)", fontWeight: 600, maxWidth: 66, textAlign: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {vc.name.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Trending ─────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: "var(--app-text)", margin: 0 }}>Trending on campus</p>
        </div>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", paddingBottom: 2 }}>
          {TRENDING_TAGS.map(({ tag, bg, color }) => (
            <button
              key={tag}
              style={{
                background: bg, color: color,
                border: "none",
                borderRadius: 10, padding: "8px 14px", fontSize: 13,
                fontWeight: 700, cursor: "pointer",
                whiteSpace: "nowrap", flexShrink: 0,
              }}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* ── Feed Tabs ─────────────────────────────────────────────────── */}
      <div style={{
        display: "flex",
        background: "var(--app-surface)",
        borderRadius: 12, padding: 4,
        marginBottom: 16,
        border: "1px solid var(--app-border)",
      }}>
        {[
          { id: "foryou",     label: "For You",    icon: "🔥" },
          { id: "following",  label: "Following",  icon: "👥" },
          { id: "dimensions", label: "Dimensions", icon: "🌀" },
        ].map(tab => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              style={{
                flex: 1, background: active ? "var(--app-card)" : "transparent",
                border: active ? "1px solid var(--app-border)" : "1px solid transparent",
                borderRadius: 9, padding: "9px 8px", fontSize: 13,
                fontWeight: active ? 700 : 500,
                color: active ? "var(--app-text)" : "var(--app-text3)",
                cursor: "pointer", transition: "all 0.15s",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                boxShadow: active ? "0 1px 4px rgba(0,0,0,0.06)" : "none",
              }}
            >
              {tab.icon} {tab.label}
            </button>
          );
        })}
      </div>

      {/* Dimension filter */}
      {activeTab === "dimensions" && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            <button
              onClick={() => setDimFilter("all")}
              style={{
                background: dimFilter === "all" ? "#C0392B" : "var(--app-card)",
                color: dimFilter === "all" ? "#fff" : "var(--app-text2)",
                border: `1.5px solid ${dimFilter === "all" ? "#C0392B" : "var(--app-border)"}`,
                borderRadius: 999, padding: "7px 16px", fontSize: 13,
                fontWeight: 600, cursor: "pointer", transition: "all 0.15s",
              }}
            >
              All
            </button>
            {Object.entries(DIM).map(([key, d]) => {
              const active = dimFilter === key;
              return (
                <button
                  key={key}
                  onClick={() => setDimFilter(active ? "all" : key)}
                  style={{
                    background: active ? d.bg : "var(--app-card)",
                    color: active ? d.color : "var(--app-text2)",
                    border: `1.5px solid ${active ? d.color : "var(--app-border)"}`,
                    borderRadius: 999, padding: "7px 14px", fontSize: 13,
                    fontWeight: active ? 700 : 500, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 6, transition: "all 0.15s",
                  }}
                >
                  {d.emoji} {d.label}
                </button>
              );
            })}
          </div>

          {dimFilter !== "all" && DIM[dimFilter] && (
            <div style={{
              borderRadius: 14, padding: "14px 16px",
              background: DIM[dimFilter].bg,
              border: `1px solid ${DIM[dimFilter].color}22`,
              display: "flex", alignItems: "center", gap: 12,
              marginBottom: 4,
            }}>
              <span style={{ fontSize: 26 }}>{DIM[dimFilter].emoji}</span>
              <div>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: DIM[dimFilter].color }}>
                  {DIM[dimFilter].label} Wellness
                </p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--app-text3)" }}>
                  {filteredPosts.length} post{filteredPosts.length !== 1 ? "s" : ""} today
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Feed ─────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "48px 24px", gap: 12 }}>
          <Loader2 className="animate-spin" size={28} style={{ color: "#C0392B" }} />
          <p style={{ fontSize: 14, color: "var(--app-text3)", margin: 0 }}>Loading the vibe...</p>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div style={{
          textAlign: "center", padding: "48px 24px",
          background: "var(--app-card)", borderRadius: 16,
          border: "1px solid var(--app-border)",
        }}>
          <p style={{ fontSize: 44, marginBottom: 12 }}>🎭</p>
          <p style={{ fontSize: 18, fontWeight: 700, color: "var(--app-text)", marginBottom: 6 }}>No vibes yet!</p>
          <p style={{ fontSize: 14, color: "var(--app-text3)", marginBottom: 24, maxWidth: 260, margin: "0 auto 24px" }}>
            Be the first to share how you're doing at Maryville
          </p>
          <button
            onClick={() => setComposerOpen(true)}
            style={{
              background: "#C0392B", color: "#fff", border: "none",
              borderRadius: 999, padding: "12px 28px", fontSize: 14, fontWeight: 700, cursor: "pointer",
            }}
          >
            Post Your First Vibe
          </button>
        </div>
      ) : (
        filteredPosts.map(post => (
          <VibePostCard
            key={post.id}
            post={post}
            onComments={() => setCommentsOpen(true)}
          />
        ))
      )}

      {/* ── Overlays ─────────────────────────────────────────────────── */}
      {composerOpen && (
        <PostComposer
          onClose={() => setComposerOpen(false)}
          onPosted={() => queryClient.invalidateQueries({ queryKey: getGetCommunityPostsQueryKey() })}
        />
      )}
      {commentsOpen && <CommentsSheet onClose={() => setCommentsOpen(false)} />}
      {storyCheck && <StoryOverlay check={storyCheck} onClose={() => setStoryCheck(null)} />}

      {/* ── Animations ───────────────────────────────────────────────── */}
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
        @keyframes livePulse {
          0%   { transform: scale(1);   opacity: 0.6; }
          100% { transform: scale(2.8); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
