import { DevvitRouteDefinition } from "devvit-routes-helper";
import { triggerRoutes } from "../triggers";
import { menuRoutes } from "../menus";
import { formRoutes } from "../forms";
import { taskRoutes } from "../tasks";

export const routes: DevvitRouteDefinition = [
    ...triggerRoutes,
    ...taskRoutes,
    ...menuRoutes,
    ...formRoutes,
];
