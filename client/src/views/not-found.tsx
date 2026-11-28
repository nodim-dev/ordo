import { Link } from "react-router";

export function NotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-bold tracking-tight">Not found</h1>
      <p className="text-muted-foreground mt-2">
        This page doesn't exist.{" "}
        <Link to="/" className="text-primary hover:underline">
          Start from the introduction
        </Link>
        .
      </p>
    </div>
  );
}
