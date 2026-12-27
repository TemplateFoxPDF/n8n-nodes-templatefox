import { TemplateFoxApi } from "../credentials/TemplateFoxApi.credentials";

describe("TemplateFoxApi credentials", () => {
	const creds = new TemplateFoxApi();

	it("declares the n8n credential type name", () => {
		expect(creds.name).toBe("templateFoxApi");
	});

	it("has a human display name", () => {
		expect(creds.displayName).toBe("TemplateFox API");
	});

	it("links to documentation", () => {
		expect(creds.documentationUrl).toMatch(/^https:\/\/templatefox\.com/);
	});

	it("exposes a single required apiKey property", () => {
		expect(creds.properties).toHaveLength(1);
		const apiKeyField = creds.properties[0];
		expect(apiKeyField.name).toBe("apiKey");
		expect(apiKeyField.type).toBe("string");
		expect(apiKeyField.required).toBe(true);
		// Should be marked as a password field so n8n masks it in the UI
		expect((apiKeyField as { typeOptions?: { password?: boolean } }).typeOptions?.password).toBe(
			true,
		);
	});

	it("authenticates via the x-api-key header", () => {
		expect(creds.authenticate.type).toBe("generic");
		const props = creds.authenticate.properties as { headers?: Record<string, string> };
		expect(props.headers).toBeDefined();
		expect(props.headers!["x-api-key"]).toBe("={{$credentials.apiKey}}");
	});

	it("uses /v1/account to test credentials", () => {
		const req = creds.test.request;
		expect(req.baseURL).toBe("https://api.templatefox.com");
		expect(req.url).toBe("/v1/account");
		expect(req.method).toBe("GET");
	});
});
