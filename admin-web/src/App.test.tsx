import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { AsyncState } from "./components/AsyncState";

describe("Arabic RTL application shell", () => {
  it("renders the admin shell in an RTL document", () => {
    const { container } = render(<App />);
    expect(container.querySelector("main")).toHaveAttribute("dir", "rtl");
    expect(container.querySelector("main")).toHaveAttribute("lang", "ar");
    expect(
      screen.getByRole("heading", { name: "مساحة الإدارة" }),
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
