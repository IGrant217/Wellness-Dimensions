import { useState, useEffect, useRef } from "react";
import { Loader2, Bell, X, Send, Share2, Music, MapPin, ImageIcon } from "lucide-react";
import {
  useGetCommunityPosts,
  useCreateCommunityPost,
  useReactToCommunityPost,
  getGetCommunityPostsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// ── Dimension config ──────────────────────────────────────────────────────────
const DIM: Record<string, { color: string; emoji: string; label: string }> = {
  physical:      { color: "#6B3080", emoji: "🟣", label: "Physical" },
  emotional:     { color: "#C0392B", emoji: "🔴", label: "Emotional" },
  social:        { color: "#27825A", emoji: "🟢", label: "Social" },
  intellectual:  { color: "#2C3E80", emoji: "🔵", label: "Intellectual" },
  spiritual:     { color: "#1A7A6E", emoji: "🌀", label: "Spiritual" },
  environmental: { color: "#8B0000", emoji: "🌿", label: "Environmental" },
  financial:     { color: "#D4820A", emoji: "💛", label: "Financial" },
  occupational:  { color: "#8E1A72", emoji: "🌸", label: "Occupational" },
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
  { emoji: "🔥", label: "Fire", meaning: "That's real" },
  { emoji: "💧", label: "Drop", meaning: "I feel this" },
  { emoji: "✨", label: "Spark", meaning: "You got this" },
];

const TRENDING = [
  "#MidtermSeason", "#GymLife", "#MentalHealthMatters",
  "#StudyVibes", "#SaintsPride", "#WellnessWins", "#CampusLife",
];

const VIBE_CHECKS = [
  { name: "Maya C.", initials: "MC", dim: "physical",      vibe: "🔥 Excited" },
  { name: "Jordan L.", initials: "JL", dim: "emotional",   vibe: "😔 Stressed" },
  { name: "Alex R.", initials: "AR", dim: "spiritual",     vibe: "😌 Peaceful" },
  { name: "Sam P.", initials: "SP", dim: "occupational",   vibe: "🤩 Inspired" },
  { name: "Riley T.", initials: "RT", dim: "social",       vibe: "😊 Good" },
];

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function hexToRgba(hex: string, alpha: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// ── Vibe Story Card (full-screen overlay) ─────────────────────────────────────
function StoryOverlay({ check, onClose }: { check: typeof VIBE_CHECKS[0]; onClose: () => void }) {
  const dim = DIM[check.dim];
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 9000,
        background: `linear-gradient(135deg, ${dim.color}ee, ${dim.color}99)`,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        padding: 32,
      }}
    >
      <p style={{ color: "#fff8", fontSize: 12, marginBottom: 24 }}>Tap anywhere to dismiss</p>
      <div style={{
        width: 72, height: 72, borderRadius: "50%",
        background: hexToRgba(dim.color, 0.6),
        border: "3px solid #fff",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 26, fontWeight: 700, color: "#fff",
        marginBottom: 20,
      }}>
        {check.initials}
      </div>
      <p style={{ color: "#fff", fontSize: 18, fontWeight: 700, marginBottom: 6 }}>{check.name}</p>
      <div style={{
        background: "rgba(255,255,255,0.2)", borderRadius: 999,
        padding: "4px 14px", fontSize: 12, color: "#fff", marginBottom: 32,
      }}>
        {dim.emoji} {dim.label}
      </div>
      <p style={{ fontSize: 36, marginBottom: 8 }}>{check.vibe.split(" ")[0]}</p>
      <p style={{ color: "#fff", fontSize: 22, fontWeight: 700, textAlign: "center" }}>
        {check.vibe}
      </p>
    </div>
  );
}

