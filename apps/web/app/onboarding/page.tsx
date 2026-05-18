import { ChatOnboarding } from "../../components/ChatOnboarding";

export const metadata = {
  title: "Onboarding — Donor Identity via Link",
};

export default function OnboardingPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-stripe-dark mb-3">
          Set up your giving rule
        </h1>
        <p className="text-gray-500 leading-relaxed">
          Tell us your giving goals in plain English. We&apos;ll turn them into a structured rule
          that automatically matches the right nonprofits when it matters most.
        </p>
      </div>

      <div className="card p-6">
        <ChatOnboarding />
      </div>

      <div className="mt-8 text-center">
        <p className="text-xs text-gray-400">
          Your rule is stored in approval-required mode by default. Every triggered donation
          shows up as an approval card — you tap approve, Stripe handles the payment.
        </p>
      </div>
    </div>
  );
}
