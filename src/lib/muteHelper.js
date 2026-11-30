/**
 * Shared Mute Helper for StrawChat Client
 * Used by in-app toasts, sounds, and UI indicators.
 *
 * @param {object|null} settings ChatSettings object with { mutedUntil, isMuted }
 * @param {Date|number|string} [now=new Date()] Optional reference date
 * @returns {boolean} true if currently muted, false otherwise
 */
export const isMuted = (settings, now = new Date()) => {
    if (!settings) return false;

    if (settings.isMuted === true) return true;

    const val = settings.mutedUntil;
    if (val === null || val === undefined || val === false) return false;

    if (typeof val === "string") {
        const lower = val.trim().toLowerCase();
        if (lower === "forever" || lower === "always" || lower === "indefinite") {
            return true;
        }
    }

    if (val === true) return true;

    const muteDate = val instanceof Date ? val : new Date(val);
    if (isNaN(muteDate.getTime())) {
        return false;
    }

    const nowDate = now instanceof Date ? now : new Date(now);
    return muteDate.getTime() > nowDate.getTime();
};

export default { isMuted };
