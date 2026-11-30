import React, { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import assets from '../assets/assets';
import { AuthContext } from '../../context/AuthContext';
import { evaluatePassword } from '../lib/validation';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter';
import { uploadFileToCloudinary } from '../lib/mediaUploader';
import toast from 'react-hot-toast';

/* ── Eye Toggle Icons (Show/Hide) ── */
const EyeOpenIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#D4A72C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeClosedIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#D4A72C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" y1="2" x2="22" y2="22" />
  </svg>
);

const ProfilePage = () => {
  const { authUser, updateProfile, changePassword, axios } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'password'

  // Profile details state
  const [name, setName] = useState(authUser?.fullName || '');
  const [bio, setBio] = useState(authUser?.bio || '');
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);

  // Change password state
  const [currentPassword, setCurrentCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [pwdTouched, setPwdTouched] = useState({
    currentPassword: false,
    newPassword: false,
    confirmNewPassword: false,
  });

  // Preview & memory cleanup for selected image
  useEffect(() => {
    if (!selectedImage) { setPreviewUrl(null); return; }
    const objectUrl = URL.createObjectURL(selectedImage);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedImage]);

  // Handle profile details submit via signed direct Cloudinary upload (never base64)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let uploadedPicUrl = undefined;
      if (selectedImage) {
        toast.loading('Uploading profile picture directly to Cloudinary...', { id: 'prof-upload' });
        const uploadResult = await uploadFileToCloudinary({
          file: selectedImage,
          backendAxios: axios
        });
        uploadedPicUrl = uploadResult.mediaUrl;
        toast.success('Picture uploaded!', { id: 'prof-upload' });
      }

      await updateProfile({
        ...(uploadedPicUrl ? { profilePic: uploadedPicUrl } : {}),
        fullName: name,
        bio
      });
      navigate('/');
    } catch (err) {
      console.error('Profile update failed:', err);
      toast.error(err.response?.data?.message || err.message || 'Profile update failed', { id: 'prof-upload' });
    } finally {
      setLoading(false);
    }
  };

  // Password validation logic
  const newPasswordEval = evaluatePassword(newPassword);
  const currentPasswordValid = currentPassword.trim().length > 0;
  const newPasswordValid = newPasswordEval.isValid;
  const isDifferentFromCurrent = !currentPassword || newPassword !== currentPassword;
  const confirmMatch = confirmNewPassword === newPassword && confirmNewPassword.length > 0;

  const changePasswordFormValid =
    currentPasswordValid &&
    newPasswordValid &&
    confirmMatch &&
    isDifferentFromCurrent;

  const handlePasswordBlur = (field) => {
    setPwdTouched((prev) => ({ ...prev, [field]: true }));
  };

  // Handle change password submit
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!changePasswordFormValid || changingPassword) return;

    setChangingPassword(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      if (res?.success) {
        setCurrentCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        setPwdTouched({ currentPassword: false, newPassword: false, confirmNewPassword: false });
      }
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div
      className="gl-profile-page-wrapper"
      style={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <div
        className="gl-profile-card"
        style={{
          width: 'min(92vw, 720px)',
          display: 'flex',
          flexDirection: 'row-reverse',
          flexWrap: 'wrap',
          overflow: 'hidden',
          animation: 'fadeSlideUp 0.4s ease',
        }}
      >
        {/* ── Preview Panel ── */}
        <div
          className="gl-profile-preview-panel"
          style={{
            flex: '0 0 220px',
            background: 'rgba(6,17,31,0.6)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '32px 20px',
            borderLeft: '1px solid rgba(212,167,44,0.15)',
            gap: '12px',
          }}
        >
          {/* Avatar preview */}
          <div style={{
            position: 'relative',
            animation: 'avatarFloat 4s ease-in-out infinite',
          }}>
            <img
              src={previewUrl || authUser?.profilePic || assets.avatar_icon}
              alt="Profile preview"
              style={{
                width: '110px', height: '110px', borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid rgba(212,167,44,0.6)',
                boxShadow: '0 0 20px rgba(212,167,44,0.2)',
              }}
            />
          </div>
          <p className="font-cinzel" style={{ color: 'var(--gold-bright)', fontSize: '0.9rem', fontWeight: 700, textAlign: 'center', margin: 0 }}>
            {name || authUser?.fullName || 'Sailor'}
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', fontStyle: 'italic', textAlign: 'center', margin: 0, maxWidth: '160px' }}>
            {bio || authUser?.bio || 'No bio yet...'}
          </p>

          {/* Compass decoration */}
          <svg width="48" height="48" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
            style={{ opacity: 0.4, animation: 'compassSpin 25s linear infinite', marginTop: '8px' }}>
            <circle cx="50" cy="50" r="46" fill="none" stroke="#D4A72C" strokeWidth="2"/>
            <circle cx="50" cy="50" r="36" fill="none" stroke="#D4A72C" strokeWidth="0.8" opacity="0.5"/>
            <polygon points="50,8 54,48 50,50 46,48" fill="#C72B32"/>
            <polygon points="50,92 54,52 50,50 46,52" fill="#D4A72C"/>
            <polygon points="8,50 48,46 50,50 48,54" fill="#D4A72C"/>
            <polygon points="92,50 52,46 50,50 52,54" fill="#D4A72C" opacity="0.7"/>
            <circle cx="50" cy="50" r="4" fill="#D4A72C"/>
          </svg>
        </div>

        {/* ── Main Panel ── */}
        <div
          className="gl-profile-main-panel"
          style={{ flex: '1 1 320px', padding: '30px 28px', boxSizing: 'border-box' }}
        >
          {/* Header */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
              <button
                id="profile-back-btn"
                className="gl-profile-back-btn"
                onClick={() => navigate('/')}
                style={{
                  background: 'rgba(18,52,77,0.5)',
                  border: '1px solid rgba(212,167,44,0.3)',
                  color: 'var(--gold-bright)',
                  borderRadius: '6px',
                  width: '36px',
                  height: '36px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1rem',
                  flexShrink: 0,
                }}
                aria-label="Go back"
              >
                ←
              </button>
              <h2
                className="font-cinzel"
                style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--gold-bright)', letterSpacing: '0.08em' }}
              >
                Crew Quarters
              </h2>
            </div>

            {/* Navigation Tabs between Profile and Password */}
            <div style={{ display: 'flex', gap: '8px', paddingLeft: '38px', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                style={{
                  background: activeTab === 'profile' ? 'rgba(212, 167, 44, 0.2)' : 'transparent',
                  border: `1px solid ${activeTab === 'profile' ? '#D4A72C' : 'rgba(212, 167, 44, 0.25)'}`,
                  color: activeTab === 'profile' ? '#FFF7E6' : 'var(--text-muted)',
                  borderRadius: '6px',
                  padding: '4px 12px',
                  fontSize: '0.74rem',
                  fontFamily: 'Cinzel, serif',
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                ⚓ Profile
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('password')}
                style={{
                  background: activeTab === 'password' ? 'rgba(212, 167, 44, 0.2)' : 'transparent',
                  border: `1px solid ${activeTab === 'password' ? '#D4A72C' : 'rgba(212, 167, 44, 0.25)'}`,
                  color: activeTab === 'password' ? '#FFF7E6' : 'var(--text-muted)',
                  borderRadius: '6px',
                  padding: '4px 12px',
                  fontSize: '0.74rem',
                  fontFamily: 'Cinzel, serif',
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                🗝️ Change Password
              </button>
            </div>
          </div>

          {/* TAB 1: Profile Details Form */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Avatar upload */}
              <label
                htmlFor="profile-avatar-upload"
                style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  cursor: 'pointer',
                  background: 'rgba(18,52,77,0.3)',
                  border: '1px dashed rgba(212,167,44,0.35)',
                  borderRadius: '10px', padding: '12px 14px',
                  transition: 'border-color 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(212,167,44,0.6)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(212,167,44,0.35)'}
              >
                <input
                  id="profile-avatar-upload"
                  onChange={e => setSelectedImage(e.target.files[0])}
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  hidden
                />
                <img
                  src={previewUrl || authUser?.profilePic || assets.avatar_icon}
                  alt="Current avatar"
                  style={{
                    width: '42px', height: '42px', borderRadius: '50%',
                    border: '2px solid rgba(212,167,44,0.4)', objectFit: 'cover',
                  }}
                />
                <div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--gold-bright)', fontWeight: 600 }}>
                    Upload Profile Image
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    JPG, JPEG, PNG supported
                  </p>
                </div>
              </label>

              {/* Name */}
              <div>
                <label htmlFor="profile-name" style={{
                  display: 'block', fontSize: '0.68rem', fontWeight: 600,
                  color: 'var(--gold-dim)', marginBottom: '5px',
                  fontFamily: 'Cinzel, serif', letterSpacing: '0.1em', textTransform: 'uppercase',
                }}>
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  placeholder="Your name, sailor..."
                  className="gl-input"
                />
              </div>

              {/* Bio */}
              <div>
                <label htmlFor="profile-bio" style={{
                  display: 'block', fontSize: '0.68rem', fontWeight: 600,
                  color: 'var(--gold-dim)', marginBottom: '5px',
                  fontFamily: 'Cinzel, serif', letterSpacing: '0.1em', textTransform: 'uppercase',
                }}>
                  Bio / Legend
                </label>
                <textarea
                  id="profile-bio"
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  placeholder="Tell the crew your story..."
                  required
                  rows={3}
                  className="gl-input"
                  style={{ resize: 'vertical' }}
                />
              </div>

              {/* Save button */}
              <button
                id="profile-save-btn"
                type="submit"
                disabled={loading}
                style={{
                  background: loading
                    ? 'rgba(140,24,33,0.5)'
                    : 'linear-gradient(135deg, #8C1821 0%, #C72B32 100%)',
                  border: '1.5px solid rgba(212,167,44,0.5)',
                  color: '#FFF7E6',
                  borderRadius: '10px', padding: '12px 20px',
                  fontFamily: 'Cinzel, serif', fontWeight: 700,
                  fontSize: '0.8rem', letterSpacing: '0.15em',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  textTransform: 'uppercase',
                  transition: 'all 0.25s',
                  boxShadow: loading ? 'none' : '0 4px 16px rgba(140,24,33,0.4)',
                }}
                onMouseEnter={e => { if (!loading) e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                {loading ? '⚓ Saving...' : '⚓ SAVE PROFILE'}
              </button>
            </form>
          )}

          {/* TAB 2: Change Password Form */}
          {activeTab === 'password' && (
            <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Current Password */}
              <div>
                <label htmlFor="current-password" style={{
                  display: 'block', fontSize: '0.68rem', fontWeight: 600,
                  color: 'var(--gold-dim)', marginBottom: '5px',
                  fontFamily: 'Cinzel, serif', letterSpacing: '0.1em', textTransform: 'uppercase',
                }}>
                  Current Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="current-password"
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentCurrentPassword(e.target.value)}
                    onBlur={() => handlePasswordBlur('currentPassword')}
                    placeholder="Enter current password"
                    required
                    className={`gl-input ${pwdTouched.currentPassword && !currentPasswordValid ? 'sc-has-error' : ''}`}
                    style={{ paddingRight: '40px' }}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center',
                    }}
                  >
                    {showCurrentPassword ? <EyeClosedIcon /> : <EyeOpenIcon />}
                  </button>
                </div>
                {pwdTouched.currentPassword && !currentPasswordValid && (
                  <span style={{ color: '#E63946', fontSize: '0.7rem', fontWeight: 600, marginTop: '3px', display: 'block' }}>
                    Current password is required
                  </span>
                )}
              </div>

              {/* New Password */}
              <div>
                <label htmlFor="new-password" style={{
                  display: 'block', fontSize: '0.68rem', fontWeight: 600,
                  color: 'var(--gold-dim)', marginBottom: '5px',
                  fontFamily: 'Cinzel, serif', letterSpacing: '0.1em', textTransform: 'uppercase',
                }}>
                  New Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    onBlur={() => handlePasswordBlur('newPassword')}
                    placeholder="Enter new strong password"
                    required
                    className={`gl-input ${pwdTouched.newPassword && (!newPasswordValid || !isDifferentFromCurrent) ? 'sc-has-error' : ''}`}
                    style={{ paddingRight: '40px' }}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center',
                    }}
                  >
                    {showNewPassword ? <EyeClosedIcon /> : <EyeOpenIcon />}
                  </button>
                </div>

                {/* Password Strength Meter & Checklist */}
                {newPassword.length > 0 && (
                  <PasswordStrengthMeter password={newPassword} showChecklist={true} />
                )}

                {pwdTouched.newPassword && !newPasswordValid && (
                  <span style={{ color: '#E63946', fontSize: '0.7rem', fontWeight: 600, marginTop: '3px', display: 'block' }}>
                    {newPasswordEval.errorMessage || 'New password does not meet requirements'}
                  </span>
                )}
                {pwdTouched.newPassword && newPasswordValid && !isDifferentFromCurrent && (
                  <span style={{ color: '#E63946', fontSize: '0.7rem', fontWeight: 600, marginTop: '3px', display: 'block' }}>
                    New password must be different from current password
                  </span>
                )}
              </div>

              {/* Confirm New Password */}
              <div>
                <label htmlFor="confirm-new-password" style={{
                  display: 'block', fontSize: '0.68rem', fontWeight: 600,
                  color: 'var(--gold-dim)', marginBottom: '5px',
                  fontFamily: 'Cinzel, serif', letterSpacing: '0.1em', textTransform: 'uppercase',
                }}>
                  Confirm New Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="confirm-new-password"
                    type={showConfirmNewPassword ? 'text' : 'password'}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    onBlur={() => handlePasswordBlur('confirmNewPassword')}
                    placeholder="Repeat new password"
                    required
                    className={`gl-input ${pwdTouched.confirmNewPassword && !confirmMatch ? 'sc-has-error' : ''}`}
                    style={{ paddingRight: '40px' }}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                    aria-label={showConfirmNewPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center',
                    }}
                  >
                    {showConfirmNewPassword ? <EyeClosedIcon /> : <EyeOpenIcon />}
                  </button>
                </div>
                {pwdTouched.confirmNewPassword && !confirmMatch && (
                  <span style={{ color: '#E63946', fontSize: '0.7rem', fontWeight: 600, marginTop: '3px', display: 'block' }}>
                    {confirmNewPassword.length === 0 ? 'Please confirm your new password' : 'Passwords do not match'}
                  </span>
                )}
              </div>

              {/* Submit Button */}
              <button
                id="profile-change-password-btn"
                type="submit"
                disabled={!changePasswordFormValid || changingPassword}
                style={{
                  background: !changePasswordFormValid || changingPassword
                    ? 'rgba(140,24,33,0.4)'
                    : 'linear-gradient(135deg, #8C1821 0%, #C72B32 100%)',
                  border: '1.5px solid rgba(212,167,44,0.5)',
                  color: '#FFF7E6',
                  borderRadius: '10px', padding: '12px 20px',
                  fontFamily: 'Cinzel, serif', fontWeight: 700,
                  fontSize: '0.8rem', letterSpacing: '0.15em',
                  cursor: !changePasswordFormValid || changingPassword ? 'not-allowed' : 'pointer',
                  opacity: !changePasswordFormValid || changingPassword ? 0.6 : 1,
                  textTransform: 'uppercase',
                  transition: 'all 0.25s',
                  boxShadow: !changePasswordFormValid || changingPassword ? 'none' : '0 4px 16px rgba(140,24,33,0.4)',
                  marginTop: '6px',
                }}
              >
                {changingPassword ? '🗝️ UPDATING CIPHER...' : '🗝️ UPDATE PASSWORD'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
