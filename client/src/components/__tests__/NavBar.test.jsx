import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { vi, test, expect, beforeEach } from "vitest";
import { NavBar } from "../NavBar";
import * as auth from "../../lib/auth";

function renderNav() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <NavBar />
      <Routes>
        <Route path="/" element={<div>Feed page</div>} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
});

test("signed-out nav shows Log in and Register, no Write", () => {
  vi.spyOn(auth, "getUser").mockReturnValue(null);
  renderNav();

  expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Register" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Write" })).not.toBeInTheDocument();
});

test("signed-in nav shows Write, the user's name, and Log out", async () => {
  vi.spyOn(auth, "getUser").mockReturnValue({
    id: "u1",
    displayName: "Alice",
  });
  const clearToken = vi.spyOn(auth, "clearToken");
  const clearUser = vi.spyOn(auth, "clearUser");
  renderNav();

  expect(screen.getByRole("link", { name: "Write" })).toBeInTheDocument();
  expect(screen.getByText("Signed in as Alice")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Log out" }));
  expect(clearToken).toHaveBeenCalled();
  expect(clearUser).toHaveBeenCalled();
  expect(await screen.findByText("Feed page")).toBeInTheDocument();
});
