import { beforeEach, describe, expect, test, vi } from "vitest";

const { getCurrentUsername } = vi.hoisted(() => ({
    getCurrentUsername: vi.fn(),
}));

vi.mock("@devvit/web/server", () => ({
    reddit: {
        getCurrentUsername,
    },
}));

import { handleNuke } from "./commentMop.js";
import { NukeProps } from "./types.js";
import { UiResponse } from "@devvit/web/shared";

function toastText (result: UiResponse): string | undefined {
    const { showToast } = result;
    if (typeof showToast === "string") {
        return showToast;
    }
    return showToast?.text;
}

interface MockComment {
    id: string;
    parentId: string;
    body: string;
    removed: boolean;
    locked: boolean;
    isDistinguished: () => boolean;
    remove: () => Promise<void>;
    lock: () => Promise<void>;
    replies: { all: () => Promise<MockComment[]> };
}

function createMockComment (options: {
    id: string;
    replies?: MockComment[];
    remove?: () => Promise<void>;
    lock?: () => Promise<void>;
}): MockComment {
    return {
        id: options.id,
        parentId: "t1_parent",
        body: "test",
        removed: false,
        locked: false,
        isDistinguished: () => false,
        remove: options.remove ?? (() => Promise.resolve()),
        lock: options.lock ?? (() => Promise.resolve()),
        replies: {
            all: () => Promise.resolve(options.replies ?? []),
        },
    };
}

describe("handleNuke", () => {
    beforeEach(() => {
        getCurrentUsername.mockReset();
        getCurrentUsername.mockResolvedValue("mod_user");
    });

    test("continues processing and reports partial failures when an action rejects", async () => {
        const failingReply = createMockComment({
            id: "t1_fail",
            remove: () => Promise.reject(new Error("remove failed")),
        });
        const successfulReply = createMockComment({ id: "t1_ok" });
        const target = createMockComment({
            id: "t1_root",
            replies: [failingReply, successfulReply],
        });

        const result = await handleNuke({
            remove: true,
            lock: false,
            skipDistinguished: false,
            skipAlreadyActioned: false,
            target: target as unknown as NukeProps["target"],
        });

        expect(toastText(result)).toContain("Completed with issues");
        expect(toastText(result)).toContain("1 action and 0 subtrees failed");
        expect(toastText(result)).toContain("3 comments");
    });

    test("continues processing when an action throws synchronously", async () => {
        const lockSpy = vi.fn(() => Promise.resolve());
        const target = createMockComment({
            id: "t1_sync_throw",
            remove: () => {
                throw new Error("sync throw");
            },
            lock: lockSpy,
        });

        const result = await handleNuke({
            remove: true,
            lock: true,
            skipDistinguished: false,
            skipAlreadyActioned: false,
            target: target as unknown as NukeProps["target"],
        });

        expect(lockSpy).toHaveBeenCalledOnce();
        expect(toastText(result)).toContain("Completed with issues");
        expect(toastText(result)).toContain("1 action and 0 subtrees failed");
        expect(toastText(result)).toContain("1 actions succeeded");
    });

    test("continues processing when a subtree fetch fails", async () => {
        const failingBranch = createMockComment({
            id: "t1_branch_fail",
            replies: [],
        });
        failingBranch.replies.all = () => Promise.reject(new Error("fetch failed"));

        const healthyBranch = createMockComment({ id: "t1_branch_ok" });

        const target = createMockComment({
            id: "t1_root_branches",
            replies: [failingBranch, healthyBranch],
        });

        const result = await handleNuke({
            remove: true,
            lock: false,
            skipDistinguished: false,
            skipAlreadyActioned: false,
            target: target as unknown as NukeProps["target"],
        });

        expect(toastText(result)).toContain("Completed with issues");
        expect(toastText(result)).toContain("0 actions and 1 subtree failed");
        expect(toastText(result)).toContain("3 comments");
    });
});
