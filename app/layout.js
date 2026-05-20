import './globals.css';

export const metadata = {
  title: 'Growth Plan Agent',
  description: 'Document Hub, Prompt Studio, and AI tools for growth teams',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
