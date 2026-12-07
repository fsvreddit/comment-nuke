import { TriggerResponse } from "@devvit/web/shared";
import { Context } from "hono";
import { handleInstallTasks } from "../core";

export const onAppInstallOrUpgrade = async (c: Context) => {
    await handleInstallTasks();

    return c.json<TriggerResponse>({ message: "install or upgrade handled" }, 200);
};
