import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { onModAction } from "./modAction.js";
import { onAppInstallOrUpgrade } from "./appInstallOrUpgrade.js";

export const triggerRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onAppInstall",
        path: "/internal/triggers/app-install",
        handler: onAppInstallOrUpgrade,
    },
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onAppUpgrade",
        path: "/internal/triggers/app-upgrade",
        handler: onAppInstallOrUpgrade,
    },
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onModAction",
        path: "/internal/triggers/mod-action",
        handler: onModAction,
    },
];
