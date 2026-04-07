import { useState } from "react";
import { Link } from "wouter";
import { useGetCurrentScores } from "@workspace/api-client-react";
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

const DIMENSION_COLORS: Record<string, string> = {
  physical: "#4CAF50",
  emotional: "#FFC107",
  social: "#E91E63",
  intellectual: "#2196F3",
  spiritual: "#9C27B0",
  environmental: "#009688",
  financial: "#FF5722",
  occupational: "#3F51B5",
};

const DIMENSION_DESCRIPTIONS: Record<string, string> = {
  physical: "Caring for your body to stay healthy now and in the future.",
  emotional: "Understanding and respecting your feelings, values, and attitudes.",
  social: "Maintaining healthy relationships, enjoying being with others.",
  intellectual: "Growing intellectually, maintaining curiosity about all there is to learn.",
  spiritual: "Finding purpose, value, and meaning in your life.",
  environmental: "Understanding how your environments affect you and taking action to improve them.",
  financial: "Managing your resources to live within your means.",
  occupational: "Participating in activities that provide meaning and purpose.",
};

const getDimensionPath = (dimension: string) => {
  if (dimension.toLowerCase() === "intellectual") return "/academic";
  return `/${dimension.toLowerCase()}`;
};

export function WellnessWheel({ scores, size = 300, interactive = false, onWedgeClick }: any) {
  if (!scores || scores.length !== 8) return null;

  const radius = 50;
  const center = 50;
  
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="drop-shadow-lg" style={{ overflow: "visible" }}>
      {scores.map((scoreObj: any, i: number) => {
        const startAngle = (i * 45 - 90) * (Math.PI / 180);
        const endAngle = ((i + 1) * 45 - 90) * (Math.PI / 180);
        
        // Calculate wedge path
        const x1 = center + radius * Math.cos(startAngle);
        const y1 = center + radius * Math.sin(startAngle);
        const x2 = center + radius * Math.cos(endAngle);
        const y2 = center + radius * Math.sin(endAngle);
        
        const pathData = [
          `M ${center} ${center}`,
          `L ${x1} ${y1}`,
          `A ${radius} ${radius} 0 0 1 ${x2} ${y2}`,
          "Z"
        ].join(" ");
        
        // Calculate inner fill based on score
        const scoreValue = scoreObj.score || 1; // Default to 1 to show a tiny sliver
        const fillRadius = (scoreValue / 10) * radius;
        const fillX1 = center + fillRadius * Math.cos(startAngle);
        const fillY1 = center + fillRadius * Math.sin(startAngle);
        const fillX2 = center + fillRadius * Math.cos(endAngle);
        const fillY2 = center + fillRadius * Math.sin(endAngle);
        
        const fillPathData = [
          `M ${center} ${center}`,
          `L ${fillX1} ${fillY1}`,
          `A ${fillRadius} ${fillRadius} 0 0 1 ${fillX2} ${fillY2}`,
          "Z"
        ].join(" ");

        const dimName = scoreObj.dimension.toLowerCase();
        const baseColor = DIMENSION_COLORS[dimName] || scoreObj.color;

        const wedgeContent = (
          <g 
            key={i} 
            className={`transition-all duration-300 ${interactive ? 'cursor-pointer hover:scale-105 origin-center' : ''}`}
            onClick={() => interactive && onWedgeClick && onWedgeClick(dimName)}
            style={{ transformOrigin: "50px 50px" }}
          >
            {/* Background empty wedge */}
            <path d={pathData} fill={`${baseColor}20`} stroke="white" strokeWidth="0.5" />
            {/* Filled wedge representing score */}
            <path d={fillPathData} fill={baseColor} stroke="white" strokeWidth="0.5" />
          </g>
        );

        if (interactive) {
          return (
            <Tooltip key={i} delayDuration={100}>
              <TooltipTrigger asChild>
                {wedgeContent}
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs border-none shadow-xl bg-card text-card-foreground">
                <p className="font-bold capitalize" style={{ color: baseColor }}>{scoreObj.dimension}</p>
                <p className="text-sm mt-1">{DIMENSION_DESCRIPTIONS[dimName]}</p>
                <p className="text-xs text-muted-foreground mt-2">Score: {scoreObj.score || 0}/10</p>
              </TooltipContent>
            </Tooltip>
          );
        }

        return wedgeContent;
      })}
      <circle cx={center} cy={center} r={radius * 0.2} fill="white" className="drop-shadow-sm" />
    </svg>
  );
}

