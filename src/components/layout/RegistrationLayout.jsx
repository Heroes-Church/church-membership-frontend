import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ChurchBrand from '../common/ChurchBrand';
import { memberRegistrationSteps } from '../registration/registrationSteps';

const RegistrationLayout = ({
  activeStep,
  children,
  steps = memberRegistrationSteps,
  showMemberSignupLink = false,
}) => {
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <main className="min-h-screen bg-white font-sans text-gray-800">
      <div className="flex min-h-screen">
        <aside
          className={`sticky top-0 hidden h-screen shrink-0 self-start border-r border-gray-200 transition-[width] duration-200 md:block ${
            isSidebarCollapsed ? 'w-16' : 'w-52 lg:w-64'
          }`}
        >
          <div
            className={`pt-5 ${
              isSidebarCollapsed ? 'px-2' : 'px-6'
            }`}
          >
            <button
              type="button"
              onClick={() => navigate('/')}
              className="block w-full"
              aria-label="Go to sign in"
            >
              <ChurchBrand
                className="text-center"
                logoOnly
                compact={isSidebarCollapsed}
                classic
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
            className="absolute -right-3 top-5 z-10 flex h-6 w-6 items-center justify-center rounded border border-gray-300 bg-white text-gray-600 shadow-sm hover:bg-gray-50"
            aria-label={
              isSidebarCollapsed ? 'Expand registration steps' : 'Collapse registration steps'
            }
            aria-expanded={!isSidebarCollapsed}
          >
            <svg
              aria-hidden="true"
              className={`h-3 w-3 transition-transform ${
                isSidebarCollapsed ? 'rotate-180' : ''
              }`}
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="m12 4-6 6 6 6" />
            </svg>
          </button>

          <nav
            className={`absolute left-0 right-0 top-1/2 -translate-y-1/2 ${
              isSidebarCollapsed ? 'px-3' : 'px-6'
            }`}
            aria-label="Registration progress"
          >
            <ol>
              {steps.map((label, index) => {
                const isComplete = index < activeStep;
                const isCurrent = index === activeStep;

                return (
                  <li
                    key={label}
                    className={`relative flex min-h-[51px] items-center gap-3 ${
                      index < steps.length - 1
                        ? 'after:absolute after:bottom-0 after:left-[11px] after:top-7 after:w-px after:bg-[#027d6e]'
                        : ''
                    }`}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    <span
                      className={`relative z-[1] inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-medium ${
                        isComplete
                          ? 'bg-[#027d6e] text-white'
                          : isCurrent
                            ? 'bg-[#027d6e] text-white'
                            : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {isComplete ? (
                        <svg
                          aria-hidden="true"
                          className="h-3.5 w-3.5"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="m3 8 3 3 7-7" />
                        </svg>
                      ) : (
                        index + 1
                      )}
                    </span>
                    {!isSidebarCollapsed && (
                      <span
                        className={`whitespace-nowrap text-sm ${
                          isCurrent
                            ? 'font-semibold text-gray-700'
                            : 'text-gray-700'
                        }`}
                      >
                        {label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <div className="flex justify-end px-5 pt-5 text-xs text-gray-600 sm:px-8 lg:px-10">
            {showMemberSignupLink ? (
              <>
                Already a church member?
                <button
                  type="button"
                  className="ml-2 font-semibold text-heroes-green hover:underline"
                  onClick={() => navigate('/signup/features/member')}
                >
                  Create a Member Account
                </button>
              </>
            ) : (
              <>
                Already have an account?
                <button
                  type="button"
                  className="ml-2 font-semibold text-heroes-green hover:underline"
                  onClick={() => navigate('/')}
                >
                  Login Here
                </button>
              </>
            )}
          </div>

          <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-8 sm:px-8 lg:px-12">
            <div className="mb-7 md:hidden">
              <ChurchBrand className="mb-6 text-left" logoOnly />
              <div className="mb-2 flex items-center justify-between text-xs text-gray-600">
                <span>{steps[activeStep]}</span>
                <span>
                  {activeStep + 1} of {steps.length}
                </span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-gray-100"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={steps.length}
                aria-valuenow={activeStep + 1}
                aria-label="Registration progress"
              >
                <div
                  className="h-full rounded-full bg-heroes-green transition-[width]"
                  style={{
                    width: `${((activeStep + 1) / steps.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-center">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default RegistrationLayout;
