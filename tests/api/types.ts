/** The error Product Hunt returns when a request is not authenticated. */
export interface AuthError {
  error: string;
  error_description: string;
}

/** The error Product Hunt returns when the query itself is wrong. */
export interface QueryError {
  message: string;
  locations: { line: number; column: number }[];
  extensions?: { code: string };
}

export interface GraphQLResponse<TData, TError> {
  data?: TData | null;
  errors?: TError[];
}

/** The post fields our tests ask for. Must match POST_FIELDS in posts.test.ts. */
export interface Post {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string | null;
  url: string;
  votesCount: number;
  commentsCount: number;
  createdAt: string;
}

export interface PostsData {
  posts: {
    edges: { node: Post }[];
    pageInfo: { endCursor: string | null; hasNextPage: boolean };
  };
}

export interface PostData {
  post: Post | null;
}
