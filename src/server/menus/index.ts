import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { handleMopCommentsMenu } from "./mopComments";

export const menuRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Menu,
        path: "/internal/menus/mop-comments",
        handler: handleMopCommentsMenu,
    },
];