// ── Post Composer (bottom sheet) ──────────────────────────────────────────────
interface ComposerProps {
  onClose: () => void;
  onPosted: () => void;
}
function PostComposer({ onClose, onPosted }: ComposerProps) {
  const [text, setText] = useState("");
  const [vibe, setVibe] = useState("");
  const [dims, setDims] = useState<string[]>([]);
  const [nowPlaying, setNowPlaying] = useState("");
  const [showMusic, setShowMusic] = useState(false);
  const createMutation = useCreateCommunityPost();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const toggleDim = (d: string) =>
    setDims(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);

  const primaryDimColor = dims.length > 0 ? DIM[dims[0]]?.color : "#C0392B";
  const charsLeft = 280 - text.length;

  const handlePost = () => {
    if (!text.trim()) return;
    createMutation.mutate({
      data: {
        content: text.trim(),
        postType: vibe || "discussion",
        dimension: dims[0] ?? undefined,
      },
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
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 900 }} />
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0, height: "82vh",
        background: "var(--app-card)", borderRadius: "20px 20px 0 0",
        zIndex: 901, display: "flex", flexDirection: "column",
        animation: "slideUp 0.28s cubic-bezier(0.32,0.72,0,1)",
        boxShadow: "0 -8px 40px rgba(0,0,0,0.2)",
      }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 16px 12px", borderBottom: "1px solid var(--app-border)" }}>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-text3)", padding: 4 }}>
            <X size={20} />
          </button>
          <button
            onClick={handlePost}
            disabled={!text.trim() || createMutation.isPending}
            style={{
              background: text.trim() ? "#C0392B" : "#ccc",
              color: "#fff", border: "none", borderRadius: 999,
              padding: "8px 20px", fontSize: 14, fontWeight: 700, cursor: text.trim() ? "pointer" : "default",
              display: "flex", alignItems: "center", gap: 6,
            }}
          >
            {createMutation.isPending && <Loader2 size={14} className="animate-spin" />}
            Post to Vibe
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px 0" }}>
          {/* Text area */}
          <div style={{ position: "relative", marginBottom: 16 }}>
            <textarea
              value={text}
              onChange={e => setText(e.target.value.slice(0, 280))}
              placeholder="What's on your mind? How are you really doing?"
              rows={4}
              style={{
                width: "100%", border: "none", outline: "none", resize: "none",
                background: "transparent", fontSize: 16, color: "var(--app-text)",
                lineHeight: 1.6, fontFamily: "inherit",
              }}
            />
            <span style={{
              position: "absolute", bottom: 0, right: 0,
              fontSize: 12, color: charsLeft < 20 ? "#C0392B" : "var(--app-text3)",
            }}>
              {text.length}/280
            </span>
          </div>

          {/* Vibe selector */}
          <div style={{ background: "var(--app-surface)", borderRadius: 14, padding: "12px 14px", marginBottom: 12 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: "var(--app-text3)", marginBottom: 10 }}>🌡️ What's your vibe right now?</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {VIBES.map(v => {
                const selected = vibe === v.label;
                return (
                  <button
                    key={v.label}
                    onClick={() => setVibe(selected ? "" : v.label)}
                    style={{
                      background: selected ? (dims.length > 0 ? primaryDimColor : "#C0392B") : "var(--app-card)",
                      color: selected ? "#fff" : "var(--app-text)",
                      border: `1.5px solid ${selected ? "transparent" : "var(--app-border)"}`,
                      borderRadius: 999, padding: "6px 14px", fontSize: 13,
                      cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                      transition: "all 0.15s",
                    }}
                  >
                    {v.emoji} {v.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dimension selector */}
          <div style={{ background: "var(--app-surface)", borderRadius: 14, padding: "12px 14px", marginBottom: 12 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: "var(--app-text3)", marginBottom: 10 }}>🌀 Which dimension of wellness?</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {Object.entries(DIM).map(([key, d]) => {
                const sel = dims.includes(key);
                return (
                  <button
                    key={key}
                    onClick={() => toggleDim(key)}
                    style={{
                      background: sel ? d.color : "var(--app-card)",
                      color: sel ? "#fff" : "var(--app-text)",
                      border: `1.5px solid ${sel ? "transparent" : "var(--app-border)"}`,
                      borderRadius: 999, padding: "6px 12px", fontSize: 12, cursor: "pointer",
                      display: "flex", alignItems: "center", gap: 5, transition: "all 0.15s",
                    }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: d.color, flexShrink: 0 }} />
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Now Playing */}
          {showMusic && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, background: "var(--app-surface)", borderRadius: 12, padding: "10px 14px" }}>
              <Music size={16} style={{ color: "var(--app-text3)", flexShrink: 0 }} />
              <input
                value={nowPlaying}
                onChange={e => setNowPlaying(e.target.value)}
                placeholder="What are you listening to?"
                style={{ flex: 1, border: "none", outline: "none", background: "transparent", fontSize: 13, color: "var(--app-text)" }}
              />
            </div>
          )}
        </div>

        {/* Bottom toolbar */}
        <div style={{ padding: "12px 16px 28px", borderTop: "1px solid var(--app-border)", display: "flex", gap: 20 }}>
          {[
            { icon: <ImageIcon size={18} />, label: "Photo" },
            { icon: <MapPin size={18} />, label: "Location" },
          ].map(({ icon, label }) => (
            <button
              key={label}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-text3)", display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}
            >
              {icon} {label}
            </button>
          ))}
          <button
            onClick={() => setShowMusic(p => !p)}
            style={{ background: "none", border: "none", cursor: "pointer", color: showMusic ? "#C0392B" : "var(--app-text3)", display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}
          >
            <Music size={18} /> Now Playing
          </button>
        </div>
      </div>
      <style>{`@keyframes slideUp { from { transform: translateY(100%) } to { transform: translateY(0) } }`}</style>
    </>
  );
}

