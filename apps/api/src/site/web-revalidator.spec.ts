import { notifyWebRevalidate } from "./web-revalidator.js";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("notifyWebRevalidate", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue({ ok: true, status: 204 });
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to <WEB_INTERNAL_URL>/revalidate with the secret header", () => {
    notifyWebRevalidate({ WEB_INTERNAL_URL: "http://127.0.0.1:3000/", REVALIDATE_SECRET: "s3" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:3000/revalidate");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "x-revalidate-secret": "s3" });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("does nothing when the URL or the secret is missing", () => {
    notifyWebRevalidate({ WEB_INTERNAL_URL: "http://x", REVALIDATE_SECRET: undefined });
    notifyWebRevalidate({ WEB_INTERNAL_URL: undefined, REVALIDATE_SECRET: "s" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never throws on a rejecting fetch, a 500 or a synchronous failure", async () => {
    const config = { WEB_INTERNAL_URL: "http://x", REVALIDATE_SECRET: "s" };
    fetchMock.mockRejectedValueOnce(new Error("down"));
    expect(() => notifyWebRevalidate(config)).not.toThrow();
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500 });
    expect(() => notifyWebRevalidate(config)).not.toThrow();
    fetchMock.mockImplementationOnce(() => {
      throw new Error("sync");
    });
    expect(() => notifyWebRevalidate(config)).not.toThrow();
    await flush();
  });
});
