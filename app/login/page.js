'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
            });

            const data = await res.json();

            if (data.status === 'success') {
                router.push('/');
            } else {
                setError(data.message || 'Invalid password');
                setPassword('');
            }
        } catch {
            setError('Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-wrapper">
            <div className="login-ambient login-ambient-1" />
            <div className="login-ambient login-ambient-2" />

            <div className="login-card">
                <div className="login-logo-wrap">
                    <img className="login-logo" src="/gozen-logo.png" alt="Gozen" />
                </div>
                <h1 className="login-title">Document Hub</h1>
                <p className="login-subtitle">Enter password to access the dashboard</p>

                <form onSubmit={handleSubmit} className="login-form">
                    <div className="login-input-group">
                        <label htmlFor="password" className="login-label">
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            className={`login-input ${error ? 'login-input-error' : ''}`}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => {
                                setPassword(e.target.value);
                                setError('');
                            }}
                            autoFocus
                            required
                        />
                    </div>

                    {error && (
                        <div className="login-error">
                            <span>⚠</span> {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="login-btn"
                        disabled={loading || !password}
                    >
                        {loading ? (
                            <>
                                <span className="spinner" /> Authenticating...
                            </>
                        ) : (
                            <>🔓 Unlock Dashboard</>
                        )}
                    </button>
                </form>

                <div className="login-footer">
                    Powered by <strong>Gozen.io</strong>
                </div>
            </div>
        </div>
    );
}
