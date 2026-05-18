interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent?: "purple" | "green" | "pink" | "cyan";
}

const accentClasses = {
  purple: "text-stripe-purple",
  green: "text-stripe-green",
  pink: "text-stripe-pink",
  cyan: "text-[#11EFE3]",
};

export function StatCard({ label, value, sub, accent = "purple" }: StatCardProps) {
  return (
    <div className="card p-5">
      <p className="section-label">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${accentClasses[accent]}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}
