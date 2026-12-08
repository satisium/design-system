import { describe, expect, it } from "vitest";
import {
  DesignSystemError,
  mergeConfigChain,
  resolveScopedConfig,
  stableJsonStringify,
} from "../index.js";

describe("mergeConfigChain & resolveScopedConfig", () => {
  it("resolves 4-pass precedence (preset -> ancestor1 -> ancestor2 -> local -> scope)", () => {
    interface SampleConfig extends Record<string, unknown> {
      mode?: string;
      nested?: {
        a?: number;
        b?: number;
        c?: number;
      };
      tags?: string[];
    }

    const preset: SampleConfig = {
      mode: "preset",
      nested: { a: 1, b: 1 },
      tags: ["base", "preset"],
    };
    const ancestor1: SampleConfig = {
      nested: { b: 2 },
    };
    const ancestor2: SampleConfig = {
      nested: { c: 3 },
      tags: ["org"],
    };
    const local: SampleConfig = {
      mode: "local",
      nested: { a: 10 },
    };
    const scopeOverride: Partial<SampleConfig> = {
      nested: { c: 30 },
      tags: ["landing"],
    };

    const pass1To3 = mergeConfigChain<SampleConfig>([preset, ancestor1, ancestor2, local]);
    expect(pass1To3).toEqual({
      mode: "local",
      nested: { a: 10, b: 2, c: 3 },
      tags: ["org"],
    });

    const pass4 = resolveScopedConfig(pass1To3, scopeOverride);
    expect(pass4).toEqual({
      mode: "local",
      nested: { a: 10, b: 2, c: 30 },
      tags: ["landing"],
    });
  });

  it("preserves earlier defined values when later layers pass undefined and replaces arrays cleanly", () => {
    const merged = mergeConfigChain([
      { radius: "0.5rem", items: ["one", "two"], nested: { keep: true, drop: false } },
      { radius: undefined, items: ["three"], nested: { drop: undefined } },
      null,
      undefined,
    ]);

    expect(merged).toEqual({
      items: ["three"],
      nested: { drop: false, keep: true },
      radius: "0.5rem",
    });
  });

  it("produces byte-for-byte identical JSON regardless of input key insertion order", () => {
    const orderA = mergeConfigChain([
      { z: 1, a: 2, nested: { second: "b", first: "a" } },
      { m: 3, nested: { third: "c" } },
    ]);
    const orderB = mergeConfigChain([
      { a: 2, z: 1, nested: { first: "a", second: "b" } },
      { nested: { third: "c" }, m: 3 },
    ]);

    expect(JSON.stringify(orderA)).toBe(JSON.stringify(orderB));
    expect(stableJsonStringify(orderA)).toBe(stableJsonStringify(orderB));
  });

  it("throws DesignSystemError('UNSAFE_KEY') on prototype-pollution keys", () => {
    const protoPayload = JSON.parse('{"__proto__": {"polluted": true}}') as Record<string, unknown>;
    const ctorPayload = { nested: { constructor: { evil: true } } } as unknown as Record<
      string,
      unknown
    >;
    const prototypePayload = { prototype: { x: 1 } } as unknown as Record<string, unknown>;

    for (const payload of [protoPayload, ctorPayload, prototypePayload]) {
      try {
        mergeConfigChain([payload]);
        expect.fail("Expected DesignSystemError(UNSAFE_KEY) to be thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(DesignSystemError);
        expect((err as DesignSystemError).code).toBe("UNSAFE_KEY");
      }
    }
  });
});
