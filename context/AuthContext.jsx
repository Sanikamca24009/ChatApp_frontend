import { createContext, useEffect, useState, useRef, useCallback } from "react";
import axios from 'axios';
import { api, backendUrl, registerSessionExpiredHandler } from "../src/lib/axios";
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

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(localStorage.getItem("token"));
    const [authUser, setAuthUser] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [socket, setSocket] = useState(null);
    const [isServerWaking, setIsServerWaking] = useState(false);
    const [coldStartSeconds, setColdStartSeconds] = useState(0);
    const [isRetryingWake, setIsRetryingWake] = useState(false);

    const socketRef = useRef(null);
    const isInitialConnectRef = useRef(true);
    const pingIntervalRef = useRef(null);

    // Health ping probe for Render free instance cold start
    const pingHealth = useCallback(async () => {
        try {
            const res = await axios.get("/health", { timeout: 8000 });
            if (res.data && (res.data.status === "ok" || res.status === 200)) {
                return true;
            }
        } catch {
            return false;
        }
        return false;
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
            const isAwake = await pingHealth();
            if (!isAwake && isMounted) {
                setIsServerWaking(true);
                secondsCounter = setInterval(() => {
                    setColdStartSeconds((s) => s + 1);
                }, 1000);

                pingIntervalRef.current = setInterval(async () => {
                    const awakeNow = await pingHealth();
                    if (awakeNow && isMounted) {
                        setIsServerWaking(false);
                        clearInterval(secondsCounter);
                        clearInterval(pingIntervalRef.current);
                        pingIntervalRef.current = null;
                        if (localStorage.getItem("token")) {
                            checkAuth();
                        }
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
            const awake = await pingHealth();
            if (awake) {
                setIsServerWaking(false);
                if (localStorage.getItem("token")) {
                    checkAuth();
                }
            } else {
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
                />
            )}
            { children }
        </AuthContext.Provider>
    );
};