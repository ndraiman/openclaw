import type { ResolvedSlackAccount } from "../../accounts.js";
import type { SlackMonitorContext } from "../context.js";
import { resolveSlackUserAllowed } from "../allow-list.js";

/**
 * Registers the Slack App Home Tab (`app_home_opened`) event handler
 * and a block_actions handler for the status button.
 */
export function registerSlackHomeTab(params: {
  ctx: SlackMonitorContext;
  account: ResolvedSlackAccount;
}) {
  const { ctx } = params;

  ctx.app.event("app_home_opened", async ({ event, client }) => {
    try {
      const userId = event.user;
      const userAllowed = resolveSlackUserAllowed({
        allowList: ctx.allowFrom,
        userId,
      });

      if (userAllowed) {
        await client.views.publish({
          token: ctx.botToken,
          user_id: userId,
          view: {
            type: "home",
            blocks: [
              {
                type: "header",
                text: { type: "plain_text", text: "🦉 OpenClaw", emoji: true },
              },
              { type: "divider" },
              {
                type: "section",
                text: {
                  type: "mrkdwn",
                  text: "Welcome! Use the button below to check the bot status.",
                },
                accessory: {
                  type: "button",
                  text: { type: "plain_text", text: "📊 Status", emoji: true },
                  action_id: "openclaw_home_status",
                },
              },
            ],
          },
        });
      } else {
        await client.views.publish({
          token: ctx.botToken,
          user_id: userId,
          view: {
            type: "home",
            blocks: [
              {
                type: "section",
                text: {
                  type: "mrkdwn",
                  text: "You don't have access to this bot. Contact an admin.",
                },
              },
            ],
          },
        });
      }
    } catch (err) {
      ctx.logger.error({ err }, "Failed to publish App Home tab");
    }
  });

  // action() may not be available in minimal test mocks
  if (typeof ctx.app.action !== "function") {
    return;
  }

  ctx.app.action("openclaw_home_status", async ({ ack, body, client }) => {
    await ack();
    try {
      if (body.type !== "block_actions" || !body.user?.id) {
        return;
      }
      await client.chat.postEphemeral({
        token: ctx.botToken,
        channel: body.user.id,
        user: body.user.id,
        text: "⏳ `/status` command triggered from App Home. (Deep integration coming soon.)",
      });
    } catch (err) {
      ctx.logger.error({ err }, "Failed to handle openclaw_home_status action");
    }
  });
}
