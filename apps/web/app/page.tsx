import { Hero } from "../components/Hero";

export default function HomePage() {
  return (
    <>
      <Hero />

      {/* What this is */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-24">
        <h2 className="text-3xl font-bold text-stripe-dark mb-8 text-center">
          The shift from memory to intent
        </h2>
        <div className="grid md:grid-cols-2 gap-8">
          <div className="card p-6">
            <h3 className="font-semibold text-gray-500 mb-3 text-sm uppercase tracking-wider">
              Status quo: stored data
            </h3>
            <pre className="text-xs bg-stripe-light rounded-lg p-4 overflow-auto text-gray-600 leading-relaxed">
{`{
  "donorId": "d_001",
  "name": "Robin",
  "savedCard": "pm_xxx",
  "pastDonations": [...]
}`}
            </pre>
            <p className="text-sm text-gray-500 mt-3">
              Link knows Robin&apos;s card. It doesn&apos;t know Robin&apos;s purpose.
            </p>
          </div>

          <div className="card p-6 border-stripe-purple border-2">
            <h3 className="font-semibold text-stripe-purple mb-3 text-sm uppercase tracking-wider">
              This prototype: stored intent
            </h3>
            <pre className="text-xs bg-purple-50 rounded-lg p-4 overflow-auto text-stripe-dark leading-relaxed">
{`{
  "budget": { "amount": 50, "freq": "monthly" },
  "causes": ["disaster_relief"],
  "constraints": ["verified_501c3"],
  "triggers": [{ "type": "natural_disaster",
                 "minSeverity": 6 }],
  "approvalRequired": true
}`}
            </pre>
            <p className="text-sm text-stripe-dark mt-3 font-medium">
              Now Link knows Robin&apos;s purpose — and can act on it.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
