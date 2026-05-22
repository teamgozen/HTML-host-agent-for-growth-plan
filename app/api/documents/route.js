import { NextResponse } from 'next/server';
import { getAllDocuments, createDocument } from '@/lib/documents';

export async function GET() {
    try {
        const docs = await getAllDocuments();
        return NextResponse.json({ status: 'success', documents: docs });
    } catch (error) {
        return NextResponse.json(
            { status: 'error', message: error.message },
            { status: 500 }
        );
    }
}

export async function POST(request) {
    try {
        const body = await request.json();
        const { name, documentHtml, hostpath, email, linkedinUrl, industry } = body;

        if (!name || !documentHtml || !hostpath) {
            return NextResponse.json(
                {
                    status: 'error',
                    message: 'Missing required fields: name, documentHtml, hostpath',
                },
                { status: 400 }
            );
        }

        // Sanitize hostpath: lowercase, replace spaces with hyphens, remove special chars
        const slug = hostpath
            .toLowerCase()
            .replace(/\s+/g, '-')
            .replace(/[^a-z0-9-]/g, '');

        if (!slug) {
            return NextResponse.json(
                { status: 'error', message: 'Invalid hostpath — produces empty slug' },
                { status: 400 }
            );
        }

        // Reserved paths that conflict with app routes
        const reserved = ['api', 'dashboard', '_next'];
        if (reserved.includes(slug)) {
            return NextResponse.json(
                { status: 'error', message: `hostpath "${slug}" is reserved` },
                { status: 400 }
            );
        }

        const doc = await createDocument({ name, html: documentHtml, slug, email, linkedinUrl, industry });

        const protocol = request.headers.get('x-forwarded-proto') || 'http';
        const host = request.headers.get('host') || 'localhost:3000';
        const url = `${protocol}://${host}/${doc.slug}`;

        return NextResponse.json(
            {
                status: 'success',
                message: `Document hosted at /${doc.slug}`,
                url,
                document: {
                    id: doc.id,
                    name: doc.name,
                    slug: doc.slug,
                    email: doc.email || null,
                    linkedinUrl: doc.linkedinUrl || null,
                    industry: doc.industry || null,
                    createdAt: doc.createdAt,
                    updatedAt: doc.updatedAt,
                },
            },
            { status: 201 }
        );
    } catch (error) {
        return NextResponse.json(
            { status: 'error', message: error.message },
            { status: 500 }
        );
    }
}
