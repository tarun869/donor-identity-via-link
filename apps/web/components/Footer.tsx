export function Footer() {
  return (
    <footer className="bg-stripe-dark text-white/70 py-12 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <p className="text-white/50 text-sm italic">
              &ldquo;Link remembers your card. Programmable donor identity remembers your purpose.&rdquo;
            </p>
          </div>
          <div className="text-sm text-white/40">
            Built for Stripe — Item #10 prototype &middot; MIT License
          </div>
        </div>
      </div>
    </footer>
  );
}
