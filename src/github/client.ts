const GITHUB_API = "https://api.github.com/graphql";
const REQUEST_TIMEOUT_MS = 20_000;
const USER_AGENT = "ConnectionOuOb-GithubProfile";

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status = 500,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}

export async function graphql<T>(
  query: string,
  variables: Record<string, unknown>,
  token: string,
): Promise<T> {
  const res = await fetch(GITHUB_API, {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": USER_AGENT,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const raw = await res.text();
  let json: {
    data?: T;
    errors?: { message: string; type?: string }[];
    message?: string;
  };

  try {
    json = JSON.parse(raw) as typeof json;
  } catch {
    throw new GitHubError(
      `GitHub API returned a non-JSON response (${res.status}).`,
      res.status,
    );
  }

  if (res.status === 401 || res.status === 403) {
    throw new GitHubError(
      json.message ?? "GitHub API rejected the token or rate-limited the request.",
      res.status,
    );
  }

  if (!res.ok) {
    throw new GitHubError(
      json.message ?? `GitHub API request failed (${res.status}).`,
      res.status,
    );
  }

  if (json.errors?.length) {
    const err = json.errors[0];
    if (err.type === "NOT_FOUND") {
      throw new GitHubError("User not found.", 404);
    }
    throw new GitHubError(err.message);
  }

  if (!json.data) {
    throw new GitHubError("Empty response from GitHub API.");
  }

  return json.data;
}
