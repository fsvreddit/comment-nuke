import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { handleMopCommentsForm } from "./mopComments";

export const formRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Form,
        formName: "mopComments",
        path: "/internal/forms/mop-comments",
        handler: handleMopCommentsForm,
    },
];
