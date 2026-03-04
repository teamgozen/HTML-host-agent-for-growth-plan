import './globals.css';

export const metadata = {
  title: 'Document Hub — Growth Plan Manager',
  description: 'Host, manage, and share personalized growth plan documents',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
