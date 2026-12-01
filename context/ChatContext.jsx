import { createContext, useContext, useDebugValue, useEffect, useRef, useState, useCallback } from "react";
import { AuthContext } from "./AuthContext";
import toast from "react-hot-toast";
import {
    isPushSupported,
    getNotificationPermission,
    subscribeDeviceToPush,
    unsubscribeDeviceFromPush,
    getExistingSubscription,
    isIosSafari
} from "../src/utils/pushManager";


export const PRESET_THEMES = [
    { id: 'theme_treasure_map', name: 'One Piece Treasure Map', preview: '/parchment_texture.jpg', url: '/parchment_texture.jpg' },
    { id: 'theme_1', name: 'Grand Line Voyage', preview: '/chat_theme/26035.jpg', url: '/chat_theme/26035.jpg' },
    { id: 'theme_2', name: 'Straw Hat Odyssey', preview: '/chat_theme/27SeS-3N0OrZ2S-2XzAXnpyyDIc7GBSozjXHN_yWytmA27tgNDEr949wlz0wFJch9iqq57R3SxhRWFwVjKsyweYmxxHk8CQuSkNbQPcbX84F2JOInDIvYNPzI4iJ7N_FW7sqv3kb1DUOB-o3nl4FpI1fsyMLU2m2V7FxXGpQ3De-ZM29vYTvPo8Vp5ZiMOZg.jpg', url: '/chat_theme/27SeS-3N0OrZ2S-2XzAXnpyyDIc7GBSozjXHN_yWytmA27tgNDEr949wlz0wFJch9iqq57R3SxhRWFwVjKsyweYmxxHk8CQuSkNbQPcbX84F2JOInDIvYNPzI4iJ7N_FW7sqv3kb1DUOB-o3nl4FpI1fsyMLU2m2V7FxXGpQ3De-ZM29vYTvPo8Vp5ZiMOZg.jpg' },
    { id: 'theme_3', name: 'Thousand Sunny Fleet', preview: '/chat_theme/55hSoTKoTPzK0dP3CmQOcPKxtIZ6um5TvnyMDrLiXmUZ1bqPXNn-ndasxizyCYA-BYmqNPmZZ9RRD4cb2x3jAS0mBDgrtAJJQjFCpZ9MB5bsoHooU0hUjLQojKGfVWXZtpl3ErIVhyEYEpHQpT4k6naDkoMH9DtRkJUMRB3ax_ccqGTU6sIuqYoRKC7lW00P.jpg', url: '/chat_theme/55hSoTKoTPzK0dP3CmQOcPKxtIZ6um5TvnyMDrLiXmUZ1bqPXNn-ndasxizyCYA-BYmqNPmZZ9RRD4cb2x3jAS0mBDgrtAJJQjFCpZ9MB5bsoHooU0hUjLQojKGfVWXZtpl3ErIVhyEYEpHQpT4k6naDkoMH9DtRkJUMRB3ax_ccqGTU6sIuqYoRKC7lW00P.jpg' },
    { id: 'theme_4', name: 'Pirate Kingdom', preview: '/chat_theme/9MLqc4nyKBs8LWkkyaAyQXM9_9w7gBRA73RgchfMinGJaCQ2d3mINTHs4q_yRlbmo76hUggNvUEbv1QWR1O4D5UU6si_e2ttGPd7ZDlra0sg4QdPylK6Wdc6Tex74iPqrwC-xN79t3frhjg9rLPoHP3oxQTLfu0EpT7R7HgpVW7BWWAGCaY8WMiXxlSHzKuE.jpg', url: '/chat_theme/9MLqc4nyKBs8LWkkyaAyQXM9_9w7gBRA73RgchfMinGJaCQ2d3mINTHs4q_yRlbmo76hUggNvUEbv1QWR1O4D5UU6si_e2ttGPd7ZDlra0sg4QdPylK6Wdc6Tex74iPqrwC-xN79t3frhjg9rLPoHP3oxQTLfu0EpT7R7HgpVW7BWWAGCaY8WMiXxlSHzKuE.jpg' },
    { id: 'theme_5', name: 'Wano Country Samurai', preview: '/chat_theme/AG8FhUrbVZvjnosQ-ucZAJDkhOYARkbhWEPsxwI5NJd0zS5O_leZPIehC2L1uzWRF6EAGKqGYahNcj9D9LD78ZEFq5vPKI1tIly2-YziuOKDFBucCkgGcK3oaehyqeYKdD6XRuJD4Snscxz7cLRyl_6eM8ye-k5pSCbv4GioCN89p1D7TaCRVRK-XKd42LAQ.jpg', url: '/chat_theme/AG8FhUrbVZvjnosQ-ucZAJDkhOYARkbhWEPsxwI5NJd0zS5O_leZPIehC2L1uzWRF6EAGKqGYahNcj9D9LD78ZEFq5vPKI1tIly2-YziuOKDFBucCkgGcK3oaehyqeYKdD6XRuJD4Snscxz7cLRyl_6eM8ye-k5pSCbv4GioCN89p1D7TaCRVRK-XKd42LAQ.jpg' },
    { id: 'theme_6', name: 'Ocean Horizon', preview: '/chat_theme/BOEunx7ODnRCiNWFYlE2zO6d6K4pNWwO5B0Gy-b-ZbO8XD3SrnEUrUjnk7a6u9nN1tn-Sftpv3oIsI2qADDhRCisxsDytx3OxQmh0_0s_XldBqxR_gcH9o9dQsb7wlt-G0r6p2EWjXxqcOLpRJOXz87TtP9z9SowTXBhWGGPNHILo2wn2G9Qg803YjeRuHOb.jpg', url: '/chat_theme/BOEunx7ODnRCiNWFYlE2zO6d6K4pNWwO5B0Gy-b-ZbO8XD3SrnEUrUjnk7a6u9nN1tn-Sftpv3oIsI2qADDhRCisxsDytx3OxQmh0_0s_XldBqxR_gcH9o9dQsb7wlt-G0r6p2EWjXxqcOLpRJOXz87TtP9z9SowTXBhWGGPNHILo2wn2G9Qg803YjeRuHOb.jpg' },
    { id: 'theme_7', name: 'Red Hair Fleet', preview: '/chat_theme/bqRHGf7K_4YiSejAvsj2d8Erh0Wh_WIVsi9xeEknsFguNDgnz8HOM6esDvbousEbotzCNvgIQoVjGjoyp440fGVRBDnoR7u1R8LJynHe3iGz2vrC9PBBkhg_WvWIi1bHB0QffD9JHduONQvql2gpVU4_34uHOmiPQqfFLi_OhXMhNOnqe8AydGs3sSEZUfvV.jpg', url: '/chat_theme/bqRHGf7K_4YiSejAvsj2d8Erh0Wh_WIVsi9xeEknsFguNDgnz8HOM6esDvbousEbotzCNvgIQoVjGjoyp440fGVRBDnoR7u1R8LJynHe3iGz2vrC9PBBkhg_WvWIi1bHB0QffD9JHduONQvql2gpVU4_34uHOmiPQqfFLi_OhXMhNOnqe8AydGs3sSEZUfvV.jpg' },
    { id: 'theme_8', name: 'Tony Tony Chopper', preview: '/chat_theme/chopper.jpg', url: '/chat_theme/chopper.jpg' },
    { id: 'theme_9', name: 'Marineford Dawn', preview: '/chat_theme/DSQ0rG40AhSqAEhi3Ma1Wx0dw4_GpcqMmQuWua4aB0OSl7kG2zX693QdovsIwgsTPnklg05ZvX0fxpAIoKMONf23rUq4Q45TjsJtFo5BzGeR_DGDTuewkEvEuNCNhyZPiHwzCWimzHIyK6SIWtCxIQ-C8RPeHjb-wCeEqeGk5hBEzPA7yYWRaRAh5LB_5pc5.jpg', url: '/chat_theme/DSQ0rG40AhSqAEhi3Ma1Wx0dw4_GpcqMmQuWua4aB0OSl7kG2zX693QdovsIwgsTPnklg05ZvX0fxpAIoKMONf23rUq4Q45TjsJtFo5BzGeR_DGDTuewkEvEuNCNhyZPiHwzCWimzHIyK6SIWtCxIQ-C8RPeHjb-wCeEqeGk5hBEzPA7yYWRaRAh5LB_5pc5.jpg' },
    { id: 'theme_10', name: 'Going Merry Memories', preview: '/chat_theme/DTyT80TcM0nW3FHnIkjlNxB1G5awfT6gMWCBD-fg-ioJXYf73lKE-wcy_y5KxqWgP-J3_oftbuDMWdPEbxCliZwEGvGU7F75QolqQYhT3v-I7TeoQ3qkY2F5U4pTcuRB5XdcsfzAYaIySYsMnqTrcsqco66aP9Bg_94alGJlPmcebXilGJBfPUWdLId3JKU8.jpg', url: '/chat_theme/DTyT80TcM0nW3FHnIkjlNxB1G5awfT6gMWCBD-fg-ioJXYf73lKE-wcy_y5KxqWgP-J3_oftbuDMWdPEbxCliZwEGvGU7F75QolqQYhT3v-I7TeoQ3qkY2F5U4pTcuRB5XdcsfzAYaIySYsMnqTrcsqco66aP9Bg_94alGJlPmcebXilGJBfPUWdLId3JKU8.jpg' },
    { id: 'theme_11', name: 'Grand Line Voyage II', preview: '/chat_theme/gyUPJSiceZ4hBcvg6LVtfMbbSocbIZpzeS1xBDp3YT8hEJwrCc--KQn6iTldes40U7ee64DHhV7Yv7dThuFamRiMiQIWfrY3YH0IPJo0SRvDcJzjA9xBsuym8Z9TkwE5TcOy-cR3Z5FxaTJWLth5jcWvJwFf_FzyoKyqEFhLeuYKOjIjR-PzXvKqIBmo54Ev.jpg', url: '/chat_theme/gyUPJSiceZ4hBcvg6LVtfMbbSocbIZpzeS1xBDp3YT8hEJwrCc--KQn6iTldes40U7ee64DHhV7Yv7dThuFamRiMiQIWfrY3YH0IPJo0SRvDcJzjA9xBsuym8Z9TkwE5TcOy-cR3Z5FxaTJWLth5jcWvJwFf_FzyoKyqEFhLeuYKOjIjR-PzXvKqIBmo54Ev.jpg' },
    { id: 'theme_12', name: 'Skypiea Clouds', preview: '/chat_theme/hTUtZifeqYQiEXAXI0SOlLQeaV6dbAHnbkjHeN4RhL1OOnSOw_DBXXRqrSTlDoSx5wqpS5YH-6QLND37b8JsdEqfrf7RsWvqd6Gp6VGo93GYz7BgjeFYmY0Q1OJFw4MTuFZU7TQYd67w7tHRRAZBBzMdANGW-d8WQqSfbfJHieKEvLqe2r62i3IXvxTu_E3T.jpg', url: '/chat_theme/hTUtZifeqYQiEXAXI0SOlLQeaV6dbAHnbkjHeN4RhL1OOnSOw_DBXXRqrSTlDoSx5wqpS5YH-6QLND37b8JsdEqfrf7RsWvqd6Gp6VGo93GYz7BgjeFYmY0Q1OJFw4MTuFZU7TQYd67w7tHRRAZBBzMdANGW-d8WQqSfbfJHieKEvLqe2r62i3IXvxTu_E3T.jpg' },
    { id: 'theme_13', name: 'Cat Burglar Nami', preview: '/chat_theme/nami.jpg', url: '/chat_theme/nami.jpg' },
    { id: 'theme_14', name: 'Navigator Nami', preview: '/chat_theme/nammii.jpg', url: '/chat_theme/nammii.jpg' },
    { id: 'theme_15', name: 'Pirate King Crown', preview: '/chat_theme/rBv3kc6Wx5K_iAaQ_TWv186X6dgSdmTq20sV9ClDhTC3ykq6f7Bp-9mTo0SbPnWow_HtdFFwJwC1XmLEKXx2Epn66EUmO1cSMbRdsX4JC5Y26uCxBTPIM56KxdARNJqbFqIqgfHVQUMMKlR2BsWH3TZzLlNdNEnbkSncTVkrPq9WgykVTWerxTNu-S3VXBsi.jpg', url: '/chat_theme/rBv3kc6Wx5K_iAaQ_TWv186X6dgSdmTq20sV9ClDhTC3ykq6f7Bp-9mTo0SbPnWow_HtdFFwJwC1XmLEKXx2Epn66EUmO1cSMbRdsX4JC5Y26uCxBTPIM56KxdARNJqbFqIqgfHVQUMMKlR2BsWH3TZzLlNdNEnbkSncTVkrPq9WgykVTWerxTNu-S3VXBsi.jpg' },
    { id: 'theme_16', name: 'Robin & Nami', preview: '/chat_theme/robi_namia.jpg', url: '/chat_theme/robi_namia.jpg' },
    { id: 'theme_17', name: 'Heart Pirates', preview: '/chat_theme/RRwfGNv1oOVHYz6H6APp6rDojDYHEUJ9cvqJKid3qrgeJZzBoyub4ijTTK4ShzzunmeUXmjoPw8UIYGY-bB6EKWzT25lf2beV6LZr-ePXvY_SfwHo7Bzwa5y57BGm98KwVosc5tZkLY3t5VTBU4JLj00F603Fk_9KYjyuFr848zbScwWC6AxiseWbM9Vn8je.jpg', url: '/chat_theme/RRwfGNv1oOVHYz6H6APp6rDojDYHEUJ9cvqJKid3qrgeJZzBoyub4ijTTK4ShzzunmeUXmjoPw8UIYGY-bB6EKWzT25lf2beV6LZr-ePXvY_SfwHo7Bzwa5y57BGm98KwVosc5tZkLY3t5VTBU4JLj00F603Fk_9KYjyuFr848zbScwWC6AxiseWbM9Vn8je.jpg' },
    { id: 'theme_18', name: 'Sunny Go Voyage', preview: '/chat_theme/T-NM5AppofFS6H2Eutm9fVNk6Z4aoZ2Ez69L_ORk47wrSe-hSKnUfZbuMsT6WskAuA1PCdDV8uF8g61oPU_whCI9_EmToP8oSDsYqSF8wbkR11bYFZx0kf28yMYEflAF8tAAZv-742H75WgpSPDpA0z2qAU-DGqgh4wDDn9YMsFilSkBggr7J2HrgHjfY5U8.jpg', url: '/chat_theme/T-NM5AppofFS6H2Eutm9fVNk6Z4aoZ2Ez69L_ORk47wrSe-hSKnUfZbuMsT6WskAuA1PCdDV8uF8g61oPU_whCI9_EmToP8oSDsYqSF8wbkR11bYFZx0kf28yMYEflAF8tAAZv-742H75WgpSPDpA0z2qAU-DGqgh4wDDn9YMsFilSkBggr7J2HrgHjfY5U8.jpg' },
    { id: 'theme_19', name: 'Doctor Chopper', preview: '/chat_theme/tony.jpg', url: '/chat_theme/tony.jpg' },
    { id: 'theme_20', name: 'Sabaody Archipelago', preview: '/chat_theme/XqdafdCuNz1G2YZtfm9tlqXHZd72VsoTVXwbM1iQ6wgeTn63wf8cuQcDMq3_GrbTgi9Os8pyvH-dK6DzTPFyJEN55eIScR9eJ5_iJXDkHgD8py7pBzq827FSsXsgvgp9O6EuU56JRSBKD8srpBt0zCYPV2uHo8-eclQIhy7UZi7Cv867BfJiCYlKxB9WTsLx.jpg', url: '/chat_theme/XqdafdCuNz1G2YZtfm9tlqXHZd72VsoTVXwbM1iQ6wgeTn63wf8cuQcDMq3_GrbTgi9Os8pyvH-dK6DzTPFyJEN55eIScR9eJ5_iJXDkHgD8py7pBzq827FSsXsgvgp9O6EuU56JRSBKD8srpBt0zCYPV2uHo8-eclQIhy7UZi7Cv867BfJiCYlKxB9WTsLx.jpg' },
    { id: 'theme_21', name: 'East Blue Horizon', preview: '/chat_theme/yeK89uZxSDsgQ8vC6ICTwcTQipPiKTJXJks5WLQkvx2_u5M3L653Hyn10wHRwFHRuzvUWE9khrQRpOq-hzvivnsqSTAwJSjKrZQKR0NSU-iU6DTicbff_YTyThmm4YDJ3_EYRzPFijifIJAGupAZpr2GJXcx9nLLT9Eb98B73ll704vLtUnAEeRGhyEQPFgV.jpg', url: '/chat_theme/yeK89uZxSDsgQ8vC6ICTwcTQipPiKTJXJks5WLQkvx2_u5M3L653Hyn10wHRwFHRuzvUWE9khrQRpOq-hzvivnsqSTAwJSjKrZQKR0NSU-iU6DTicbff_YTyThmm4YDJ3_EYRzPFijifIJAGupAZpr2GJXcx9nLLT9Eb98B73ll704vLtUnAEeRGhyEQPFgV.jpg' },
    { id: 'theme_22', name: 'New World Adventure', preview: '/chat_theme/zXoYdRSdy-mNnGCW6TmS0yG9MWSx4WvjEGrisKVPLM4uz_c7vTWkqRJkw_bNZm6wyiW5FlUF2Zt9YYGO3LpvJ2yf8wUirLHAqCum8T3DVFHjsXyvQNMqG8y_JKKHPjPcESbUZV2LkdCn7uT2NtKzQb3ayA1b3HlMujX4HL21V7od_YCTWDSo1HnxVToEPXtu.jpg', url: '/chat_theme/zXoYdRSdy-mNnGCW6TmS0yG9MWSx4WvjEGrisKVPLM4uz_c7vTWkqRJkw_bNZm6wyiW5FlUF2Zt9YYGO3LpvJ2yf8wUirLHAqCum8T3DVFHjsXyvQNMqG8y_JKKHPjPcESbUZV2LkdCn7uT2NtKzQb3ayA1b3HlMujX4HL21V7od_YCTWDSo1HnxVToEPXtu.jpg' },
];