export function FloatingWheelButton() {
  const [open, setOpen] = useState(false);
  const { data: scores } = useGetCurrentScores({ query: { enabled: open } });

  // Use dummy scores until real ones load so the wheel renders instantly
  const displayScores = scores || [
    { dimension: "physical", score: 5, color: DIMENSION_COLORS.physical, label: "Physical" },
    { dimension: "emotional", score: 5, color: DIMENSION_COLORS.emotional, label: "Emotional" },
    { dimension: "social", score: 5, color: DIMENSION_COLORS.social, label: "Social" },
    { dimension: "intellectual", score: 5, color: DIMENSION_COLORS.intellectual, label: "Intellectual" },
    { dimension: "spiritual", score: 5, color: DIMENSION_COLORS.spiritual, label: "Spiritual" },
    { dimension: "environmental", score: 5, color: DIMENSION_COLORS.environmental, label: "Environmental" },
    { dimension: "financial", score: 5, color: DIMENSION_COLORS.financial, label: "Financial" },
    { dimension: "occupational", score: 5, color: DIMENSION_COLORS.occupational, label: "Occupational" },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button 
          data-testid="btn-floating-wheel"
          className="fixed bottom-6 right-6 w-16 h-16 rounded-full bg-white shadow-xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-50 overflow-hidden border-2 border-white"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full animate-[spin_10s_linear_infinite]">
            <path d="M50 50 L50 0 A50 50 0 0 1 85.35 14.64 Z" fill="#4CAF50" />
            <path d="M50 50 L85.35 14.64 A50 50 0 0 1 100 50 Z" fill="#FFC107" />
            <path d="M50 50 L100 50 A50 50 0 0 1 85.35 85.35 Z" fill="#E91E63" />
            <path d="M50 50 L85.35 85.35 A50 50 0 0 1 50 100 Z" fill="#2196F3" />
            <path d="M50 50 L50 100 A50 50 0 0 1 14.64 85.35 Z" fill="#9C27B0" />
            <path d="M50 50 L14.64 85.35 A50 50 0 0 1 0 50 Z" fill="#009688" />
            <path d="M50 50 L0 50 A50 50 0 0 1 14.64 14.64 Z" fill="#FF5722" />
            <path d="M50 50 L14.64 14.64 A50 50 0 0 1 50 0 Z" fill="#3F51B5" />
            <circle cx="50" cy="50" r="15" fill="white" />
          </svg>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-white/95 backdrop-blur-xl border-none shadow-2xl rounded-3xl" aria-describedby="wellness-wheel-description">
        <VisuallyHidden>
            <DialogTitle>Wellness Wheel</DialogTitle>
            <DialogDescription id="wellness-wheel-description">Interactive wellness wheel overlay.</DialogDescription>
        </VisuallyHidden>
        <div className="flex flex-col items-center justify-center p-6">
          <h2 className="text-2xl font-bold text-primary mb-2 text-center">Your Balance</h2>
          <p className="text-muted-foreground text-center text-sm mb-8">
            Click a wedge to view details for that dimension.
          </p>
          <div className="w-full max-w-[300px] aspect-square relative flex items-center justify-center">
            {/* Link wrapper used dynamically below inside the wedge click handler, but for wouter we handle it via useLocation in the real app, here we'll just use Link manually to wrap the wheel since it's tricky to inject useLocation safely without context. Actually, we can use a small component or just window.location.href */}
            <WellnessWheel 
              scores={displayScores} 
              size={300} 
              interactive={true} 
              onWedgeClick={(dim: string) => {
                setOpen(false);
                const path = getDimensionPath(dim);
                window.location.href = path; // Simple navigation, works with Wouter's base
              }} 
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
