import "dotenv/config";
import { beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getSettings, PATCH as patchSettings } from "@/app/api/v1/settings/studio/route";
import { PUT as uploadLogo } from "@/app/api/v1/settings/studio/logo/route";
import { createOwnerSessionCookie } from "@/test/owner-session";

let cookie = "";

beforeAll(async () => {
  cookie = await createOwnerSessionCookie();
});

describe("studio settings", () => {
  it("reads and updates studio settings", async () => {
    const current = await getSettings(
      new NextRequest("http://localhost/api/v1/settings/studio", {
        headers: { cookie },
      }),
    );
    expect(current.status).toBe(200);

    const updated = await patchSettings(
      new NextRequest("http://localhost/api/v1/settings/studio", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ studioName: "Haddad Design Studio" }),
      }),
    );
    expect(updated.status).toBe(200);
  });

  it("rejects an unsupported logo type", async () => {
    const form = new FormData();
    form.set("file", new File(["hello"], "logo.txt", { type: "text/plain" }));
    const response = await uploadLogo(
      new NextRequest("http://localhost/api/v1/settings/studio/logo", {
        method: "PUT",
        headers: { cookie },
        body: form,
      }),
    );
    expect(response.status).toBe(415);
  });
});
