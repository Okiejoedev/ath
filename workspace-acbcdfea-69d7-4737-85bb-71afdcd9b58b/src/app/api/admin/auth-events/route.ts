import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const authEvents = await db.authenticationEvent.findMany({
      include: {
        user: {
          select: {
            email: true
          }
        }
      },
      orderBy: { timestamp: 'desc' },
      take: 50
    })

    const formattedEvents = authEvents.map(event => ({
      id: event.id,
      userId: event.userId,
      userEmail: event.user.email,
      timestamp: event.timestamp.toISOString(),
      ipAddress: event.ipAddress,
      riskScore: event.riskScore,
      authMethod: event.authMethod,
      status: event.status,
      reason: event.reason
    }))

    return NextResponse.json(formattedEvents)

  } catch (error) {
    console.error('Auth events error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}