import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";
import { createReadStatusStore, READ_DIGESTS_STORAGE_KEY, type ReadStatusStore } from "../store";
import { useReadDates } from "../useReadDates";

function ReadLabel({ store, iso }: { store: ReadStatusStore; iso: string }) {
  const readDates = useReadDates(store);
  return <span>{readDates.has(iso) ? "既読" : "未読"}</span>;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("useReadDates", () => {
  test("should re-render when a date is marked read", () => {
    // Given
    const store = createReadStatusStore(() => localStorage, null);
    render(<ReadLabel store={store} iso="2026-12-04" />);
    expect(screen.getByText("未読")).toBeInTheDocument();

    // When
    act(() => store.markRead("2026-12-04"));

    // Then
    expect(screen.getByText("既読")).toBeInTheDocument();
  });

  test("should render unread on the server and hydrate without a mismatch, then show read", async () => {
    // Given
    localStorage.setItem(READ_DIGESTS_STORAGE_KEY, '["2026-12-04"]');
    const store = createReadStatusStore(() => localStorage, null);
    const serverHtml = renderToString(<ReadLabel store={store} iso="2026-12-04" />);
    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    const onRecoverableError = vi.fn();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    // Then (server output)
    expect(serverHtml).toContain("未読");

    // When
    await act(async () => {
      hydrateRoot(container, <ReadLabel store={store} iso="2026-12-04" />, {
        onRecoverableError,
      });
    });

    // Then
    expect(container).toHaveTextContent("既読");
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
    container.remove();
  });
});
