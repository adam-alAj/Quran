import { useState } from "react";
import { AsyncState } from "./components/AsyncState";

export function App() {
  const [retryCount, setRetryCount] = useState(0);

  return (
    <main className="shell" lang="ar" dir="rtl">
      <header className="topbar">
        <span className="brand-mark" aria-hidden="true">
          ق
        </span>
        <div>
          <p className="eyebrow">منصة التعلم</p>
          <h1>مساحة الإدارة</h1>
        </div>
      </header>
      <section className="welcome-card" aria-labelledby="welcome-title">
        <p className="eyebrow">لوحة التحكم</p>
        <h2 id="welcome-title">مرحباً بك</h2>
        <p>ستظهر هنا أدوات إدارة المحتوى بعد تسجيل الدخول.</p>
        <AsyncState
          state={{ kind: "empty", message: "لا توجد عناصر للعرض الآن." }}
          onRetry={() => setRetryCount((value) => value + 1)}
        />
        <span className="sr-only" aria-live="polite">
          {retryCount}
        </span>
      </section>
    </main>
  );
}
