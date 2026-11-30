import React, { useState, useEffect, useContext } from 'react';
import { ChatContext } from '../../context/ChatContext';
import toast from 'react-hot-toast';

export const DisappearingMessagesModal = ({ isOpen, onClose, chat }) => {
    const { getDisappearingSetting, updateDisappearingSetting, disappearingSettings } = useContext(ChatContext);

    const [currentDuration, setCurrentDuration] = useState(0);
    const [selectedDuration, setSelectedDuration] = useState(0);
    const [canChange, setCanChange] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Is dev environment available for 30s option
    // In Vite, import.meta.env.DEV is true in dev mode and false in production builds
    const isDev = Boolean(import.meta.env?.DEV);

    const chatId = chat?._id;

    useEffect(() => {
        if (!isOpen || !chatId) return;

        let active = true;
        setIsLoading(true);

        getDisappearingSetting(chatId).then((res) => {
            if (!active) return;
            if (res.success) {
                const secs = res.disappearingSeconds || 0;
                setCurrentDuration(secs);
                setSelectedDuration(secs);
                setCanChange(res.canChange !== false);
            }
            setIsLoading(false);
        });

        return () => {
            active = false;
        };
    }, [isOpen, chatId, getDisappearingSetting]);

    if (!isOpen || !chat) return null;

    const handleSave = async () => {
        if (!canChange || selectedDuration === currentDuration) {
            onClose();
            return;
        }

        setIsSaving(true);
        const res = await updateDisappearingSetting(chatId, selectedDuration);
        setIsSaving(false);
        if (res.success) {
            onClose();
        }
    };

    const options = [
        { label: "Off", value: 0, desc: "New messages will not disappear" },
        { label: "24 hours", value: 86400, desc: "New messages vanish 24 hours after being sent" },
        { label: "7 days", value: 604800, desc: "New messages vanish 7 days after being sent" },
        { label: "90 days", value: 7776000, desc: "New messages vanish 90 days after being sent" },
    ];

    if (isDev) {
        options.push({
            label: "30 seconds (Dev Only)",
            value: 30,
            desc: "Rapid testing aid: messages disappear in 30 seconds"
        });
    }

    return (
        <div
            className="gl-modal-backdrop"
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(6, 17, 31, 0.75)',
                backdropFilter: 'blur(4px)',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px'
            }}
            onClick={onClose}
        >
            <div
                className="gl-disappearing-modal"
                style={{
                    width: '100%',
                    maxWidth: '460px',
                    backgroundColor: '#1E140C',
                    border: '2px solid #D4A72C',
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.8), 0 0 20px rgba(212,167,44,0.3)',
                    color: '#FFF7E6',
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div
                    style={{
                        padding: '16px 20px',
                        borderBottom: '1px solid rgba(212,167,44,0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'linear-gradient(180deg, rgba(212,167,44,0.15) 0%, rgba(212,167,44,0.02) 100%)'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.3rem' }}>⏱️</span>
                        <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#F5D37B', fontWeight: 700 }}>
                            Disappearing Messages
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#D4A72C',
                            fontSize: '1.2rem',
                            cursor: 'pointer',
                            padding: '4px 8px',
                            borderRadius: '4px'
                        }}
                        aria-label="Close"
                    >
                        ✕
                    </button>
                </div>

                {/* Subtitle / Explanation */}
                <div style={{ padding: '12px 20px', borderBottom: '1px solid rgba(212,167,44,0.15)', background: 'rgba(0,0,0,0.2)' }}>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#D6BD86', lineHeight: 1.4 }}>
                        When turned on, new messages sent in this conversation will disappear after the selected duration. Existing messages will not be affected.
                    </p>
                    {!canChange && (
                        <div style={{
                            marginTop: '8px',
                            padding: '6px 10px',
                            background: 'rgba(231,76,60,0.15)',
                            border: '1px solid rgba(231,76,60,0.4)',
                            borderRadius: '6px',
                            color: '#FF8A80',
                            fontSize: '0.78rem'
                        }}>
                            🔒 {chat.isGroup ? "Only the Captain and First Mates can change this setting." : "Blocked pirates cannot change conversation settings."}
                        </div>
                    )}
                </div>

                {/* Options List */}
                <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {isLoading ? (
                        <div style={{ textAlign: 'center', padding: '24px 0', color: '#D4A72C' }}>
                            <span style={{ display: 'inline-block', animation: 'spin 1.5s linear infinite', fontSize: '1.5rem' }}>⚓</span>
                            <p style={{ marginTop: '8px', fontSize: '0.84rem' }}>Loading setting...</p>
                        </div>
                    ) : (
                        options.map(opt => {
                            const isChecked = selectedDuration === opt.value;
                            return (
                                <label
                                    key={opt.value}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: '12px',
                                        padding: '10px 12px',
                                        borderRadius: '8px',
                                        backgroundColor: isChecked ? 'rgba(212,167,44,0.15)' : '#271B10',
                                        border: isChecked ? '1.5px solid #D4A72C' : '1px solid rgba(212,167,44,0.2)',
                                        cursor: canChange ? 'pointer' : 'not-allowed',
                                        opacity: canChange ? 1 : 0.6,
                                        transition: 'all 0.15s ease'
                                    }}
                                >
                                    <input
                                        type="radio"
                                        name="disappearingDuration"
                                        value={opt.value}
                                        checked={isChecked}
                                        disabled={!canChange}
                                        onChange={() => setSelectedDuration(opt.value)}
                                        style={{ marginTop: '3px', accentColor: '#D4A72C', cursor: canChange ? 'pointer' : 'not-allowed' }}
                                    />
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: isChecked ? '#F5D37B' : '#FFF7E6' }}>
                                            {opt.label}
                                        </div>
                                        <div style={{ fontSize: '0.76rem', color: '#A89260', marginTop: '2px' }}>
                                            {opt.desc}
                                        </div>
                                    </div>
                                </label>
                            );
                        })
                    )}
                </div>

                {/* Footer Buttons */}
                <div
                    style={{
                        padding: '14px 20px',
                        borderTop: '1px solid rgba(212,167,44,0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '10px',
                        background: 'rgba(0,0,0,0.15)'
                    }}
                >
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            background: 'transparent',
                            border: '1px solid rgba(212,167,44,0.4)',
                            color: '#D6BD86',
                            padding: '8px 16px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '0.84rem'
                        }}
                    >
                        Cancel
                    </button>
                    {canChange && (
                        <button
                            type="button"
                            id="save-disappearing-btn"
                            onClick={handleSave}
                            disabled={isSaving || selectedDuration === currentDuration}
                            style={{
                                background: selectedDuration === currentDuration ? 'rgba(212,167,44,0.2)' : 'linear-gradient(180deg, #D4A72C 0%, #A8761A 100%)',
                                border: '1px solid #D4A72C',
                                color: selectedDuration === currentDuration ? '#888' : '#0B131F',
                                padding: '8px 18px',
                                borderRadius: '6px',
                                cursor: selectedDuration === currentDuration ? 'default' : 'pointer',
                                fontSize: '0.84rem',
                                fontWeight: 700
                            }}
                        >
                            {isSaving ? "Saving..." : "Apply Setting"}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