export const ChatContext = createContext();

export const ChatProvider = ({ children }) => {

    const [messages, setMessages] = useState([]);
    const [users, setUsers] = useState([]);
    const [allUsers, setAllUsers] = useState([]);
    const [crews, setCrews] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [unseenMessages, setUnseenMessages] = useState({});
    const [lastMessages, setLastMessages] = useState({});
    const [unreadMentions, setUnreadMentions] = useState({});
    const [firstUnreadMention, setFirstUnreadMention] = useState({});
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const [isLoadingOlder, setIsLoadingOlder] = useState(false);
    const [targetJumpMessageId, setTargetJumpMessageId] = useState(null);
    const [disappearingSettings, setDisappearingSettings] = useState({});
    const [pinnedMessages, setPinnedMessages] = useState({});
    const [chatSettingsMap, setChatSettingsMap] = useState({});
    const [unlockedChatTokens, setUnlockedChatTokens] = useState({});
    const [blockedUsers, setBlockedUsers] = useState([]);
    const [privacySettings, setPrivacySettings] = useState({
        lastSeen: "Everyone",
        profilePic: "Everyone",
        bio: "Everyone",
        readReceipts: true,
        appearInSearch: true,
        status: "Mutual follows",
        pushEnabledPreview: true
    });
    const [statusFeed, setStatusFeed] = useState({ myStatuses: [], users: [] });
    const [isStatusLoading, setIsStatusLoading] = useState(false);
    const serverTimeOffsetRef = useRef(0);
    const selectedUserRef = useRef(selectedUser);

    useEffect(() => {
        selectedUserRef.current = selectedUser;
    }, [selectedUser]);

    // Per-chat custom themes (stored in localStorage)
    const [chatThemes, setChatThemes] = useState(() => {
        try {
            const saved = localStorage.getItem('gl_chat_themes');
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    const setChatTheme = (convId, themeUrl) => {
        setChatThemes(prev => {
            const updated = { ...prev };
            if (!themeUrl) {
                delete updated[convId];
            } else {
                updated[convId] = themeUrl;
            }
            try {
                localStorage.setItem('gl_chat_themes', JSON.stringify(updated));
            } catch (e) {
                console.error(e);
                toast.error('Browser storage is full. Remove an older custom wallpaper first.');
            }
            return updated;
        });
    };

    // User-uploaded custom wallpapers from local device (stored in localStorage)
    const [customThemes, setCustomThemes] = useState(() => {
        try {
            const saved = localStorage.getItem('gl_custom_chat_themes');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    const addCustomTheme = (dataUrl, name = 'My Wallpaper') => {
        const cleanName = (name || 'My Wallpaper').replace(/\.[^/.]+$/, '').slice(0, 40) || 'My Wallpaper';
        const newTheme = {
            id: `custom_${Date.now()}`,
            name: cleanName,
            preview: dataUrl,
            url: dataUrl,
            isCustom: true,
        };
        setCustomThemes(prev => {
            const updated = [newTheme, ...(prev || [])].slice(0, 12);
            try {
                localStorage.setItem('gl_custom_chat_themes', JSON.stringify(updated));
            } catch (e) {
                console.error(e);
                toast.error('Storage full! Could not save extra custom wallpaper.');
            }
            return updated;
        });
        return newTheme;
    };

    const removeCustomTheme = (themeId) => {
        setCustomThemes(prev => {
            const target = (prev || []).find(t => t.id === themeId);
            const updated = (prev || []).filter(t => t.id !== themeId);
            try {
                localStorage.setItem('gl_custom_chat_themes', JSON.stringify(updated));
            } catch (e) {
                console.error(e);
            }
            if (target?.url) {
                setChatThemes(curr => {
                    const next = { ...curr };
                    let changed = false;
                    Object.keys(next).forEach(k => {
                        if (next[k] === target.url) {
                            delete next[k];
                            changed = true;
                        }
                    });
                    if (changed) {
                        try {
                            localStorage.setItem('gl_chat_themes', JSON.stringify(next));
                        } catch {}
                    }
                    return changed ? next : curr;
                });
            }
            return updated;
        });
    };

    // Wallpaper display mode ('contain' = fit to screen without cutting, 'cover' = fill screen)
    const [chatThemeFit, setChatThemeFitState] = useState(() => {
        try {
            return localStorage.getItem('gl_chat_theme_fit') || 'contain';
        } catch {
            return 'contain';
        }
    });

    const setChatThemeFit = (fit) => {
        const validFit = fit === 'cover' ? 'cover' : 'contain';
        setChatThemeFitState(validFit);
        try {
            localStorage.setItem('gl_chat_theme_fit', validFit);
        } catch (e) {
            console.error(e);
        }
    };

    // Default chat theme applied to all users who have not set a custom override
    const [defaultChatTheme, setDefaultChatThemeState] = useState(() => {
        try {
            const saved = localStorage.getItem('gl_default_chat_theme');
            if (!saved || saved === '/chat_theme/chopper.jpg') {
                return '/parchment_texture.jpg';
            }
            return saved;
        } catch {
            return '/parchment_texture.jpg';
        }
    });

    const setDefaultChatTheme = (themeUrl) => {
        const urlToSave = themeUrl || '/parchment_texture.jpg';
        setDefaultChatThemeState(urlToSave);
        try {
            localStorage.setItem('gl_default_chat_theme', urlToSave);
        } catch (e) {
            console.error(e);
        }
    };

    const { axios, socket, authUser } = useContext(AuthContext);

    // Typing state: maps chatId (user ID or crew ID) to array of { id: senderId, name: senderName }
    const [typingUsers, setTypingUsers] = useState({});
    const lastTypingEmitRef = useRef(0);
    const typingTimeoutRef = useRef(null);
    const currentTypingTargetRef = useRef(null);
    const safetyTimersRef = useRef({});

    const stopTyping = () => {
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = null;
        }
        if (currentTypingTargetRef.current && socket?.connected) {
            socket.emit("typing:stop", currentTypingTargetRef.current);
            currentTypingTargetRef.current = null;
            lastTypingEmitRef.current = 0;
        }
    };

    const sendTyping = (action = 'typing') => {
        if (!socket?.connected || !selectedUser) return;

        const target = selectedUser.isGroup
            ? { crewId: selectedUser._id, action }
            : { recipientId: selectedUser._id, action };

        const now = Date.now();
        // For recording, emit immediately; for typing, throttle to at most once every 2 seconds
        if (action === 'recording' || now - lastTypingEmitRef.current >= 2000) {
            socket.emit("typing:start", target);
            lastTypingEmitRef.current = now;
            currentTypingTargetRef.current = target;
        }

        // For typing, reset 2-second inactivity timer; for recording, lifecycle is managed explicitly
        if (action === 'typing') {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
            typingTimeoutRef.current = setTimeout(() => {
                stopTyping();
            }, 2000);
        }
    };

    // Emit typing:stop on chat switch
    useEffect(() => {
        stopTyping();
    }, [selectedUser?._id]);

    // Emit typing:stop on disconnect or tab close
    useEffect(() => {
        const handleBeforeUnload = () => {
            stopTyping();
        };
        window.addEventListener("beforeunload", handleBeforeUnload);

        if (socket) {
            socket.on("disconnect", stopTyping);
        }

        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload);
            if (socket) {
                socket.off("disconnect", stopTyping);
            }
        };
    }, [socket]);

    // function to get all crews for logged in user
    const getCrews = async () => {
        try {
            const { data } = await axios.get("/api/crews");
            if (data.success) {
                setCrews(data.crews);
                if (data.unseenMessages) {
                    setUnseenMessages(prev => ({ ...prev, ...data.unseenMessages }));
                }
                if (data.lastMessages) {
                    setLastMessages(prev => ({ ...prev, ...data.lastMessages }));
                }
                if (data.unreadMentions) {
                    setUnreadMentions(prev => ({ ...prev, ...data.unreadMentions }));
                }
                if (data.firstUnreadMention) {
                    setFirstUnreadMention(prev => ({ ...prev, ...data.firstUnreadMention }));
                }
            }
        } catch (error) {
            console.error("Failed to load crews from backend", error);
        }
    };

    // Load crews for logged in user from backend
    useEffect(() => {
        if (authUser?._id) {
            getCrews();
        } else {
            setCrews([]);
        }
    }, [authUser]);

    // Function to create a new Crew / Group via backend API
    const createCrew = async (crewData) => {
        try {
            const memberIds = (crewData.members || [])
                .map(m => m._id)
                .filter(id => id && id !== authUser?._id);

            const { data } = await axios.post("/api/crews/create", {
                name: crewData.name || crewData.fullName,
                flag: crewData.flag || crewData.emblem || "🏴‍☠️",
                members: memberIds,
            });

            if (data.success) {
                const newCrew = data.crew;
                setCrews(prev => [newCrew, ...prev.filter(c => c._id !== newCrew._id)]);
                setSelectedUser(newCrew);
                if (socket) {
                    socket.emit("joinCrew", newCrew._id);
                }
                if (data.inauguralMsg) {
                    setMessages([data.inauguralMsg]);
                    setLastMessages(prev => ({
                        ...prev,
                        [newCrew._id]: data.inauguralMsg
                    }));
                } else {
                    await getMessages(newCrew._id);
                }
                return newCrew;
            } else {
                toast.error(data.message || "Failed to assemble crew");
                throw new Error(data.message);
            }
        } catch (err) {
            console.error("Error creating crew:", err);
            toast.error(err.response?.data?.message || err.message || "Failed to assemble crew");
            throw err;
        }
    };

    // Crew Management: update crew info (name, description, flag, iconUrl)
    const updateCrewInfo = async (crewId, info) => {
        try {
            const { data } = await axios.put(`/api/crews/${crewId}`, info);
            if (data.success) {
                setCrews(prev => prev.map(c => c._id === crewId ? { ...c, ...data.crew } : c));
                setSelectedUser(prev => (prev?._id === crewId ? { ...prev, ...data.crew } : prev));
                toast.success("Crew info updated successfully");
                return data.crew;
            } else {
                toast.error(data.message || "Failed to update crew info");
                throw new Error(data.message);
            }
        } catch (err) {
            console.error("updateCrewInfo error:", err);
            const msg = err.response?.data?.message || err.message || "Failed to update crew info";
            toast.error(msg);
            throw err;
        }
    };

    // Crew Management: add members
    const addCrewMembers = async (crewId, memberIds) => {
        try {
            const { data } = await axios.post(`/api/crews/${crewId}/members`, { members: memberIds });
            if (data.success) {
                if (data.crew) {
                    setCrews(prev => prev.map(c => c._id === crewId ? { ...c, ...data.crew } : c));
                    setSelectedUser(prev => (prev?._id === crewId ? { ...prev, ...data.crew } : prev));
                }
                const addedCount = data.added?.length || 0;
                if (addedCount > 0) {
                    toast.success(`Recruited ${addedCount} pirate${addedCount > 1 ? 's' : ''} aboard!`);
                }
                if (data.skipped?.length > 0) {
                    toast(`${data.skipped.length} pirate${data.skipped.length > 1 ? 's' : ''} skipped (${data.skipped[0].reason})`, { icon: 'ℹ️' });
                }
                return data;
            } else {
                toast.error(data.message || "Failed to add members");
                throw new Error(data.message);
            }
        } catch (err) {
            console.error("addCrewMembers error:", err);
            const msg = err.response?.data?.message || err.message || "Failed to add members";
            toast.error(msg);
            throw err;
        }
    };

    // Crew Management: remove member
    const removeCrewMember = async (crewId, targetUserId) => {
        try {
            const { data } = await axios.delete(`/api/crews/${crewId}/members/${targetUserId}`);
            if (data.success) {
                if (data.crew) {
                    setCrews(prev => prev.map(c => c._id === crewId ? { ...c, ...data.crew } : c));
                    setSelectedUser(prev => (prev?._id === crewId ? { ...prev, ...data.crew } : prev));
                }
                toast.success(data.message || "Member removed from crew");
                return data;
            } else {
                toast.error(data.message || "Failed to remove member");
                throw new Error(data.message);
            }
        } catch (err) {
            console.error("removeCrewMember error:", err);
            const msg = err.response?.data?.message || err.message || "Failed to remove member";
            toast.error(msg);
            throw err;
        }
    };

    // Crew Management: promote/demote role
    const updateMemberRole = async (crewId, targetUserId, role) => {
        try {
            const { data } = await axios.patch(`/api/crews/${crewId}/members/${targetUserId}/role`, { role });
            if (data.success) {
                if (data.crew) {
                    setCrews(prev => prev.map(c => c._id === crewId ? { ...c, ...data.crew } : c));
                    setSelectedUser(prev => (prev?._id === crewId ? { ...prev, ...data.crew } : prev));
                }
                toast.success(data.message || `Member role updated to ${role}`);
                return data;
            } else {
                toast.error(data.message || "Failed to update member role");
                throw new Error(data.message);
            }
        } catch (err) {
            console.error("updateMemberRole error:", err);
            const msg = err.response?.data?.message || err.message || "Failed to update member role";
            toast.error(msg);
            throw err;
        }
    };

    // Crew Management: transfer captaincy
    const transferCaptaincy = async (crewId, newCaptainId) => {
        try {
            const { data } = await axios.post(`/api/crews/${crewId}/transfer-captaincy`, { newCaptainId });
            if (data.success) {
                if (data.crew) {
                    setCrews(prev => prev.map(c => c._id === crewId ? { ...c, ...data.crew } : c));
                    setSelectedUser(prev => (prev?._id === crewId ? { ...prev, ...data.crew } : prev));
                }
                toast.success(data.message || "Captaincy transferred successfully");
                return data;
            } else {
                toast.error(data.message || "Failed to transfer captaincy");
                throw new Error(data.message);
            }
        } catch (err) {
            console.error("transferCaptaincy error:", err);
            const msg = err.response?.data?.message || err.message || "Failed to transfer captaincy";
            toast.error(msg);
            throw err;
        }
    };

    // Crew Management: exit crew
    const exitCrew = async (crewId) => {
        try {
            const { data } = await axios.post(`/api/crews/${crewId}/exit`);
            if (data.success) {
                setCrews(prev => prev.filter(c => c._id !== crewId));
                setSelectedUser(prev => (prev?._id === crewId ? null : prev));
                toast.success(data.message || "You left the crew");
                return data;
            } else {
                toast.error(data.message || "Failed to exit crew");
                throw new Error(data.message);
            }
        } catch (err) {
            console.error("exitCrew error:", err);
            const msg = err.response?.data?.message || err.message || "Failed to exit crew";
            toast.error(msg);
            throw err;
        }
    };

    // Crew Management: delete crew
    const deleteCrew = async (crewId, confirmCrewName) => {
        try {
            const { data } = await axios.delete(`/api/crews/${crewId}`, { data: { confirmCrewName } });
            if (data.success) {
                setCrews(prev => prev.filter(c => c._id !== crewId));
                setSelectedUser(prev => (prev?._id === crewId ? null : prev));
                toast.success(data.message || "Crew disbanded");
                return data;
            } else {
                toast.error(data.message || "Failed to disband crew");
                throw new Error(data.message);
            }
        } catch (err) {
            console.error("deleteCrew error:", err);
            const msg = err.response?.data?.message || err.message || "Failed to disband crew";
            toast.error(msg);
            throw err;
        }
    };

    // function to get mutual users for sidebar
    const getUsers = async () => {
        try {
            const { data } = await axios.get("/api/messages/users");
            if (data.success) {
                setUsers(data.users);
                setUnseenMessages(prev => ({ ...prev, ...(data.unseenMessages || {}) }));
                if (data.lastMessages) {
                    setLastMessages(prev => ({ ...prev, ...data.lastMessages }));
                }
            }
        } catch (error) {
            toast.error(error.message)
        }
    }

    // function to fetch all users in the fleet directory
    const getAllUsers = async () => {
        try {
            const { data } = await axios.get("/api/auth/all");
            if (data.success) {
                setAllUsers(data.users);
            }
        } catch (error) {
            console.error("Failed to load directory users", error);
        }
    };

    // function to follow/unfollow a user
    const toggleFollowUser = async (targetUserId) => {
        try {
            const { data } = await axios.post(`/api/auth/follow/${targetUserId}`);
            if (data.success) {
                toast.success(data.message);
                // Update directory list locally
                setAllUsers(prev => prev.map(u => {
                    if (u._id === targetUserId) {
                        return {
                            ...u,
                            isFollowing: data.isFollowing,
                            isMutual: data.isMutual,
                        };
                    }
                    return u;
                }));
                // Refresh sidebar mutual users immediately!
                getUsers();
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error(error.message);
        }
    };

    // function to get messages for selected user or crew (with optional cursor pagination)
    const getMessages = async (userId, before = null) => {
        try {
            const targetId = userId || selectedUser?._id;
            if (!targetId) return { success: false };

            const isGroup = selectedUser?.isGroup || (typeof targetId === 'string' && (targetId.startsWith('crew_') || (selectedUser?._id === targetId && selectedUser?.isGroup)));

            if (before) {
                setIsLoadingOlder(true);
            }

            const url = isGroup
                ? `/api/crews/${targetId}/messages?limit=30${before ? `&before=${before}` : ''}`
                : `/api/messages/${targetId}?limit=30${before ? `&before=${before}` : ''}`;

            const lockToken = unlockedChatTokens[targetId];
            const reqConfig = lockToken ? { headers: { 'x-chat-lock-token': lockToken } } : undefined;
            const { data } = await axios.get(url, reqConfig);
            if (data.success) {
                if (data.serverTime) {
                    serverTimeOffsetRef.current = data.serverTime - Date.now();
                }
                if (before) {
                    setMessages(prev => {
                        const existingIds = new Set(prev.map(m => m._id));
                        const newOlder = data.messages.filter(m => !existingIds.has(m._id));
                        return [...newOlder, ...prev];
                    });
                } else {
                    setMessages(data.messages);
                    if (isGroup) {
                        setUnreadMentions(prev => ({ ...prev, [targetId]: 0 }));
                        setFirstUnreadMention(prev => {
                            const next = { ...prev };
                            delete next[targetId];
                            return next;
                        });
                    }
                }
                setHasMoreMessages(Boolean(data.hasMore));
                return data;
            } else {
                toast.error(data.message || "Failed to load messages");
                return { success: false };
            }
        } catch (error) {
            toast.error(error.message);
            return { success: false };
        } finally {
            if (before) {
                setIsLoadingOlder(false);
            }
        }
    };

    // function to load a window around a specific message id (for reply-quote jumps or unread mention jump)
    const loadMessagesAround = async (messageId, targetChat = null) => {
        try {
            const chat = targetChat || selectedUser;
            const url = chat?.isGroup
                ? `/api/crews/${chat._id}/messages/around/${messageId}`
                : `/api/messages/around/${messageId}`;
            const lockToken = chat?._id ? unlockedChatTokens[chat._id] : null;
            const reqConfig = lockToken ? { headers: { 'x-chat-lock-token': lockToken } } : undefined;
            const { data } = await axios.get(url, reqConfig);
            if (data.success) {
                if (data.serverTime) {
                    serverTimeOffsetRef.current = data.serverTime - Date.now();
                }
                setMessages(prev => {
                    const msgMap = new Map(prev.map(m => [m._id, m]));
                    data.messages.forEach(m => msgMap.set(m._id, m));
                    return Array.from(msgMap.values()).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                });
                return data;
            }
            return { success: false };
        } catch (error) {
            return { success: false, message: error.message };
        }
    };

    // function to search messages inside a chat
    const searchInChat = async (chatId, query, { cursor, limit, signal } = {}) => {
        try {
            const params = { q: query };
            if (cursor) params.cursor = cursor;
            if (limit) params.limit = limit;
            const { data } = await axios.get(`/api/messages/search/${chatId}`, { params, signal });
            return data;
        } catch (err) {
            if (axios.isCancel(err)) return { cancelled: true };
            return { success: false, message: err.response?.data?.message || err.message, status: err.response?.status };
        }
    };

    // function for global search across accessible chats and messages
    const searchGlobal = async (query, { cursor, limit, signal } = {}) => {
        try {
            const params = { q: query };
            if (cursor) params.cursor = cursor;
            if (limit) params.limit = limit;
            const { data } = await axios.get(`/api/messages/search`, { params, signal });
            return data;
        } catch (err) {
            if (axios.isCancel(err)) return { cancelled: true };
            return { success: false, message: err.response?.data?.message || err.message, status: err.response?.status };
        }
    };

    // Star a message (private to user)
    const starMessage = async (messageId) => {
        try {
            const { data } = await axios.post(`/api/messages/${messageId}/star`);
            if (data.success) {
                setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isStarred: true } : m));
                toast.success("Message starred", { icon: "★" });
                return data;
            }
            toast.error(data.message || "Failed to star message");
            return data;
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
            return { success: false, message: error.response?.data?.message || error.message };
        }
    };

    // Unstar a message (private to user)
    const unstarMessage = async (messageId) => {
        try {
            const { data } = await axios.post(`/api/messages/${messageId}/unstar`);
            if (data.success) {
                setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isStarred: false } : m));
                toast.success("Message unstarred");
                return data;
            }
            toast.error(data.message || "Failed to unstar message");
            return data;
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
            return { success: false, message: error.response?.data?.message || error.message };
        }
    };

    // Fetch starred messages with pagination and optional chatId filter
    const getStarredMessages = async ({ chatId, cursor, limit = 20, signal } = {}) => {
        try {
            const params = { limit };
            if (chatId) params.chatId = chatId;
            if (cursor) params.cursor = cursor;
            const { data } = await axios.get('/api/messages/starred', { params, signal });
            if (data.serverTime) {
                serverTimeOffsetRef.current = data.serverTime - Date.now();
            }
            return data;
        } catch (error) {
            return { success: false, message: error.response?.data?.message || error.message, status: error.response?.status };
        }
    };

    // Fetch active pinned messages for a conversation
    const getPinnedMessages = useCallback(async (chatId) => {
        if (!chatId) return { success: false };
        try {
            const { data } = await axios.get(`/api/messages/pinned/${chatId}`);
            if (data.success) {
                setPinnedMessages(prev => ({
                    ...prev,
                    [chatId]: data.pinnedMessages || []
                }));
            }
            return data;
        } catch (error) {
            return { success: false, message: error.response?.data?.message || error.message };
        }
    }, [axios]);

    // Pin a message in the conversation
    const pinMessage = async (messageId) => {
        try {
            const { data } = await axios.post(`/api/messages/${messageId}/pin`);
            if (data.success) {
                const pinnedMsg = data.pinnedMessage;
                const targetChatId = pinnedMsg?.crewId || (pinnedMsg?.senderId === authUser?._id ? pinnedMsg?.receiverId : pinnedMsg?.senderId) || selectedUserRef.current?._id;
                setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isPinned: true, pinnedBy: pinnedMsg?.pinnedBy, pinnedAt: pinnedMsg?.pinnedAt } : m));
                if (targetChatId && pinnedMsg) {
                    setPinnedMessages(prev => {
                        const existing = prev[targetChatId] || [];
                        const filtered = existing.filter(p => p._id !== messageId);
                        return {
                            ...prev,
                            [targetChatId]: [pinnedMsg, ...filtered].slice(0, 5)
                        };
                    });
                }
                toast.success("Message pinned", { icon: "📌" });
                return data;
            }
            toast.error(data.message || "Failed to pin message");
            return data;
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
            return { success: false, message: error.response?.data?.message || error.message };
        }
    };

    // Unpin a message in the conversation
    const unpinMessage = async (messageId) => {
        try {
            const { data } = await axios.post(`/api/messages/${messageId}/unpin`);
            if (data.success) {
                setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isPinned: false, pinnedBy: null, pinnedAt: null } : m));
                setPinnedMessages(prev => {
                    const next = {};
                    for (const key of Object.keys(prev)) {
                        next[key] = (prev[key] || []).filter(p => p._id !== messageId);
                    }
                    return next;
                });
                toast.success("Message unpinned");
                return data;
            }
            toast.error(data.message || "Failed to unpin message");
            return data;
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
            return { success: false, message: error.response?.data?.message || error.message };
        }
    };

    // Get disappearing messages setting for a chat
    const getDisappearingSetting = useCallback(async (chatId) => {
        if (!chatId) return { success: false };
        try {
            const { data } = await axios.get(`/api/messages/settings/disappearing/${chatId}`);
            if (data.success) {
                setDisappearingSettings(prev => ({
                    ...prev,
                    [chatId]: data.disappearingSeconds
                }));
            }
            return data;
        } catch (error) {
            return { success: false, message: error.response?.data?.message || error.message };
        }
    }, [axios]);

    // Update disappearing messages setting for a chat
    const updateDisappearingSetting = useCallback(async (chatId, disappearingSeconds) => {
        try {
            const { data } = await axios.put(`/api/messages/settings/disappearing/${chatId}`, { disappearingSeconds });
            if (data.success) {
                setDisappearingSettings(prev => ({
                    ...prev,
                    [chatId]: data.disappearingSeconds
                }));
                toast.success("Disappearing message setting updated", { icon: "⏱️" });
            }
            return data;
        } catch (error) {
            toast.error(error.response?.data?.message || error.message);
            return { success: false, message: error.response?.data?.message || error.message };
        }
    }, [axios]);

    // function to send message to selected user or crew (supports single message or media batch with clientMessageId deduplication)
    const sendMessage = async (messageData) => {
        stopTyping();
        const clientMessageId = messageData.clientMessageId || ((typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'cmid_' + Date.now() + '_' + Math.random().toString(36).slice(2));
        const payload = { ...messageData, clientMessageId };
        const tempId = messageData._id || clientMessageId;

        // Check if this is a retry of an existing message in the chat list
        const isRetry = messages.some(m => m.clientMessageId === clientMessageId || m._id === tempId);

        if (isRetry) {
            setMessages(prev => prev.map(m => (m.clientMessageId === clientMessageId || m._id === tempId)
                ? { ...m, status: 'sending', failedToSend: false }
                : m
            ));
        } else {
            const optimisticMsg = {
                _id: tempId,
                clientMessageId,
                senderId: authUser?._id,
                senderName: authUser?.fullName || "You",
                text: payload.text || "",
                messageType: payload.messageType || payload.media?.[0]?.messageType || (payload.image ? 'image' : 'text'),
                mediaUrl: payload.media?.[0]?.mediaUrl || payload.image || null,
                image: payload.image || (payload.media?.[0]?.messageType === 'image' ? payload.media?.[0]?.mediaUrl : null),
                fileName: payload.media?.[0]?.fileName || null,
                fileSize: payload.media?.[0]?.fileSize || null,
                duration: payload.media?.[0]?.duration || 0,
                waveform: payload.media?.[0]?.waveform || [],
                contactData: payload.contactData || null,
                pollData: payload.pollData || null,
                stickerEmoji: payload.stickerEmoji || null,
                stickerUrl: payload.stickerUrl || null,
                replyTo: payload.replyTo,
                status: 'sending',
                failedToSend: false,
                createdAt: new Date().toISOString(),
                originalPayload: payload
            };
            setMessages(prev => [...prev, optimisticMsg]);
        }

        try {
            if (selectedUser?.isGroup) {
                const { data } = await axios.post(`/api/crews/${selectedUser._id}/messages`, payload);
                if (data.success) {
                    const newMsgs = data.messages || (data.newMessage ? [data.newMessage] : []);
                    setMessages(prev => {
                        const filtered = prev.filter(m => m._id !== tempId && m.clientMessageId !== clientMessageId);
                        const existingIds = new Set(filtered.map(m => m._id));
                        const toAdd = newMsgs.filter(m => !existingIds.has(m._id));
                        return [...filtered, ...toAdd];
                    });
                    const lastMsg = newMsgs[newMsgs.length - 1];
                    if (lastMsg) {
                        setLastMessages(prev => ({
                            ...prev,
                            [selectedUser._id]: {
                                ...lastMsg,
                                senderId: authUser?._id,
                                senderName: authUser?.fullName || "You"
                            }
                        }));
                    }
                    return { success: true };
                } else {
                    setMessages(prev => prev.map(m => (m._id === tempId || m.clientMessageId === clientMessageId)
                        ? { ...m, status: 'failed', failedToSend: true, originalPayload: payload }
                        : m
                    ));
                    toast.error(data.message || "Failed to send crew message");
                    return { success: false, message: data.message };
                }
            }

            const { data } = await axios.post(`/api/messages/send/${selectedUser._id}`, payload);

            if (data.success) {
                const newMsgs = data.messages || (data.newMessage ? [data.newMessage] : []);
                setMessages(prev => {
                    const filtered = prev.filter(m => m._id !== tempId && m.clientMessageId !== clientMessageId);
                    const existingIds = new Set(filtered.map(m => m._id));
                    const toAdd = newMsgs.filter(m => !existingIds.has(m._id));
                    return [...filtered, ...toAdd];
                });
                const lastMsg = newMsgs[newMsgs.length - 1];
                if (lastMsg) {
                    setLastMessages(prev => ({
                        ...prev,
                        [selectedUser._id]: {
                            ...lastMsg,
                            senderId: authUser?._id,
                        }
                    }));
                }
                return { success: true };
            } else {
                setMessages(prev => prev.map(m => (m._id === tempId || m.clientMessageId === clientMessageId)
                    ? { ...m, status: 'failed', failedToSend: true, originalPayload: payload }
                    : m
                ));
                toast.error(data.message || "Failed to send message");
                return { success: false, message: data.message };
            }
        } catch (error) {
            setMessages(prev => prev.map(m => (m._id === tempId || m.clientMessageId === clientMessageId)
                ? { ...m, status: 'failed', failedToSend: true, originalPayload: payload }
                : m
            ));
            const msg = error.response?.data?.message || error.message || "Failed to send message";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Retry sending a failed message using its original payload and clientMessageId
    const retrySendMessage = async (failedMsg) => {
        if (!failedMsg || !failedMsg.originalPayload) return;
        return sendMessage({
            ...failedMsg.originalPayload,
            clientMessageId: failedMsg.clientMessageId,
            _id: failedMsg._id
        });
    };

    // Delete a failed message from local state
    const deleteFailedMessage = (msgIdOrClientId) => {
        setMessages(prev => prev.filter(m => m._id !== msgIdOrClientId && m.clientMessageId !== msgIdOrClientId));
    };

    // Gapless resync after socket reconnect: sidebar, open chat messages, statuses, clear typing & recording
    useEffect(() => {
        const handleReconnect = async () => {
            getUsers();
            getCrews();
            fetchPrivacySettings();

            const currentChat = selectedUserRef.current;
            if (currentChat && currentChat._id) {
                const url = currentChat.isGroup
                    ? `/api/crews/${currentChat._id}/messages?limit=30`
                    : `/api/messages/${currentChat._id}?limit=30`;
                try {
                    const lockToken = unlockedChatTokens[currentChat._id];
                    const reqConfig = lockToken ? { headers: { 'x-chat-lock-token': lockToken } } : undefined;
                    const { data } = await axios.get(url, reqConfig);
                    if (data.success && Array.isArray(data.messages)) {
                        setMessages(prev => {
                            const msgMap = new Map();
                            prev.forEach(m => {
                                const key = m._id || m.clientMessageId;
                                if (key) msgMap.set(key, m);
                            });
                            data.messages.forEach(m => {
                                msgMap.set(m._id, m);
                                if (m.clientMessageId && msgMap.has(m.clientMessageId)) {
                                    msgMap.delete(m.clientMessageId);
                                }
                            });
                            return Array.from(msgMap.values()).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                        });
                    }
                } catch (err) {
                    console.error("Resync chat on reconnect error:", err);
                }
            }

            fetchStatusFeed();
            setTypingUsers({});
            window.dispatchEvent(new CustomEvent("strawchat:clearRecordingState"));
        };

        window.addEventListener("strawchat:socketReconnect", handleReconnect);
        return () => {
            window.removeEventListener("strawchat:socketReconnect", handleReconnect);
        };
    }, []);

    // function to subscribe to message and crew socket events
    const subscribeToMessages = async () => {
        if (!socket) return;

        socket.on("newMessage", (newMessage) => {
            setLastMessages(prev => ({
                ...prev,
                [newMessage.senderId]: newMessage
            }));

            // Clear typing state and safety timer for sender
            const directTimerKey = `${newMessage.senderId}_${newMessage.senderId}`;
            if (safetyTimersRef.current[directTimerKey]) {
                clearTimeout(safetyTimersRef.current[directTimerKey]);
                delete safetyTimersRef.current[directTimerKey];
            }
            setTypingUsers(prev => {
                const current = prev[newMessage.senderId] || [];
                const nextList = current.filter(u => u.id !== newMessage.senderId);
                if (nextList.length === 0) {
                    const copy = { ...prev };
                    delete copy[newMessage.senderId];
                    return copy;
                }
                return { ...prev, [newMessage.senderId]: nextList };
            });

            if (selectedUser && !selectedUser.isGroup && newMessage.senderId === selectedUser._id) {
                newMessage.status = "seen";
                newMessage.seen = true;
                setMessages((prevMessages) => [...prevMessages, newMessage]);
                axios.put(`/api/messages/mark/${newMessage._id}`);
                socket.emit("ackSeen", { messageId: newMessage._id, senderId: newMessage.senderId });
            } else {
                // Acknowledge delivery so sender receives real-time delivered double-check
                socket.emit("ackDelivered", { messageId: newMessage._id, senderId: newMessage.senderId });
                setUnseenMessages((prevUnseenMessages) => ({
                    ...prevUnseenMessages,
                    [newMessage.senderId]: (prevUnseenMessages[newMessage.senderId] || 0) + 1
                }))
            }
        });

        socket.on("messageDelivered", ({ messageId, status }) => {
            setMessages((prev) => prev.map(m => m._id === messageId ? { ...m, status: 'delivered' } : m));
        });

        socket.on("messagesDelivered", ({ messageIds }) => {
            if (Array.isArray(messageIds)) {
                setMessages((prev) => prev.map(m => messageIds.includes(m._id) ? { ...m, status: 'delivered' } : m));
            }
        });

        socket.on("messageSeen", ({ messageId }) => {
            setMessages((prev) => prev.map(m => m._id === messageId ? { ...m, status: 'seen', seen: true } : m));
        });

        socket.on("messagesSeen", ({ byUserId }) => {
            if (selectedUser && !selectedUser.isGroup && selectedUser._id === byUserId) {
                setMessages((prev) => prev.map(m => m.receiverId === byUserId ? { ...m, status: 'seen', seen: true } : m));
            }
        });

        socket.on("crewMessagesSeen", ({ crewId, userId }) => {
            if (userId === authUser?._id) {
                setUnreadMentions(prev => ({ ...prev, [crewId]: 0 }));
                setFirstUnreadMention(prev => ({ ...prev, [crewId]: null }));
            }
            if (selectedUser && selectedUser.isGroup && selectedUser._id === crewId) {
                setMessages((prev) => prev.map(m => {
                    const seenByList = m.seenBy || [];
                    if (!seenByList.includes(userId)) {
                        return { ...m, seenBy: [...seenByList, userId], seen: true };
                    }
                    return m;
                }));
            }
        });

        socket.on("userLastSeen", ({ userId, lastSeen }) => {
            setUsers(prev => prev.map(u => u._id === userId ? { ...u, lastSeen } : u));
            setAllUsers(prev => prev.map(u => u._id === userId ? { ...u, lastSeen } : u));
            setSelectedUser(prev => prev && prev._id === userId ? { ...prev, lastSeen } : prev);
        });

        socket.on("newCrewMessage", (newMsg) => {
            setLastMessages(prev => ({
                ...prev,
                [newMsg.crewId]: newMsg
            }));

            // Clear typing state and safety timer for sender in crew
            const senderUserId = (newMsg.sender?._id || newMsg.senderId)?.toString();
            if (senderUserId) {
                const crewTimerKey = `${newMsg.crewId}_${senderUserId}`;
                if (safetyTimersRef.current[crewTimerKey]) {
                    clearTimeout(safetyTimersRef.current[crewTimerKey]);
                    delete safetyTimersRef.current[crewTimerKey];
                }
                setTypingUsers(prev => {
                    const current = prev[newMsg.crewId] || [];
                    const nextList = current.filter(u => u.id !== senderUserId);
                    if (nextList.length === 0) {
                        const copy = { ...prev };
                        delete copy[newMsg.crewId];
                        return copy;
                    }
                    return { ...prev, [newMsg.crewId]: nextList };
                });
            }

            const mentionsMe = Array.isArray(newMsg.mentions) && authUser?._id && newMsg.mentions.some(m => (m._id || m).toString() === authUser._id.toString());
            const isSender = (newMsg.senderId?.toString() === authUser?._id?.toString()) || (newMsg.sender?._id?.toString() === authUser?._id?.toString());

            if (selectedUser && selectedUser.isGroup && selectedUser._id === newMsg.crewId) {
                setMessages((prevMessages) => {
                    if (prevMessages.some(m => m._id === newMsg._id)) return prevMessages;
                    return [...prevMessages, newMsg];
                });
            } else {
                setUnseenMessages((prevUnseenMessages) => ({
                    ...prevUnseenMessages,
                    [newMsg.crewId]: (prevUnseenMessages[newMsg.crewId] || 0) + 1
                }));

                if (mentionsMe && !isSender) {
                    setUnreadMentions((prev) => ({
                        ...prev,
                        [newMsg.crewId]: (prev[newMsg.crewId] || 0) + 1
                    }));
                    setFirstUnreadMention((prev) => ({
                        ...prev,
                        [newMsg.crewId]: prev[newMsg.crewId] || newMsg._id
                    }));

                    const crewObj = crews.find(c => c._id === newMsg.crewId);
                    const crewName = crewObj?.fullName || "Crew";
                    const mentionLabel = newMsg.isEveryoneMention ? "@everyone" : `@${newMsg.senderName || 'Crewmate'}`;
                    toast(`${mentionLabel} mentioned you in ${crewName}`, { icon: '⚓' });
                }
            }
        });

        socket.on("newCrew", (newCrew) => {
            setCrews((prev) => {
                if (prev.some(c => c._id === newCrew._id)) return prev;
                return [newCrew, ...prev];
            });
            if (socket) {
                socket.emit("joinCrew", newCrew._id);
            }
            toast.success(`Recruited to Crew "${newCrew.fullName}"!`, { icon: newCrew.flag || '🏴‍☠️' });
        });

        // ── Crew Management Real-Time Handlers ──
        socket.on("crewUpdated", (updatedCrew) => {
            setCrews(prev => prev.map(c => c._id === updatedCrew._id ? { ...c, ...updatedCrew } : c));
            setSelectedUser(prev => (prev?._id === updatedCrew._id ? { ...prev, ...updatedCrew } : prev));
        });

        socket.on("memberAdded", ({ crewId, addedMembers, crew }) => {
            if (crew) {
                setCrews(prev => prev.map(c => c._id === crewId ? { ...c, ...crew } : c));
                setSelectedUser(prev => (prev?._id === crewId ? { ...prev, ...crew } : prev));
            }
        });

        socket.on("memberRemoved", ({ crewId, removedUserId, crew }) => {
            if (crew) {
                setCrews(prev => prev.map(c => c._id === crewId ? { ...c, ...crew } : c));
                setSelectedUser(prev => (prev?._id === crewId ? { ...prev, ...crew } : prev));
            }
        });

        socket.on("removedFromCrew", ({ crewId, crewName, selfExit }) => {
            setCrews(prev => prev.filter(c => c._id !== crewId));
            setSelectedUser(prev => (prev?._id === crewId ? null : prev));
            if (!selfExit) {
                toast.error(`You have been discharged from ${crewName || 'the crew'}.`);
            }
        });

        socket.on("crewDeleted", ({ crewId, crewName }) => {
            setCrews(prev => prev.filter(c => c._id !== crewId));
            setSelectedUser(prev => (prev?._id === crewId ? null : prev));
            toast(`Crew "${crewName || 'Crew'}" has been disbanded.`, { icon: '🏴‍☠️' });
        });

        // ── Real-time Typing Handlers ──
        socket.on("userTyping:start", ({ senderId, senderName, crewId, action }) => {
            if (!senderId) return;
            const chatId = crewId || senderId;
            const timerKey = `${chatId}_${senderId}`;

            // Reset 6-second safety timeout on receiver side
            if (safetyTimersRef.current[timerKey]) {
                clearTimeout(safetyTimersRef.current[timerKey]);
            }
            safetyTimersRef.current[timerKey] = setTimeout(() => {
                setTypingUsers(prev => {
                    const current = prev[chatId] || [];
                    const nextList = current.filter(u => u.id !== senderId);
                    if (nextList.length === 0) {
                        const copy = { ...prev };
                        delete copy[chatId];
                        return copy;
                    }
                    return { ...prev, [chatId]: nextList };
                });
                delete safetyTimersRef.current[timerKey];
            }, 6000);

            setTypingUsers(prev => {
                const current = prev[chatId] || [];
                const filtered = current.filter(u => u.id !== senderId);
                return {
                    ...prev,
                    [chatId]: [...filtered, { id: senderId, name: senderName, action: action || 'typing' }]
                };
            });
        });

        socket.on("userTyping:stop", ({ senderId, crewId }) => {
            if (!senderId) return;
            const chatId = crewId || senderId;
            const timerKey = `${chatId}_${senderId}`;

            if (safetyTimersRef.current[timerKey]) {
                clearTimeout(safetyTimersRef.current[timerKey]);
                delete safetyTimersRef.current[timerKey];
            }

            setTypingUsers(prev => {
                const current = prev[chatId] || [];
                const nextList = current.filter(u => u.id !== senderId);
                if (nextList.length === 0) {
                    const copy = { ...prev };
                    delete copy[chatId];
                    return copy;
                }
                return { ...prev, [chatId]: nextList };
            });
        });

        socket.on("messageEdited", ({ messageId, text, editedAt, mentions, isEveryoneMention }) => {
            setMessages((prev) => prev.map(m => {
                let updated = m;
                if (m._id === messageId) {
                    updated = {
                        ...m,
                        text,
                        editedAt,
                        mentions: mentions !== undefined ? mentions : m.mentions,
                        isEveryoneMention: isEveryoneMention !== undefined ? isEveryoneMention : m.isEveryoneMention
                    };
                }
                if (m.replyTo && (m.replyTo._id === messageId || m.replyTo === messageId)) {
                    updated = {
                        ...updated,
                        replyTo: typeof m.replyTo === 'object'
                            ? { ...m.replyTo, text }
                            : m.replyTo
                    };
                }
                return updated;
            }));

            setLastMessages((prev) => {
                const next = { ...prev };
                for (const key of Object.keys(next)) {
                    if (next[key]?._id === messageId) {
                        next[key] = { ...next[key], text, editedAt };
                    }
                }
                return next;
            });

            setPinnedMessages((prev) => {
                const next = { ...prev };
                for (const key of Object.keys(next)) {
                    next[key] = (next[key] || []).map(p => p._id === messageId ? { ...p, text, editedAt } : p);
                }
                return next;
            });
        });

        socket.on("messageDeleted", ({ messageId, deleteType, crewId, senderId, receiverId, wasUnseen }) => {
            const chatId = crewId || (senderId === authUser?._id ? receiverId : senderId);

            setPinnedMessages((prev) => {
                const next = { ...prev };
                for (const key of Object.keys(next)) {
                    next[key] = (next[key] || []).filter(p => p._id !== messageId);
                }
                return next;
            });

            if (deleteType === "for_me") {
                setMessages((prev) => prev.filter(m => m._id !== messageId));
            } else {
                setMessages((prev) => prev.map(m => {
                    let updated = m;
                    if (m._id === messageId) {
                        updated = { ...m, text: "This message was lost at sea", image: null, isDeletedForAll: true, isPinned: false, pinnedBy: null, pinnedAt: null, mentions: [], isEveryoneMention: false };
                    }
                    if (m.replyTo && (m.replyTo._id === messageId || m.replyTo === messageId)) {
                        updated = {
                            ...updated,
                            replyTo: typeof m.replyTo === 'object'
                                ? { ...m.replyTo, text: "This message was lost at sea", image: null, isDeletedForAll: true, mentions: [], isEveryoneMention: false }
                                : m.replyTo
                        };
                    }
                    return updated;
                }));

                // Drop unread badge immediately in real time if unread
                if (chatId && wasUnseen && senderId !== authUser?._id) {
                    setUnseenMessages(prev => {
                        const current = prev[chatId] || 0;
                        return {
                            ...prev,
                            [chatId]: Math.max(0, current - 1)
                        };
                    });
                }
            }
            // Refresh sidebar to update previous visible message and unread count
            getUsers();
            getCrews();
        });

        socket.on("messageReaction", ({ messageId, reactions }) => {
            setMessages((prev) => prev.map(m => {
                if (m._id === messageId) {
                    return { ...m, reactions };
                }
                return m;
            }));
        });

        socket.on("audioPlayed", ({ messageId, userId }) => {
            setMessages((prev) => prev.map(m => {
                if (m._id === messageId) {
                    const playedBy = m.playedBy || [];
                    const idStr = userId.toString();
                    if (!playedBy.some(p => (p?._id || p).toString() === idStr)) {
                        return { ...m, playedBy: [...playedBy, idStr] };
                    }
                }
                return m;
            }));
        });
        socket.on("userBlocked", ({ blockedId }) => {
            fetchBlockedUsers();
            getUsers();
            getAllUsers();
            fetchStatusFeed();
            setSelectedUser(prev => (prev && prev._id === blockedId ? null : prev));
        });

        socket.on("userUnblocked", ({ unblockedId }) => {
            setBlockedUsers(prev => prev.filter(u => u._id !== unblockedId));
            getUsers();
            getAllUsers();
            fetchStatusFeed();
        });

        socket.on("privacyUpdated", (newPrivacy) => {
            setPrivacySettings(newPrivacy);
            fetchStatusFeed();
        });

        socket.on("userPrivacyChanged", ({ userId, privacy }) => {
            fetchStatusFeed();
            setSelectedUser(prev => {
                if (prev && prev._id === userId && !prev.isGroup) {
                    const next = { ...prev };
                    if (privacy?.profilePic === "Nobody") delete next.profilePic;
                    if (privacy?.bio === "Nobody") delete next.bio;
                    if (privacy?.lastSeen === "Nobody") delete next.lastSeen;
                    return next;
                }
                return prev;
            });
            setUsers(prev => prev.map(u => {
                if (u._id === userId) {
                    const next = { ...u };
                    if (privacy?.profilePic === "Nobody") delete next.profilePic;
                    if (privacy?.bio === "Nobody") delete next.bio;
                    if (privacy?.lastSeen === "Nobody") delete next.lastSeen;
                    return next;
                }
                return u;
            }));
            setAllUsers(prev => prev.map(u => {
                if (u._id === userId) {
                    const next = { ...u };
                    if (privacy?.profilePic === "Nobody") delete next.profilePic;
                    if (privacy?.bio === "Nobody") delete next.bio;
                    if (privacy?.lastSeen === "Nobody") delete next.lastSeen;
                    return next;
                }
                return u;
            }));
        });

        socket.on("messageStarUpdated", ({ messageId, isStarred }) => {
            setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isStarred } : m));
        });

        socket.on("pollUpdated", ({ messageId, pollData }) => {
            setMessages(prev => prev.map(m => m._id === messageId ? { ...m, pollData } : m));
        });

        socket.on("messagePinUpdated", ({ messageId, isPinned, pinnedBy, pinnedAt, crewId, senderId, receiverId, pinnedMessage }) => {
            const targetChatId = crewId || (senderId === authUser?._id ? receiverId : senderId);

            setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isPinned, pinnedBy, pinnedAt } : m));

            if (targetChatId) {
                setPinnedMessages(prev => {
                    const existing = prev[targetChatId] || [];
                    if (isPinned && pinnedMessage) {
                        const filtered = existing.filter(p => p._id !== messageId);
                        return {
                            ...prev,
                            [targetChatId]: [pinnedMessage, ...filtered].slice(0, 5)
                        };
                    } else {
                        return {
                            ...prev,
                            [targetChatId]: existing.filter(p => p._id !== messageId)
                        };
                    }
                });
            }
        });

        socket.on("disappearingUpdated", ({ chatId, crewId, disappearingSeconds }) => {
            const id = crewId || chatId;
            if (id) {
                setDisappearingSettings(prev => ({
                    ...prev,
                    [id]: disappearingSeconds
                }));
            }
        });

        // ── 24-Hour Status Real-Time Handlers ──
        socket.on("statusPosted", ({ ownerId }) => {
            fetchStatusFeed();
        });

        socket.on("statusDeleted", ({ statusId, ownerId }) => {
            fetchStatusFeed();
            window.dispatchEvent(new CustomEvent("strawchat:statusDeleted", { detail: { statusId, ownerId } }));
        });

        socket.on("statusViewed", ({ statusId, viewer }) => {
            window.dispatchEvent(new CustomEvent("strawchat:statusViewed", { detail: { statusId, viewer } }));
            setStatusFeed(prev => {
                const updatedMy = (prev.myStatuses || []).map(s => {
                    if (s._id === statusId) {
                        return { ...s, viewCount: (s.viewCount || 0) + 1 };
                    }
                    return s;
                });
                return { ...prev, myStatuses: updatedMy };
            });
        });
    }

    // Function to unsubscribe from messages
    const unsubscribeFromMessages = () => {
        if (socket) {
            socket.off("newMessage");
            socket.off("newCrewMessage");
            socket.off("newCrew");
            socket.off("messageDelivered");
            socket.off("messagesDelivered");
            socket.off("messageSeen");
            socket.off("messagesSeen");
            socket.off("crewMessagesSeen");
            socket.off("userLastSeen");
            socket.off("userTyping:start");
            socket.off("userTyping:stop");
            socket.off("messageEdited");
            socket.off("messageDeleted");
            socket.off("messageReaction");
            socket.off("audioPlayed");
            socket.off("crewUpdated");
            socket.off("memberAdded");
            socket.off("memberRemoved");
            socket.off("removedFromCrew");
            socket.off("crewDeleted");
            socket.off("userBlocked");
            socket.off("userUnblocked");
            socket.off("privacyUpdated");
            socket.off("userPrivacyChanged");
            socket.off("messageStarUpdated");
            socket.off("pollUpdated");
            socket.off("messagePinUpdated");
            socket.off("disappearingUpdated");
            socket.off("statusPosted");
            socket.off("statusDeleted");
            socket.off("statusViewed");
        }
        // Clear all active safety timers
        Object.values(safetyTimersRef.current).forEach(t => clearTimeout(t));
        safetyTimersRef.current = {};
    }

    // Fetch privacy settings
    const fetchPrivacySettings = async () => {
        try {
            const { data } = await axios.get("/api/users/privacy");
            if (data.success && data.privacy) {
                setPrivacySettings(data.privacy);
            }
        } catch (err) {
            console.error("fetchPrivacySettings error:", err);
        }
    };

    // Update privacy settings
    const updatePrivacySettings = async (newSettings) => {
        try {
            const { data } = await axios.put("/api/users/privacy", newSettings);
            if (data.success && data.privacy) {
                setPrivacySettings(data.privacy);
                toast.success(data.message || "Privacy updated");
                return { success: true, privacy: data.privacy };
            } else {
                toast.error(data.message || "Failed to update privacy");
                return { success: false, message: data.message };
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Failed to update privacy";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Fetch blocked pirates list from server
    const fetchBlockedUsers = async () => {
        try {
            const { data } = await axios.get("/api/users/blocked");
            if (data.success) {
                setBlockedUsers(data.blockedUsers || []);
            }
        } catch (err) {
            console.error("fetchBlockedUsers error:", err);
        }
    };

    // Block a pirate (REST endpoint + live state update)
    const blockUser = async (targetId) => {
        try {
            const { data } = await axios.post(`/api/users/block/${targetId}`);
            if (data.success) {
                toast.success(data.message || "Pirate blocked successfully");
                await fetchBlockedUsers();
                await getUsers();
                await getAllUsers();
                setSelectedUser(prev => (prev && prev._id === targetId ? null : prev));
                return { success: true };
            } else {
                toast.error(data.message || "Failed to block pirate");
                return { success: false, message: data.message };
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Failed to block pirate";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Unblock a pirate (REST endpoint + live state update)
    const unblockUser = async (targetId) => {
        try {
            const { data } = await axios.post(`/api/users/unblock/${targetId}`);
            if (data.success) {
                toast.success(data.message || "Pirate unblocked successfully");
                setBlockedUsers(prev => prev.filter(u => u._id !== targetId));
                await getUsers();
                await getAllUsers();
                return { success: true };
            } else {
                toast.error(data.message || "Failed to unblock pirate");
                return { success: false, message: data.message };
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Failed to unblock pirate";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Report a pirate or a specific message
    const reportPirateOrMessage = async ({ targetUserId, messageId, reason, details, blockPirate }) => {
        try {
            const { data } = await axios.post("/api/reports", {
                targetUserId,
                messageId: messageId || null,
                reason,
                details: details || "",
                blockPirate: Boolean(blockPirate)
            });
            if (data.success) {
                toast.success(data.message || "Report filed successfully");
                if (blockPirate) {
                    await fetchBlockedUsers();
                    await getUsers();
                    await getAllUsers();
                    setSelectedUser(prev => (prev && prev._id === targetUserId ? null : prev));
                }
                return { success: true };
            } else {
                toast.error(data.message || "Failed to submit report");
                return { success: false, message: data.message };
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Failed to submit report";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // ── 24-Hour Status (Stories) API Functions ──
    const fetchStatusFeed = async () => {
        try {
            setIsStatusLoading(true);
            const { data } = await axios.get("/api/status/feed");
            if (data.success) {
                if (data.serverTime) {
                    serverTimeOffsetRef.current = data.serverTime - Date.now();
                }
                setStatusFeed({
                    myStatuses: data.myStatuses || [],
                    users: data.users || []
                });
            }
            return data;
        } catch (err) {
            console.error("fetchStatusFeed error:", err);
            return { success: false, message: err.response?.data?.message || err.message };
        } finally {
            setIsStatusLoading(false);
        }
    };

    const fetchUserStatuses = async (userId) => {
        try {
            const { data } = await axios.get(`/api/status/user/${userId}`);
            if (data.serverTime) {
                serverTimeOffsetRef.current = data.serverTime - Date.now();
            }
            return data;
        } catch (err) {
            return { success: false, message: err.response?.data?.message || err.message, status: err.response?.status };
        }
    };

    const createStatus = async (statusData) => {
        try {
            const { data } = await axios.post("/api/status", statusData);
            if (data.success) {
                toast.success("Status posted!", { icon: "📜" });
                fetchStatusFeed();
                return { success: true, status: data.status };
            } else {
                toast.error(data.message || "Failed to post status");
                return { success: false, message: data.message };
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Failed to post status";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    const recordStatusView = async (statusId) => {
        try {
            const { data } = await axios.post(`/api/status/${statusId}/view`);
            return data;
        } catch (err) {
            return { success: false, message: err.response?.data?.message || err.message };
        }
    };

    const getStatusViewers = async (statusId, cursor, limit = 20) => {
        try {
            const params = { limit };
            if (cursor) params.cursor = cursor;
            const { data } = await axios.get(`/api/status/${statusId}/viewers`, { params });
            return data;
        } catch (err) {
            return { success: false, message: err.response?.data?.message || err.message, status: err.response?.status };
        }
    };

    const deleteStatus = async (statusId) => {
        try {
            const { data } = await axios.delete(`/api/status/${statusId}`);
            if (data.success) {
                toast.success("Status deleted");
                fetchStatusFeed();
                return { success: true };
            } else {
                toast.error(data.message || "Failed to delete status");
                return { success: false, message: data.message };
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Failed to delete status";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    const replyToStatus = async (statusId, text) => {
        try {
            const { data } = await axios.post(`/api/status/${statusId}/reply`, { text });
            if (data.success) {
                toast.success("Reply sent to pirate!", { icon: "💬" });
                if (selectedUser && !selectedUser.isGroup && (selectedUser._id === data.message?.receiverId || selectedUser._id === data.message?.senderId)) {
                    setMessages(prev => [...prev, data.message]);
                }
                return { success: true, message: data.message };
            } else {
                toast.error(data.message || "Failed to send reply");
                return { success: false, message: data.message };
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Failed to send reply";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Fetch all per-chat settings (archive, pin, favourite, lock, mute, unread)
    const fetchAllChatSettings = useCallback(async () => {
        try {
            const { data } = await axios.get('/api/messages/settings/chat');
            if (data.success && data.settings) {
                setChatSettingsMap(data.settings);
            }
            return data;
        } catch (error) {
            return { success: false, message: error.response?.data?.message || error.message };
        }
    }, [axios]);

    // Update a per-chat action (archive, pin, favourite, mark_unread, mark_read, clear, lock, unlock_remove)
    const updateChatAction = async (chatId, action, extra = {}) => {
        try {
            const { data } = await axios.put(`/api/messages/settings/chat/${chatId}`, { action, ...extra });
            if (data.success && data.settings) {
                setChatSettingsMap(prev => ({
                    ...prev,
                    [chatId]: data.settings
                }));

                if (action === 'mark_unread') {
                    setUnseenMessages(prev => ({
                        ...prev,
                        [chatId]: Math.max(1, prev[chatId] || 0)
                    }));
                    toast.success("Marked as unread", { icon: "💬" });
                } else if (action === 'mark_read') {
                    setUnseenMessages(prev => ({
                        ...prev,
                        [chatId]: 0
                    }));
                } else if (action === 'archive') {
                    if (selectedUserRef.current?._id === chatId) {
                        setSelectedUser(null);
                    }
                    toast.success("Chat archived", { icon: "📥" });
                } else if (action === 'unarchive') {
                    toast.success("Chat unarchived", { icon: "📤" });
                } else if (action === 'pin') {
                    toast.success("Chat pinned to top", { icon: "📌" });
                } else if (action === 'unpin') {
                    toast.success("Chat unpinned");
                } else if (action === 'favourite') {
                    toast.success("Added to favourites", { icon: "❤️" });
                } else if (action === 'unfavourite') {
                    toast.success("Removed from favourites");
                } else if (action === 'clear') {
                    if (selectedUserRef.current?._id === chatId) {
                        setMessages([]);
                    }
                    setLastMessages(prev => {
                        const copy = { ...prev };
                        delete copy[chatId];
                        return copy;
                    });
                    setPinnedMessages(prev => ({ ...prev, [chatId]: [] }));
                    toast.success("Chat cleared", { icon: "🧹" });
                } else if (action === 'lock') {
                    setUnlockedChatTokens(prev => {
                        const copy = { ...prev };
                        delete copy[chatId];
                        return copy;
                    });
                    if (selectedUserRef.current?._id === chatId) {
                        setSelectedUser(null);
                    }
                    toast.success("Chat locked", { icon: "🔒" });
                } else if (action === 'unlock_remove') {
                    toast.success("Chat lock removed", { icon: "🔓" });
                }
                return data;
            }
            toast.error(data.message || "Failed to update chat");
            return data;
        } catch (error) {
            const msg = error.response?.data?.message || error.message;
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Update mute setting for a chat ("8 hours" | "1 week" | "always" | "unmute")
    const updateMuteChat = async (chatId, option) => {
        try {
            const { data } = await axios.put(`/api/messages/settings/mute/${chatId}`, { option });
            if (data.success) {
                setChatSettingsMap(prev => ({
                    ...prev,
                    [chatId]: {
                        ...(prev[chatId] || { chatId }),
                        mutedUntil: data.mutedUntil,
                        isMuted: Boolean(data.isMuted)
                    }
                }));
                toast.success(data.message || (data.isMuted ? "Notifications muted" : "Notifications unmuted"), {
                    icon: data.isMuted ? "🔇" : "🔔"
                });
                return data;
            }
            toast.error(data.message || "Failed to update mute setting");
            return data;
        } catch (error) {
            const msg = error.response?.data?.message || error.message;
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Verify 4-digit PIN for a locked chat
    const verifyChatPin = async (chatId, pin) => {
        try {
            const { data } = await axios.post(`/api/messages/settings/chat/${chatId}/verify-pin`, { pin });
            if (data.success && data.unlockToken) {
                setUnlockedChatTokens(prev => ({
                    ...prev,
                    [chatId]: data.unlockToken
                }));
                return data;
            }
            toast.error(data.message || "Incorrect PIN");
            return data;
        } catch (error) {
            const msg = error.response?.data?.message || error.message;
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Load blocked users, privacy settings, chat settings, and status feed on login
    useEffect(() => {
        if (authUser?._id) {
            fetchBlockedUsers();
            fetchPrivacySettings();
            fetchAllChatSettings();
            fetchStatusFeed();
        } else {
            setBlockedUsers([]);
            setChatSettingsMap({});
            setUnlockedChatTokens({});
            setStatusFeed({ myStatuses: [], users: [] });
        }
    }, [authUser]);

    // Join all user crew rooms upon socket connection or crews change
    useEffect(() => {
        if (socket && crews.length > 0) {
            crews.forEach(c => {
                socket.emit("joinCrew", c._id);
            });
        }
    }, [socket, crews]);

    // Ensure currently selected crew room is joined
    useEffect(() => {
        if (selectedUser && selectedUser.isGroup && socket) {
            socket.emit("joinCrew", selectedUser._id);
        }
    }, [selectedUser, socket]);

    useEffect(() => {
        subscribeToMessages();
        return () => unsubscribeFromMessages();
    }, [socket, selectedUser]);

    // Periodic sweep for expiring messages and active statuses (using server-time offset)
    useEffect(() => {
        const interval = setInterval(() => {
            const effectiveNow = Date.now() + (serverTimeOffsetRef.current || 0);

            // Expire messages
            setMessages(prev => {
                const hasExpired = prev.some(m => m.expiresAt && new Date(m.expiresAt).getTime() <= effectiveNow);
                if (!hasExpired) return prev;

                const expiredIds = new Set(
                    prev.filter(m => m.expiresAt && new Date(m.expiresAt).getTime() <= effectiveNow).map(m => m._id)
                );

                window.dispatchEvent(new CustomEvent("strawchat:messagesExpired", { detail: { expiredIds: Array.from(expiredIds) } }));

                getUsers();
                getCrews();

                return prev.filter(m => !expiredIds.has(m._id));
            });

            // Expire pinned messages
            setPinnedMessages(prev => {
                let changed = false;
                const next = {};
                for (const key of Object.keys(prev)) {
                    const list = prev[key] || [];
                    const filtered = list.filter(m => !m.expiresAt || new Date(m.expiresAt).getTime() > effectiveNow);
                    if (filtered.length !== list.length) changed = true;
                    next[key] = filtered;
                }
                return changed ? next : prev;
            });

            // Expire status stories immediately without refresh
            setStatusFeed(prev => {
                const filterActive = (s) => !s.expiresAt || new Date(s.expiresAt).getTime() > effectiveNow;
                const newMy = (prev.myStatuses || []).filter(filterActive);
                let changed = newMy.length !== (prev.myStatuses || []).length;

                const newUsers = (prev.users || []).map(u => {
                    const activeStatuses = (u.statuses || []).filter(filterActive);
                    if (activeStatuses.length !== (u.statuses || []).length) {
                        changed = true;
                    }
                    const count = activeStatuses.length > 0 ? activeStatuses.length : (u.statusesCount || u.activeCount || 0);
                    return {
                        ...u,
                        statuses: activeStatuses,
                        activeCount: count,
                        statusesCount: count
                    };
                }).filter(u => (u.statuses?.length > 0) || (u.activeCount > 0) || (u.statusesCount > 0));

                if (newUsers.length !== (prev.users || []).length) {
                    changed = true;
                }

                if (changed) {
                    return { myStatuses: newMy, users: newUsers };
                }
                return prev;
            });
        }, 2000);

        return () => clearInterval(interval);
    }, []);

    // ── Web Push Notification State & Controls ──
    const [pushPermission, setPushPermission] = useState(() => getNotificationPermission());
    const [isPushSubscribed, setIsPushSubscribed] = useState(false);
    const [isPushLoading, setIsPushLoading] = useState(false);

    const checkPushStatus = async () => {
        if (!isPushSupported()) return;
        setPushPermission(getNotificationPermission());
        try {
            const sub = await getExistingSubscription();
            if (sub) {
                try {
                    const { data } = await axios.post('/api/push/status', {
                        endpoint: sub.endpoint
                    });
                    setIsPushSubscribed(Boolean(data.isSubscribed));
                } catch (statusErr) {
                    if (statusErr.response?.status === 404) {
                        setIsPushSubscribed(false);
                    } else {
                        console.warn("checkPushStatus error:", statusErr.message);
                    }
                }
            } else {
                setIsPushSubscribed(false);
            }
        } catch (err) {
            console.warn("checkPushStatus error:", err.message);
        }
    };

    useEffect(() => {
        if (authUser) {
            checkPushStatus();
        }
    }, [authUser]);

    const enablePushNotifications = async () => {
        if (!isPushSupported()) {
            toast.error("Web Push is not supported in this browser.");
            return { success: false, message: "Unsupported" };
        }

        const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
        if (!vapidPublicKey) {
            toast.error("VAPID public key not configured on client (VITE_VAPID_PUBLIC_KEY)");
            return { success: false, message: "Missing VAPID key" };
        }

        setIsPushLoading(true);
        try {
            const perm = await Notification.requestPermission();
            setPushPermission(perm);

            if (perm !== "granted") {
                toast.error("Notification permission not granted");
                return { success: false, permission: perm };
            }

            const token = localStorage.getItem("token") || "";
            await subscribeDeviceToPush(vapidPublicKey, '/api', token);
            setIsPushSubscribed(true);
            toast.success("Notifications enabled on this device! ⚓");
            return { success: true };
        } catch (err) {
            console.error("enablePushNotifications error:", err);
            toast.error(err.message || "Failed to enable notifications");
            return { success: false, message: err.message };
        } finally {
            setIsPushLoading(false);
        }
    };

    const disablePushNotifications = async () => {
        setIsPushLoading(true);
        try {
            const token = localStorage.getItem("token") || "";
            await unsubscribeDeviceFromPush('/api', token);
            setIsPushSubscribed(false);
            toast.success("Notifications disabled for this device");
            return { success: true };
        } catch (err) {
            console.error("disablePushNotifications error:", err);
            toast.error(err.message || "Failed to disable notifications");
            return { success: false, message: err.message };
        } finally {
            setIsPushLoading(false);
        }
    };

    const sendTestNotification = async () => {
        try {
            const { data } = await axios.post("/api/push/test");
            if (data.success) {
                toast.success("Test notification sent! 🔔");
                return { success: true };
            } else {
                toast.error(data.message || "Failed to send test notification");
                return { success: false };
            }
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Failed to send test notification";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    const markAllAsRead = async () => {
        try {
            const { data } = await axios.post('/api/messages/mark-all-read');
            if (data.success) {
                setUnseenMessages({});
                setUnreadMentions({});
                setChatSettingsMap(prev => {
                    const next = {};
                    Object.keys(prev).forEach(k => {
                        next[k] = { ...prev[k], markedUnread: false };
                    });
                    return next;
                });
                toast.success('All chats marked as read', { icon: '✓' });
                return true;
            }
            return false;
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to mark all as read');
            return false;
        }
    };

    const votePoll = async (messageId, optionIndex) => {
        try {
            const { data } = await axios.post(`/api/messages/${messageId}/vote`, { optionIndex });
            if (data.success && data.pollData) {
                setMessages(prev => prev.map(m => m._id === messageId ? { ...m, pollData: data.pollData } : m));
                return true;
            }
            return false;
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to submit vote');
            return false;
        }
    };

    const navigateToChatAndMessage = async (chatId, messageId = null, chatType = null) => {
        if (!chatId) return;
        let target = null;
        if (chatType === 'crew') {
            target = crews.find(c => c._id === chatId);
        } else {
            target = users.find(u => u._id === chatId);
            if (!target) target = crews.find(c => c._id === chatId);
        }

        if (target) {
            setSelectedUser(target);
            if (messageId) {
                setTargetJumpMessageId(messageId);
                await loadMessagesAround(messageId, target);
            }
        }
    };

    // Listen to service worker postMessage for notification clicks and pushsubscriptionchange
    useEffect(() => {
        if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

        const handleSwMessage = (event) => {
            if (!event.data) return;
            if (event.data.type === 'NAVIGATE_TO_CHAT') {
                const { chatId, messageId, chatType } = event.data;
                navigateToChatAndMessage(chatId, messageId, chatType);
            } else if (event.data.type === 'PUSH_SUBSCRIPTION_CHANGED') {
                const { newSubscription } = event.data;
                const token = localStorage.getItem("token") || "";
                if (newSubscription && token) {
                    axios.post('/api/push/subscribe', {
                        endpoint: newSubscription.endpoint,
                        keys: newSubscription.keys,
                        userAgent: navigator.userAgent
                    }).catch(e => console.warn('Failed to resync push subscription:', e));
                }
            }
        };

        navigator.serviceWorker.addEventListener('message', handleSwMessage);
        return () => navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    }, [users, crews]);

    // Handle cold-start from notification click (?chat=<id>&msg=<id>&type=<type>)
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        const chatId = params.get('chat');
        const msgId = params.get('msg');
        const type = params.get('type');

        if (chatId && (users.length > 0 || crews.length > 0)) {
            navigateToChatAndMessage(chatId, msgId, type);
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, [users, crews]);

    const value = {
        messages, setMessages, users, allUsers, getAllUsers, toggleFollowUser,
        crews, setCrews, getCrews, createCrew, selectedUser, getUsers, getMessages,
        sendMessage, setSelectedUser, unseenMessages, setUnseenMessages,
        lastMessages, setLastMessages,
        unreadMentions, setUnreadMentions, firstUnreadMention, setFirstUnreadMention,
        chatThemes, setChatTheme, customThemes, addCustomTheme, removeCustomTheme, PRESET_THEMES, chatThemeFit, setChatThemeFit,
        defaultChatTheme, setDefaultChatTheme,
        typingUsers, sendTyping, stopTyping,
        hasMoreMessages, setHasMoreMessages, isLoadingOlder, loadMessagesAround,
        updateCrewInfo, addCrewMembers, removeCrewMember, updateMemberRole,
        transferCaptaincy, exitCrew, deleteCrew,
        blockedUsers, fetchBlockedUsers, blockUser, unblockUser, reportPirateOrMessage,
        privacySettings, fetchPrivacySettings, updatePrivacySettings,
        targetJumpMessageId, setTargetJumpMessageId,
        searchInChat, searchGlobal,
        starMessage, unstarMessage, getStarredMessages,
        pinnedMessages, getPinnedMessages, pinMessage, unpinMessage,
        chatSettingsMap, unlockedChatTokens, fetchAllChatSettings, updateChatAction, updateMuteChat, verifyChatPin,
        markAllAsRead, votePoll,
        disappearingSettings, getDisappearingSetting, updateDisappearingSetting,
        statusFeed, isStatusLoading, fetchStatusFeed, fetchUserStatuses,
        createStatus, recordStatusView, getStatusViewers, deleteStatus, replyToStatus,
        pushPermission, isPushSubscribed, isPushLoading, checkPushStatus,
        enablePushNotifications, disablePushNotifications, sendTestNotification,
        navigateToChatAndMessage, retrySendMessage, deleteFailedMessage
    };
    return (
        <ChatContext.Provider value={value}>
            {children}
        </ChatContext.Provider>
    )
}