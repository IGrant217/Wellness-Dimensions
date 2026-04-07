import { WellnessWheel } from "./WellnessWheel";

export default function WheelHero() {
  return (
    <div className="flex flex-col items-center mb-8">
      <WellnessWheel size={340} interactive={false} autoRotate={true} />
      <p style={{ fontSize: 18, fontWeight: 700, color: "#1a1a1a", marginTop: 12, textAlign: "center" }}>
        8 Dimensions of Wellness
      </p>
      <p style={{ fontSize: 13, color: "#888", marginTop: 4, textAlign: "center" }}>
        Tap the wheel to explore
      </p>
    </div>
  );
}
