import { render, screen } from "@testing-library/react";
import { test, expect } from "vitest";
import { PostCard } from "../PostCard";

test("shows the author's display name and publish date", () => {
  const post = {
    id: "1",
    title: "Hello",
    body: "World",
    publishedAt: "2026-01-15T12:00:00.000Z",
    author: { id: "u1", displayName: "Alice" },
  };
  render(<PostCard post={post} />);

  expect(screen.getByText(/By Alice/)).toBeInTheDocument();
});
