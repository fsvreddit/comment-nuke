import { DevvitRouteDefinition, DevvitRouteType } from "devvit-routes-helper";
import { handleMopCommentsForm } from "./mopComments";

export enum FormNames {
    MopComments = "mopComments",
}

export const formRoutes: DevvitRouteDefinition = [
    {
        type: DevvitRouteType.Form,
        formName: FormNames.MopComments,
        path: "/internal/forms/mop-comments",
        handler: handleMopCommentsForm,
    },
];