// ── Comments bottom sheet ─────────────────────────────────────────────────────
interface Comment { id: number; user: string; text: string; time: string; }
function CommentsSheet({ postId, onClose }: { postId: number; onClose: () => void }) {
  const [comments, setComments] = useState<Comment[]>([
    { id: 1, user: "Maya C.", text: "Same!! 💪", time: "2m ago" },
    { id: 2, user: "Jordan L.", text: "Keep going, you got this!", time: "5m ago" },
  ]);
  const [reply, setReply] = useState("");

  const send = () => {
    if (!reply.trim()) return;
    setComments(p => [...p, { id: Date.now(), user: "You", text: reply.trim(), time: "just now" }]);
    setReply("");
  };

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 900 }} />
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0, height: "70vh",
        background: "var(--app-card)", borderRadius: "20px 20px 0 0",
        zIndex: 901, display: "flex", flexDirection: "column",
        animation: "slideUp 0.25s ease",
        boxShadow: "0 -8px 40px rgba(0,0,0,0.2)",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 16px 12px", borderBottom: "1px solid var(--app-border)" }}>
          <p style={{ fontSize: 16, fontWeight: 700, color: "var(--app-text)" }}>Comments ({comments.length})</p>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--app-text3)" }}><X size={18} /></button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px" }}>
          {comments.map(c => (
            <div key={c.id} style={{ display: "flex", gap: 10, marginBottom: 16 }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#C0392B", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                {c.user[0]}
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--app-text)", margin: 0 }}>{c.user} <span style={{ fontSize: 11, color: "var(--app-text3)", fontWeight: 400 }}>{c.time}</span></p>
                <p style={{ fontSize: 14, color: "var(--app-text)", margin: "2px 0 0", lineHeight: 1.5 }}>{c.text}</p>
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: "12px 16px 28px", borderTop: "1px solid var(--app-border)", display: "flex", gap: 10, alignItems: "center" }}>
          <input
            value={reply}
            onChange={e => setReply(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
            placeholder="Type a reply..."
            style={{ flex: 1, border: "1px solid var(--app-border)", borderRadius: 999, padding: "10px 16px", fontSize: 14, background: "var(--app-surface)", color: "var(--app-text)", outline: "none" }}
          />
          <button
            onClick={send}
            style={{ width: 40, height: 40, borderRadius: "50%", background: "#C0392B", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
          >
            <Send size={16} color="#fff" />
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

function VibePostCard({ post, onComments }: { post: VibePost; onComments: (id: number) => void }) {
  const queryClient = useQueryClient();
  const reactMutation = useReactToCommunityPost();
  const [localReactions, setLocalReactions] = useState<Record<string, number>>({});
  const [poppedEmoji, setPoppedEmoji] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const dim = post.dimension ? DIM[post.dimension.toLowerCase()] : null;
  const dimColor = dim?.color ?? "#C0392B";

  const getCount = (emoji: string) => {
    const base = post.reactions.find(r => r.emoji === emoji)?.count ?? 0;
    return base + (localReactions[emoji] ?? 0);
  };

  const handleReact = (emoji: string) => {
    setLocalReactions(p => ({ ...p, [emoji]: (p[emoji] ?? 0) + 1 }));
    setPoppedEmoji(emoji);
    setTimeout(() => setPoppedEmoji(null), 600);
    reactMutation.mutate({ id: post.id, data: { emoji } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCommunityPostsQueryKey() }),
    });
  };

  const content = post.content;
  const isLong = content.length > 200;
  const displayContent = isLong && !expanded ? content.slice(0, 200) + "…" : content;

  return (
    <div style={{
      background: "var(--app-card)",
      borderRadius: 18,
      marginBottom: 14,
      overflow: "hidden",
      border: "1px solid var(--app-border)",
      boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
    }}>
      {/* Top accent line */}
      <div style={{ height: 3, background: dimColor, opacity: 0.7 }} />

      <div style={{ padding: "14px 16px 12px" }}>
        {/* Header row */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
          {/* Avatar with colored ring */}
          <div style={{
            width: 46, height: 46, borderRadius: "50%",
            border: `3px solid ${dimColor}`,
            flexShrink: 0, overflow: "hidden",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: hexToRgba(dimColor, 0.15),
            fontSize: 17, fontWeight: 700, color: dimColor,
          }}>
            {post.userAvatarUrl
              ? <img src={post.userAvatarUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : post.userName.charAt(0).toUpperCase()
            }
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "var(--app-text)" }}>{post.userName}</span>
              {dim && (
                <span style={{
                  background: dimColor, color: "#fff",
                  fontSize: 10, fontWeight: 700,
                  padding: "2px 8px", borderRadius: 999,
                }}>
                  {dim.emoji} {dim.label}
                </span>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 12, color: "var(--app-text3)" }}>{post.userSchool}</span>
              <span style={{ fontSize: 11, color: "var(--app-text3)" }}>· {timeAgo(post.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Vibe chip */}
        {post.postType && post.postType !== "discussion" && (
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 4,
            background: hexToRgba(dimColor, 0.12),
            borderRadius: 999, padding: "4px 12px",
            fontSize: 12, fontWeight: 600, color: dimColor,
            marginBottom: 10,
          }}>
            {VIBES.find(v => v.label.toLowerCase() === post.postType.toLowerCase())?.emoji ?? "💬"}{" "}
            {post.postType.charAt(0).toUpperCase() + post.postType.slice(1)}
          </div>
        )}

        {/* Post content */}
        <p style={{ fontSize: 15, color: "var(--app-text)", lineHeight: 1.65, margin: 0, marginBottom: isLong ? 4 : 0 }}>
          {displayContent}
        </p>
        {isLong && (
          <button
            onClick={() => setExpanded(p => !p)}
            style={{ background: "none", border: "none", cursor: "pointer", color: dimColor, fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 4 }}
          >
            {expanded ? "Show less" : "Read more"}
          </button>
        )}
      </div>

      {/* Reaction bar */}
      <div style={{
        display: "flex", alignItems: "center",
        padding: "10px 16px 14px",
        borderTop: "1px solid var(--app-border)",
        gap: 4,
      }}>
        {SLAP_REACTIONS.map(({ emoji, label }) => {
          const count = getCount(emoji);
          const isPopped = poppedEmoji === emoji;
          return (
            <button
              key={emoji}
              onClick={() => handleReact(emoji)}
              title={label}
              style={{
                background: "var(--app-surface)",
                border: "1px solid var(--app-border)",
                borderRadius: 999, padding: "6px 14px",
                display: "flex", alignItems: "center", gap: 5,
                cursor: "pointer", fontSize: 13, color: "var(--app-text2)",
                transform: isPopped ? "scale(1.35)" : "scale(1)",
                transition: "transform 0.2s cubic-bezier(0.34,1.56,0.64,1)",
                position: "relative",
              }}
            >
              <span style={{ fontSize: 16 }}>{emoji}</span>
              <span style={{ fontWeight: 600 }}>{count}</span>
            </button>
          );
        })}

        <button
          onClick={() => onComments(post.id)}
          style={{
            background: "var(--app-surface)",
            border: "1px solid var(--app-border)",
            borderRadius: 999, padding: "6px 14px",
            display: "flex", alignItems: "center", gap: 5,
            cursor: "pointer", fontSize: 13, color: "var(--app-text2)",
          }}
        >
          💬 <span style={{ fontWeight: 600 }}>{Math.max(0, post.totalVibes)}</span>
        </button>

        <button
          style={{
            marginLeft: "auto", background: "none", border: "none",
            cursor: "pointer", color: "var(--app-text3)", padding: "6px 4px",
          }}
          title="Share"
        >
          <Share2 size={16} />
        </button>
      </div>
    </div>
  );
}

// ── Main Community Page ───────────────────────────────────────────────────────
export default function Community() {
  const queryClient = useQueryClient();

  // State
  const [activeTab, setActiveTab] = useState<"foryou" | "following" | "dimensions">("foryou");
  const [dimFilter, setDimFilter] = useState("all");
  const [composerOpen, setComposerOpen] = useState(false);
  const [commentsPostId, setCommentsPostId] = useState<number | null>(null);
  const [storyCheck, setStoryCheck] = useState<typeof VIBE_CHECKS[0] | null>(null);
  const [liveCount, setLiveCount] = useState(() => Math.floor(Math.random() * 28) + 18);
  const [notifOpen, setNotifOpen] = useState(false);

  // Live count update every 30s
  useEffect(() => {
    const t = setInterval(() => setLiveCount(Math.floor(Math.random() * 28) + 18), 30000);
    return () => clearInterval(t);
  }, []);

  // Fetch posts
  const params = {
    sort: activeTab === "foryou" ? ("vibes" as const) : ("latest" as const),
    dimension: dimFilter !== "all" ? dimFilter : undefined,
  };
  const { data: posts, isLoading } = useGetCommunityPosts(params, {
    query: { queryKey: getGetCommunityPostsQueryKey(params) },
  });

  const dimFilteredPosts = posts ?? [];

  const NOTIFS = [
    { emoji: "🔥", text: "Jordan reacted Fire to your post" },
    { emoji: "💧", text: "Alex felt your post about midterms" },
    { emoji: "✨", text: "3 people sparked your wellness post" },
    { emoji: "👥", text: "Maya started following you" },
    { emoji: "🌀", text: "New posts in Physical dimension" },
  ];

  return (
    <div style={{ maxWidth: 640, margin: "0 auto" }}>

      {/* ── Page Header ──────────────────────────────────────────────── */}
      <div style={{
        background: "var(--app-card)",
        borderRadius: 16,
        padding: "18px 18px 14px",
        marginBottom: 14,
        border: "1px solid var(--app-border)",
        boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div>
            <p style={{ fontSize: 22, fontWeight: 800, color: "var(--app-text)", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              🎭 The Vibe
            </p>
            <p style={{ fontSize: 13, color: "var(--app-text3)", margin: "2px 0 0" }}>
              What's happening at Maryville
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {/* Bell */}
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setNotifOpen(p => !p)}
                style={{ background: "var(--app-surface)", border: "1px solid var(--app-border)", borderRadius: "50%", width: 38, height: 38, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <Bell size={18} style={{ color: "var(--app-text2)" }} />
              </button>
              <span style={{ position: "absolute", top: -4, right: -4, background: "#C0392B", color: "#fff", fontSize: 10, fontWeight: 700, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                5
              </span>
            </div>
            {/* Post button */}
            <button
              data-testid="btn-community-post"
              onClick={() => setComposerOpen(true)}
              style={{
                background: "#C0392B", color: "#fff", border: "none",
                borderRadius: 999, padding: "9px 18px", fontSize: 14,
                fontWeight: 700, cursor: "pointer", display: "flex",
                alignItems: "center", gap: 6,
                boxShadow: "0 3px 12px rgba(192,57,43,0.35)",
                animation: "bounce 1.5s ease 0.5s 2",
              }}
            >
              ✏️ Post
            </button>
          </div>
        </div>

        {/* Live indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 10, height: 10, borderRadius: "50%", background: "#C0392B",
            boxShadow: "0 0 0 0 rgba(192,57,43,0.5)",
            animation: "pulse-ring 1.5s infinite",
            flexShrink: 0,
          }} />
          <span style={{ fontSize: 12, color: "var(--app-text3)", fontWeight: 500 }}>
            🔴 <strong style={{ color: "#C0392B" }}>{liveCount}</strong> students vibing now
          </span>
        </div>
      </div>

      {/* Notification dropdown */}
      {notifOpen && (
        <>
          <div onClick={() => setNotifOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 400 }} />
          <div style={{
            position: "absolute", right: 16, top: 120,
            background: "var(--app-card)", border: "1px solid var(--app-border)",
            borderRadius: 14, boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
            zIndex: 500, width: 300, padding: "8px 0", maxWidth: "calc(100vw - 32px)",
          }}>
            {NOTIFS.map((n, i) => (
              <div key={i} style={{ display: "flex", gap: 12, padding: "10px 16px", cursor: "pointer", borderBottom: i < NOTIFS.length - 1 ? "1px solid var(--app-border)" : "none" }}
                onClick={() => setNotifOpen(false)}
              >
                <span style={{ fontSize: 20 }}>{n.emoji}</span>
                <p style={{ fontSize: 13, color: "var(--app-text)", margin: 0, lineHeight: 1.4 }}>{n.text}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Vibe Checks ──────────────────────────────────────────────── */}
      <div style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "var(--app-text3)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>
          Vibe Checks
        </p>
        <div style={{ display: "flex", gap: 14, overflowX: "auto", paddingBottom: 4, scrollbarWidth: "none" }}>
          {/* + Your Vibe */}
          <button
            onClick={() => setComposerOpen(true)}
            style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0 }}
          >
            <div style={{
              width: 64, height: 64, borderRadius: "50%",
              border: "2.5px dashed #C0392B",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 24, color: "#C0392B",
            }}>
              +
            </div>
            <span style={{ fontSize: 10, color: "var(--app-text3)", maxWidth: 64, textAlign: "center", lineHeight: 1.2 }}>Your Vibe</span>
          </button>

          {VIBE_CHECKS.map(vc => {
            const d = DIM[vc.dim];
            return (
              <button
                key={vc.name}
                onClick={() => setStoryCheck(vc)}
                style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0 }}
              >
                <div style={{
                  width: 64, height: 64, borderRadius: "50%",
                  border: `3px solid ${d.color}`,
                  background: hexToRgba(d.color, 0.15),
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 18, fontWeight: 700, color: d.color,
                  boxShadow: `0 0 0 2px var(--app-card), 0 0 0 4px ${d.color}44`,
                  animation: "ring-pulse 3s ease-in-out infinite",
                }}>
                  {vc.initials}
                </div>
                <span style={{ fontSize: 10, color: "var(--app-text3)", maxWidth: 64, textAlign: "center", lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {vc.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Trending ─────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "var(--app-text3)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 8 }}>
          Trending at Maryville 🔥
        </p>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", paddingBottom: 2 }}>
          {TRENDING.map(tag => (
            <button
              key={tag}
              style={{
                background: "var(--app-surface)", border: "1px solid var(--app-border)",
                borderRadius: 999, padding: "6px 14px", fontSize: 12,
                fontWeight: 600, color: "var(--app-text2)", cursor: "pointer",
                whiteSpace: "nowrap", flexShrink: 0,
                transition: "border-color 0.15s",
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = "#C0392B")}
              onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--app-border)")}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* ── Feed Tabs ─────────────────────────────────────────────────── */}
      <div style={{
        display: "flex", gap: 0,
        borderBottom: "2px solid var(--app-border)",
        marginBottom: 16,
      }}>
        {[
          { id: "foryou", label: "🔥 For You" },
          { id: "following", label: "👥 Following" },
          { id: "dimensions", label: "🌀 Dimensions" },
        ].map(tab => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              style={{
                background: "none", border: "none",
                borderBottom: active ? "2.5px solid #C0392B" : "2.5px solid transparent",
                marginBottom: -2,
                padding: "10px 18px", fontSize: 14,
                fontWeight: active ? 700 : 500,
                color: active ? "#C0392B" : "var(--app-text3)",
                cursor: "pointer", transition: "color 0.15s",
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Dimension filter (only on Dimensions tab) */}
      {activeTab === "dimensions" && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button
              onClick={() => setDimFilter("all")}
              style={{
                background: dimFilter === "all" ? "#C0392B" : "var(--app-surface)",
                color: dimFilter === "all" ? "#fff" : "var(--app-text2)",
                border: "1px solid var(--app-border)",
                borderRadius: 999, padding: "6px 14px", fontSize: 13,
                fontWeight: 600, cursor: "pointer",
              }}
            >
              ● All
            </button>
            {Object.entries(DIM).map(([key, d]) => {
              const active = dimFilter === key;
              return (
                <button
                  key={key}
                  onClick={() => setDimFilter(active ? "all" : key)}
                  style={{
                    background: active ? d.color : "var(--app-surface)",
                    color: active ? "#fff" : "var(--app-text2)",
                    border: `1px solid ${active ? d.color : "var(--app-border)"}`,
                    borderRadius: 999, padding: "6px 12px", fontSize: 12,
                    fontWeight: 600, cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 5,
                  }}
                >
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: active ? "#fff" : d.color }} />
                  {d.label}
                </button>
              );
            })}
          </div>
          {dimFilter !== "all" && DIM[dimFilter] && (
            <div style={{
              marginTop: 12, borderRadius: 12, padding: "12px 16px",
              background: hexToRgba(DIM[dimFilter].color, 0.12),
              border: `1px solid ${DIM[dimFilter].color}44`,
              display: "flex", alignItems: "center", gap: 10,
            }}>
              <span style={{ fontSize: 20 }}>{DIM[dimFilter].emoji}</span>
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: DIM[dimFilter].color }}>
                  {DIM[dimFilter].label}
                </p>
                <p style={{ margin: 0, fontSize: 12, color: "var(--app-text3)" }}>
                  {dimFilteredPosts.length} posts in this dimension today
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Feed ─────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
          <Loader2 className="animate-spin" size={32} style={{ color: "#C0392B" }} />
        </div>
      ) : dimFilteredPosts.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 24px" }}>
          <p style={{ fontSize: 48, marginBottom: 16 }}>🎭</p>
          <p style={{ fontSize: 20, fontWeight: 700, color: "var(--app-text)", marginBottom: 8 }}>No vibes yet!</p>
          <p style={{ fontSize: 14, color: "var(--app-text3)", marginBottom: 24 }}>
            Be the first to share how you're doing at Maryville
          </p>
          <button
            onClick={() => setComposerOpen(true)}
            style={{
              background: "#C0392B", color: "#fff", border: "none",
              borderRadius: 999, padding: "12px 24px", fontSize: 14, fontWeight: 700, cursor: "pointer",
            }}
          >
            + Post Your First Vibe
          </button>
        </div>
      ) : (
        dimFilteredPosts.map(post => (
          <VibePostCard
            key={post.id}
            post={post}
            onComments={(id) => setCommentsPostId(id)}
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
      {commentsPostId !== null && (
        <CommentsSheet postId={commentsPostId} onClose={() => setCommentsPostId(null)} />
      )}
      {storyCheck && (
        <StoryOverlay check={storyCheck} onClose={() => setStoryCheck(null)} />
      )}

      {/* ── Global CSS animations ─────────────────────────────────────── */}
      <style>{`
        @keyframes slideUp { from { transform: translateY(100%) } to { transform: translateY(0) } }
        @keyframes pulse-ring {
          0%, 100% { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 4px rgba(192,57,43,0.3); }
          50%       { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 7px rgba(192,57,43,0.15); }
        }
        @keyframes ring-pulse {
          0%, 100% { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 4px var(--ring-color, rgba(192,57,43,0.3)); }
          50%       { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 6px var(--ring-color, rgba(192,57,43,0.15)); }
        }
        @keyframes pulse-ring-dot {
          0%   { box-shadow: 0 0 0 0 rgba(192,57,43,0.6); }
          70%  { box-shadow: 0 0 0 8px rgba(192,57,43,0); }
          100% { box-shadow: 0 0 0 0 rgba(192,57,43,0); }
        }
        @keyframes bounce {
          0%, 100% { transform: scale(1); }
          50%       { transform: scale(1.06); }
        }
      `}</style>
    </div>
  );
}
