import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { SchedulerJob } from "../core";
import { handleUpgradeNotifier } from "@fsvreddit/fsv-devvit-web-helpers";

export const taskRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Task,
        jobName: SchedulerJob.UpgradeNotifier,
        path: "/internal/tasks/upgrade-notifier",
        handler: handleUpgradeNotifier,
    },
];
