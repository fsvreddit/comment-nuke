import { Comment, Post, reddit } from "@devvit/web/server";
import { UiResponse } from "@devvit/web/shared";
import pluralize from "pluralize";
import { NukeProps } from ".";

interface ActionResult {
    promises: Promise<void>[];
    commentsActioned: number;
    subtreeFailures: number;
}

function queueAction (promises: Promise<void>[], action: () => Promise<void>) {
    try {
        promises.push(action());
    } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        promises.push(Promise.reject(error));
    }
}

async function actionAllCommentsInThread (comment: Comment, nukeProps: NukeProps): Promise<ActionResult> {
    const promises: Promise<void>[] = [];
    let actioned = false;

    if (comment.body !== "[deleted]") {
        if (nukeProps.remove && (!nukeProps.skipDistinguished || !comment.isDistinguished()) && (!nukeProps.skipAlreadyActioned || !comment.removed)) {
            queueAction(promises, () => comment.remove());
            actioned = true;
        }

        if (nukeProps.lock && (!nukeProps.skipAlreadyActioned || !comment.locked)) {
            queueAction(promises, () => comment.lock());
            actioned = true;
        }
    }

    let replies: Comment[];
    try {
        replies = await comment.replies.all();
    } catch (e) {
        console.warn(`${comment.id}: Failed to fetch replies for subtree:`, e);
        return {
            promises,
            commentsActioned: actioned ? 1 : 0,
            subtreeFailures: 1,
        };
    }

    const settledActions = await Promise.allSettled(replies.map(reply => actionAllCommentsInThread(reply, nukeProps)));
    const fulfilledActions = settledActions.filter((action): action is PromiseFulfilledResult<ActionResult> => action.status === "fulfilled");
    const rejectedActions = settledActions.filter(action => action.status === "rejected");

    if (rejectedActions.length > 0) {
        console.warn(`${comment.id}: ${rejectedActions.length} ${pluralize("subtree", rejectedActions.length)} failed during traversal.`);
    }

    return {
        promises: [...promises, ...fulfilledActions.map(action => action.value.promises).flat()],
        commentsActioned: (actioned ? 1 : 0) + fulfilledActions.reduce((sum, action) => sum + action.value.commentsActioned, 0),
        subtreeFailures: rejectedActions.length + fulfilledActions.reduce((sum, action) => sum + action.value.subtreeFailures, 0),
    };
}

async function actionAllCommentsInPost (post: Post, nukeProps: NukeProps): Promise<ActionResult> {
    let replies: Comment[];
    try {
        replies = await post.comments.all();
    } catch (e) {
        console.warn(`${post.id}: Failed to fetch comments for post:`, e);
        return {
            promises: [],
            commentsActioned: 0,
            subtreeFailures: 1,
        };
    }

    const settledActions = await Promise.allSettled(replies.map(reply => actionAllCommentsInThread(reply, nukeProps)));
    const fulfilledActions = settledActions.filter((action): action is PromiseFulfilledResult<ActionResult> => action.status === "fulfilled");
    const rejectedActions = settledActions.filter(action => action.status === "rejected");

    if (rejectedActions.length > 0) {
        console.warn(`${post.id}: ${rejectedActions.length} ${pluralize("subtree", rejectedActions.length)} failed during traversal.`);
    }

    return {
        promises: fulfilledActions.map(action => action.value.promises).flat(),
        commentsActioned: fulfilledActions.reduce((sum, action) => sum + action.value.commentsActioned, 0),
        subtreeFailures: rejectedActions.length + fulfilledActions.reduce((sum, action) => sum + action.value.subtreeFailures, 0),
    };
}

export async function handleNuke (nukeProps: NukeProps): Promise<UiResponse> {
    const start = Date.now();

    if (!nukeProps.remove && !nukeProps.lock) {
        return {
            showToast: {
                text: "No action selected! Please select remove and/or lock.",
            },
        };
    }

    try {
        let actionResult: ActionResult;

        if ("parentId" in nukeProps.target) { // A good check for comments vs. posts
            actionResult = await actionAllCommentsInThread(nukeProps.target, nukeProps);
        } else {
            actionResult = await actionAllCommentsInPost(nukeProps.target, nukeProps);
        }

        const commentGatherEnd = Date.now();
        console.log(`${nukeProps.target.id}: Gathered ${actionResult.promises.length} ${pluralize("promises", actionResult.promises.length)} in ${commentGatherEnd - start}ms`);
        if (actionResult.promises.length === 0) {
            console.log(`${nukeProps.target.id}: No comments found to mop.`);
            return {
                showToast: {
                    text: "No comments found to mop.",
                },
            };
        }

        const results = await Promise.allSettled(actionResult.promises);
        const failedActions = results.filter(result => result.status === "rejected").length;
        const successfulActions = results.length - failedActions;
        const totalFailures = failedActions + actionResult.subtreeFailures;

        const nukeEnd = Date.now();

        const currentUsername = await reddit.getCurrentUsername();

        let toastVerbage: string;
        if (nukeProps.lock && nukeProps.remove) {
            toastVerbage = "removed and locked";
        } else {
            toastVerbage = nukeProps.lock ? "locked" : "removed";
        }

        if (totalFailures > 0) {
            console.warn(`${nukeProps.target.id}: /u/${currentUsername} partially completed mop in ${nukeEnd - commentGatherEnd}ms (${failedActions}/${results.length} ${pluralize("action", results.length)} failed, ${actionResult.subtreeFailures} ${pluralize("subtree", actionResult.subtreeFailures)} failed).`);
            return {
                showToast: {
                    text: `Completed with issues: ${failedActions} ${pluralize("action", failedActions)} and ${actionResult.subtreeFailures} ${pluralize("subtree", actionResult.subtreeFailures)} failed while attempting to ${toastVerbage} ${actionResult.commentsActioned} ${pluralize("comment", actionResult.commentsActioned)} (${successfulActions} actions succeeded). Refresh the page to review.`,
                },
            };
        }

        console.log(`${nukeProps.target.id}: /u/${currentUsername} successfully ${toastVerbage} ${actionResult.commentsActioned} ${pluralize("comment", actionResult.commentsActioned)} in ${nukeEnd - commentGatherEnd}ms.`);

        return {
            showToast: {
                text: `Successfully ${toastVerbage} ${actionResult.commentsActioned} ${pluralize("comment", actionResult.commentsActioned)}! Refresh the page to see the cleanup.`,
                appearance: "success",
            },
        };
    } catch (e) {
        console.error(`${nukeProps.target.id}: Failed to nuke comments after ${Date.now() - start}ms:`, e);
        return {
            showToast: {
                text: "Mop failed! Please try again later.",
            },
        };
    }
}
