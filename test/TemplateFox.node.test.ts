import type {
	ILoadOptionsFunctions,
	INodePropertyOptions,
	ResourceMapperFields,
} from "n8n-workflow";

import { TemplateFox } from "../nodes/TemplateFox/TemplateFox.node";

const node = new TemplateFox();
const props = node.description.properties;

// ---------------------------------------------------------------------------
// Static description sanity
// ---------------------------------------------------------------------------

describe("TemplateFox node description", () => {
	it("registers the node type", () => {
		expect(node.description.name).toBe("templateFox");
		expect(node.description.displayName).toBe("TemplateFox");
		expect(node.description.version).toBe(1);
	});

	it("requires the templateFoxApi credential", () => {
		const creds = node.description.credentials || [];
		expect(creds).toHaveLength(1);
		expect(creds[0].name).toBe("templateFoxApi");
		expect(creds[0].required).toBe(true);
	});

	it("declares a single main input and output", () => {
		expect(node.description.inputs).toEqual(["main"]);
		expect(node.description.outputs).toEqual(["main"]);
	});

	it("exposes 8 operations", () => {
		const operation = props.find((p) => p.name === "operation");
		expect(operation).toBeDefined();
		const opts = operation!.options as INodePropertyOptions[];
		const values = opts.map((o) => o.value);
		expect(values).toEqual([
			"generatePdf",
			"generatePdfAsync",
			"getPdfJob",
			"listPdfJobs",
			"mergePdfs",
			"extractPdfPages",
			"rotatePdf",
			"getAccount",
		]);
	});

	it("defaults to generatePdf operation", () => {
		const operation = props.find((p) => p.name === "operation")!;
		expect(operation.default).toBe("generatePdf");
	});

	it("exposes a templateId selector for PDF gen operations", () => {
		const field = props.find((p) => p.name === "templateId");
		expect(field).toBeDefined();
		expect(field!.required).toBe(true);
		// Should load options dynamically from getTemplates
		expect((field as { typeOptions?: { loadOptionsMethod?: string } }).typeOptions?.loadOptionsMethod).toBe(
			"getTemplates",
		);
	});

	it("exposes a dataInputMode toggle with fields/json choices", () => {
		const field = props.find((p) => p.name === "dataInputMode")!;
		const options = field.options as INodePropertyOptions[];
		expect(options.map((o) => o.value).sort()).toEqual(["fields", "json"]);
	});

	it("includes pdfVariant option with PDF/A choices", () => {
		const optionsField = props.find((p) => p.name === "options")!;
		const subOptions = optionsField.options as Array<{ name: string; options?: INodePropertyOptions[] }>;
		const pdfVariant = subOptions.find((o) => o.name === "pdfVariant");
		expect(pdfVariant).toBeDefined();
		const values = (pdfVariant!.options as INodePropertyOptions[]).map((o) => o.value);
		expect(values).toContain("");
		expect(values).toContain("pdf/a-1b");
		expect(values).toContain("pdf/a-2b");
		expect(values).toContain("pdf/a-3b");
	});

	it("exposes a webhook collection on the async operation", () => {
		const webhook = props.find((p) => p.name === "webhook");
		expect(webhook).toBeDefined();
		expect(webhook!.displayOptions?.show?.operation).toEqual(["generatePdfAsync"]);
	});

	it("exposes per-page rotation option for rotatePdf", () => {
		const mode = props.find((p) => p.name === "rotationMode");
		expect(mode).toBeDefined();
		const options = mode!.options as INodePropertyOptions[];
		expect(options.map((o) => o.value).sort()).toEqual(["global", "perPage"]);
	});

	it("declares the rotate operation supports four canonical angles", () => {
		const rot = props.find((p) => p.name === "rotation")!;
		const angles = (rot.options as INodePropertyOptions[]).map((o) => o.value);
		expect(angles).toEqual([0, 90, 180, 270]);
	});
});

// ---------------------------------------------------------------------------
// loadOptions methods
// ---------------------------------------------------------------------------

type RequestMock = jest.Mock<Promise<unknown>, [string, unknown]>;

function makeLoadOptionsContext(opts: {
	requestImpl?: (...args: any[]) => any;
	currentParameter?: string;
} = {}): ILoadOptionsFunctions {
	const requestMock = jest.fn(opts.requestImpl ?? (async () => ({})));

	const ctx: any = {
		helpers: {
			httpRequestWithAuthentication: requestMock,
		},
		getCurrentNodeParameter: jest.fn(() => opts.currentParameter ?? ""),
		getNodeParameter: jest.fn(() => opts.currentParameter ?? ""),
		getNode: () => ({ name: "TemplateFox" }),
		logger: { warn: jest.fn(), debug: jest.fn(), info: jest.fn(), error: jest.fn() },
	};
	// Expose the mock for assertions
	ctx.__request = requestMock;
	return ctx as ILoadOptionsFunctions;
}

describe("loadOptions.getTemplates", () => {
	it("maps API templates to {name, value} options", async () => {
		const ctx = makeLoadOptionsContext({
			requestImpl: async () => ({
				templates: [
					{ id: "T1", name: "Invoice" },
					{ id: "T2", name: "Receipt" },
				],
			}),
		});
		const result = await node.methods.loadOptions.getTemplates.call(ctx);
		expect(result).toEqual([
			{ name: "Invoice", value: "T1" },
			{ name: "Receipt", value: "T2" },
		]);
	});

	it("returns empty list when API returns no templates", async () => {
		const ctx = makeLoadOptionsContext({ requestImpl: async () => ({}) });
		const result = await node.methods.loadOptions.getTemplates.call(ctx);
		expect(result).toEqual([]);
	});

	it("calls the v1 templates endpoint for PDF templates only", async () => {
		const ctx = makeLoadOptionsContext({
			requestImpl: async () => ({ templates: [] }),
		});
		await node.methods.loadOptions.getTemplates.call(ctx);
		const req = (ctx as any).__request as RequestMock;
		expect(req).toHaveBeenCalledTimes(1);
		const [, options] = req.mock.calls[0];
		expect((options as { url: string }).url).toMatch(/\/v1\/templates$/);
		expect((options as { qs: unknown }).qs).toEqual({ kind: "pdf" });
	});
});

