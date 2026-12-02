import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { vi, test, expect, beforeEach } from "vitest";
import { PostEditor } from "../PostEditor";
import * as auth from "../../lib/auth";

beforeEach(() => {
  globalThis.fetch = vi.fn();
  vi.spyOn(auth, "getToken").mockReturnValue("test-token");
});

test("shows an error message anchored to the form when publish fails", async () => { 
  globalThis.fetch.mockResolvedValue({ 
    ok: false, 
    json: async () => ({ error: { message: "Title is required." } }), 
  }); 

  render(<PostEditor />, { wrapper: MemoryRouter }); 
  await userEvent.type(screen.getByLabelText(/body/i), "Some content"); 
  await userEvent.click(screen.getByRole("button", { name: /publish/i })); 

  expect(await screen.findByRole("alert")).toHaveTextContent("Title is required.");
});

test("a 401 response clears the session and redirects to /login", async () => {
  globalThis.fetch.mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
  const clearToken = vi.spyOn(auth, "clearToken");
  const clearUser = vi.spyOn(auth, "clearUser");

  render(
    <MemoryRouter initialEntries={["/write"]}>
      <Routes>
        <Route path="/write" element={<PostEditor />} />
        <Route path="/login" element={<div>Login page</div>} />
      </Routes>
    </MemoryRouter>
  );
  await userEvent.type(screen.getByLabelText(/body/i), "Some content");
  await userEvent.click(screen.getByRole("button", { name: /publish/i }));

  expect(clearToken).toHaveBeenCalled();
  expect(clearUser).toHaveBeenCalled();
  expect(await screen.findByText("Login page")).toBeInTheDocument();
});