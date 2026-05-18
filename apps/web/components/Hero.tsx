import Link from "next/link";
import { GradientBackground } from "./GradientBackground";

export function Hero() {
  return (
    <section className="relative min-h-[calc(100vh-56px)] flex items-center overflow-hidden">
      <GradientBackground />

      {/* Overlay for text legibility */}
      <div className="absolute inset-0 bg-stripe-dark/30" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-24 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm text-white px-4 py-1.5 rounded-full text-sm font-medium mb-8 border border-white/30">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
            <circle cx="6" cy="6" r="6" />
          </svg>
          Stripe Item #10 — Programmable Donor Identity
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-6xl font-bold text-white leading-tight mb-6">
          Link remembers your card.
          <br />
          <span className="text-stripe-cyan">Programmable donor identity</span>
          <br />
          remembers your purpose.
        </h1>

        {/* Subhead */}
        <p className="text-xl text-white/80 max-w-3xl mx-auto mb-10 leading-relaxed">
          Three engines working together: a{" "}
          <strong className="text-white">Rule Creation Engine</strong> that converts
          your giving intent into a structured rule profile, a{" "}
          <strong className="text-white">Trigger Engine</strong> that watches FEMA
          declarations and your giving schedule, and a{" "}
          <strong className="text-white">Decision Engine</strong> that ranks the
          best-matched nonprofits and presents a one-tap approval — all powered by
          Stripe Link.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/onboarding"
            className="bg-stripe-purple text-white px-8 py-3.5 rounded-xl font-semibold text-lg hover:bg-[#5851e6] transition-colors shadow-lg"
          >
            Start onboarding
          </Link>
          <Link
            href="/dashboard"
            className="border-2 border-white text-white px-8 py-3.5 rounded-xl font-semibold text-lg hover:bg-white hover:text-stripe-dark transition-colors"
          >
            View dashboard
          </Link>
        </div>

        {/* Engine icons */}
        <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              icon: "💬",
              title: "Rule Creation Engine",
              desc: "Chat → DonorRule → plain-English rule card",
            },
            {
              icon: "⚡",
              title: "Trigger Engine",
              desc: "FEMA API + Scheduler → TriggerEvent",
            },
            {
              icon: "🎯",
              title: "Decision Engine",
              desc: "6-factor scoring → top nonprofit recommendation",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 text-left"
            >
              <div className="text-3xl mb-3">{item.icon}</div>
              <h3 className="text-white font-semibold mb-1">{item.title}</h3>
              <p className="text-white/60 text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