describe("loadOptions.getTemplateVersions", () => {
	it("returns only draft option when no templateId selected", async () => {
		const ctx = makeLoadOptionsContext({ currentParameter: "" });
		const result = await node.methods.loadOptions.getTemplateVersions.call(ctx);
		expect(result).toHaveLength(1);
		expect(result[0]).toEqual({ name: "Draft (Live Editor)", value: "" });
	});

	it("prepends Draft to tagged versions when templateId is set", async () => {
		const ctx = makeLoadOptionsContext({
			currentParameter: "tpl-abc",
			requestImpl: async () => ({
				versions: [
					{ version_number: 1, tag: "v1" },
					{ version_number: 2, tag: null },
				],
			}),
		});
		const result = await node.methods.loadOptions.getTemplateVersions.call(ctx);
		expect(result[0]).toEqual({ name: "Draft (Live Editor)", value: "" });
		expect(result[1]).toEqual({ name: "v1 (v1)", value: "v1" });
		expect(result[2]).toEqual({ name: "v2", value: "2" });
	});

	it("falls back to draft-only on API failure", async () => {
		const ctx = makeLoadOptionsContext({
			currentParameter: "tpl-broken",
			requestImpl: async () => {
				throw new Error("network");
			},
		});
		const result = await node.methods.loadOptions.getTemplateVersions.call(ctx);
		expect(result).toEqual([{ name: "Draft (Live Editor)", value: "" }]);
	});
});

// ---------------------------------------------------------------------------
// resourceMapping.getTemplateFieldsMapping
// ---------------------------------------------------------------------------

describe("resourceMapping.getTemplateFieldsMapping", () => {
	it("returns empty fields when no templateId", async () => {
		const ctx = makeLoadOptionsContext({ currentParameter: "" });
		const result: ResourceMapperFields =
			await node.methods.resourceMapping.getTemplateFieldsMapping.call(ctx);
		expect(result.fields).toEqual([]);
	});

	it("maps API field types to n8n field types", async () => {
		const ctx = makeLoadOptionsContext({
			currentParameter: "tpl-xyz",
			requestImpl: async () => [
				{ key: "name", label: "Name", type: "string", required: true },
				{ key: "amount", label: "Amount", type: "number" },
				{ key: "is_paid", label: "Is Paid", type: "boolean" },
				{ key: "items", label: "Items", type: "array", spec: [{ name: "qty", label: "Qty", type: "number" }] },
				{ key: "customer", label: "Customer", type: "object" },
			],
		});

		const result = await node.methods.resourceMapping.getTemplateFieldsMapping.call(ctx);
		const byId: Record<string, (typeof result.fields)[number]> = {};
		for (const f of result.fields) byId[f.id] = f;

		expect(byId.name.type).toBe("string");
		expect(byId.name.required).toBe(true);
		expect(byId.amount.type).toBe("number");
		expect(byId.is_paid.type).toBe("boolean");
		// array + object are flattened to string so user enters JSON
		expect(byId.items.type).toBe("string");
		expect(byId.customer.type).toBe("string");
	});

	it("includes spec details in description for array fields", async () => {
		const ctx = makeLoadOptionsContext({
			currentParameter: "tpl-xyz",
			requestImpl: async () => [
				{
					key: "items",
					label: "Items",
					type: "array",
					spec: [
						{ name: "product", label: "Product", type: "string" },
						{ name: "qty", label: "Qty", type: "number" },
					],
				},
			],
		});

		const result = await node.methods.resourceMapping.getTemplateFieldsMapping.call(ctx);
		// `description` is set at runtime but not present on ResourceMapperField in the n8n types.
		const desc = (result.fields[0] as { description?: string }).description;
		expect(desc).toContain("product");
		expect(desc).toContain("qty");
		expect(desc).toMatch(/JSON array/i);
	});

	it("prefers helpText over generated description", async () => {
		const ctx = makeLoadOptionsContext({
			currentParameter: "tpl-xyz",
			requestImpl: async () => [
				{ key: "name", label: "Name", type: "string", helpText: "Custom helper text" },
			],
		});
		const result = await node.methods.resourceMapping.getTemplateFieldsMapping.call(ctx);
		expect((result.fields[0] as { description?: string }).description).toBe(
			"Custom helper text",
		);
	});

	it("returns empty fields when API throws", async () => {
		const ctx = makeLoadOptionsContext({
			currentParameter: "tpl-xyz",
			requestImpl: async () => {
				throw new Error("network down");
			},
		});
		const result = await node.methods.resourceMapping.getTemplateFieldsMapping.call(ctx);
		expect(result.fields).toEqual([]);
	});

	it("returns empty fields when API returns non-array", async () => {
		const ctx = makeLoadOptionsContext({
			currentParameter: "tpl-xyz",
			requestImpl: async () => ({ unexpected: "shape" }),
		});
		const result = await node.methods.resourceMapping.getTemplateFieldsMapping.call(ctx);
		expect(result.fields).toEqual([]);
	});
});
