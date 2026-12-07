import { describe, expect, test } from "vitest";

import devvitConfig from "../../../devvit.json";
import { AppSetting } from "./settings.js";

type SettingNode = { type: string; fields?: Record<string, unknown> };

function flattenSettingKeys (settings: Record<string, SettingNode>): string[] {
    return Object.entries(settings).flatMap(([key, value]) => value.type === "group" && value.fields ? Object.keys(value.fields) : [key]);
}

function getAppSettingValues (): string[] {
    return Object.values(AppSetting).sort();
}

function getMissingValues (source: string[], target: string[]): string[] {
    const targetSet = new Set(target);
    return source.filter(value => !targetSet.has(value)).sort();
}

describe("App settings parity", () => {
    test("devvit.json settings are all represented in AppSetting", () => {
        const devvitSettings = flattenSettingKeys(devvitConfig.settings.subreddit).sort();
        const appSettings = getAppSettingValues();

        expect(
            getMissingValues(devvitSettings, appSettings),
            "Missing in AppSetting enum",
        ).toEqual([]);
    });

    test("AppSetting entries are all represented in devvit.json settings", () => {
        const devvitSettings = flattenSettingKeys(devvitConfig.settings.subreddit).sort();
        const appSettings = getAppSettingValues();

        expect(
            getMissingValues(appSettings, devvitSettings),
            "Missing in devvit.json settings",
        ).toEqual([]);
    });
});
