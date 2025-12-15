import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { sessionToken } = await request.json()

    if (!sessionToken) {
      return NextResponse.json({ error: 'Session token required' }, { status: 400 })
    }

    // Find and deactivate session
    const session = await db.userSession.findFirst({
      where: {
        sessionToken,
        isActive: true
      }
    })

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    // Deactivate session
    await db.userSession.update({
      where: { id: session.id },
      data: { isActive: false }
    })

    // Log logout event
    await db.authenticationEvent.create({
      data: {
        userId: session.userId,
        ipAddress: session.ipAddress,
        deviceFingerprint: session.deviceFingerprint,
        riskScore: 0.0,
        authMethod: 'logout',
        status: 'success',
        factors: JSON.stringify(['logout']),
        reason: 'User logout'
      }
    })

    return NextResponse.json({
      success: 'Logged out successfully'
    })

  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}