import { describe, expect, test } from "bun:test";
import { requireToken, sendQuery } from "./client";
import type { PostData, PostsData, QueryError } from "./types";

const TIMEOUT_MS = 30_000;
const POST_FIELDS = "id slug name tagline description url votesCount commentsCount createdAt";

// A past day, so new launches cannot change the list while a test is running.
const DAY_START = "2026-11-03T00:00:00Z";
const DAY_END = "2026-11-04T00:00:00Z";

async function fetchPosts(options: { first: number; order: "VOTES" | "NEWEST"; after?: string }) {
  const after = options.after ? `, after: "${options.after}"` : "";
  const { status, body } = await sendQuery<PostsData, QueryError>(
    `{
      posts(first: ${options.first}, order: ${options.order}${after},
            postedAfter: "${DAY_START}", postedBefore: "${DAY_END}") {
        edges { node { ${POST_FIELDS} } }
        pageInfo { endCursor hasNextPage }
      }
    }`,
    requireToken(),
  );

  expect(status).toBe(200);
  expect(body.errors).toBeUndefined();
  if (!body.data) throw new Error("The response has no data");

  const { edges, pageInfo } = body.data.posts;
  return { posts: edges.map((edge) => edge.node), pageInfo };
}

async function fetchPost(argument: string) {
  const { status, body } = await sendQuery<PostData, QueryError>(
    `{ post(${argument}) { ${POST_FIELDS} } }`,
    requireToken(),
  );

  expect(status).toBe(200);
  expect(body.errors).toBeUndefined();
  return body.data?.post;
}

describe("Posts", () => {
  test(
    "have the expected structure and fall inside the requested dates",
    async () => {
      const { posts } = await fetchPosts({ first: 10, order: "VOTES" });

      expect(posts).toHaveLength(10);
      for (const post of posts) {
        expect(post.id).toMatch(/^\d+$/);
        expect(post.slug).toMatch(/\S/);
        expect(post.name).toMatch(/\S/);
        expect(post.tagline).toBeString();
        if (post.description !== null) expect(post.description).toBeString();
        expect(new URL(post.url).hostname).toBe("www.producthunt.com");

        for (const count of [post.votesCount, post.commentsCount]) {
          expect(count).toBeInteger();
          expect(count).toBeGreaterThanOrEqual(0);
        }

        const createdAt = Date.parse(post.createdAt);
        expect(createdAt).toBeGreaterThanOrEqual(Date.parse(DAY_START));
        expect(createdAt).toBeLessThanOrEqual(Date.parse(DAY_END));
      }
    },
    TIMEOUT_MS,
  );

  test(
    "paginate without duplicates or gaps",
    async () => {
      const pageSize = 5;
      const pageCount = 3;
      const pagedIds: string[] = [];
      let after: string | undefined;

      for (let page = 1; page <= pageCount; page++) {
        const { posts, pageInfo } = await fetchPosts({ first: pageSize, order: "NEWEST", after });
        expect(posts).toHaveLength(pageSize);
        expect(pageInfo.hasNextPage).toBe(true);
        expect(pageInfo.endCursor).toBeString();

        pagedIds.push(...posts.map((post) => post.id));
        after = pageInfo.endCursor ?? undefined;
      }

      // The same posts in one request: any gap, duplicate or reordering shows up here.
      const allAtOnce = await fetchPosts({ first: pageSize * pageCount, order: "NEWEST" });
      expect(new Set(pagedIds).size).toBe(pageSize * pageCount);
      expect(pagedIds).toEqual(allAtOnce.posts.map((post) => post.id));
    },
    TIMEOUT_MS,
  );

  test(
    "are sorted from most to fewest votes",
    async () => {
      const { posts } = await fetchPosts({ first: 20, order: "VOTES" });
      const votes = posts.map((post) => post.votesCount);

      expect(votes).toEqual(votes.toSorted((a, b) => b - a));
      // If every count were equal, the check above would prove nothing.
      expect(new Set(votes).size).toBeGreaterThan(1);
    },
    TIMEOUT_MS,
  );

  test(
    "can be fetched one at a time by ID or slug, matching the list",
    async () => {
      const { posts } = await fetchPosts({ first: 1, order: "VOTES" });
      const listed = posts[0];
      if (!listed) throw new Error("The list is empty");

      // Vote and comment counts are left out because they can change between requests.
      const { id, slug, name, tagline, createdAt } = listed;
      const expected = { id, slug, name, tagline, createdAt };

      expect(await fetchPost(`id: "${id}"`)).toMatchObject(expected);
      expect(await fetchPost(`slug: "${slug}"`)).toMatchObject(expected);
    },
    TIMEOUT_MS,
  );

  test(
    "return null for an unknown ID",
    async () => {
      expect(await fetchPost('id: "999999999999"')).toBeNull();
    },
    TIMEOUT_MS,
  );
});
