import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { sessionToken } = await request.json()

    if (!sessionToken) {
      return NextResponse.json({ error: 'Session token required' }, { status: 400 })
    }

    // Find active session
    const session = await db.userSession.findFirst({
      where: {
        sessionToken,
        isActive: true,
        lastActivity: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Within last 24 hours
        }
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            department: true,
            isActive: true,
            lastLogin: true,
            riskScore: true,
            mfaEnabled: true,
            createdAt: true,
            updatedAt: true
          }
        }
      }
    })

    if (!session) {
      return NextResponse.json({ error: 'Invalid or expired session' }, { status: 401 })
    }

    if (!session.user.isActive) {
      return NextResponse.json({ error: 'User account is inactive' }, { status: 401 })
    }

    // Update last activity
    await db.userSession.update({
      where: { id: session.id },
      data: { lastActivity: new Date() }
    })

    // Check if session needs re-authentication (high risk)
    let riskLevel = session.riskLevel
    if (session.riskLevel === 'high') {
      // Check if it's been more than 1 hour since last activity for high-risk sessions
      const hoursSinceLastActivity = (Date.now() - session.lastActivity.getTime()) / (1000 * 60 * 60)
      if (hoursSinceLastActivity > 1) {
        return NextResponse.json({ 
          error: 'Session requires re-authentication due to high risk',
          requiresReauth: true
        }, { status: 401 })
      }
    }

    return NextResponse.json({
      user: session.user,
      session: {
        id: session.id,
        token: session.sessionToken,
        startTime: session.startTime,
        lastActivity: session.lastActivity,
        riskLevel: session.riskLevel
      },
      riskLevel
    })

  } catch (error) {
    console.error('Session validation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}