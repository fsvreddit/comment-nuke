import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { onModAction } from "../triggers";
import { handleMopCommentsMenu } from "../menus";
import { handleMopCommentsForm } from "../forms";

export const routes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Trigger,
        triggerType: "onModAction",
        path: "/internal/triggers/mod-action",
        handler: onModAction,
    },
    {
        type: DevvitRouteType.Menu,
        path: "/internal/menus/mop-comments",
        handler: handleMopCommentsMenu,
    },
    {
        type: DevvitRouteType.Form,
        formName: "mopComments",
        path: "/internal/forms/mop-comments",
        handler: handleMopCommentsForm,
    },
];
