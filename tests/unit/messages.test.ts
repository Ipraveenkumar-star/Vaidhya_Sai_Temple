import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import ta from "../../messages/ta.json";
import hi from "../../messages/hi.json";

function flatten(obj: Record<string, unknown>, prefix = ""): Record<string, string> {
  return Object.entries(obj).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") Object.assign(acc, flatten(v as Record<string, unknown>, key));
    else acc[key] = String(v);
    return acc;
  }, {});
}

const base = flatten(en);

describe.each([["ta", ta], ["hi", hi]])("%s translations", (_name, messages) => {
  const flat = flatten(messages as Record<string, unknown>);

  it("has exactly the same keys as English", () => {
    expect(Object.keys(flat).sort()).toEqual(Object.keys(base).sort());
  });
  it("has no empty values", () => {
    for (const [k, v] of Object.entries(flat)) expect(v.trim(), k).not.toBe("");
  });
  it("keeps {placeholders} identical to English", () => {
    for (const [k, v] of Object.entries(flat)) {
      // Variable names inside {…}: "{n}" and the "n" of "{n, plural, …}" both count.
      const vars = (t: string) => [...t.matchAll(/\{(\w+)(?=[,}])/g)].map((m) => m[1]).sort();
      expect(vars(v), k).toEqual(vars(base[k]));
    }
  });
  it("is really in the right script (not copied English)", () => {
    const script = _name === "ta" ? /[\u0B80-\u0BFF]/ : /[\u0900-\u097F]/;
    expect(flat["Nav.home"]).toMatch(script);
    expect(flat["Home.todayTitle"]).toMatch(script);
  });
});
