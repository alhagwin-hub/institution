import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn().mockResolvedValue({}) } } }));
import { supabase } from "@/integrations/supabase/client";
import { logLogin } from "@/lib/logLogin";
describe("login history", () => {
  it("does not report failed attempts", async () => {
    vi.mocked(supabase.functions.invoke).mockClear();
    await logLogin("test@example.test", "student", "Invalid credentials");
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
  });
  it("reports successful login using the authenticated client", async () => {
    vi.mocked(supabase.functions.invoke).mockClear();
    await logLogin("test@example.test", "student");
    expect(supabase.functions.invoke).toHaveBeenCalledOnce();
  });
});