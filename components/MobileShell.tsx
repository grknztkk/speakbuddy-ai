import type { ReactNode } from "react";

/**
 * Centers a phone-sized frame on any screen. On mobile it fills the viewport;
 * on desktop it shows a clean ~430px column so the app always feels native.
 */
export function MobileShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] w-full items-stretch justify-center sm:items-center sm:p-6">
      <main
        className="relative flex min-h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-cream/80 shadow-soft backdrop-blur-sm sm:min-h-[860px] sm:rounded-[2.5rem] sm:border sm:border-white/70"
        style={{
          paddingTop: "env(safe-area-inset-top)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {children}
      </main>
    </div>
  );
}
