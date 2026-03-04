import Link from 'next/link';

export default function NotFound() {
    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%)',
                fontFamily: "'Inter', sans-serif",
                color: '#fff',
            }}
        >
            <div style={{ textAlign: 'center' }}>
                <h1 style={{ fontSize: '72px', fontWeight: 700, opacity: 0.2 }}>404</h1>
                <h2 style={{ fontSize: '24px', fontWeight: 600, marginBottom: '12px' }}>
                    Document Not Found
                </h2>
                <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '30px' }}>
                    This document does not exist or has been removed.
                </p>
                <Link
                    href="/"
                    style={{
                        background: 'linear-gradient(135deg, #1f4acc, #7c3aed)',
                        color: '#fff',
                        padding: '12px 28px',
                        borderRadius: '10px',
                        textDecoration: 'none',
                        fontWeight: 500,
                    }}
                >
                    Go to Dashboard
                </Link>
            </div>
        </div>
    );
}
