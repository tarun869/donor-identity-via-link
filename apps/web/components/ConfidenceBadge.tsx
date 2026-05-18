interface ConfidenceBadgeProps {
  score: number;
}

export function ConfidenceBadge({ score }: ConfidenceBadgeProps) {
  const pct = Math.round(score * 100);
  const color =
    pct >= 80
      ? "text-green-700 bg-green-50 border-green-200"
      : pct >= 60
      ? "text-blue-700 bg-blue-50 border-blue-200"
      : "text-yellow-700 bg-yellow-50 border-yellow-200";

  return (
    <span className={`pill text-xs font-semibold ${color}`}>
      {pct}% match
    </span>
  );
}
