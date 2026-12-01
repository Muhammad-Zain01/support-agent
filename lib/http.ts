import { ZodError } from "zod";
export function apiError(error: unknown) {
  if (error instanceof ZodError)
    return Response.json(
      {
        error: error.issues
          .map(
            (issue) => `${issue.path.join(".") || "Request"}: ${issue.message}`,
          )
          .join("; "),
      },
      { status: 400 },
    );
  if (error instanceof SyntaxError)
    return Response.json({ error: "Invalid JSON request" }, { status: 400 });
  console.error(error);
  return Response.json(
    { error: "The request could not be saved. Please try again." },
    { status: 500 },
  );
}
