import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { vi, test, expect, beforeEach } from "vitest";
import { RegisterForm } from "../RegisterForm";
import * as auth from "../../lib/auth";

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<RegisterForm />} />
        <Route path="/" element={<div>Feed page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  globalThis.fetch = vi.fn();
  vi.restoreAllMocks();
});

test("successful registration saves the token and user, then navigates to the feed", async () => {
  globalThis.fetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      accessToken: "new-token",
      user: { id: "u1", displayName: "Alice" },
    }),
  });
  const saveToken = vi.spyOn(auth, "saveToken");
  const saveUser = vi.spyOn(auth, "saveUser");

  renderRegister();
  await userEvent.type(screen.getByLabelText(/display name/i), "Alice");
  await userEvent.type(screen.getByLabelText(/email/i), "a@x.com");
  await userEvent.type(screen.getByLabelText(/password/i), "correcthorse");
  await userEvent.click(screen.getByRole("button", { name: /register/i }));

  expect(globalThis.fetch).toHaveBeenCalledWith(
    "/api/auth/register",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        displayName: "Alice",
        email: "a@x.com",
        password: "correcthorse",
      }),
    })
  );
  expect(saveToken).toHaveBeenCalledWith("new-token");
  expect(saveUser).toHaveBeenCalledWith({ id: "u1", displayName: "Alice" });
  expect(await screen.findByText("Feed page")).toBeInTheDocument();
});

test("shows the server's error message when registration fails", async () => {
  globalThis.fetch.mockResolvedValue({
    ok: false,
    json: async () => ({
      error: { message: "This email is already registered." },
    }),
  });

  renderRegister();
  await userEvent.type(screen.getByLabelText(/display name/i), "Alice");
  await userEvent.type(screen.getByLabelText(/email/i), "a@x.com");
  await userEvent.type(screen.getByLabelText(/password/i), "correcthorse");
  await userEvent.click(screen.getByRole("button", { name: /register/i }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "This email is already registered."
  );
});
