import { createContext, useEffect, useState, useRef, useCallback } from "react";
import axios from 'axios';
import { api, backendUrl, healthClient, registerSessionExpiredHandler } from "../src/lib/axios";
import toast from "react-hot-toast";
import { io } from 'socket.io-client';
import {
    registerServiceWorker,
    unsubscribeDeviceFromPush,
    syncPushOnLogin
} from "../src/utils/pushManager";
import ColdStartScreen from "../src/components/ColdStartScreen";

// Configure default axios baseURL
axios.defaults.baseURL = backendUrl;

const AUTH_CTX_KEY = "__STRAWCHAT_AUTH_CONTEXT__";
export const AuthContext =
    (typeof window !== "undefined" && window[AUTH_CTX_KEY]) ||
    (() => {
        const ctx = createContext({});
        if (typeof window !== "undefined") {
            window[AUTH_CTX_KEY] = ctx;
        }
        return ctx;
    })();

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(localStorage.getItem("token"));
    const [authUser, setAuthUser] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [socket, setSocket] = useState(null);
    const [isServerWaking, setIsServerWaking] = useState(false);
    const [coldStartSeconds, setColdStartSeconds] = useState(0);
    const [isRetryingWake, setIsRetryingWake] = useState(false);
    const [wakeError, setWakeError] = useState(null);

    const socketRef = useRef(null);
    const isInitialConnectRef = useRef(true);
    const pingIntervalRef = useRef(null);
    const isPingingHealthRef = useRef(false);

    // Health ping probe for Render free instance cold start (distinguishes sleep vs CORS block)
    const pingHealth = useCallback(async () => {
        if (isPingingHealthRef.current) return { pending: true };
        isPingingHealthRef.current = true;
        try {
            const res = await healthClient.get("/health");
            if (res.data && typeof res.data === "object" && res.data.status === "ok") {
                return { ok: true };
            }
            return { ok: false, reason: "invalid_response" };
        } catch (err) {
            const status = err?.response?.status;
            const msg = err?.response?.data?.message || err?.message || "";
            if (status === 403 || msg.includes("CORS origin not allowed")) {
                return {
                    ok: false,
                    reason: "cors",
                    message: msg || `Origin ${window.location.origin} is blocked by backend CORS (CLIENT_URL).`
                };
            }
            return { ok: false, reason: "network" };
        } finally {
            isPingingHealthRef.current = false;
        }
    }, []);

    // Check if user is authenticated with backoff on network/5xx errors
    const checkAuth = useCallback(async (retryCount = 0) => {
        const currentToken = localStorage.getItem("token");
        if (!currentToken) return;

        try {
            const { data } = await api.get("/api/auth/check");
            if (data.success) {
                setAuthUser(data.user);
                connectSocket(data.user, currentToken);
                syncPushOnLogin('/api', currentToken);
            }
        } catch (error) {
            const status = error.response?.status;
            const isNetworkOr5xx = !error.response || (status >= 500 && status <= 504) || error.code === 'ERR_NETWORK';

            if (status === 401) {
                // Real 401: token expired or invalid; clear user state
                setAuthUser(null);
                setToken(null);
            } else if (isNetworkOr5xx && retryCount < 4) {
                // Retry with exponential backoff (1.5s, 3s, 6s, 12s)
                const delay = Math.pow(2, retryCount) * 1500;
                setTimeout(() => {
                    checkAuth(retryCount + 1);
                }, delay);
            }
        }
    }, []);

    const visibilityListenerRef = useRef(null);

    // Connect socket function with dynamic token auth and reconnect backoff
    const connectSocket = useCallback((userData, customToken) => {
        const authToken = customToken || localStorage.getItem("token") || token;
        if (!userData || !authToken) return;

        // If active socket already exists for this exact user, keep using it
        if (socketRef.current?.connected && socketRef.current.authUserId === userData._id) {
            return;
        }

        // Clean up previous socket before instantiating a new one
        if (socketRef.current) {
            try {
                socketRef.current.disconnect();
            } catch (_) {}
            socketRef.current = null;
        }

        if (visibilityListenerRef.current) {
            document.removeEventListener("visibilitychange", visibilityListenerRef.current);
            visibilityListenerRef.current = null;
        }

        const newSocket = io(backendUrl, {
            auth: (cb) => {
                cb({ token: localStorage.getItem("token") || authToken });
            },
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            timeout: 20000,
        });

        newSocket.authUserId = userData._id;
        socketRef.current = newSocket;
        newSocket.connect();
        setSocket(newSocket);

        newSocket.on("getOnlineUsers", (userIds) => {
            setOnlineUsers(userIds);
        });

        newSocket.on("connect", () => {
            newSocket.emit("tabVisibility", { isVisible: document.visibilityState === "visible" });
            if (!isInitialConnectRef.current) {
                // Gapless resync after socket reconnect
                window.dispatchEvent(new CustomEvent("strawchat:socketReconnect"));
            }
            isInitialConnectRef.current = false;
        });

        const handleVisibilityChange = () => {
            if (newSocket?.connected) {
                newSocket.emit("tabVisibility", { isVisible: document.visibilityState === "visible" });
            }
        };
        visibilityListenerRef.current = handleVisibilityChange;
        document.addEventListener("visibilitychange", handleVisibilityChange);

        newSocket.on("connect_error", (err) => {
            console.error("Socket connection error:", err.message);
        });
    }, [token]);

    // Socket connection lifecycle effect with strict cleanup for React StrictMode
    useEffect(() => {
        const authToken = localStorage.getItem("token") || token;
        if (authUser && authToken) {
            connectSocket(authUser, authToken);
        }

        return () => {
            if (visibilityListenerRef.current) {
                document.removeEventListener("visibilitychange", visibilityListenerRef.current);
                visibilityListenerRef.current = null;
            }
            if (socketRef.current) {
                try {
                    socketRef.current.disconnect();
                } catch (_) {}
                socketRef.current = null;
                setSocket(null);
            }
        };
    }, [authUser?._id, connectSocket, token]);

    // Ensure clean disconnect on tab unload / close
    useEffect(() => {
        const handleUnload = () => {
            if (visibilityListenerRef.current) {
                document.removeEventListener("visibilitychange", visibilityListenerRef.current);
                visibilityListenerRef.current = null;
            }
            if (socketRef.current) {
                try {
                    socketRef.current.disconnect();
                } catch (_) {}
            }
        };
        window.addEventListener("pagehide", handleUnload);
        window.addEventListener("beforeunload", handleUnload);
        return () => {
            window.removeEventListener("pagehide", handleUnload);
            window.removeEventListener("beforeunload", handleUnload);
        };
    }, []);

    // Register session expired handler to clean up state on 401
    useEffect(() => {
        registerSessionExpiredHandler(() => {
            setAuthUser(null);
            setToken(null);
            setOnlineUsers([]);
            if (socketRef.current) {
                try {
                    socketRef.current.disconnect();
                } catch (_) {}
                socketRef.current = null;
            }
            if (socket) {
                socket.disconnect();
                setSocket(null);
            }
        });
    }, [socket]);

    // App load: ping /health and show ColdStartScreen if server is sleeping
    useEffect(() => {
        let isMounted = true;
        let secondsCounter = null;

        const probeServer = async () => {
            const result = await pingHealth();
            if (!result.ok && !result.pending && isMounted) {
                setIsServerWaking(true);
                if (result.reason === "cors") {
                    setWakeError(result.message);
                } else {
                    setWakeError(null);
                }

                secondsCounter = setInterval(() => {
                    setColdStartSeconds((s) => s + 1);
                }, 1000);

                pingIntervalRef.current = setInterval(async () => {
                    const retryResult = await pingHealth();
                    if (!isMounted || retryResult.pending) return;

                    if (retryResult.ok) {
                        setIsServerWaking(false);
                        setWakeError(null);
                        clearInterval(secondsCounter);
                        clearInterval(pingIntervalRef.current);
                        pingIntervalRef.current = null;
                        if (localStorage.getItem("token")) {
                            checkAuth();
                        }
                    } else if (retryResult.reason === "cors") {
                        setWakeError(retryResult.message);
                    }
                }, 4000);
            }
        };

        probeServer();

        return () => {
            isMounted = false;
            if (secondsCounter) clearInterval(secondsCounter);
            if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
        };
    }, [pingHealth, checkAuth]);

    const handleManualWakeRetry = async () => {
        setIsRetryingWake(true);
        try {
            const result = await pingHealth();
            if (result.ok) {
                setIsServerWaking(false);
                setWakeError(null);
                if (localStorage.getItem("token")) {
                    checkAuth();
                }
            } else if (result.reason === "cors") {
                setWakeError(result.message);
                toast.error('Blocked by backend CORS settings (CLIENT_URL)', { id: 'wake-retry-toast' });
            } else if (!result.pending) {
                setWakeError(null);
                toast('Still waking the engines... hang tight!', { icon: '⚓', id: 'wake-retry-toast' });
            }
        } finally {
            setTimeout(() => setIsRetryingWake(false), 800);
        }
    };

    // Login function
    const login = async (state, credentials) => {
        try {
            const { data } = await api.post(`/api/auth/${state}`, credentials);
            if (data.success) {
                setAuthUser(data.userData);
                setToken(data.token);
                localStorage.setItem("token", data.token);
                connectSocket(data.userData, data.token);
                syncPushOnLogin('/api', data.token);
                toast.success(data.message);
                return { success: true };
            } else {
                toast.error(data.message);
                return { success: false, message: data.message };
            }
        } catch (error) {
            const msg = error.response?.data?.message || error.message || "Authentication failed";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Logout function
    const logout = async () => {
        try {
            const currentToken = token || localStorage.getItem("token");
            if (currentToken) {
                await unsubscribeDeviceFromPush('/api', currentToken).catch(() => {});
            }
            localStorage.removeItem("token");
            setToken(null);
            setAuthUser(null);
            setOnlineUsers([]);
            if (socketRef.current) {
                try {
                    socketRef.current.disconnect();
                } catch (_) {}
                socketRef.current = null;
            }
            if (socket) {
                socket.disconnect();
                setSocket(null);
            }
            toast.success("Logged out successfully");
        } catch (error) {
            console.error("Logout error:", error);
            localStorage.removeItem("token");
            setToken(null);
            setAuthUser(null);
        }
    };

    // Update profile
    const updateProfile = async (body) => {
        try {
            const { data } = await api.put("/api/auth/update-profile", body);
            if (data.success) {
                setAuthUser(data.user);
                toast.success("Profile updated successfully");
                return { success: true };
            }
        } catch (error) {
            const msg = error.response?.data?.message || error.message || "Failed to update profile";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    // Change password
    const changePassword = async ({ currentPassword, newPassword }) => {
        try {
            const { data } = await api.put("/api/auth/change-password", { currentPassword, newPassword });
            if (data.success) {
                toast.success(data.message || "Password updated successfully");
                return { success: true };
            } else {
                toast.error(data.message || "Failed to update password");
                return { success: false, message: data.message };
            }
        } catch (error) {
            const msg = error.response?.data?.message || error.message || "Failed to update password";
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    useEffect(() => {
        registerServiceWorker();
        if (token) {
            checkAuth();
        }
    }, [token, checkAuth]);

    const value = {
        axios: api,
        authUser,
        onlineUsers,
        socket,
        login,
        logout,
        updateProfile,
        changePassword,
        isServerWaking
    };

    return (
        <AuthContext.Provider value={value}>
            {isServerWaking && (
                <ColdStartScreen
                    elapsedSeconds={coldStartSeconds}
                    onRetry={handleManualWakeRetry}
                    isRetrying={isRetryingWake}
                    wakeError={wakeError}
                    backendUrl={backendUrl}
                />
            )}
            { children }
        </AuthContext.Provider>
    );
};