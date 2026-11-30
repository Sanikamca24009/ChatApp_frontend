import React from 'react';
import { evaluatePassword } from '../lib/validation';

export const PasswordStrengthMeter = ({ password, showChecklist = true }) => {
  if (!password) return null;

  const evaluation = evaluatePassword(password);
  const { rules, score, strengthLabel, strengthColor } = evaluation;

  // Percentage for progress bar (max 5 = 100%)
  const percentage = Math.min(100, Math.round((score / 5) * 100));

  // High-contrast vibrant colors for dark card background
  const labelColorMap = {
    'Weak': '#FF5C5C',
    'Fair': '#F4A261',
    'Good': '#F2D477',
    'Strong': '#2EC4B6',
  };
  const activeLabelColor = labelColorMap[strengthLabel] || strengthColor;

  const checklistItems = [
    { label: '8 to 64 characters', passed: rules.length },
    { label: 'At least one uppercase letter (A-Z)', passed: rules.hasUpper },
    { label: 'At least one lowercase letter (a-z)', passed: rules.hasLower },
    { label: 'At least one number (0-9)', passed: rules.hasNumber },
    { label: 'At least one special character (!@#$...)', passed: rules.hasSpecial },
    { label: 'No spaces allowed', passed: rules.noSpaces },
  ];

  if (!rules.notBlocked && password.length >= 8) {
    checklistItems.push({
      label: 'Not a common blocked password',
      passed: false,
    });
  }

  return (
    <div
      style={{
        marginTop: '6px',
        marginBottom: '4px',
        animation: 'fadeIn 0.2s ease-out',
        background: 'linear-gradient(145deg, rgba(12, 24, 38, 0.95) 0%, rgba(6, 15, 26, 0.98) 100%)',
        border: '1.5px solid rgba(212, 167, 44, 0.45)',
        borderRadius: '9px',
        padding: '10px 12px 11px 12px',
        boxShadow: '0 4px 14px rgba(0, 0, 0, 0.4), inset 0 1px 2px rgba(255, 255, 255, 0.06)',
      }}
    >
      {/* Strength Bar & Label Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px' }}>
        <span style={{ fontSize: '0.76rem', color: '#FFF7E6', fontWeight: 700, fontFamily: "'Outfit', sans-serif", letterSpacing: '0.02em' }}>
          Password Strength:
        </span>
        <span
          style={{
            fontSize: '0.74rem',
            color: activeLabelColor,
            fontWeight: 800,
            fontFamily: "'Outfit', sans-serif",
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            background: 'rgba(0, 0, 0, 0.35)',
            padding: '2px 8px',
            borderRadius: '4px',
            border: `1px solid ${activeLabelColor}66`,
            boxShadow: `0 0 8px ${activeLabelColor}33`,
          }}
        >
          {strengthLabel}
        </span>
      </div>

      {/* Progress Track */}
      <div
        style={{
          width: '100%',
          height: '6px',
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '4px',
          overflow: 'hidden',
          border: '1px solid rgba(212, 167, 44, 0.25)',
          marginBottom: showChecklist ? '9px' : '2px',
        }}
      >
        <div
          style={{
            width: `${percentage}%`,
            height: '100%',
            backgroundColor: activeLabelColor,
            borderRadius: '4px',
            transition: 'width 0.25s ease, background-color 0.25s ease',
            boxShadow: `0 0 8px ${activeLabelColor}`,
          }}
        />
      </div>

      {/* High-Legibility Checklist */}
      {showChecklist && (
        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          {checklistItems.map((item, idx) => (
            <li
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                fontSize: '0.74rem',
                fontFamily: "'Outfit', sans-serif",
                color: item.passed ? '#38D9A9' : '#F0E6D8',
                fontWeight: item.passed ? 600 : 500,
                transition: 'color 0.2s ease',
                textShadow: '0 1px 2px rgba(0, 0, 0, 0.6)',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '14px',
                  height: '14px',
                  borderRadius: '50%',
                  backgroundColor: item.passed ? '#2EC4B6' : 'rgba(255, 255, 255, 0.1)',
                  border: item.passed ? '1px solid #38D9A9' : '1px solid rgba(212, 167, 44, 0.4)',
                  color: item.passed ? '#050D18' : '#F2D477',
                  fontSize: '9px',
                  fontWeight: 900,
                  flexShrink: 0,
                  boxShadow: item.passed ? '0 0 6px rgba(46, 196, 182, 0.5)' : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                {item.passed ? '✓' : '•'}
              </span>
              <span>
                {item.label}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default PasswordStrengthMeter;
