"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { idleLogoutAction } from "@/app/actions/auth";

const IDLE_TIMEOUT_MS = 3 * 60 * 1000; // 3 menit
const WARNING_BEFORE_MS = 30 * 1000; // Peringatan 30 detik sebelum logout

export function IdleLogoutWatcher() {
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const lastActivityRef = useRef<number>(0);
  const loggedOutRef = useRef<boolean>(false);

  const resetActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    setRemainingSeconds(null);
  }, []);

  useEffect(() => {
    lastActivityRef.current = Date.now();

    const events: (keyof WindowEventMap)[] = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];

    let throttleTimer: number | null = null;
    const handleActivity = () => {
      if (throttleTimer !== null) return;
      throttleTimer = window.setTimeout(() => {
        throttleTimer = null;
      }, 1000);
      resetActivity();
    };

    for (const ev of events) {
      window.addEventListener(ev, handleActivity, { passive: true });
    }

    const interval = window.setInterval(() => {
      if (loggedOutRef.current) return;
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = IDLE_TIMEOUT_MS - elapsed;

      if (remaining <= 0) {
        loggedOutRef.current = true;
        window.clearInterval(interval);
        void idleLogoutAction();
        return;
      }

      if (remaining <= WARNING_BEFORE_MS) {
        setRemainingSeconds(Math.ceil(remaining / 1000));
      } else {
        setRemainingSeconds(null);
      }
    }, 1000);

    return () => {
      for (const ev of events) {
        window.removeEventListener(ev, handleActivity);
      }
      if (throttleTimer !== null) window.clearTimeout(throttleTimer);
      window.clearInterval(interval);
    };
  }, [resetActivity]);

  if (remainingSeconds === null) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 shadow-lg"
    >
      <Clock className="h-4 w-4 shrink-0 text-amber-600" />
      <div className="flex-1">
        <p className="font-semibold">Tidak ada aktivitas</p>
        <p className="mt-0.5 text-amber-800">
          Otomatis logout dalam{" "}
          <span className="font-bold">{remainingSeconds} detik</span>.
        </p>
      </div>
      <button
        type="button"
        onClick={resetActivity}
        className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1.5 font-semibold text-white hover:bg-amber-700"
      >
        Tetap Masuk
      </button>
    </div>
  );
}
