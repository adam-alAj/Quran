import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { App } from "./App";
import type { AdminApi } from "./admin-api";
import { AsyncState } from "./components/AsyncState";

const emptyApi: AdminApi = {
  restore: vi.fn().mockResolvedValue(null),
  login: vi.fn(),
  currentSession: vi.fn(),
  logout: vi.fn(),
};

describe("Arabic RTL application shell", () => {
  it("renders the sign-in shell in an RTL document", async () => {
    const { container } = render(<App api={emptyApi} />);
    expect(container.querySelector("main")).toHaveAttribute("dir", "rtl");
    expect(container.querySelector("main")).toHaveAttribute("lang", "ar");
    expect(
      await screen.findByRole("heading", { name: "تسجيل دخول الإدارة" }),
    ).toBeInTheDocument();
  });

  it("shows offline and error states with a working retry action", () => {
    const retry = vi.fn();
    const { rerender } = render(
      <AsyncState
        state={{ kind: "offline", message: "الاتصال غير متاح." }}
        onRetry={retry}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "إعادة المحاولة" }));
    expect(retry).toHaveBeenCalledOnce();

    rerender(
      <AsyncState
        state={{ kind: "error", message: "حدث خطأ." }}
        onRetry={retry}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("حدث خطأ.");
  });
});
