import { getDocumentBySlug } from '@/lib/documents';
import { notFound } from 'next/navigation';
import Tracker from './tracker';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const doc = await getDocumentBySlug(slug);
  if (!doc) return { title: 'Document Not Found' };
  return {
    title: `${doc.name} — Growth Plan`,
    description: `Personalized AI Agent Growth Plan for ${doc.name}`,
  };
}

export default async function DocumentPage({ params }) {
  const { slug } = await params;
  const doc = await getDocumentBySlug(slug);

  if (!doc) {
    notFound();
  }

  const formattedDate = new Date(doc.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="doc-page-wrapper">
      <Tracker slug={slug} />
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .doc-page-wrapper {
              background: linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 50%, #16213e 100%);
              min-height: 100vh;
              margin: -8px;
              padding: 0;
            }
            .doc-page-header {
              background: linear-gradient(135deg, #1f4acc 0%, #4f46e5 50%, #7c3aed 100%);
              padding: 28px 40px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              box-shadow: 0 4px 20px rgba(31, 74, 204, 0.3);
              position: sticky;
              top: 0;
              z-index: 1000;
            }
            .doc-page-header-left {
              display: flex;
              align-items: center;
              gap: 16px;
            }
            .doc-page-wrapper .doc-page-logo {
              display: block;
              flex: 0 0 auto;
              margin: 0;
              padding: 0;
              max-width: none;
              width: 38px;
              height: 38px;
              background: rgba(255,255,255,0.2);
              border-radius: 10px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: 700;
              font-size: 18px;
              color: #fff;
              backdrop-filter: blur(10px);
            }
            /* Hosted document HTML can ship global rules (e.g. h1 { margin }, footer { padding }).
               Pin every property the wrapper chrome depends on so it can't be overridden. */
            .doc-page-wrapper .doc-page-header h1 {
              margin: 0;
              padding: 0;
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              font-size: 18px;
              font-weight: 600;
              line-height: 1.3;
              color: #fff;
              letter-spacing: -0.3px;
              text-transform: none;
            }
            .doc-page-badge {
              background: #ffffff;
              color: #4f46e5;
              padding: 10px 24px;
              border-radius: 25px;
              font-size: 14px;
              font-weight: 600;
              border: none;
              cursor: pointer;
              transition: all 0.3s ease;
              box-shadow: 0 4px 15px rgba(0,0,0,0.2);
              text-transform: none;
              letter-spacing: 0.3px;
            }
            .doc-page-badge:hover {
              transform: translateY(-2px) scale(1.05);
              box-shadow: 0 6px 20px rgba(0,0,0,0.3);
              background: #f0edff;
            }
            .doc-page-badge a {
              color: inherit;
              text-decoration: none;
              display: inline-block;
              width: 100%;
              height: 100%;
            }
            .doc-page-container {
              max-width: 1100px;
              margin: 0 auto;
              padding: 40px 20px 60px;
            }
            .doc-page-paper {
              background: #ffffff;
              border-radius: 16px;
              padding: 50px 60px;
              box-shadow: 0 20px 60px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.05);
              color: #222;
              animation: docFadeInUp 0.6s ease-out;
            }
            @keyframes docFadeInUp {
              from { opacity: 0; transform: translateY(20px); }
              to { opacity: 1; transform: translateY(0); }
            }
            .doc-page-wrapper .doc-page-footer {
              margin: 0;
              border: 0;
              background: none;
              text-align: center;
              padding: 30px;
              color: rgba(255,255,255,0.4);
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              font-size: 13px;
              line-height: 1.5;
            }
            .doc-page-wrapper .doc-page-footer p {
              margin: 0;
              font-size: inherit;
              color: inherit;
            }
            .doc-page-footer a {
              color: rgba(255,255,255,0.6);
              text-decoration: none;
            }
            .doc-page-meta {
              display: flex;
              gap: 24px;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 1px solid #eee;
            }
            .doc-page-wrapper .doc-page-meta-item {
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              line-height: 1.5;
              font-size: 13px;
              color: #888;
            }
            .doc-page-meta-item strong {
              color: #555;
            }
            @media print {
              .doc-page-wrapper { background: #fff; }
              .doc-page-header, .doc-page-footer { display: none !important; }
              .doc-page-paper { box-shadow: none; border-radius: 0; padding: 20px; }
              .doc-page-container { padding: 0; }
            }
            @media (max-width: 768px) {
              .doc-page-paper { padding: 24px 20px; }
              .doc-page-header { padding: 16px 20px; flex-direction: column; gap: 12px; }
            }
          `,
        }}
      />

      <header className="doc-page-header">
        <div className="doc-page-header-left">
          <img className="doc-page-logo" src="/gozen-logo.png" alt="Gozen" />
          <h1>{doc.name}</h1>
        </div>
        <span className="doc-page-badge"><a href='https://calendly.com/ambi-gozen/30min' target='_blank' rel='noopener noreferrer'>📅 Book a Free Consultation</a></span>
      </header>

      <main className="doc-page-container">
        <div className="doc-page-paper">
          <div className="doc-page-meta">
            <span className="doc-page-meta-item">
              <strong>Prepared for:</strong> {doc.name}
            </span>
            <span className="doc-page-meta-item">
              <strong>Generated:</strong> {formattedDate}
            </span>
          </div>
          <div dangerouslySetInnerHTML={{ __html: doc.html }} />
        </div>
      </main>

      <footer className="doc-page-footer">
        <p>
          Powered by <a href="https://gozen.io" target='_blank' rel='noopener noreferrer'>Gozen.io</a> &bull; Confidential Document
        </p>
      </footer>
    </div>
  );
}
