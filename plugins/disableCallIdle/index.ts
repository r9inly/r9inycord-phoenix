import { sendGatewayPayload } from "@api/Gateway";
import { ChannelStore, GuildStore, PresenceStore, UserStore, VoiceStateStore } from "@api/Stores";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

let trackedVoiceChannelId: string | null = null;
let keepAliveTimer: number | null = null;

function currentVoiceChannelId(): string | null {
    const me = UserStore.getCurrentUser();
    const fromStore = me?.id ? VoiceStateStore.getVoiceStateForUser(me.id)?.channel_id : null;
    return typeof fromStore === "string" ? fromStore : trackedVoiceChannelId;
}

// When you go idle in a server call, Phoenix moves you to the server's AFK
// channel itself by sending a voice state update with the AFK channel. This
// keeps you in the channel you were in instead. Joining the AFK channel when
// you're not in a call still works, and so does leaving.
function afkChannelFor(guildId: string | null | undefined): string | null {
    if (!guildId) return null;
    const afk = GuildStore.getGuild(String(guildId))?.afk_channel_id;
    return afk ? String(afk) : null;
}

function isAfkMove(data: Record<string, any>): string | null {
    const target = typeof data?.channel_id === "string" ? data.channel_id : null;
    if (!target) return null;
    const guildId = data.guild_id ?? ChannelStore.getChannel(target)?.guild_id;
    if (afkChannelFor(guildId) !== target) return null;
    const current = currentVoiceChannelId();
    if (!current || current === target) return null;
    const currentGuild = ChannelStore.getChannel(current)?.guild_id;
    if (currentGuild && String(currentGuild) !== String(guildId)) return null;
    return current;
}

function isInVoice(): boolean {
    const me = UserStore.getCurrentUser();
    if (me?.id && VoiceStateStore.getVoiceStateForUser(me.id)?.channel_id) return true;
    return trackedVoiceChannelId !== null;
}

function sendActivePresenceKeepAlive(): void {
    if (!isInVoice()) return;
    try {
        const st = PresenceStore.getStatus();
        const curStatus = st?.status === "idle" ? "online" : (st?.status || "online");
        sendGatewayPayload(3, {
            since: null,
            activities: Array.isArray(st?.activities) ? st.activities : [],
            status: curStatus,
            afk: false,
        });
    } catch {
        // Gateway not ready yet
    }
}

definePlugin({
    name: "DisableCallIdle",
    description: "Disables automatically getting kicked from a DM voice call after 3 minutes and being moved to an AFK voice channel.",
    tags: ["Voice", "Utility"],
    authors: [Devs.Nuckyz],
    isVencord: true,

    start() {
        const me = UserStore.getCurrentUser();
        trackedVoiceChannelId = me?.id ? (VoiceStateStore.getVoiceStateForUser(me.id)?.channel_id ?? null) : null;
        if (keepAliveTimer !== null) clearInterval(keepAliveTimer);
        keepAliveTimer = setInterval(sendActivePresenceKeepAlive, 180_000);
    },

    stop() {
        trackedVoiceChannelId = null;
        if (keepAliveTimer !== null) {
            clearInterval(keepAliveTimer);
            keepAliveTimer = null;
        }
    },

    gateway: {
        VOICE_STATE_UPDATE(data: Record<string, any>) {
            const me = UserStore.getCurrentUser();
            if (me?.id && data?.user_id === me.id) {
                trackedVoiceChannelId = typeof data.channel_id === "string" ? data.channel_id : null;
            }
        },
    },

    gatewaySend: {
        VOICE_STATE_UPDATE(data: Record<string, any>) {
            if (data && typeof data === "object" && "channel_id" in data) {
                trackedVoiceChannelId = typeof data.channel_id === "string" ? data.channel_id : null;
            }
        },
    },

    gatewaySendBefore: {
        VOICE_STATE_UPDATE(d: Record<string, any>) {
            if (!d || typeof d !== "object") return;
            const stayIn = isAfkMove(d);
            if (!stayIn) return;
            // Ask to stay in the current channel instead of moving to AFK, so
            // Discord and Phoenix both keep you where you were.
            d.channel_id = stayIn;
            return d;
        },
        PRESENCE_UPDATE(d: Record<string, any>) {
            if (!d || typeof d !== "object") return;
            if (isInVoice() && (d.afk === true || d.status === "idle")) {
                d.afk = false;
                if (d.status === "idle") d.status = "online";
                d.since = null;
                return d;
            }
        },
    },
});
