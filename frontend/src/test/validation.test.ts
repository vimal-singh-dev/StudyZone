import { describe, it, expect } from "vitest";
import { validateEmail, validatePhone } from "../lib/validation";

describe("validation helpers", () => {
  it("validates email format and catches Gmail typos", () => {
    expect(validateEmail("owner@gmail.com")).toBeNull();
    expect(validateEmail("bad@gmail")).not.toBeNull();
    expect(validateEmail("user@gamil.com")).toContain("@gmail.com");
    expect(validateEmail("", false)).toBeNull();
  });

  it("validates Indian 10-digit and E.164 phone numbers", () => {
    expect(validatePhone("9876543210")).toBeNull();
    expect(validatePhone("+91 9876543210")).toBeNull();
    expect(validatePhone("12345")).not.toBeNull();
    expect(validatePhone("abcdefghij")).not.toBeNull();
    expect(validatePhone("", false)).toBeNull();
  });
});
