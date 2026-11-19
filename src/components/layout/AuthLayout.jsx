import ChurchBrand from '../common/ChurchBrand';

const AuthLayout = ({ children, contentClassName = 'max-w-sm' }) => {
  return (
    <main className="min-h-screen bg-white font-sans text-gray-800 md:grid md:grid-cols-[1.08fr_0.92fr]">
      <section className="flex min-h-screen items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className={`w-full ${contentClassName}`}>
          <ChurchBrand className="mb-10 text-center" logoOnly />
          {children}
        </div>
      </section>

      <aside className="hidden p-4 md:block">
        <div
          className="relative flex min-h-[calc(100vh-2rem)] flex-col justify-between overflow-hidden rounded-xl p-8 text-white sm:p-10 lg:p-12"
          style={{
            background:
              'linear-gradient(145deg, var(--church-primary, #027d6e), #034c3a 88%)',
          }}
          aria-label="Decorative church image placeholder"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 top-8 h-72 w-72 rounded-full bg-white/5 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-black/10 blur-2xl"
          />

          <div className="relative flex flex-1 items-center justify-center">
            <div className="rounded-2xl border border-white/25 bg-black/10 px-8 py-7 text-center backdrop-blur-sm">
              <svg
                aria-hidden="true"
                className="mx-auto mb-3 h-10 w-10 text-white/80"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <rect x="3.75" y="4.75" width="16.5" height="14.5" rx="2" />
                <circle cx="9" cy="10" r="1.5" />
                <path d="m20.25 15-4.5-4.5L6 19" />
              </svg>
              <p className="text-sm font-medium text-white/85">
                Church image placeholder
              </p>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="rounded-md bg-white px-5 py-4 text-gray-700 shadow-lg sm:px-6">
              <h2
                className="mb-2 text-xl font-bold"
                style={{ color: 'var(--church-primary, #027d6e)' }}
              >
                Nehemiah 7:1
              </h2>
              <p className="text-sm leading-5">
                After the wall had been rebuilt and I had set the doors in place,
                the gatekeepers, the musicians and the Levites were appointed.
              </p>
            </div>

            <div
              aria-hidden="true"
              className="mt-5 flex items-center justify-center gap-1.5"
            >
              <span className="h-1.5 w-6 rounded-full bg-amber-300" />
              <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
              <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
            </div>
          </div>
        </div>
      </aside>
    </main>
  );
};

export default AuthLayout;
