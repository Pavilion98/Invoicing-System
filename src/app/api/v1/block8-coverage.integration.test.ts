import "dotenv/config";
import { beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as listAlerts } from "@/app/api/v1/operational-alerts/route";
import { GET as dashboard } from "@/app/api/v1/dashboard/summary/route";
import { GET as templates } from "@/app/api/v1/reminder-templates/route";
import { GET as retainers } from "@/app/api/v1/retainers/route";
import { GET as reminderSettings } from "@/app/api/v1/clients/[id]/reminder-settings/route";
import { createOwnerSessionCookie } from "@/test/owner-session";

let cookie = "";
const CLIENT_ID = "00000000-0000-4000-8000-000000000101";

beforeAll(async () => {
  cookie = await createOwnerSessionCookie();
});

describe("remaining protected contract reads", () => {
  it("rejects unauthenticated dashboard access", async () => {
    const response = await dashboard(
      new NextRequest("http://localhost/api/v1/dashboard/summary"),
    );
    expect(response.status).toBe(401);
  });

  it("lists alerts, templates, retainers, and reminder settings", async () => {
    const headers = { cookie };
    expect(
      (
        await listAlerts(
          new NextRequest("http://localhost/api/v1/operational-alerts", { headers }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await dashboard(
          new NextRequest("http://localhost/api/v1/dashboard/summary", { headers }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await templates(
          new NextRequest("http://localhost/api/v1/reminder-templates", { headers }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await retainers(
          new NextRequest("http://localhost/api/v1/retainers", { headers }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await reminderSettings(
          new NextRequest(
            `http://localhost/api/v1/clients/${CLIENT_ID}/reminder-settings`,
            { headers },
          ),
          { params: Promise.resolve({ id: CLIENT_ID }) },
        )
      ).status,
    ).toBe(200);
  });
});
