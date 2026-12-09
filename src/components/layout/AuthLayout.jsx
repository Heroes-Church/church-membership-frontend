import ChurchBrand from '../common/ChurchBrand';
import AnnouncementCarousel from '../registration/AnnouncementCarousel';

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
          className="relative min-h-[calc(100vh-2rem)] overflow-hidden rounded-xl bg-[#034c3a] text-white"
          aria-label="Heroes Church announcements"
        >
          <AnnouncementCarousel />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/65 via-transparent to-black/10"
          />
        </div>
      </aside>
    </main>
  );
};

export default AuthLayout;
