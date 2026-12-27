import { mapFieldType, parseFieldValue } from "../nodes/TemplateFox/GenericFunctions";

describe("mapFieldType", () => {
	it("maps string types to string", () => {
		expect(mapFieldType("string")).toBe("string");
		expect(mapFieldType("text")).toBe("string");
	});

	it("maps numeric types to number", () => {
		expect(mapFieldType("integer")).toBe("number");
		expect(mapFieldType("number")).toBe("number");
	});

	it("maps boolean to boolean", () => {
		expect(mapFieldType("boolean")).toBe("boolean");
	});

	it("falls back to string for unknown types", () => {
		expect(mapFieldType("date")).toBe("string");
		expect(mapFieldType("uuid")).toBe("string");
		expect(mapFieldType("")).toBe("string");
	});
});

describe("parseFieldValue", () => {
	it("returns null and undefined unchanged", () => {
		expect(parseFieldValue(null)).toBeNull();
		expect(parseFieldValue(undefined)).toBeUndefined();
	});

	it("returns non-string scalars unchanged", () => {
		expect(parseFieldValue(42)).toBe(42);
		expect(parseFieldValue(true)).toBe(true);
		expect(parseFieldValue(false)).toBe(false);
	});

	it("returns plain strings unchanged", () => {
		expect(parseFieldValue("hello")).toBe("hello");
		expect(parseFieldValue("123")).toBe("123"); // not JSON, leave alone
	});

	it("parses JSON arrays from strings", () => {
		expect(parseFieldValue('[1,2,3]')).toEqual([1, 2, 3]);
		expect(parseFieldValue('[{"name":"a"},{"name":"b"}]')).toEqual([
			{ name: "a" },
			{ name: "b" },
		]);
	});

	it("parses JSON objects from strings", () => {
		expect(parseFieldValue('{"a":1}')).toEqual({ a: 1 });
	});

	it("handles leading/trailing whitespace around JSON", () => {
		expect(parseFieldValue("  [1, 2]  ")).toEqual([1, 2]);
	});

	it("falls back to original string when JSON is malformed", () => {
		expect(parseFieldValue("[not valid")).toBe("[not valid");
		expect(parseFieldValue("{also broken")).toBe("{also broken");
	});

	it("does not try to parse strings that don't look like JSON", () => {
		// Even though "true" is valid JSON, parseFieldValue only triggers
		// on strings starting with [ or {.
		expect(parseFieldValue("true")).toBe("true");
		expect(parseFieldValue("null")).toBe("null");
	});

	it("preserves objects/arrays passed in as-is", () => {
		const obj = { a: 1 };
		expect(parseFieldValue(obj)).toBe(obj);
		const arr = [1, 2];
		expect(parseFieldValue(arr)).toBe(arr);
	});
});
