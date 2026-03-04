import { NextResponse } from 'next/server';
import { getDocumentById, deleteDocument, updateDocument } from '@/lib/documents';

export async function GET(request, { params }) {
    try {
        const { id } = await params;
        const doc = await getDocumentById(id);
        if (!doc) {
            return NextResponse.json(
                { status: 'error', message: 'Document not found' },
                { status: 404 }
            );
        }
        return NextResponse.json({ status: 'success', document: doc });
    } catch (error) {
        return NextResponse.json(
            { status: 'error', message: error.message },
            { status: 500 }
        );
    }
}

export async function DELETE(request, { params }) {
    try {
        const { id } = await params;
        const deleted = await deleteDocument(id);
        if (!deleted) {
            return NextResponse.json(
                { status: 'error', message: 'Document not found' },
                { status: 404 }
            );
        }
        return NextResponse.json({
            status: 'success',
            message: 'Document deleted',
        });
    } catch (error) {
        return NextResponse.json(
            { status: 'error', message: error.message },
            { status: 500 }
        );
    }
}

export async function PATCH(request, { params }) {
    try {
        const { id } = await params;
        const body = await request.json();
        const updated = await updateDocument(id, body);
        if (!updated) {
            return NextResponse.json(
                { status: 'error', message: 'Document not found' },
                { status: 404 }
            );
        }
        return NextResponse.json({ status: 'success', document: updated });
    } catch (error) {
        return NextResponse.json(
            { status: 'error', message: error.message },
            { status: 500 }
        );
    }
}
