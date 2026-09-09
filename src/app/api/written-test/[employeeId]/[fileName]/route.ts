import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { readFile } from 'fs/promises'
import path from 'path'

const CONTENT_TYPES: Record<string, string> = {
  '.pdf':  'application/pdf',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png':  'image/png',
  '.doc':  'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ employeeId: string; fileName: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { employeeId, fileName } = await params

  // Reject path traversal / anything that isn't a plain filename
  if (!/^[a-zA-Z0-9._-]+$/.test(employeeId) || !/^[a-zA-Z0-9._-]+$/.test(fileName)) {
    return NextResponse.json({ error: 'Invalid file reference' }, { status: 400 })
  }

  const fullPath = path.join(process.cwd(), 'uploads', 'written-tests', employeeId, fileName)

  try {
    const buffer = await readFile(fullPath)
    const ext = path.extname(fileName).toLowerCase()
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': CONTENT_TYPES[ext] ?? 'application/octet-stream',
        'Content-Disposition': `inline; filename="${fileName}"`,
      },
    })
  } catch {
    return NextResponse.json({ error: 'File not found' }, { status: 404 })
  }
}
