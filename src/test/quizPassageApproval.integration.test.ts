import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

// Run against an isolated, unpublished fixture: a passage (0 points),
// a multiple-choice question (2 points), and an essay (3 points).
const config = {
  url: process.env.QUIZ_APPROVAL_TEST_URL,
  key: process.env.QUIZ_APPROVAL_TEST_KEY,
  token: process.env.QUIZ_APPROVAL_TEST_TOKEN,
  quiz: process.env.QUIZ_APPROVAL_TEST_QUIZ,
  student: process.env.QUIZ_APPROVAL_TEST_STUDENT,
  choice: process.env.QUIZ_APPROVAL_TEST_CHOICE,
  essay: process.env.QUIZ_APPROVAL_TEST_ESSAY,
};

describe.skipIf(Object.values(config).some(value => !value))("reading passage approval (live RPC)", () => {
  const client = () => {
    if (!config.url || !config.key || !config.token) throw new Error("Missing integration test configuration");
    return createClient(config.url, config.key, {
      global: { headers: { Authorization: `Bearer ${config.token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  };

  it("still rejects an unreviewed answerable question", async () => {
    if (!config.quiz || !config.student || !config.choice) throw new Error("Missing fixture");
    const { error } = await client().rpc("approve_quiz_result", {
      _quiz_id: config.quiz, _user_id: config.student, _marks: { [config.choice]: true },
    });
    expect(error?.message).toContain("review all questions first");
    const { data, error: readError } = await client().from("quiz_submissions")
      .select("needs_review").eq("quiz_id", config.quiz).eq("user_id", config.student).single();
    expect(readError).toBeNull();
    expect(data?.needs_review).toBe(true);
  });

  it("approves graded questions without requiring a mark for the zero-point passage", async () => {
    if (!config.quiz || !config.student || !config.choice || !config.essay) throw new Error("Missing fixture");
    const marks = { [config.choice]: true, [config.essay]: false };
    const { error } = await client().rpc("approve_quiz_result", {
      _quiz_id: config.quiz, _user_id: config.student, _marks: marks,
    });
    expect(error).toBeNull();
    const { data, error: readError } = await client().from("quiz_submissions")
      .select("score,total,marks,needs_review").eq("quiz_id", config.quiz).eq("user_id", config.student).single();
    expect(readError).toBeNull();
    expect(data).toEqual({ score: 2, total: 5, marks, needs_review: false });
  });
});