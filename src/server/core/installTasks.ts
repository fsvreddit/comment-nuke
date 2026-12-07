import { scheduler } from "@devvit/web/server";
import { AppSetting, SchedulerJob } from ".";
import { UpgradeNotifierData } from "@fsvreddit/fsv-devvit-web-helpers";

export async function handleInstallTasks () {
    const allPossibleJobs = Object.values(SchedulerJob) as string[];

    const jobsToCancel = await scheduler.listJobs().then(jobs => jobs.filter(job => "cron" in job || !allPossibleJobs.includes(job.name)));
    await Promise.all(jobsToCancel.map(job => scheduler.cancelJob(job.id)));
    console.log(`App Install: Cancelled ${jobsToCancel.length} existing cron or nonexistent jobs.`);

    const randomMinute = Math.floor(Math.random() * 60);
    const randomHour = Math.floor(Math.random() * 24);

    await scheduler.runJob<UpgradeNotifierData>({
        name: SchedulerJob.UpgradeNotifier,
        cron: `${randomMinute} ${randomHour} * * *`,
        data: {
            appFriendlyName: "Comment Mop",
            settingName: AppSetting.UpgradeNotifier,
        },
    });
}
